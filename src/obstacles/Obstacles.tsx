import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BallCollider,
  CollisionEnterPayload,
  CuboidCollider,
  CylinderCollider,
  IntersectionEnterPayload,
  RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import {
  evaluateWindVector,
  type BumperDef,
  type FallingRockDef,
  type FallingTileDef,
  type FloorArrowDef,
  type JumpPadDef,
  type LaserGateDef,
  type MovingPlatformDef,
  type MovingWallDef,
  type PlatformDef,
  type RollingHazardDef,
  type RotatingBridgeDef,
  type RotatingHammerDef,
  type RotatingPlatformDef,
  type SpeedBoosterDef,
  type SpinningRollerDef,
  type SteamVentDef,
  type SwayingBridgeDef,
  type SwingingObstacleDef,
  type TiltingBridgeDef,
  type TunnelArchDef,
  type WindZoneDef,
} from '../scenes/levelDefinitions';
import {
  getBasaltTexture,
  getBiscuitTexture,
  getCandyTexture,
  getCheckerTexture,
  getCloudTileTexture,
  getHazardTexture,
  getIceTexture,
  getMossStoneTexture,
  getNeonGridTexture,
  getRainbowTexture,
  getSafeZoneTexture,
  getTrackGridTexture,
} from '../scenes/textures';
import { spawnParticles } from '../scenes/ParticleEffects';
import { soundEngine } from '../audio/soundEngine';
import { consumeTrapShield } from '../characters/abilityBus';

const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _vec = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const COLOR_LASER_SAFE = new THREE.Color('#38BDF8');
const COLOR_LASER_WARN = new THREE.Color('#FBBF24');
const COLOR_LASER_ACTIVE = new THREE.Color('#EC4899');
const COLOR_VENT_IDLE = new THREE.Color('#57534E');
const COLOR_VENT_WARN = new THREE.Color('#FACC15');
const COLOR_VENT_ERUPT = new THREE.Color('#F97316');

// Shared cooldown map prevents double-impulses in consecutive physics substeps
const knockbackCooldowns = new Map<number, number>();

// Shared static base trim materials to minimize material allocations
const sharedDarkTrimMaterial = new THREE.MeshStandardMaterial({
  color: '#0F172A',
  roughness: 0.6,
  metalness: 0.2,
});

const sharedSafeTrimMaterial = new THREE.MeshStandardMaterial({
  color: '#34D399',
  emissive: '#10B981',
  emissiveIntensity: 0.45,
  roughness: 0.3,
});

const sharedFinishTrimMaterial = new THREE.MeshStandardMaterial({
  color: '#FACC15',
  emissive: '#F59E0B',
  emissiveIntensity: 0.55,
  roughness: 0.25,
  metalness: 0.4,
});

function applyKnockback(
  payload: CollisionEnterPayload,
  origin: { x: number; y: number; z: number },
  horizontalForce: number,
  upForce: number,
  isLocalOnlySound = false
) {
  const rb = payload.other.rigidBody;
  if (!rb || rb.isFixed() || rb.isKinematic()) return;

  const now = performance.now();
  if (knockbackCooldowns.size > 64) {
    for (const [handle, ts] of knockbackCooldowns.entries()) {
      if (now - ts > 5000) knockbackCooldowns.delete(handle);
    }
  }
  const prevHit = knockbackCooldowns.get(rb.handle) ?? 0;
  if (now - prevHit < 220) return;
  knockbackCooldowns.set(rb.handle, now);

  const userData = payload.other.rigidBodyObject?.userData as
    | { participantId?: string; isLocal?: boolean }
    | undefined;
  if (userData?.participantId && consumeTrapShield(userData.participantId)) {
    const pos = rb.translation();
    spawnParticles([pos.x, pos.y + 0.3, pos.z], '#FACC15', 14);
    if (!isLocalOnlySound || userData.isLocal) {
      soundEngine.playAbility('royalGuard');
    }
    return;
  }

  const pos = rb.translation();
  _vec.set(pos.x - origin.x, 0, pos.z - origin.z);
  if (_vec.lengthSq() < 0.001) {
    _vec.set(0, 0, 1);
  } else {
    _vec.normalize();
  }

  const clampedHoriz = Math.min(horizontalForce, 18);
  const clampedUp = Math.min(upForce, 10);

  rb.applyImpulse(
    {
      x: _vec.x * clampedHoriz,
      y: clampedUp,
      z: _vec.z * clampedHoriz,
    },
    true
  );

  spawnParticles([pos.x, pos.y, pos.z], '#FACC15', 8);
  if (!isLocalOnlySound || userData?.isLocal) {
    soundEngine.playCollision(0.8);
  }
}

function resolvePlatformTexture(
  texture: PlatformDef['texture'],
  color: string,
  sizeX: number,
  sizeZ: number
): { map: THREE.CanvasTexture; tint: string } {
  const rx = Math.max(2, Math.round(sizeX / 3));
  const rz = Math.max(2, Math.round(sizeZ / 3));
  if (texture === 'checker') {
    return { map: getCheckerTexture('#FFFFFF', '#0F172A', 6, 4), tint: '#FFFFFF' };
  }
  if (texture === 'rainbow') {
    return { map: getRainbowTexture(1, 6), tint: '#FFFFFF' };
  }
  if (texture === 'ice') {
    return { map: getIceTexture(2, 5), tint: '#FFFFFF' };
  }
  if (texture === 'hazard') {
    return { map: getHazardTexture('#F97316', '#431407'), tint: '#FFFFFF' };
  }
  if (texture === 'safe') {
    return { map: getSafeZoneTexture(3, 3), tint: '#FFFFFF' };
  }
  if (texture === 'neon') {
    return { map: getNeonGridTexture(color, '#22D3EE', rx, rz), tint: '#FFFFFF' };
  }
  if (texture === 'basalt') {
    return { map: getBasaltTexture(rx, rz), tint: '#FFFFFF' };
  }
  if (texture === 'moss') {
    return { map: getMossStoneTexture(rx, rz), tint: '#FFFFFF' };
  }
  if (texture === 'candy') {
    return { map: getCandyTexture(color, Math.max(1, Math.round(sizeX / 5)), Math.max(1, Math.round(sizeZ / 5))), tint: '#FFFFFF' };
  }
  if (texture === 'cloud') {
    return { map: getCloudTileTexture(color, Math.max(1, Math.round(sizeX / 5)), Math.max(1, Math.round(sizeZ / 5))), tint: '#FFFFFF' };
  }
  if (texture === 'biscuit') {
    return { map: getBiscuitTexture(2, 2), tint: '#FFFFFF' };
  }
  return { map: getTrackGridTexture(color, '#FFFFFF', rx, rz), tint: color };
}

