import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Detailed, Text } from '@react-three/drei';
import * as THREE from 'three';
import { COURSE_DATA } from './levelDefinitions';
import { getMapById } from '../game-state/gameData';
import type { MapId } from '../game-state/types';
import {
  BumperObstacle,
  FallingRock,
  FallingTile,
  FloorArrow,
  JumpPad,
  LaserGate,
  MovingPlatform,
  MovingWall,
  RollingHazard,
  RotatingBridge,
  RotatingHammer,
  RotatingPlatform,
  SpeedBooster,
  SpinningRoller,
  StaticPlatform,
  SteamVent,
  SwayingBridge,
  SwingingObstacle,
  TiltingBridge,
  TunnelArch,
  WindZone,
} from '../obstacles/Obstacles';

interface MapBuilderProps {
  mapId: MapId;
  activeCheckpoint: number;
  difficultyMultiplier?: number;
  forceCollapseRing?: number;
  onReachCheckpoint: (index: number) => void;
  onReachFinish: () => void;
}

const _dummy = new THREE.Object3D();

/**
 * InstancedMesh clouds — renders 24 puffy cloud clusters in just 2 draw calls!
 */
const InstancedClouds: React.FC<{ tint: string }> = ({ tint }) => {
  const mainRef = useRef<THREE.InstancedMesh>(null);
  const puffRef = useRef<THREE.InstancedMesh>(null);

  const cloudData = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        return {
          x: side * (22 + (i % 4) * 9),
          y: 4 + (i % 5) * 4.2,
          z: 14 - i * 8,
          scale: 1.2 + (i % 3) * 0.55,
          speed: 0.18 + (i % 4) * 0.05,
          phase: i * 1.15,
        };
      }),
    []
  );

  useFrame((state) => {
    const main = mainRef.current;
    const puff = puffRef.current;
    if (!main || !puff) return;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < cloudData.length; i++) {
      const c = cloudData[i];
      const dx = Math.sin(t * c.speed + c.phase) * 3.0;
      const dy = Math.cos(t * c.speed * 0.7 + c.phase) * 0.55;

      _dummy.position.set(c.x + dx, c.y + dy, c.z);
      _dummy.scale.set(c.scale * 2.1, c.scale * 1.4, c.scale * 1.5);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      main.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(c.x + dx + c.scale * 1.3, c.y + dy - 0.3, c.z + 0.3);
      _dummy.scale.set(c.scale * 1.4, c.scale * 1.1, c.scale * 1.1);
      _dummy.updateMatrix();
      puff.setMatrixAt(i, _dummy.matrix);
    }
    main.instanceMatrix.needsUpdate = true;
    puff.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={mainRef} args={[undefined, undefined, cloudData.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={tint} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={puffRef} args={[undefined, undefined, cloudData.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial color={tint} roughness={0.88} />
      </instancedMesh>
    </group>
  );
};

/**
 * Instanced floating lava embers rising from the caldera in Lava Land.
 */
const InstancedLavaEmbers: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 48;

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 19) % 54) - 27,
        z: 10 - ((i * 13) % 165),
        speed: 2.2 + (i % 5) * 0.65,
        phase: (i * 0.73) % 10,
        size: 0.16 + (i % 3) * 0.08,
      })),
    []
  );

  useFrame((state) => {
    const inst = ref.current;
    if (!inst) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const cycle = ((t * s.speed + s.phase) % 24) - 10;
      const sway = Math.sin(t * 2 + s.phase) * 0.8;
      _dummy.position.set(s.x + sway, cycle, s.z);
      _dummy.scale.setScalar(s.size);
      _dummy.rotation.set(t * 2, t * 3, 0);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#FACC15" />
    </instancedMesh>
  );
};

/**
 * Distant volcano caldera silhouettes framing Lava Land.
 */