export const StaticPlatform: React.FC<{ def: PlatformDef }> = ({ def }) => {
  const { map: mapTex, tint } = useMemo(
    () => resolvePlatformTexture(def.texture, def.color, def.size[0], def.size[2]),
    [def.texture, def.color, def.size]
  );

  const trimMaterial = def.finishZone
    ? sharedFinishTrimMaterial
    : def.safeZone
    ? sharedSafeTrimMaterial
    : sharedDarkTrimMaterial;

  const isCylinder = def.shape === 'cylinder';
  const radius = def.size[0] / 2;

  return (
    <RigidBody
      type="fixed"
      position={def.position}
      rotation={[def.rotationX ?? 0, 0, def.rotationZ ?? 0]}
      colliders={false}
      friction={def.slippery ? 0.02 : 0.85}
      restitution={0.02}
      userData={{ slippery: Boolean(def.slippery) }}
    >
      {isCylinder ? (
        <>
          <CylinderCollider args={[def.size[1] / 2, radius]} />
          <mesh receiveShadow castShadow>
            <cylinderGeometry args={[radius, radius * 1.04, def.size[1], 24]} />
            <meshStandardMaterial
              map={mapTex}
              color={tint}
              roughness={def.slippery ? 0.08 : 0.42}
              metalness={def.slippery ? 0.2 : 0.06}
            />
          </mesh>
          <mesh position={[0, -def.size[1] / 2 + 0.12, 0]} material={trimMaterial} receiveShadow>
            <cylinderGeometry args={[radius * 1.06, radius * 1.08, 0.22, 24]} />
          </mesh>
          {def.texture === 'candy' && (
            <mesh position={[0, def.size[1] / 2 - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[radius * 0.92, 0.12, 8, 24]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
            </mesh>
          )}
        </>
      ) : (
        <>
          <CuboidCollider args={[def.size[0] / 2, def.size[1] / 2, def.size[2] / 2]} />
          <mesh receiveShadow castShadow>
            <boxGeometry args={def.size} />
            <meshStandardMaterial
              map={mapTex}
              color={tint}
              roughness={def.slippery ? 0.08 : 0.45}
              metalness={def.slippery ? 0.2 : 0.08}
            />
          </mesh>
          <mesh position={[0, -def.size[1] / 2 + 0.12, 0]} material={trimMaterial} receiveShadow>
            <boxGeometry args={[def.size[0] + 0.22, 0.24, def.size[2] + 0.22]} />
          </mesh>
        </>
      )}
    </RigidBody>
  );
};

export const MovingPlatform: React.FC<{ def: MovingPlatformDef; difficultyMultiplier?: number }> = ({
  def,
  difficultyMultiplier = 1,
}) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const { map: platTex, tint } = useMemo(
    () => resolvePlatformTexture(def.texture, def.color, def.size[0], def.size[2]),
    [def.texture, def.color, def.size]
  );
  const phaseTimeRef = useRef(0);

  useFrame((_, delta) => {
    const rb = rbRef.current;
    if (!rb) return;
    phaseTimeRef.current += Math.min(delta, 0.05) * def.speed * difficultyMultiplier;
    const offset = Math.sin(phaseTimeRef.current + (def.phase ?? 0)) * def.range;
    const x = def.position[0] + (def.axis === 'x' ? offset : 0);
    const y = def.position[1] + (def.axis === 'y' ? offset : 0);
    const z = def.position[2] + (def.axis === 'z' ? offset : 0);
    rb.setNextKinematicTranslation({ x, y, z });
  });

  return (
    <RigidBody
      ref={rbRef}
      type="kinematicPosition"
      position={def.position}
      colliders={false}
      friction={1.0}
      restitution={0.02}
    >
      <CuboidCollider args={[def.size[0] / 2, def.size[1] / 2, def.size[2] / 2]} />
      <mesh receiveShadow castShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial map={platTex} color={tint} roughness={0.36} metalness={0.12} />
      </mesh>
      <mesh position={[0, -def.size[1] / 2 + 0.1, 0]} material={sharedDarkTrimMaterial}>
        <boxGeometry args={[def.size[0] + 0.18, 0.2, def.size[2] + 0.18]} />
      </mesh>
    </RigidBody>
  );
};

export const RotatingPlatform: React.FC<{
  def: RotatingPlatformDef;
  difficultyMultiplier?: number;
}> = ({ def, difficultyMultiplier = 1 }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const sweeperRbRef = useRef<RapierRigidBody>(null);
  const h = def.height ?? 0.9;
  const gridTex = useMemo(() => getCheckerTexture(def.color, '#F8FAFC', 4, 4), [def.color]);
  const candyStickTex = useMemo(() => getHazardTexture('#FB7185', '#FFFFFF'), []);
  const angleRef = useRef(0);
  const sweeperAngleRef = useRef(0);
  const armLen = def.sweeperLength ?? Math.max(def.radius * 2.9, 14);
  const isLollipop = def.sweeperTheme === 'lollipop';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    angleRef.current += dt * def.speed * difficultyMultiplier;
    sweeperAngleRef.current -= dt * def.speed * (isLollipop ? 2.6 : 1.45) * difficultyMultiplier;

    if (rbRef.current) {
      _euler.set(0, angleRef.current, 0);
      _quat.setFromEuler(_euler);
      rbRef.current.setNextKinematicRotation(_quat);
    }
    if (sweeperRbRef.current && def.hasSweeperArm) {
      _euler.set(0, sweeperAngleRef.current, 0);
      _quat.setFromEuler(_euler);
      sweeperRbRef.current.setNextKinematicRotation(_quat);
    }
  });

  return (
    <group>
      <RigidBody ref={rbRef} type="kinematicPosition" position={def.position} friction={1.0} colliders={false}>
        <CylinderCollider args={[h / 2, def.radius]} />
        <mesh receiveShadow castShadow>
          <cylinderGeometry args={[def.radius, def.radius * 0.95, h, 28]} />
          <meshStandardMaterial map={gridTex} color="#FFFFFF" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, h / 2 + 0.12, 0]} material={sharedDarkTrimMaterial} castShadow>
          <cylinderGeometry args={[0.9, 1.1, 0.25, 14]} />
        </mesh>
      </RigidBody>

      {def.hasSweeperArm && (
        <RigidBody
          ref={sweeperRbRef}
          type="kinematicPosition"
          position={[def.position[0], def.position[1] + h / 2 + (def.sweeperHeight ?? 0.85), def.position[2]]}
          colliders={false}
          onCollisionEnter={(payload) =>
            applyKnockback(
              payload,
              { x: def.position[0], y: def.position[1], z: def.position[2] },
              13.5,
              6.0,
              true
            )
          }
        >
          <CuboidCollider args={[armLen / 2, 0.38, 0.38]} />
          {isLollipop ? (
            <>
              <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.32, 0.32, armLen, 14]} />
                <meshStandardMaterial map={candyStickTex} color="#FFFFFF" roughness={0.25} />
              </mesh>
              <mesh position={[armLen / 2 - 0.6, 0.35, 0]} castShadow>
                <cylinderGeometry args={[1.15, 1.15, 0.45, 20]} />
                <meshStandardMaterial color="#EC4899" roughness={0.22} />
              </mesh>
              <mesh position={[-armLen / 2 + 0.6, 0.35, 0]} castShadow>
                <cylinderGeometry args={[1.15, 1.15, 0.45, 20]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.22} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.72, 0.72, 0.95, 16]} />
                <meshStandardMaterial color="#FDE047" roughness={0.25} />
              </mesh>
            </>
          ) : (
            <>
              <mesh castShadow>
                <boxGeometry args={[armLen, 0.65, 0.65]} />
                <meshStandardMaterial color="#EF4444" emissive="#991B1B" emissiveIntensity={0.25} roughness={0.25} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.62, 0.62, 0.9, 12]} />
                <meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.3} />
              </mesh>
            </>
          )}
        </RigidBody>
      )}
    </group>
  );
};

export const RotatingBridge: React.FC<{ def: RotatingBridgeDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const h = def.height ?? 0.9;
  const tex = useMemo(() => getRainbowTexture(1, 4), []);
  const angleRef = useRef(def.phase ?? 0);

  useFrame((_, delta) => {
    const rb = rbRef.current;
    if (!rb) return;
    angleRef.current += Math.min(delta, 0.05) * def.speed;
    _euler.set(0, angleRef.current, 0);
    _quat.setFromEuler(_euler);
    rb.setNextKinematicRotation(_quat);
  });

  return (
    <RigidBody ref={rbRef} type="kinematicPosition" position={def.position} colliders={false} friction={1.0}>
      <CuboidCollider args={[def.width / 2, h / 2, def.length / 2]} />
      <mesh receiveShadow castShadow>
        <boxGeometry args={[def.width, h, def.length]} />
        <meshStandardMaterial map={tex} color={def.color} roughness={0.35} metalness={0.1} />
      </mesh>
      <mesh position={[0, h / 2 + 0.1, 0]} material={sharedDarkTrimMaterial}>
        <cylinderGeometry args={[0.85, 0.95, 0.25, 14]} />
      </mesh>
    </RigidBody>
  );
};

export const RotatingHammer: React.FC<{ def: RotatingHammerDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const armRef = useRef<THREE.Group>(null);
  const tex = useMemo(() => getHazardTexture(def.color, '#1E293B'), [def.color]);
  const angleRef = useRef(def.phase ?? 0);

  useFrame((_, delta) => {
    angleRef.current += Math.min(delta, 0.05) * def.speed;
    const angle = angleRef.current;

    if (def.axis === 'y') {
      const hx = def.pivot[0] + Math.sin(angle) * def.armLength;
      const hy = def.pivot[1];
      const hz = def.pivot[2] + Math.cos(angle) * def.armLength;
      if (rbRef.current) {
        rbRef.current.setNextKinematicTranslation({ x: hx, y: hy, z: hz });
        _euler.set(0, angle, 0);
        _quat.setFromEuler(_euler);
        rbRef.current.setNextKinematicRotation(_quat);
      }
      if (armRef.current) {
        armRef.current.rotation.y = angle;
      }
    } else {
      const hx = def.pivot[0] + Math.sin(angle) * def.armLength;
      const hy = def.pivot[1] - Math.cos(angle) * def.armLength;
      const hz = def.pivot[2];
      if (rbRef.current) {
        rbRef.current.setNextKinematicTranslation({ x: hx, y: hy, z: hz });
        _euler.set(0, 0, angle);
        _quat.setFromEuler(_euler);
        rbRef.current.setNextKinematicRotation(_quat);
      }
      if (armRef.current) {
        armRef.current.rotation.z = angle;
      }
    }
  });

  return (
    <group>
      <group position={def.pivot}>
        <mesh material={sharedDarkTrimMaterial}>
          <cylinderGeometry args={[0.55, 0.55, 0.9, 12]} />
        </mesh>
        <group ref={armRef}>
          {def.axis === 'y' ? (
            <mesh position={[0, 0, def.armLength / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.18, 0.18, def.armLength, 10]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
            </mesh>
          ) : (
            <mesh position={[0, -def.armLength / 2, 0]}>
              <cylinderGeometry args={[0.18, 0.18, def.armLength, 10]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.25} />
            </mesh>
          )}
        </group>
      </group>

      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={[
          def.pivot[0],
          def.axis === 'y' ? def.pivot[1] : def.pivot[1] - def.armLength,
          def.axis === 'y' ? def.pivot[2] + def.armLength : def.pivot[2],
        ]}
        colliders={false}
        restitution={1.1}
        onCollisionEnter={(payload) => {
          const t = rbRef.current?.translation() ?? {
            x: def.pivot[0],
            y: def.pivot[1],
            z: def.pivot[2],
          };
          applyKnockback(payload, t, 15.5, 6.8, true);
        }}
      >
        <CuboidCollider args={[def.headSize[0] / 2, def.headSize[1] / 2, def.headSize[2] / 2]} />
        <mesh castShadow>
          <boxGeometry args={def.headSize} />
          <meshStandardMaterial map={tex} roughness={0.3} metalness={0.2} />
        </mesh>
      </RigidBody>
    </group>
  );
};

export const JumpPad: React.FC<{ def: JumpPadDef }> = ({ def }) => {
  const padRef = useRef<THREE.Group>(null);
  const pulseRef = useRef(1);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (padRef.current) {
      pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 1, 10, dt);
      padRef.current.scale.set(pulseRef.current, 1, pulseRef.current);
    }
  });

  const handleLaunch = (payload: IntersectionEnterPayload) => {
    const rb = payload.other.rigidBody;
    if (!rb || rb.isFixed() || rb.isKinematic()) return;
    pulseRef.current = 1.32;
    const vel = rb.linvel();
    rb.setLinvel(
      {
        x: vel.x,
        y: def.boostY,
        z: def.boostZ !== undefined ? Math.min(vel.z, def.boostZ) : vel.z,
      },
      true
    );
    const pos = rb.translation();
    spawnParticles([pos.x, pos.y, pos.z], def.color, 12);
    if ((payload.other.rigidBodyObject?.userData as { isLocal?: boolean })?.isLocal) {
      soundEngine.playBounce();
    }
  };

  const isLeaf = def.theme === 'leaf';
  const isMarshmallow = def.theme === 'marshmallow';

  return (
    <group position={def.position}>
      <RigidBody type="fixed" sensor colliders={false} onIntersectionEnter={handleLaunch}>
        <CylinderCollider args={[0.5, def.radius]} sensor />
      </RigidBody>
      <group ref={padRef}>
        {isLeaf ? (
          <>
            <mesh receiveShadow scale={[1.15, 1, 1.35]}>
              <cylinderGeometry args={[def.radius, def.radius * 0.95, 0.24, 18]} />
              <meshStandardMaterial
                color={def.color}
                emissive="#16A34A"
                emissiveIntensity={0.25}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[0.18, 0.06, def.radius * 2.1]} />
              <meshStandardMaterial color="#DCFCE7" roughness={0.3} />
            </mesh>
          </>
        ) : isMarshmallow ? (
          <>
            <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
              <cylinderGeometry args={[def.radius * 0.96, def.radius * 1.05, 0.65, 20]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[def.radius * 0.72, 0.1, 8, 20]} />
              <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={0.45} />
            </mesh>
          </>
        ) : (
          <>
            <mesh receiveShadow>
              <cylinderGeometry args={[def.radius, def.radius * 1.08, 0.3, 20]} />
              <meshStandardMaterial
                color={def.color}
                emissive={def.color}
                emissiveIntensity={0.45}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[def.radius * 0.72, 0.08, 8, 20]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.7} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
};

export const SwingingObstacle: React.FC<{ def: SwingingObstacleDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const armRef = useRef<THREE.Group>(null);
  const hazardTex = useMemo(() => getHazardTexture(def.color, '#1E293B'), [def.color]);
  const isLog = def.theme === 'log';

  useFrame((state) => {
    const t = state.clock.elapsedTime * def.speed + (def.phase ?? 0);
    const angle = Math.sin(t) * def.maxAngle;
    const bx = def.pivot[0] + Math.sin(angle) * def.length;
    const by = def.pivot[1] - Math.cos(angle) * def.length;
    const bz = def.pivot[2];

    if (rbRef.current) {
      rbRef.current.setNextKinematicTranslation({ x: bx, y: by, z: bz });
      if (isLog) {
        _euler.set(0, 0, angle);
        _quat.setFromEuler(_euler);
        rbRef.current.setNextKinematicRotation(_quat);
      }
    }
    if (armRef.current) {
      armRef.current.rotation.z = angle;
    }
  });

  const floorArcY = def.pivot[1] - def.length - def.ballRadius - 0.11;

  return (
    <group>
      <group position={def.pivot}>
        <mesh material={sharedDarkTrimMaterial}>
          <boxGeometry args={[1.4, 0.8, 1.4]} />
        </mesh>
        <group ref={armRef}>
          <mesh position={[0, -def.length / 2, 0]}>
            <cylinderGeometry args={[0.14, 0.14, def.length, 10]} />
            <meshStandardMaterial
              color={isLog ? '#4D7C0F' : '#CBD5E1'}
              metalness={isLog ? 0.1 : 0.8}
              roughness={isLog ? 0.7 : 0.2}
            />
          </mesh>
        </group>
      </group>

      {isLog && (
        <mesh
          position={[def.pivot[0], floorArcY, def.pivot[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[Math.sin(def.maxAngle) * def.length * 2.15, 2.2]} />
          <meshBasicMaterial color="#FACC15" transparent opacity={0.28} />
        </mesh>
      )}

      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={[def.pivot[0], def.pivot[1] - def.length, def.pivot[2]]}
        colliders={false}
        restitution={1.2}
        onCollisionEnter={(payload) => {
          const t = rbRef.current?.translation() ?? {
            x: def.pivot[0],
            y: def.pivot[1] - def.length,
            z: def.pivot[2],
          };
          applyKnockback(payload, t, 14.5, 6.8, true);
        }}
      >
        {isLog ? (
          <>
            <CylinderCollider args={[1.55, def.ballRadius * 0.9]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[def.ballRadius * 0.9, def.ballRadius * 0.9, 3.1, 16]} />
              <meshStandardMaterial color={def.color} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0, 1.56]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[def.ballRadius * 0.78, def.ballRadius * 0.78, 0.08, 14]} />
              <meshStandardMaterial color="#FDE68A" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, -1.56]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[def.ballRadius * 0.78, def.ballRadius * 0.78, 0.08, 14]} />
              <meshStandardMaterial color="#FDE68A" roughness={0.6} />
            </mesh>
          </>
        ) : (
          <>
            <BallCollider args={[def.ballRadius]} />
            <mesh castShadow>
              <sphereGeometry args={[def.ballRadius, 18, 16]} />
              <meshStandardMaterial map={hazardTex} roughness={0.3} metalness={0.25} />
            </mesh>
          </>
        )}
      </RigidBody>
    </group>
  );
};