const VolcanoBackdropCones: React.FC = () => {
  const cones = useMemo(
    () => [
      { pos: [-48, -8, -45] as [number, number, number], r: 22, h: 36 },
      { pos: [52, -8, -75] as [number, number, number], r: 25, h: 42 },
      { pos: [-54, -8, -125] as [number, number, number], r: 26, h: 44 },
      { pos: [48, -8, -155] as [number, number, number], r: 22, h: 38 },
    ],
    []
  );
  return (
    <group>
      {cones.map((c, idx) => (
        <group key={idx} position={c.pos}>
          <mesh>
            <coneGeometry args={[c.r, c.h, 8]} />
            <meshStandardMaterial color="#1C1917" roughness={0.92} />
          </mesh>
          <mesh position={[0, c.h * 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[c.r * 0.16, 10]} />
            <meshBasicMaterial color="#F97316" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Instanced glowing neon pylons flanking Cyber City.
 */
const InstancedNeonPylons: React.FC<{ accentColor: string }> = ({ accentColor }) => {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const count = 20;

  useEffect(() => {
    const body = bodyRef.current;
    const cap = capRef.current;
    if (!body || !cap) return;

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (22 + (i % 3) * 6);
      const z = 8 - i * 8.5;
      const y = -4 + (i % 4) * 1.4;

      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(2.2, 14, 2.2);
      _dummy.updateMatrix();
      body.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, y + 7.3, z);
      _dummy.scale.set(2.4, 0.55, 2.4);
      _dummy.updateMatrix();
      cap.setMatrixAt(i, _dummy.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
    cap.instanceMatrix.needsUpdate = true;
    body.computeBoundingSphere();
    cap.computeBoundingSphere();
  }, []);

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1E1B4B" roughness={0.35} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.85} />
      </instancedMesh>
    </group>
  );
};

/**
 * Floating Island with Level-of-Detail (Detailed near camera, low-poly silhouette far away).
 */
const LodFloatingIsland: React.FC<{
  position: [number, number, number];
  scale: number;
  topColor: string;
  rockColor: string;
  accentColor: string;
  phase: number;
  hasWindmill?: boolean;
}> = ({ position, scale, topColor, rockColor, accentColor, phase, hasWindmill }) => {
  const groupRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8 + phase) * 0.55;
    }
    if (bladesRef.current) {
      bladesRef.current.rotation.z += dt * 1.4;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <Detailed distances={[0, 75]}>
        <group>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[3.4, 3.1, 0.9, 12]} />
            <meshStandardMaterial color={topColor} roughness={0.55} />
          </mesh>
          <mesh position={[0, -1.5, 0]}>
            <coneGeometry args={[3.1, 3.0, 9]} />
            <meshStandardMaterial color={rockColor} roughness={0.8} />
          </mesh>

          {hasWindmill ? (
            <group position={[0, 1.0, 0]}>
              <mesh position={[0, 1.4, 0]}>
                <cylinderGeometry args={[0.5, 0.85, 2.8, 10]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
              </mesh>
              <mesh position={[0, 3.0, 0]}>
                <coneGeometry args={[0.7, 1.0, 10]} />
                <meshStandardMaterial color={accentColor} roughness={0.4} />
              </mesh>
              <group ref={bladesRef} position={[0, 2.3, 0.65]}>
                {[0, 1, 2, 3].map((i) => (
                  <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
                    <boxGeometry args={[0.24, 2.6, 0.08]} />
                    <meshStandardMaterial color="#FACC15" roughness={0.35} />
                  </mesh>
                ))}
              </group>
            </group>
          ) : (
            <group>
              <mesh position={[-1.1, 1.4, 0.5]}>
                <cylinderGeometry args={[0.2, 0.28, 1.3, 6]} />
                <meshStandardMaterial color="#92400E" roughness={0.85} />
              </mesh>
              <mesh position={[-1.1, 2.45, 0.5]}>
                <sphereGeometry args={[0.95, 8, 8]} />
                <meshStandardMaterial color={accentColor} roughness={0.55} />
              </mesh>
              <mesh position={[1.2, 1.15, -0.6]}>
                <cylinderGeometry args={[0.16, 0.22, 0.65, 6]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.5} />
              </mesh>
              <mesh position={[1.2, 1.55, -0.6]}>
                <sphereGeometry args={[0.52, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#FB7185" roughness={0.45} />
              </mesh>
            </group>
          )}
        </group>

        <group>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[3.4, 3.1, 0.9, 6]} />
            <meshStandardMaterial color={topColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -1.5, 0]}>
            <coneGeometry args={[3.1, 3.0, 6]} />
            <meshStandardMaterial color={rockColor} roughness={0.85} />
          </mesh>
        </group>
      </Detailed>
    </group>
  );
};

const HotAirBalloon: React.FC<{
  position: [number, number, number];
  colorA: string;
  colorB: string;
  phase: number;
}> = ({ position, colorA, colorB, phase }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t * 0.9) * 1.4;
    ref.current.rotation.y = Math.sin(t * 0.4) * 0.25;
  });

  return (
    <group ref={ref} position={position} scale={1.35}>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[1.65, 12, 10]} />
        <meshStandardMaterial color={colorA} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.6, 0]} scale={[1.03, 0.45, 1.03]}>
        <sphereGeometry args={[1.65, 12, 8]} />
        <meshStandardMaterial color={colorB} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[0.75, 0.65, 0.75]} />
        <meshStandardMaterial color="#B45309" roughness={0.75} />
      </mesh>
    </group>
  );
};