export const SpinningRoller: React.FC<{ def: SpinningRollerDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const stripeTex = useMemo(() => getHazardTexture(def.color, '#F8FAFC'), [def.color]);

  useFrame((state) => {
    const rb = rbRef.current;
    if (!rb) return;
    const t = state.clock.elapsedTime;
    if (def.axis === 'y') {
      _euler.set(0, t * def.speed, 0);
    } else {
      _euler.set(t * def.speed, 0, Math.PI / 2);
    }
    _quat.setFromEuler(_euler);
    rb.setNextKinematicRotation(_quat);
  });

  return (
    <RigidBody
      ref={rbRef}
      type="kinematicPosition"
      position={def.position}
      rotation={def.axis === 'y' ? [0, 0, 0] : [0, 0, Math.PI / 2]}
      colliders={false}
      restitution={0.7}
      onCollisionEnter={(payload) =>
        applyKnockback(
          payload,
          { x: def.position[0], y: def.position[1], z: def.position[2] },
          10.5,
          6.0,
          true
        )
      }
    >
      <CylinderCollider args={[def.length / 2, def.radius]} />
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[def.radius, def.radius, def.length, 18]} />
        <meshStandardMaterial map={stripeTex} roughness={0.35} metalness={0.15} />
      </mesh>
    </RigidBody>
  );
};

export const MovingWall: React.FC<{ def: MovingWallDef; difficultyMultiplier?: number }> = ({
  def,
  difficultyMultiplier = 1,
}) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const tex = useMemo(() => getHazardTexture('#FACC15', def.color), [def.color]);
  const phaseRef = useRef(0);

  useFrame((_, delta) => {
    const rb = rbRef.current;
    if (!rb) return;
    phaseRef.current += Math.min(delta, 0.05) * def.speed * difficultyMultiplier;
    const offset = Math.sin(phaseRef.current + (def.phase ?? 0)) * def.range;
    const x = def.position[0] + (def.axis === 'x' ? offset : 0);
    const y = def.position[1] + (def.axis === 'y' ? offset : 0);
    const z = def.position[2] + (def.axis === 'z' ? offset : 0);
    rb.setNextKinematicTranslation({ x, y, z });
  });

  return (
    <RigidBody
      ref={rbRef}
      type="kinematicPosition"
      position={def.position}
      colliders={false}
      onCollisionEnter={(payload) => {
        const pos = rbRef.current?.translation() ?? {
          x: def.position[0],
          y: def.position[1],
          z: def.position[2],
        };
        applyKnockback(payload, pos, 11.5, 4.5, true);
      }}
    >
      <CuboidCollider args={[def.size[0] / 2, def.size[1] / 2, def.size[2] / 2]} />
      <mesh castShadow receiveShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial map={tex} roughness={0.35} metalness={0.2} />
      </mesh>
    </RigidBody>
  );
};

export const FallingTile: React.FC<{
  def: FallingTileDef;
  difficultyMultiplier?: number;
  forceCollapseRing?: number;
}> = ({ def, difficultyMultiplier = 1, forceCollapseRing = 0 }) => {
  const [tileState, setTileState] = useState<'solid' | 'shaking' | 'fallen'>('solid');
  const meshRef = useRef<THREE.Mesh>(null);
  const stateRef = useRef<'solid' | 'shaking' | 'fallen'>('solid');
  const timerRef = useRef(0);

  useEffect(() => {
    if (
      forceCollapseRing > 0 &&
      def.ringIndex !== undefined &&
      def.ringIndex >= forceCollapseRing &&
      stateRef.current === 'solid'
    ) {
      stateRef.current = 'shaking';
      timerRef.current = 0;
      setTileState('shaking');
    }
  }, [forceCollapseRing, def.ringIndex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const shakeDuration = Math.max(0.32, 0.68 / difficultyMultiplier);

    if (stateRef.current === 'shaking') {
      timerRef.current += dt;
      if (meshRef.current) {
        meshRef.current.position.x = (Math.random() - 0.5) * 0.14;
        meshRef.current.position.y = Math.sin(timerRef.current * 45) * 0.06;
      }
      if (timerRef.current >= shakeDuration) {
        stateRef.current = 'fallen';
        timerRef.current = 0;
        setTileState('fallen');
        spawnParticles(def.position, def.color, 7);
      }
    } else if (stateRef.current === 'fallen' && def.respawn !== false) {
      timerRef.current += dt;
      if (timerRef.current >= 4.2) {
        stateRef.current = 'solid';
        timerRef.current = 0;
        if (meshRef.current) {
          meshRef.current.position.set(0, 0, 0);
        }
        setTileState('solid');
      }
    }
  });

  if (tileState === 'fallen') {
    return null;
  }

  return (
    <RigidBody
      type="fixed"
      position={def.position}
      colliders={false}
      friction={0.9}
      onCollisionEnter={(payload) => {
        if (stateRef.current !== 'solid') return;
        const rb = payload.other.rigidBody;
        if (!rb || rb.isFixed() || rb.isKinematic()) return;
        stateRef.current = 'shaking';
        timerRef.current = 0;
        setTileState('shaking');
        if ((payload.other.rigidBodyObject?.userData as { isLocal?: boolean })?.isLocal) {
          soundEngine.playTileWarning();
        }
      }}
    >
      <CuboidCollider args={[def.size[0] / 2, def.size[1] / 2, def.size[2] / 2]} />
      <mesh ref={meshRef} receiveShadow castShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial
          color={tileState === 'shaking' ? '#EF4444' : def.color}
          emissive={tileState === 'shaking' ? '#DC2626' : '#000000'}
          emissiveIntensity={tileState === 'shaking' ? 0.75 : 0}
          roughness={0.3}
          metalness={0.15}
        />
      </mesh>
    </RigidBody>
  );
};

export const BumperObstacle: React.FC<{ def: BumperDef }> = ({ def }) => {
  const meshGroupRef = useRef<THREE.Group>(null);
  const popScaleRef = useRef(1);
  const isSnow = def.theme === 'snow';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (meshGroupRef.current) {
      popScaleRef.current = THREE.MathUtils.damp(popScaleRef.current, 1, 12, dt);
      meshGroupRef.current.scale.set(popScaleRef.current, 1, popScaleRef.current);
    }
  });

  return (
    <RigidBody
      type="fixed"
      position={def.position}
      colliders={false}
      restitution={1.35}
      onCollisionEnter={(payload) => {
        popScaleRef.current = 1.38;
        const rb = payload.other.rigidBody;
        if (!rb || rb.isFixed() || rb.isKinematic()) return;
        const now = performance.now();
        const prevHit = knockbackCooldowns.get(rb.handle) ?? 0;
        if (now - prevHit < 180) return;
        knockbackCooldowns.set(rb.handle, now);

        const pos = rb.translation();
        _vec.set(pos.x - def.position[0], 0, pos.z - def.position[2]);
        if (_vec.lengthSq() < 0.001) _vec.set(0, 0, 1);
        else _vec.normalize();
        const force = Math.min(def.bounceForce ?? 15, 17);
        rb.applyImpulse({ x: _vec.x * force, y: 7.2, z: _vec.z * force }, true);
        spawnParticles([pos.x, pos.y, pos.z], def.color, 10);
        if ((payload.other.rigidBodyObject?.userData as { isLocal?: boolean })?.isLocal) {
          soundEngine.playBounce();
        }
      }}
    >
      <CylinderCollider args={[def.height / 2, def.radius]} />
      <group ref={meshGroupRef}>
        {isSnow ? (
          <>
            <mesh position={[0, -def.height * 0.1, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[def.radius, def.radius * 1.06, def.height * 0.75, 18]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
            </mesh>
            <mesh position={[0, def.height * 0.28, 0]} castShadow>
              <sphereGeometry args={[def.radius * 0.96, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[def.radius * 1.03, 0.14, 8, 20]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.45} />
            </mesh>
          </>
        ) : (
          <>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[def.radius, def.radius * 0.9, def.height, 18]} />
              <meshStandardMaterial color={def.color} roughness={0.25} metalness={0.15} />
            </mesh>
            <mesh position={[0, def.height * 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[def.radius * 1.02, 0.12, 8, 20]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.35} roughness={0.2} />
            </mesh>
            <mesh position={[0, def.height / 2 + 0.06, 0]}>
              <cylinderGeometry args={[def.radius * 0.72, def.radius * 0.72, 0.12, 16]} />
              <meshStandardMaterial color="#FACC15" roughness={0.2} metalness={0.3} />
            </mesh>
          </>
        )}
      </group>
    </RigidBody>
  );
};

/* ============================================================================
 * NEW PDF COURSE OBSTACLES & VISUAL FEATURES
 * ========================================================================== */

/**
 * Sky Rush Wind Boost Lane: predictable 3-phase directional wind with synchronized streamlines.
 */
export const WindZone: React.FC<{ def: WindZoneDef }> = ({ def }) => {
  const streamsRef = useRef<THREE.InstancedMesh>(null);
  const arrowGroupRef = useRef<THREE.Group>(null);
  const count = 24;

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 37) % 100) / 100 - 0.5,
        y: ((i * 53) % 100) / 100 - 0.35,
        z: ((i * 71) % 100) / 100 - 0.5,
        speed: 0.55 + (i % 4) * 0.14,
      })),
    []
  );

  useFrame((state) => {
    const inst = streamsRef.current;
    const nowSec = Date.now() / 1000;
    const vec = evaluateWindVector(def, nowSec);
    const windYaw = Math.atan2(vec.fx, vec.fz);

    if (arrowGroupRef.current) {
      arrowGroupRef.current.rotation.y = windYaw;
      arrowGroupRef.current.position.y =
        def.position[1] + 0.85 + Math.sin(state.clock.elapsedTime * 3.5) * 0.16;
    }

    if (!inst) return;
    const t = state.clock.elapsedTime;
    const dirLen = Math.hypot(vec.fx, vec.fz) || 1;
    const nx = vec.fx / dirLen;
    const nz = vec.fz / dirLen;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const drift = (t * s.speed + i * 0.13) % 1;
      const sx =
        def.position[0] +
        ((((s.x + nx * drift * 0.9) + 1.5) % 1) - 0.5) * (def.size[0] * 0.9);
      const sy = def.position[1] - 0.5 + ((s.y + 0.5) % 1) * 2.1;
      const sz =
        def.position[2] +
        ((((s.z + nz * drift * 0.9) + 1.5) % 1) - 0.5) * (def.size[2] * 0.9);

      _dummy.position.set(sx, sy, sz);
      _dummy.rotation.set(0, windYaw, 0);
      _dummy.scale.set(0.12, 0.08, 2.2);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  const edgeX = def.size[0] / 2 - 0.25;
  const floorY = def.position[1] - def.size[1] / 2 + 0.72;

  return (
    <group>
      {/* Translucent wind lane floor markers */}
      <mesh position={[def.position[0] - edgeX, floorY, def.position[2]]}>
        <boxGeometry args={[0.35, 0.18, def.size[2]]} />
        <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[def.position[0] + edgeX, floorY, def.position[2]]}>
        <boxGeometry args={[0.35, 0.18, def.size[2]]} />
        <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.6} />
      </mesh>

      {/* Floating directional wind indicator */}
      <group ref={arrowGroupRef} position={[def.position[0], def.position[1] + 0.85, def.position[2]]}>
        <mesh position={[0, 0, -0.45]}>
          <boxGeometry args={[0.5, 0.22, 1.4]} />
          <meshStandardMaterial color="#FFFFFF" emissive={def.color} emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0, 0, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.7, 1.1, 4]} />
          <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.8} />
        </mesh>
      </group>

      <instancedMesh ref={streamsRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.65} />
      </instancedMesh>
    </group>
  );
};

/**
 * Cyber City Speed Booster pad with animated scrolling neon chevrons.
 */