const AnimatedFloorPlane: React.FC<{ mapId: MapId }> = ({ mapId }) => {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    if (mapId === 'lava-land' && matRef.current) {
      matRef.current.emissiveIntensity = 0.5 + Math.sin(state.clock.elapsedTime * 2.4) * 0.2;
    }
  });

  return (
    <group>
      <mesh position={[0, -28, -60]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[480, 480]} />
        <meshStandardMaterial
          ref={matRef}
          color={
            mapId === 'lava-land'
              ? '#EA580C'
              : mapId === 'cyber-city'
              ? '#1E1B4B'
              : mapId === 'ice-kingdom'
              ? '#E0F2FE'
              : mapId === 'jungle-run'
              ? '#065F46'
              : mapId === 'candy-world'
              ? '#FBCFE8'
              : '#0EA5E9'
          }
          emissive={
            mapId === 'lava-land'
              ? '#DC2626'
              : mapId === 'cyber-city'
              ? '#0F172A'
              : '#000000'
          }
          emissiveIntensity={mapId === 'lava-land' ? 0.55 : mapId === 'cyber-city' ? 0.35 : 0}
          roughness={mapId === 'ice-kingdom' ? 0.22 : 0.35}
        />
      </mesh>

      {/* Candy World glistening chocolate stream running below Chocolate River Hops */}
      {mapId === 'candy-world' && (
        <group>
          <mesh position={[0, -2.5, -112.5]}>
            <boxGeometry args={[48, 0.45, 29]} />
            <meshStandardMaterial color="#451A03" roughness={0.18} metalness={0.12} />
          </mesh>
          <mesh position={[0, -2.22, -112.5]}>
            <boxGeometry args={[48, 0.08, 22]} />
            <meshStandardMaterial color="#78350F" roughness={0.15} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const NeonCyberRings: React.FC = () => {
  const ringsRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ringsRef.current) return;
    ringsRef.current.children.forEach((child, idx) => {
      child.rotation.z = state.clock.elapsedTime * (idx % 2 === 0 ? 0.45 : -0.45);
    });
  });

  return (
    <group ref={ringsRef}>
      {[
        { z: -22, y: 4, color: '#22D3EE' },
        { z: -60, y: 6, color: '#EC4899' },
        { z: -102, y: 6, color: '#A855F7' },
        { z: -140, y: 7, color: '#FACC15' },
      ].map((r, idx) => (
        <mesh key={idx} position={[0, r.y, r.z]}>
          <torusGeometry args={[13.5, 0.24, 8, 28]} />
          <meshStandardMaterial color={r.color} emissive={r.color} emissiveIntensity={0.85} />
        </mesh>
      ))}
    </group>
  );
};