export const SpeedBooster: React.FC<{ def: SpeedBoosterDef }> = ({ def }) => {
  const chevronsRef = useRef<THREE.Group>(null);
  const dirAngle = Math.atan2(-(def.dirX ?? 0), -(def.dirZ ?? -1));

  useFrame((state) => {
    if (!chevronsRef.current) return;
    const children = chevronsRef.current.children;
    const t = state.clock.elapsedTime * 3.8;
    const len = def.size[1];
    for (let i = 0; i < children.length; i++) {
      const progress = ((t + i / children.length) % 1) - 0.5;
      children[i].position.z = -progress * (len * 0.78);
    }
  });

  return (
    <group position={def.position} rotation={[0, dirAngle, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[def.size[0], 0.14, def.size[1]]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive={def.color}
          emissiveIntensity={0.28}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[-def.size[0] / 2 + 0.18, 0.08, 0]}>
        <boxGeometry args={[0.3, 0.16, def.size[1]]} />
        <meshStandardMaterial color="#EC4899" emissive="#EC4899" emissiveIntensity={0.75} />
      </mesh>
      <mesh position={[def.size[0] / 2 - 0.18, 0.08, 0]}>
        <boxGeometry args={[0.3, 0.16, def.size[1]]} />
        <meshStandardMaterial color="#EC4899" emissive="#EC4899" emissiveIntensity={0.75} />
      </mesh>

      <group ref={chevronsRef} position={[0, 0.11, 0]}>
        {[0, 1, 2, 3].map((idx) => (
          <group key={idx}>
            <mesh position={[-def.size[0] * 0.16, 0, 0.35]} rotation={[0, -0.55, 0]}>
              <boxGeometry args={[def.size[0] * 0.34, 0.08, 0.32]} />
              <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.95} />
            </mesh>
            <mesh position={[def.size[0] * 0.16, 0, 0.35]} rotation={[0, 0.55, 0]}>
              <boxGeometry args={[def.size[0] * 0.34, 0.08, 0.32]} />
              <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.95} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/**
 * Lava Land Falling Rocks: shadow/target warning ring appears on ground before padded boulder drops.
 */
export const FallingRock: React.FC<{ def: FallingRockDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const rockMeshRef = useRef<THREE.Group>(null);
  const impactSpawnedRef = useRef(false);

  useFrame((state) => {
    const nowSec = state.clock.elapsedTime;
    const cycle = ((nowSec / def.cycleSec) + (def.phase ?? 0)) % 1;
    let rockY = def.position[1] + def.dropHeight;
    let rockScale = 0.01;
    let warnIntensity = 0;

    if (cycle < 0.42) {
      // Warning phase on floor before drop
      warnIntensity = 0.35 + (cycle / 0.42) * 0.65;
      rockScale = 0.45 + (cycle / 0.42) * 0.55;
      rockY = def.position[1] + def.dropHeight;
      impactSpawnedRef.current = false;
    } else if (cycle < 0.68) {
      // Falling acceleration phase
      const p = (cycle - 0.42) / 0.26;
      const eased = p * p;
      rockY = def.position[1] + def.dropHeight * (1 - eased) + def.radius * 0.85 * eased;
      rockScale = 1;
      warnIntensity = 1;
    } else if (cycle < 0.84) {
      // Impact / settle bounce
      const p = (cycle - 0.68) / 0.16;
      const bounce = Math.sin(p * Math.PI) * 0.55;
      rockY = def.position[1] + def.radius * 0.85 + bounce;
      rockScale = 1;
      warnIntensity = 1 - p * 0.5;
      if (!impactSpawnedRef.current) {
        impactSpawnedRef.current = true;
        spawnParticles([def.position[0], def.position[1] + 0.3, def.position[2]], def.color, 10);
      }
    } else {
      // Fade/reset phase
      const p = (cycle - 0.84) / 0.16;
      rockY = def.position[1] + def.radius * 0.85;
      rockScale = Math.max(0.01, 1 - p);
      warnIntensity = 0;
    }

    if (rbRef.current) {
      rbRef.current.setNextKinematicTranslation({
        x: def.position[0],
        y: rockY,
        z: def.position[2],
      });
      _euler.set(nowSec * 1.4, nowSec * 1.9, 0);
      _quat.setFromEuler(_euler);
      rbRef.current.setNextKinematicRotation(_quat);
    }

    if (rockMeshRef.current) {
      rockMeshRef.current.scale.setScalar(rockScale);
    }
    if (ringRef.current) {
      const s = warnIntensity > 0 ? 0.72 + warnIntensity * 0.36 : 0.01;
      ringRef.current.scale.setScalar(s);
    }
    if (shadowRef.current) {
      const s = warnIntensity > 0 ? 0.4 + warnIntensity * 0.65 : 0.01;
      shadowRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {/* Target warning shadow & glowing ring on deck */}
      <mesh
        ref={shadowRef}
        position={[def.position[0], def.position[1] + 0.03, def.position[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[def.radius * 1.05, 20]} />
        <meshBasicMaterial color="#0F172A" transparent opacity={0.55} />
      </mesh>
      <mesh
        ref={ringRef}
        position={[def.position[0], def.position[1] + 0.05, def.position[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[def.radius * 0.9, def.radius * 1.25, 24]} />
        <meshBasicMaterial color={def.color} transparent opacity={0.9} />
      </mesh>

      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={[def.position[0], def.position[1] + def.dropHeight, def.position[2]]}
        colliders={false}
        onCollisionEnter={(payload) => {
          const t = rbRef.current?.translation() ?? {
            x: def.position[0],
            y: def.position[1],
            z: def.position[2],
          };
          applyKnockback(payload, t, 12.0, 5.5, true);
        }}
      >
        <BallCollider args={[def.radius * 0.9]} />
        <group ref={rockMeshRef}>
          <mesh castShadow>
            <dodecahedronGeometry args={[def.radius, 0]} />
            <meshStandardMaterial color="#57534E" roughness={0.85} />
          </mesh>
          <mesh scale={0.94}>
            <dodecahedronGeometry args={[def.radius, 0]} />
            <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.45} wireframe />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
};

/**
 * Lava Land Tilting Causeway bridge rotating slowly around Z.
 */
export const TiltingBridge: React.FC<{ def: TiltingBridgeDef; difficultyMultiplier?: number }> = ({
  def,
  difficultyMultiplier = 1,
}) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const tex = useMemo(
    () =>
      getBasaltTexture(
        Math.max(2, Math.round(def.size[0] / 3)),
        Math.max(2, Math.round(def.size[2] / 3))
      ),
    [def.size]
  );
  const phaseRef = useRef(0);

  useFrame((_, delta) => {
    const rb = rbRef.current;
    if (!rb) return;
    phaseRef.current += Math.min(delta, 0.05) * def.speed * difficultyMultiplier;
    const rollZ = Math.sin(phaseRef.current + (def.phase ?? 0)) * def.maxAngle;
    _euler.set(0, 0, rollZ);
    _quat.setFromEuler(_euler);
    rb.setNextKinematicRotation(_quat);
  });

  return (
    <RigidBody ref={rbRef} type="kinematicPosition" position={def.position} colliders={false} friction={0.95}>
      <CuboidCollider args={[def.size[0] / 2, def.size[1] / 2, def.size[2] / 2]} />
      <mesh receiveShadow castShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial map={tex} color="#FFFFFF" roughness={0.5} />
      </mesh>
      {/* Center spine guide */}
      <mesh position={[0, def.size[1] / 2 + 0.06, 0]}>
        <boxGeometry args={[0.9, 0.12, def.size[2] * 0.96]} />
        <meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, -def.size[1] / 2 + 0.1, 0]} material={sharedDarkTrimMaterial}>
        <boxGeometry args={[def.size[0] + 0.2, 0.22, def.size[2] + 0.2]} />
      </mesh>
    </RigidBody>
  );
};

/**
 * Lava Land Steam Vents: rhythmic volcanic vents with amber warning glow before bursting.
 */
export const SteamVent: React.FC<{ def: SteamVentDef }> = ({ def }) => {
  const jetRbRef = useRef<RapierRigidBody>(null);
  const jetMeshRef = useRef<THREE.Group>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const nowSec = state.clock.elapsedTime;
    const cycle = ((nowSec / def.cycleSec) + (def.phase ?? 0)) % 1;
    const isWarn = cycle >= 0.5 && cycle < 0.72;
    const isErupt = cycle >= 0.72 && cycle < 0.96;

    if (ringMatRef.current) {
      if (isErupt) {
        ringMatRef.current.color.copy(COLOR_VENT_ERUPT);
        ringMatRef.current.emissive.copy(COLOR_VENT_ERUPT);
        ringMatRef.current.emissiveIntensity = 0.95;
      } else if (isWarn) {
        ringMatRef.current.color.copy(COLOR_VENT_WARN);
        ringMatRef.current.emissive.copy(COLOR_VENT_WARN);
        ringMatRef.current.emissiveIntensity = 0.75;
      } else {
        ringMatRef.current.color.copy(COLOR_VENT_IDLE);
        ringMatRef.current.emissive.set('#000000');
        ringMatRef.current.emissiveIntensity = 0;
      }
    }

    if (jetMeshRef.current) {
      if (isErupt) {
        const pulse = 0.85 + Math.sin(nowSec * 28) * 0.15;
        jetMeshRef.current.scale.set(pulse, 1, pulse);
        jetMeshRef.current.visible = true;
      } else {
        jetMeshRef.current.visible = false;
      }
    }

    if (jetRbRef.current) {
      jetRbRef.current.setNextKinematicTranslation({
        x: def.position[0],
        y: isErupt ? def.position[1] + def.height / 2 : def.position[1] - 40,
        z: def.position[2],
      });
    }
  });

  const handleSteamHit = (payload: IntersectionEnterPayload) => {
    const rb = payload.other.rigidBody;
    if (!rb || rb.isFixed() || rb.isKinematic()) return;
    const userData = payload.other.rigidBodyObject?.userData as
      | { participantId?: string; isLocal?: boolean }
      | undefined;
    if (userData?.participantId && consumeTrapShield(userData.participantId)) {
      const pos = rb.translation();
      spawnParticles([pos.x, pos.y + 0.3, pos.z], '#FACC15', 12);
      if (userData.isLocal) soundEngine.playAbility('royalGuard');
      return;
    }

    const pos = rb.translation();
    _vec.set(pos.x - def.position[0], 0, pos.z - def.position[2]);
    if (_vec.lengthSq() < 0.001) _vec.set(0, 0, 1);
    else _vec.normalize();
    rb.setLinvel({ x: _vec.x * 7.5, y: 12.5, z: _vec.z * 7.5 }, true);
    spawnParticles([pos.x, pos.y + 0.4, pos.z], '#FDE047', 10);
    if (userData?.isLocal) soundEngine.playBounce();
  };

  return (
    <group>
      {/* Vent grate base */}
      <mesh position={def.position} receiveShadow>
        <cylinderGeometry args={[def.radius * 0.92, def.radius * 1.05, 0.22, 16]} />
        <meshStandardMaterial color="#1C1917" roughness={0.8} />
      </mesh>
      <mesh position={[def.position[0], def.position[1] + 0.13, def.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[def.radius * 0.55, def.radius * 0.95, 20]} />
        <meshStandardMaterial ref={ringMatRef} color="#57534E" roughness={0.35} />
      </mesh>

      {/* Steam burst visual + sensor volume */}
      <RigidBody
        ref={jetRbRef}
        type="kinematicPosition"
        sensor
        position={[def.position[0], def.position[1] - 40, def.position[2]]}
        colliders={false}
        onIntersectionEnter={handleSteamHit}
      >
        <CylinderCollider args={[def.height / 2, def.radius * 0.85]} sensor />
        <group ref={jetMeshRef} visible={false}>
          <mesh>
            <cylinderGeometry args={[def.radius * 0.72, def.radius * 0.48, def.height, 14]} />
            <meshBasicMaterial color="#FFFBEB" transparent opacity={0.55} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[def.radius * 0.45, def.radius * 0.3, def.height, 12]} />
            <meshBasicMaterial color={def.color} transparent opacity={0.72} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
};

/**
 * Snowball Alley (Ice Kingdom) & Rolling Fruit (Jungle Run) rolling hazards with lane tracks.
 */
export const RollingHazard: React.FC<{ def: RollingHazardDef; difficultyMultiplier?: number }> = ({
  def,
  difficultyMultiplier = 1,
}) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const meshGroupRef = useRef<THREE.Group>(null);
  const watermelonTex = useMemo(() => getHazardTexture('#16A34A', '#14532D'), []);

  const dx = def.endPos[0] - def.startPos[0];
  const dy = def.endPos[1] - def.startPos[1];
  const dz = def.endPos[2] - def.startPos[2];
  const dist = Math.hypot(dx, dy, dz) || 1;
  const yaw = Math.atan2(dx, dz);

  useFrame((state) => {
    const nowSec = state.clock.elapsedTime * difficultyMultiplier;
    const progress = ((nowSec * (def.speed / dist)) + (def.phase ?? 0)) % 1;
    const x = def.startPos[0] + dx * progress;
    const y = def.startPos[1] + dy * progress;
    const z = def.startPos[2] + dz * progress;

    let scale = 1;
    if (progress < 0.08) scale = Math.max(0.05, progress / 0.08);
    else if (progress > 0.92) scale = Math.max(0.05, (1 - progress) / 0.08);

    if (rbRef.current) {
      rbRef.current.setNextKinematicTranslation({ x, y, z });
      const rollAngle = (progress * dist) / Math.max(0.4, def.radius);
      _euler.set(-rollAngle, yaw, 0);
      _quat.setFromEuler(_euler);
      rbRef.current.setNextKinematicRotation(_quat);
    }
    if (meshGroupRef.current) {
      meshGroupRef.current.scale.setScalar(scale);
    }
  });

  const laneMidX = (def.startPos[0] + def.endPos[0]) / 2;
  const laneMidZ = (def.startPos[2] + def.endPos[2]) / 2;
  const laneY = def.startPos[1] - def.radius + 0.04;

  return (
    <group>
      {/* Marked lane carpet guide on floor */}
      <mesh position={[laneMidX, laneY, laneMidZ]} rotation={[-Math.PI / 2, 0, -yaw]}>
        <planeGeometry args={[def.radius * 2.1, dist]} />
        <meshBasicMaterial
          color={def.kind === 'snowball' ? '#38BDF8' : '#F97316'}
          transparent
          opacity={0.22}
        />
      </mesh>

      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={def.startPos}
        colliders={false}
        onCollisionEnter={(payload) => {
          const t = rbRef.current?.translation() ?? {
            x: def.startPos[0],
            y: def.startPos[1],
            z: def.startPos[2],
          };
          applyKnockback(payload, t, 12.5, 5.8, true);
        }}
      >
        <BallCollider args={[def.radius]} />
        <group ref={meshGroupRef}>
          {def.kind === 'snowball' ? (
            <>
              <mesh castShadow>
                <icosahedronGeometry args={[def.radius, 1]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
              </mesh>
              <mesh scale={1.03}>
                <icosahedronGeometry args={[def.radius, 1]} />
                <meshStandardMaterial color="#BAE6FD" wireframe transparent opacity={0.35} />
              </mesh>
            </>
          ) : def.kind === 'watermelon' ? (
            <mesh castShadow>
              <sphereGeometry args={[def.radius, 16, 14]} />
              <meshStandardMaterial map={watermelonTex} roughness={0.35} />
            </mesh>
          ) : def.kind === 'orange' ? (
            <>
              <mesh castShadow>
                <sphereGeometry args={[def.radius, 16, 14]} />
                <meshStandardMaterial color="#F97316" roughness={0.45} />
              </mesh>
              <mesh position={[0, def.radius * 0.95, 0]}>
                <cylinderGeometry args={[0.14, 0.22, 0.35, 8]} />
                <meshStandardMaterial color="#16A34A" />
              </mesh>
            </>
          ) : (
            <mesh castShadow>
              <dodecahedronGeometry args={[def.radius, 1]} />
              <meshStandardMaterial color="#DB2777" roughness={0.38} />
            </mesh>
          )}
        </group>
      </RigidBody>
    </group>
  );
};

/**
 * Cyber City Laser Gate Hall: strict 3-state color clarity (Blue=Safe, Amber=Changing, Pink=Active).
 */
export const LaserGate: React.FC<{ def: LaserGateDef }> = ({ def }) => {
  const beamRbRef = useRef<RapierRigidBody>(null);
  const beamGroupRef = useRef<THREE.Group>(null);
  const indicatorMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    const cycle = ((state.clock.elapsedTime / def.cycleSec) + (def.phase ?? 0)) % 1;
    const isSafe = cycle < 0.48;
    const isChanging = cycle >= 0.48 && cycle < 0.66;
    const isActive = cycle >= 0.66 && cycle < 0.96;

    if (indicatorMatRef.current) {
      const targetColor = isActive
        ? COLOR_LASER_ACTIVE
        : isChanging || !isSafe
        ? COLOR_LASER_WARN
        : COLOR_LASER_SAFE;
      indicatorMatRef.current.color.copy(targetColor);
      indicatorMatRef.current.emissive.copy(targetColor);
      indicatorMatRef.current.emissiveIntensity = isActive ? 1.0 : isChanging ? 0.85 : 0.65;
    }

    if (beamGroupRef.current) {
      beamGroupRef.current.visible = isActive;
    }

    if (beamRbRef.current) {
      beamRbRef.current.setNextKinematicTranslation({
        x: def.position[0],
        y: isActive ? def.position[1] + 1.35 : def.position[1] - 50,
        z: def.position[2],
      });
    }
  });

  const halfW = def.width / 2;

  return (
    <group>
      {/* Left & Right Frame Pillars */}
      <mesh position={[def.position[0] - halfW, def.position[1] + def.height / 2, def.position[2]]} castShadow>
        <boxGeometry args={[0.7, def.height, 0.7]} />
        <meshStandardMaterial color="#1E1B4B" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[def.position[0] + halfW, def.position[1] + def.height / 2, def.position[2]]} castShadow>
        <boxGeometry args={[0.7, def.height, 0.7]} />
        <meshStandardMaterial color="#1E1B4B" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Shared status LED strips (Top Header + Floor Warning Line) */}
      <mesh position={[def.position[0], def.position[1] + def.height - 0.25, def.position[2]]}>
        <boxGeometry args={[def.width, 0.42, 0.45]} />
        <meshStandardMaterial ref={indicatorMatRef} color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.75} />
      </mesh>
      <mesh position={[def.position[0], def.position[1] + 0.04, def.position[2]]}>
        <boxGeometry args={[def.width - 0.6, 0.06, 0.45]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#38BDF8"
          emissiveIntensity={0.35}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Active Pink Laser Beam Pair */}
      <RigidBody
        ref={beamRbRef}
        type="kinematicPosition"
        position={[def.position[0], def.position[1] - 50, def.position[2]]}
        colliders={false}
        onCollisionEnter={(payload) => {
          const t = beamRbRef.current?.translation() ?? {
            x: def.position[0],
            y: def.position[1] + 1.35,
            z: def.position[2],
          };
          applyKnockback(payload, t, 12.0, 5.2, true);
        }}
      >
        <CuboidCollider args={[def.width / 2 - 0.35, 0.85, 0.22]} />
        <group ref={beamGroupRef} visible={false}>
          <mesh position={[0, -0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, def.width - 0.6, 10]} />
            <meshStandardMaterial color="#EC4899" emissive="#EC4899" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, def.width - 0.6, 10]} />
            <meshStandardMaterial color="#EC4899" emissive="#EC4899" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
};