const CandyLollipopBackdrop: React.FC = () => {
  const pops = useMemo(
    () => [
      { pos: [-19, 1.5, -16] as [number, number, number], col: '#EC4899' },
      { pos: [19, 1.8, -32] as [number, number, number], col: '#38BDF8' },
      { pos: [-20, 0.2, -74] as [number, number, number], col: '#FACC15' },
      { pos: [20, 1.2, -112] as [number, number, number], col: '#A855F7' },
    ],
    []
  );

  return (
    <group>
      {pops.map((p, idx) => (
        <group key={idx} position={p.pos}>
          <mesh position={[0, 3.2, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 7.0, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>
          <mesh position={[0, 7.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.1, 2.1, 0.75, 20]} />
            <meshStandardMaterial color={p.col} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const SkyBackdrop: React.FC<{ mapId: MapId }> = ({ mapId }) => {
  const meta = getMapById(mapId);

  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(meta.skyTop) },
        bottomColor: { value: new THREE.Color(meta.skyBottom) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y * 0.5 + 0.5;
          gl_FragColor = vec4(mix(bottomColor, topColor, smoothstep(0.22, 0.88, h)), 1.0);
        }
      `,
    });
  }, [meta.skyTop, meta.skyBottom]);

  useEffect(() => {
    return () => {
      skyMat.dispose();
    };
  }, [skyMat]);

  const islands = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        return {
          pos: [
            side * (24 + (i % 3) * 7),
            -3 + (i % 3) * 3.5,
            2 - i * 15,
          ] as [number, number, number],
          scale: 1.1 + (i % 2) * 0.45,
          phase: i * 0.85,
          hasWindmill: mapId === 'sky-rush' && i % 2 === 0,
        };
      }),
    [mapId]
  );

  const balloons = useMemo(
    () => [
      { pos: [-26, 12, -25] as [number, number, number], a: '#EC4899', b: '#FACC15', phase: 0 },
      { pos: [28, 14, -55] as [number, number, number], a: '#38BDF8', b: '#FFFFFF', phase: 1.7 },
      { pos: [-27, 15, -95] as [number, number, number], a: '#A855F7', b: '#34D399', phase: 3.1 },
      { pos: [25, 13, -125] as [number, number, number], a: '#F97316', b: '#FDE047', phase: 4.5 },
    ],
    []
  );

  const topColor =
    mapId === 'lava-land'
      ? '#7C2D12'
      : mapId === 'cyber-city'
      ? '#312E81'
      : mapId === 'candy-world'
      ? '#F472B6'
      : mapId === 'ice-kingdom'
      ? '#E0F2FE'
      : mapId === 'jungle-run'
      ? '#16A34A'
      : '#4ADE80';

  const rockColor =
    mapId === 'lava-land'
      ? '#292524'
      : mapId === 'cyber-city'
      ? '#1E1B4B'
      : mapId === 'ice-kingdom'
      ? '#38BDF8'
      : mapId === 'candy-world'
      ? '#DB2777'
      : '#A16207';

  return (
    <group>
      <mesh material={skyMat}>
        <sphereGeometry args={[340, 20, 14]} />
      </mesh>

      <AnimatedFloorPlane mapId={mapId} />

      <InstancedClouds
        tint={
          mapId === 'lava-land'
            ? '#FDBA74'
            : mapId === 'cyber-city'
            ? '#C4B5FD'
            : mapId === 'candy-world'
            ? '#FCE7F3'
            : '#FFFFFF'
        }
      />

      {mapId === 'lava-land' && (
        <>
          <InstancedLavaEmbers />
          <VolcanoBackdropCones />
        </>
      )}

      {mapId === 'cyber-city' && (
        <>
          <InstancedNeonPylons accentColor={meta.accentColor} />
          <NeonCyberRings />
        </>
      )}

      {mapId === 'candy-world' && <CandyLollipopBackdrop />}

      {mapId !== 'cyber-city' &&
        islands.map((isl, idx) => (
          <LodFloatingIsland
            key={`isl-${idx}`}
            position={isl.pos}
            scale={isl.scale}
            topColor={topColor}
            rockColor={rockColor}
            accentColor={meta.accentColor}
            phase={isl.phase}
            hasWindmill={isl.hasWindmill}
          />
        ))}

      {(mapId === 'sky-rush' || mapId === 'candy-world') &&
        balloons.map((b, idx) => (
          <HotAirBalloon
            key={`bal-${idx}`}
            position={b.pos}
            colorA={b.a}
            colorB={b.b}
            phase={b.phase}
          />
        ))}
    </group>
  );
};

const CrownEmblem: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += Math.min(delta, 0.05) * 1.6;
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2.5) * 0.3;
  });

  return (
    <mesh ref={ref} position={position} rotation={[0, Math.PI / 4, 0]}>
      <octahedronGeometry args={[0.95, 0]} />
      <meshStandardMaterial
        color="#FDE047"
        emissive="#FACC15"
        emissiveIntensity={0.75}
        metalness={0.7}
        roughness={0.18}
      />
    </mesh>
  );
};

export const MapBuilder: React.FC<MapBuilderProps> = ({
  mapId,
  activeCheckpoint,
  difficultyMultiplier = 1,
  forceCollapseRing = 0,
  onReachCheckpoint,
  onReachFinish,
}) => {
  const course = COURSE_DATA[mapId];
  const meta = getMapById(mapId);
  const startPlat = course.platforms[0];
  const startBaseY = startPlat ? startPlat.position[1] + startPlat.size[1] / 2 : 0.8;
  const finishPlat = course.platforms.find((p) => p.finishZone);
  const finishBaseY = finishPlat
    ? finishPlat.position[1] + finishPlat.size[1] / 2
    : (course.finishY ?? 0) + 0.8;

  return (
    <group>
      <SkyBackdrop mapId={mapId} />

      {/* Start Gate Banner */}
      {!course.isSurvivalArena && (
        <group position={[0, startBaseY, 8]}>
          <mesh position={[-8.5, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.45, 5.5, 10]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
          <mesh position={[8.5, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.45, 5.5, 10]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
          <mesh position={[0, 5.1, 0]} castShadow>
            <boxGeometry args={[17.8, 1.15, 0.75]} />
            <meshStandardMaterial color={meta.accentColor} roughness={0.3} />
          </mesh>
          <React.Suspense fallback={null}>
            <Text position={[0, 5.1, 0.42]} fontSize={0.62} color="#FFFFFF" outlineWidth={0.04} outlineColor="#0F172A">
              {meta.name.toUpperCase()}
            </Text>
          </React.Suspense>
        </group>
      )}

      {/* Static & Safe Zone Platforms */}
      {course.platforms.map((p) => (
        <StaticPlatform key={p.id} def={p} />
      ))}

      {/* Moving Shuttle & Pulse Platforms */}
      {course.movingPlatforms.map((mp) => (
        <MovingPlatform key={mp.id} def={mp} difficultyMultiplier={difficultyMultiplier} />
      ))}

      {/* Rotating Turntables & Lollipop Spinners */}
      {course.rotatingPlatforms.map((rp) => (
        <RotatingPlatform key={rp.id} def={rp} difficultyMultiplier={difficultyMultiplier} />
      ))}

      {/* Rotating Bridges */}
      {course.rotatingBridges.map((rb) => (
        <RotatingBridge key={rb.id} def={rb} />
      ))}

      {/* Rotating Hammers / Sky Rush Sweepers */}
      {course.rotatingHammers.map((rh) => (
        <RotatingHammer key={rh.id} def={rh} />
      ))}

      {/* Jump Boost Pads / Giant Leaf Steps / Marshmallow Bounce */}
      {course.jumpPads.map((jp) => (
        <JumpPad key={jp.id} def={jp} />
      ))}

      {/* Swinging Pendulums / Jungle Swinging Logs */}
      {course.swingingObstacles.map((sw) => (
        <SwingingObstacle key={sw.id} def={sw} />
      ))}

      {/* Spinning Rollers */}
      {course.spinningRollers.map((sr) => (
        <SpinningRoller key={sr.id} def={sr} />
      ))}

      {/* Moving Pusher Walls & Frozen Tunnel Gates */}
      {course.movingWalls.map((mw) => (
        <MovingWall key={mw.id} def={mw} difficultyMultiplier={difficultyMultiplier} />
      ))}

      {/* Falling / Cracked Ice Floor Tiles */}
      {course.fallingTiles.map((ft) => (
        <FallingTile
          key={ft.id}
          def={ft}
          difficultyMultiplier={difficultyMultiplier}
          forceCollapseRing={forceCollapseRing}
        />
      ))}

      {/* Spring / Snow Bumpers */}
      {course.bumpers.map((bmp) => (
        <BumperObstacle key={bmp.id} def={bmp} />
      ))}

      {/* Sky Rush Wind Boost Lanes */}
      {course.windZones.map((wz) => (
        <WindZone key={wz.id} def={wz} />
      ))}

      {/* Cyber City Speed Boosters */}
      {course.speedBoosters.map((sb) => (
        <SpeedBooster key={sb.id} def={sb} />
      ))}

      {/* Lava Land Falling Rocks */}
      {course.fallingRocks.map((fr) => (
        <FallingRock key={fr.id} def={fr} />
      ))}

      {/* Lava Land Tilting Causeways */}
      {course.tiltingBridges.map((tb) => (
        <TiltingBridge key={tb.id} def={tb} difficultyMultiplier={difficultyMultiplier} />
      ))}

      {/* Lava Land Steam Vents */}
      {course.steamVents.map((sv) => (
        <SteamVent key={sv.id} def={sv} />
      ))}

      {/* Ice Kingdom Snowball Alley & Jungle Run Rolling Fruit */}
      {course.rollingHazards.map((rh) => (
        <RollingHazard key={rh.id} def={rh} difficultyMultiplier={difficultyMultiplier} />
      ))}

      {/* Cyber City Laser Gate Hall */}
      {course.laserGates.map((lg) => (
        <LaserGate key={lg.id} def={lg} />
      ))}

      {/* Jungle Run Swaying Vine Bridges */}
      {course.swayingBridges.map((sb) => (
        <SwayingBridge key={sb.id} def={sb} />
      ))}

      {/* Frozen Tunnel Arches & Candy-Cane Slide Rails */}
      {course.tunnelArches.map((ta) => (
        <TunnelArch key={ta.id} def={ta} />
      ))}

      {/* Non-colliding Directional Floor Chevron Guides */}
      {course.floorArrows.map((fa) => (
        <FloorArrow key={fa.id} def={fa} />
      ))}

      {/* Checkpoints */}
      {course.checkpoints.map((cp) => {
        const reached = activeCheckpoint >= cp.index;
        return (
          <group key={cp.id} position={cp.position}>
            <RigidBody
              type="fixed"
              sensor
              colliders={false}
              onIntersectionEnter={(payload) => {
                if ((payload.other.rigidBodyObject?.userData as { isLocal?: boolean })?.isLocal) {
                  onReachCheckpoint(cp.index);
                }
              }}
            >
              <CuboidCollider args={[cp.width / 2, 2.5, 1.3]} sensor />
            </RigidBody>
            <mesh position={[-cp.width / 2 + 0.4, 1.6, 0]}>
              <cylinderGeometry args={[0.18, 0.22, 3.2, 8]} />
              <meshStandardMaterial color={reached ? '#22C55E' : '#94A3B8'} />
            </mesh>
            <mesh position={[cp.width / 2 - 0.4, 1.6, 0]}>
              <cylinderGeometry args={[0.18, 0.22, 3.2, 8]} />
              <meshStandardMaterial color={reached ? '#22C55E' : '#94A3B8'} />
            </mesh>
            <mesh position={[0, 3.1, 0]}>
              <boxGeometry args={[cp.width - 0.8, 0.35, 0.35]} />
              <meshStandardMaterial
                color={reached ? '#4ADE80' : '#CBD5E1'}
                emissive={reached ? '#22C55E' : '#000000'}
                emissiveIntensity={reached ? 0.85 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Qualifying Finish Zone & Arch */}
      {course.finishZ !== null && (
        <group position={[0, finishBaseY, course.finishZ]}>
          <RigidBody
            type="fixed"
            sensor
            colliders={false}
            onIntersectionEnter={(payload) => {
              if ((payload.other.rigidBodyObject?.userData as { isLocal?: boolean })?.isLocal) {
                onReachFinish();
              }
            }}
          >
            <CuboidCollider args={[10, 3.8, 2.8]} sensor />
          </RigidBody>

          <mesh position={[-9, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.55, 6.8, 10]} />
            <meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[9, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.55, 6.8, 10]} />
            <meshStandardMaterial color="#FACC15" metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[0, 6.4, 0]} castShadow>
            <boxGeometry args={[19, 1.4, 1.0]} />
            <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.35} />
          </mesh>
          <React.Suspense fallback={null}>
            <Text position={[0, 6.4, 0.55]} fontSize={0.75} color="#FFFFFF" outlineWidth={0.05} outlineColor="#78350F">
              QUALIFY ZONE!
            </Text>
          </React.Suspense>
          <CrownEmblem position={[0, 8.2, 0]} />
        </group>
      )}
    </group>
  );
};