/**
 * Jungle Run Swaying Vine Bridge with side handrail ropes.
 */
export const SwayingBridge: React.FC<{ def: SwayingBridgeDef }> = ({ def }) => {
  const rbRef = useRef<RapierRigidBody>(null);
  const plankTex = useMemo(() => getMossStoneTexture(2, 3), []);

  useFrame((state) => {
    const rb = rbRef.current;
    if (!rb) return;
    const t = state.clock.elapsedTime * def.speed + (def.phase ?? 0);
    const sway = Math.cos(t * 0.85) * def.swayX;
    const roll = Math.sin(t) * def.maxRoll;
    rb.setNextKinematicTranslation({
      x: def.position[0] + sway,
      y: def.position[1],
      z: def.position[2],
    });
    _euler.set(0, 0, roll);
    _quat.setFromEuler(_euler);
    rb.setNextKinematicRotation(_quat);
  });

  const halfW = def.size[0] / 2;
  const halfD = def.size[2] / 2;

  return (
    <RigidBody ref={rbRef} type="kinematicPosition" position={def.position} colliders={false} friction={0.95}>
      <CuboidCollider args={[halfW, def.size[1] / 2, halfD]} />
      <mesh receiveShadow castShadow>
        <boxGeometry args={def.size} />
        <meshStandardMaterial map={plankTex} color={def.color} roughness={0.78} />
      </mesh>
      {def.hasSideRopes && (
        <>
          {[-halfW + 0.15, halfW - 0.15].map((rx, idx) => (
            <group key={idx}>
              <mesh position={[rx, def.size[1] / 2 + 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, def.size[2], 8]} />
                <meshStandardMaterial color="#D97706" roughness={0.85} />
              </mesh>
              <mesh position={[rx, def.size[1] / 2 + 0.45, -halfD + 0.35]}>
                <cylinderGeometry args={[0.1, 0.12, 1.0, 8]} />
                <meshStandardMaterial color="#78350F" roughness={0.85} />
              </mesh>
              <mesh position={[rx, def.size[1] / 2 + 0.45, halfD - 0.35]}>
                <cylinderGeometry args={[0.1, 0.12, 1.0, 8]} />
                <meshStandardMaterial color="#78350F" roughness={0.85} />
              </mesh>
            </group>
          ))}
        </>
      )}
    </RigidBody>
  );
};

/**
 * Ice Kingdom Frozen Tunnel Arch + Candy World Candy-Cane Slide Rails.
 */
export const TunnelArch: React.FC<{ def: TunnelArchDef }> = ({ def }) => {
  const candyTex = useMemo(() => getHazardTexture('#EF4444', '#FFFFFF'), []);
  const halfW = def.width / 2;

  if (def.theme === 'candy-rails') {
    return (
      <RigidBody
        type="fixed"
        position={def.position}
        rotation={[def.rotationX ?? 0, 0, 0]}
        colliders={false}
      >
        <CuboidCollider position={[-halfW + 0.25, 0.5, 0]} args={[0.3, 0.6, def.length / 2]} />
        <CuboidCollider position={[halfW - 0.25, 0.5, 0]} args={[0.3, 0.6, def.length / 2]} />
        <mesh position={[-halfW + 0.25, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, def.length, 14]} />
          <meshStandardMaterial map={candyTex} color="#FFFFFF" roughness={0.28} />
        </mesh>
        <mesh position={[halfW - 0.25, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, def.length, 14]} />
          <meshStandardMaterial map={candyTex} color="#FFFFFF" roughness={0.28} />
        </mesh>
      </RigidBody>
    );
  }

  // Frozen Tunnel: translucent curved ice ribs + edge guardrails + bright exit ring
  const ribPositions = [-def.length * 0.36, -def.length * 0.12, def.length * 0.12, def.length * 0.36];

  return (
    <group position={def.position}>
      {/* Side guard rails so players stay inside the tunnel */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-halfW + 0.25, 0.7, 0]} args={[0.35, 0.9, def.length / 2]} />
        <CuboidCollider position={[halfW - 0.25, 0.7, 0]} args={[0.35, 0.9, def.length / 2]} />
      </RigidBody>

      {ribPositions.map((rz, idx) => (
        <mesh key={idx} position={[0, 0.3, rz]}>
          <torusGeometry args={[halfW - 0.25, 0.42, 8, 22, Math.PI]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#38BDF8"
            emissiveIntensity={0.3}
            transparent
            opacity={0.78}
            roughness={0.18}
          />
        </mesh>
      ))}

      {/* Bright Exit Light Ring at far tunnel mouth */}
      <mesh position={[0, 1.4, -def.length / 2 + 0.3]}>
        <torusGeometry args={[halfW - 0.3, 0.48, 10, 24, Math.PI]} />
        <meshStandardMaterial
          color="#FEF08A"
          emissive="#FACC15"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

/**
 * Clean non-colliding painted floor chevron arrows guiding sightlines along the course.
 */
export const FloorArrow: React.FC<{ def: FloorArrowDef }> = ({ def }) => {
  const s = def.scale ?? 1;
  return (
    <group
      position={def.position}
      rotation={[def.rotationX ?? 0, def.rotationY ?? 0, 0]}
      scale={[s, 1, s]}
    >
      <mesh position={[-0.65, 0, 0.35]} rotation={[0, -0.55, 0]}>
        <boxGeometry args={[1.45, 0.05, 0.42]} />
        <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0.65, 0, 0.35]} rotation={[0, 0.55, 0]}>
        <boxGeometry args={[1.45, 0.05, 0.42]} />
        <meshStandardMaterial color={def.color} emissive={def.color} emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
};
