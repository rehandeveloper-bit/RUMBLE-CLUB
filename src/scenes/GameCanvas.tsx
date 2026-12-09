import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import type {
  CharacterAnimState,
  GameSettings,
  InputState,
  MapId,
  MultiplayerPlayerInfo,
  ParticipantState,
  QualityLevel,
} from '../game-state/types';
import { getMapById } from '../game-state/gameData';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { MapBuilder } from './MapBuilder';
import { ParticleEffects } from './ParticleEffects';
import { PlayerController } from '../characters/PlayerController';
import { BotController } from '../characters/BotController';
import { RemotePlayer } from '../characters/RemotePlayer';
import { CharacterModel } from '../characters/CharacterModel';
import { clearSpectatorTargets } from '../characters/spectatorRegistry';
import {
  type ParticipantStatus,
  clearAbilityBus,
  getAbilityParticipant,
  getActiveAbilityPulses,
  getActiveSlashTrails,
  getActiveSnowPatches,
  getActiveWorldDecoys,
  getNextCheckpointPosition,
  getParticipantStatus,
  getWorldDecoyPosition,
} from '../characters/abilityBus';

export interface BotConfig {
  id: string;
  name: string;
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  team: 'red' | 'blue' | null;
  spawnPos: [number, number, number];
  laneOffset: number;
  speedFactor: number;
}

interface GameCanvasProps {
  mode: 'menu-stage' | 'gameplay';
  mapId: MapId;
  matchKey: number;
  settings: GameSettings;
  localPlayerId?: string;
  localCharacterId?: string;
  localSkinId: string;
  localHatId: string;
  localCostumeId: string;
  localFaceId: string;
  localCelebrationId: string;
  localVictoryPoseId: string;
  localName: string;
  localTeam: 'red' | 'blue' | null;
  localSpawnOffset: [number, number, number];
  localQualified: boolean;
  localEliminated: boolean;
  canMove: boolean;
  checkpointIndex: number;
  difficultyMultiplier: number;
  forceCollapseRing: number;
  spectatorIndex: number;
  spectatorOverview: boolean;
  inputRef: React.MutableRefObject<InputState>;
  bots: BotConfig[];
  botStates: Record<string, Pick<ParticipantState, 'qualified' | 'eliminated'>>;
  remotePlayers: MultiplayerPlayerInfo[];
  onReachCheckpoint: (index: number) => void;
  onReachFinish: () => void;
  onLocalEliminated: () => void;
  onBotQualify: (id: string) => void;
  onBotEliminated: (id: string) => void;
  onUseAbility?: (
    origin: [number, number, number],
    targetPos?: [number, number, number]
  ) => void;
  onAbilityCooldownUpdate?: (remainingSec: number) => void;
  onLocalStatusUpdate?: (status: ParticipantStatus) => void;
  onSpectatorLabelChange?: (label: string | null) => void;
  onSyncPose?: (
    position: [number, number, number],
    rotationY: number,
    velocity: [number, number, number],
    animState: CharacterAnimState
  ) => void;
  onLocalProgress?: (z: number) => void;
  onBotProgress?: (id: string, z: number) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function detectMobileBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  return coarsePointer || window.innerWidth < 768;
}

const FogAndExposure: React.FC<{ fogColor: string }> = ({ fogColor }) => {
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.FogExp2(fogColor, 0.0042);
    return () => {
      scene.fog = null;
    };
  }, [scene, fogColor]);
  return null;
};

const MAX_ABILITY_PULSES = 8;
const MAX_SNOW_PATCHES = 6;
const MAX_DECOYS = 6;
const MAX_SLASH_TRAILS = 8;

const _vfxStart = new THREE.Vector3();
const _vfxEnd = new THREE.Vector3();
const _vfxMid = new THREE.Vector3();
const _vfxDir = new THREE.Vector3();
const _vfxUp = new THREE.Vector3(0, 1, 0);
const _vfxQuat = new THREE.Quaternion();

const AbilityVfxLayer: React.FC<{
  mapId: MapId;
  checkpointIndex: number;
  localPlayerId: string;
}> = ({ mapId, checkpointIndex, localPlayerId }) => {
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sphereRefs = useRef<(THREE.Mesh | null)[]>([]);
  const snowRefs = useRef<(THREE.Group | null)[]>([]);
  const decoyRefs = useRef<(THREE.Group | null)[]>([]);
  const decoyBalloonRefs = useRef<(THREE.Group | null)[]>([]);
  const decoyHoloRefs = useRef<(THREE.Group | null)[]>([]);
  const trailRefs = useRef<(THREE.Group | null)[]>([]);
  const trailCoreRefs = useRef<(THREE.Mesh | null)[]>([]);
  const trailGlowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const radarBeaconRef = useRef<THREE.Group>(null);
  const radarRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const now = Date.now();
    const t = state.clock.elapsedTime;
    const pulses = getActiveAbilityPulses(now);

    for (let i = 0; i < MAX_ABILITY_PULSES; i++) {
      const ring = ringRefs.current[i];
      const sphere = sphereRefs.current[i];
      const p = pulses[i];

      if (!ring || !sphere) continue;
      if (!p) {
        ring.visible = false;
        sphere.visible = false;
        continue;
      }

      const progress = Math.min(1, (now - p.createdAt) / p.durationMs);
      const radius = Math.max(0.5, p.radiusMeters * (0.2 + progress * 0.8));
      const fade = (1 - progress) * 0.72;

      ring.visible = true;
      ring.position.set(p.origin[0], p.origin[1] - 0.15, p.origin[2]);
      ring.scale.set(radius, radius, 1);
      const ringMat = ring.material as THREE.MeshBasicMaterial;
      ringMat.color.set(p.color);
      ringMat.opacity = fade;

      sphere.visible = true;
      sphere.position.set(p.origin[0], p.origin[1] + 0.25, p.origin[2]);
      sphere.scale.setScalar(radius * 0.85);
      const sphereMat = sphere.material as THREE.MeshBasicMaterial;
      sphereMat.color.set(p.color);
      sphereMat.opacity = fade * 0.24;
    }

    // Snow Globe icy patches
    const patches = getActiveSnowPatches(now);
    for (let i = 0; i < MAX_SNOW_PATCHES; i++) {
      const grp = snowRefs.current[i];
      if (!grp) continue;
      const patch = patches[i];
      if (!patch) {
        grp.visible = false;
        continue;
      }
      grp.visible = true;
      const remainFrac = Math.min(1, Math.max(0.15, (patch.expiresAt - now) / 1000));
      const s = patch.radius * (remainFrac < 1 ? 0.55 + remainFrac * 0.45 : 1);
      grp.position.set(patch.x, patch.y + 0.08, patch.z);
      grp.scale.set(s, 1, s);
      grp.rotation.y = t * 0.65 + i;
    }

    // Clown Party Decoys & Agent 47 Mirror Doubles
    const decoys = getActiveWorldDecoys(now);
    for (let i = 0; i < MAX_DECOYS; i++) {
      const grp = decoyRefs.current[i];
      const balloonGrp = decoyBalloonRefs.current[i];
      const holoGrp = decoyHoloRefs.current[i];
      if (!grp || !balloonGrp || !holoGrp) continue;
      const decoy = decoys[i];
      if (!decoy) {
        grp.visible = false;
        continue;
      }
      const pos = getWorldDecoyPosition(decoy, now);
      grp.visible = true;
      grp.position.set(pos[0], pos[1], pos[2]);

      if (decoy.kind === 'balloon') {
        balloonGrp.visible = true;
        holoGrp.visible = false;
        balloonGrp.rotation.y = Math.sin(t * 3.1 + i) * 0.4;
        balloonGrp.rotation.z = Math.cos(t * 2.5 + i) * 0.14;
      } else {
        balloonGrp.visible = false;
        holoGrp.visible = true;
        grp.rotation.y = Math.atan2(decoy.dirX, decoy.dirZ);
        holoGrp.position.y = Math.abs(Math.sin(t * 12)) * 0.22;
      }
    }

    // Samurai Swift Slice & Cyber Max Turbo Dash glowing trails
    const trails = getActiveSlashTrails(now);
    for (let i = 0; i < MAX_SLASH_TRAILS; i++) {
      const grp = trailRefs.current[i];
      const core = trailCoreRefs.current[i];
      const glow = trailGlowRefs.current[i];
      if (!grp || !core || !glow) continue;
      const tr = trails[i];
      if (!tr) {
        grp.visible = false;
        continue;
      }

      const progress = Math.min(1, (now - tr.createdAt) / tr.durationMs);
      const fade = 1 - progress;
      _vfxStart.set(tr.origin[0], tr.origin[1] + 0.25, tr.origin[2]);
      _vfxEnd.set(tr.targetPos[0], tr.targetPos[1] + 0.25, tr.targetPos[2]);
      const dist = Math.max(0.8, _vfxStart.distanceTo(_vfxEnd));
      _vfxMid.copy(_vfxStart).lerp(_vfxEnd, 0.5);
      _vfxDir.copy(_vfxEnd).sub(_vfxStart).normalize();
      _vfxQuat.setFromUnitVectors(_vfxUp, _vfxDir);

      grp.visible = true;
      grp.position.copy(_vfxMid);
      grp.quaternion.copy(_vfxQuat);

      core.scale.set(tr.kind === 'sword' ? 0.36 : 0.24, dist, tr.kind === 'sword' ? 0.08 : 0.24);
      glow.scale.set(tr.kind === 'sword' ? 0.95 : 0.65, dist, tr.kind === 'sword' ? 0.2 : 0.65);

      const coreMat = core.material as THREE.MeshBasicMaterial;
      const glowMat = glow.material as THREE.MeshBasicMaterial;
      coreMat.color.set(tr.kind === 'sword' ? '#FEF08A' : '#E0F2FE');
      coreMat.opacity = fade * 0.95;
      glowMat.color.set(tr.color);
      glowMat.opacity = fade * 0.5;
    }

    // Wolf Boy Howl Radar next checkpoint sonar beacon
    if (radarBeaconRef.current) {
      const localStatus = getParticipantStatus(localPlayerId, now);
      if (localStatus.howlRadar) {
        const localPart = getAbilityParticipant(localPlayerId);
        const curPos = localPart
          ? { x: localPart.x, y: localPart.y, z: localPart.z }
          : { x: 0, y: 2, z: 0 };
        const cpPos = getNextCheckpointPosition(mapId, curPos, checkpointIndex);
        radarBeaconRef.current.visible = true;
        radarBeaconRef.current.position.set(cpPos[0], cpPos[1], cpPos[2]);
        if (radarRingRef.current) {
          const pulseScale = 1 + (t * 2.2) % 1.4;
          radarRingRef.current.scale.set(pulseScale, pulseScale, 1);
        }
      } else {
        radarBeaconRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {Array.from({ length: MAX_ABILITY_PULSES }).map((_, idx) => (
        <React.Fragment key={`pulse-${idx}`}>
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <torusGeometry args={[1, 0.06, 8, 40]} />
            <meshBasicMaterial transparent opacity={0.6} depthWrite={false} />
          </mesh>
          <mesh
            ref={(el) => {
              sphereRefs.current[idx] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[1, 18, 14]} />
            <meshBasicMaterial transparent opacity={0.18} depthWrite={false} wireframe />
          </mesh>
        </React.Fragment>
      ))}

      {Array.from({ length: MAX_SNOW_PATCHES }).map((_, idx) => (
        <group
          key={`snow-${idx}`}
          ref={(el) => {
            snowRefs.current[idx] = el;
          }}
          visible={false}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1, 24]} />
            <meshStandardMaterial
              color="#E0F2FE"
              emissive="#38BDF8"
              emissiveIntensity={0.32}
              transparent
              opacity={0.78}
              roughness={0.12}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.88, 1.0, 24]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {Array.from({ length: MAX_DECOYS }).map((_, idx) => (
        <group
          key={`decoy-${idx}`}
          ref={(el) => {
            decoyRefs.current[idx] = el;
          }}
          visible={false}
        >
          {/* Clown Party Balloon Decoy */}
          <group
            ref={(el) => {
              decoyBalloonRefs.current[idx] = el;
            }}
            visible={false}
          >
            <mesh position={[0, 0.95, 0]}>
              <sphereGeometry args={[0.62, 16, 14]} />
              <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.25} roughness={0.25} />
            </mesh>
            <mesh position={[-0.45, 1.15, 0]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial color="#EF4444" roughness={0.4} />
            </mesh>
            <mesh position={[0.45, 1.15, 0]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial color="#38BDF8" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.95, 0.58]}>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial color="#EF4444" roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 1.4, 6]} />
              <meshBasicMaterial color="#F8FAFC" />
            </mesh>
          </group>

          {/* Agent 47 Hologram Decoy */}
          <group
            ref={(el) => {
              decoyHoloRefs.current[idx] = el;
            }}
            visible={false}
          >
            <mesh position={[0, 0.15, 0]}>
              <capsuleGeometry args={[0.46, 0.72, 6, 14]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <capsuleGeometry args={[0.49, 0.74, 4, 12]} />
              <meshBasicMaterial color="#22D3EE" transparent opacity={0.45} wireframe depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.25, 0.44]}>
              <boxGeometry args={[0.52, 0.14, 0.1]} />
              <meshBasicMaterial color="#0F172A" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, -0.1, 0.46]}>
              <boxGeometry args={[0.12, 0.34, 0.06]} />
              <meshBasicMaterial color="#EF4444" transparent opacity={0.85} />
            </mesh>
          </group>
        </group>
      ))}

      {Array.from({ length: MAX_SLASH_TRAILS }).map((_, idx) => (
        <group
          key={`trail-${idx}`}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          visible={false}
        >
          <mesh
            ref={(el) => {
              trailCoreRefs.current[idx] = el;
            }}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh
            ref={(el) => {
              trailGlowRefs.current[idx] = el;
            }}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial transparent opacity={0.45} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Wolf Boy Howl Radar Checkpoint Sonar Beacon */}
      <group ref={radarBeaconRef} visible={false}>
        <mesh position={[0, 9, 0]}>
          <cylinderGeometry args={[0.45, 0.9, 18, 16, 1, true]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh ref={radarRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
          <ringGeometry args={[1.6, 2.1, 28]} />
          <meshBasicMaterial color="#22D3EE" transparent opacity={0.75} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

const MenuStageScene: React.FC<{
  characterId: string;
  skinId: string;
  hatId: string;
  costumeId: string;
  faceId: string;
  celebrationId: string;
  victoryPoseId: string;
}> = ({ characterId, skinId, hatId, costumeId, faceId, celebrationId, victoryPoseId }) => {
  const stageRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const rollerRef = useRef<THREE.Mesh>(null);
  const balloonRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (stageRef.current) {
      stageRef.current.rotation.y = Math.sin(t * 0.5) * 0.24;
      stageRef.current.position.y = -0.58 + Math.sin(t * 1.4) * 0.05;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y = t * 0.035;
    }
    if (rollerRef.current) {
      rollerRef.current.rotation.z = t * 1.1;
    }
    if (balloonRef.current) {
      balloonRef.current.position.y = 4.2 + Math.sin(t * 0.7) * 0.35;
      balloonRef.current.position.x = -2.2 + Math.cos(t * 0.25) * 0.4;
    }
  });

  return (
    <group position={[0, -0.25, 0]}>
      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#E0F2FE', '#38BDF8', 1.15]} />
      <directionalLight position={[6, 12, 9]} intensity={1.75} color="#FFFBEB" />
      <pointLight position={[-4, 4, 5]} intensity={0.9} color="#BAE6FD" />
      <pointLight position={[5, 3, -3]} intensity={0.9} color="#F472B6" />

      {/* Centered Hero Character on Bright Yellow Podium */}
      <group ref={stageRef} position={[0, -0.58, 0.85]}>
        <CharacterModel
          characterId={characterId}
          skinId={skinId}
          hatId={hatId}
          costumeId={costumeId}
          faceId={faceId}
          celebrationId={celebrationId}
          victoryPoseId={victoryPoseId}
          animState="celebrate"
          scale={1.26}
        />
        <mesh position={[0, -1.16, 0]} receiveShadow>
          <cylinderGeometry args={[2.05, 2.3, 0.54, 28]} />
          <meshStandardMaterial color="#FACC15" roughness={0.32} />
        </mesh>
        <mesh position={[0, -1.5, 0]}>
          <cylinderGeometry args={[2.3, 2.45, 0.24, 28]} />
          <meshStandardMaterial color="#EA580C" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.03, 0.08, 10, 36]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#F59E0B"
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Colorful Cartoon Obstacle Course Backdrop */}
      <group position={[0, -0.8, -6.5]}>
        {/* Sky-blue & purple floating stepping blocks */}
        <mesh position={[-5.2, -0.4, 2.2]}>
          <boxGeometry args={[3.4, 1.2, 3.2]} />
          <meshStandardMaterial color="#2563EB" roughness={0.4} />
        </mesh>
        <mesh position={[-5.2, 0.28, 2.2]}>
          <boxGeometry args={[3.55, 0.2, 3.35]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.35} />
        </mesh>

        <mesh position={[-2.2, -0.9, -1.5]}>
          <boxGeometry args={[3.2, 1.4, 4.2]} />
          <meshStandardMaterial color="#7C3AED" roughness={0.4} />
        </mesh>

        <mesh position={[4.6, -0.5, 1.2]}>
          <boxGeometry args={[3.8, 1.2, 3.5]} />
          <meshStandardMaterial color="#FACC15" roughness={0.35} />
        </mesh>
        <mesh position={[4.6, -1.1, 1.2]}>
          <boxGeometry args={[4.0, 0.4, 3.7]} />
          <meshStandardMaterial color="#EC4899" roughness={0.4} />
        </mesh>

        {/* Yellow Ascending Ramp & Red Finish Arch */}
        <mesh position={[2.8, 1.4, -7.2]} rotation={[-0.22, 0, 0]}>
          <boxGeometry args={[3.6, 0.45, 7.5]} />
          <meshStandardMaterial color="#FACC15" roughness={0.32} />
        </mesh>
        <group position={[2.8, 3.2, -10.4]}>
          <mesh position={[-1.9, -0.5, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 3.2, 12]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
          <mesh position={[1.9, -0.5, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 3.2, 12]} />
            <meshStandardMaterial color="#FACC15" roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[4.2, 1.15, 0.55]} />
            <meshStandardMaterial color="#EF4444" roughness={0.3} />
          </mesh>
        </group>

        {/* Pink Spinning Obstacle Bumper */}
        <mesh ref={rollerRef} position={[2.2, 0.85, -1.6]} rotation={[0.25, 0.55, Math.PI / 2]}>
          <cylinderGeometry args={[0.72, 0.72, 2.8, 18]} />
          <meshStandardMaterial color="#EC4899" roughness={0.3} />
        </mesh>

        {/* Cute Background Challengers */}
        <group position={[-4.9, 0.95, 2.3]} rotation={[0, 0.5, 0]} scale={0.72}>
          <CharacterModel
            characterId="char-dragon-boy"
            skinId="coral-hopper"
            hatId="hat-propeller"
            costumeId="costume-none"
            faceId="face-classic"
            animState="run"
          />
        </group>
        <group position={[4.1, 0.65, 1.5]} rotation={[0, -0.45, 0]} scale={0.72}>
          <CharacterModel
            characterId="char-mahi"
            skinId="minty-fox"
            hatId="hat-none"
            costumeId="costume-cape"
            faceId="face-determined"
            animState="idle"
          />
        </group>
      </group>

      {/* Drifting Hot Air Balloon */}
      <group ref={balloonRef} position={[-2.2, 4.2, -14]}>
        <mesh>
          <sphereGeometry args={[1.15, 16, 14]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.1, 0]} scale={[1.02, 0.55, 1.02]}>
          <sphereGeometry args={[1.15, 16, 12]} />
          <meshStandardMaterial color="#6366F1" roughness={0.45} />
        </mesh>
        <mesh position={[0, -1.65, 0]}>
          <boxGeometry args={[0.42, 0.36, 0.42]} />
          <meshStandardMaterial color="#92400E" roughness={0.8} />
        </mesh>
      </group>

      {/* Puffy Clouds */}
      <group ref={cloudsRef} position={[0, 1.5, -11]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const angle = (i * Math.PI * 2) / 7;
          return (
            <group
              key={i}
              position={[Math.cos(angle) * 11, Math.sin(i * 1.7) * 1.2 + 1.5, Math.sin(angle) * 6]}
              scale={0.95}
            >
              <mesh>
                <sphereGeometry args={[1.5, 10, 8]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
              </mesh>
              <mesh position={[1.2, -0.2, 0.2]}>
                <sphereGeometry args={[1.1, 8, 8]} />
                <meshStandardMaterial color="#F1F5F9" roughness={0.9} />
              </mesh>
              <mesh position={[-1.1, -0.25, 0.1]}>
                <sphereGeometry args={[1.0, 8, 8]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.9} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

export const GameCanvas: React.FC<GameCanvasProps> = ({
  mode,
  mapId,
  matchKey,
  settings,
  localPlayerId = 'local-player',
  localCharacterId = 'char-classic',
  localSkinId,
  localHatId,
  localCostumeId,
  localFaceId,
  localCelebrationId,
  localVictoryPoseId,
  localName,
  localTeam,
  localSpawnOffset,
  localQualified,
  localEliminated,
  canMove,
  checkpointIndex,
  difficultyMultiplier,
  forceCollapseRing,
  spectatorIndex,
  spectatorOverview,
  inputRef,
  bots,
  botStates,
  remotePlayers,
  onReachCheckpoint,
  onReachFinish,
  onLocalEliminated,
  onBotQualify,
  onBotEliminated,
  onUseAbility,
  onAbilityCooldownUpdate,
  onLocalStatusUpdate,
  onSpectatorLabelChange,
  onSyncPose,
  onLocalProgress,
  onBotProgress,
}) => {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const isMobile = useMemo(() => detectMobileBrowser(), []);
  const [contextLost, setContextLost] = useState(false);

  const mapMeta = getMapById(mapId);

  useEffect(() => {
    clearSpectatorTargets();
    clearAbilityBus();
  }, [mode, matchKey, mapId]);

  const dpr: [number, number] = useMemo(() => {
    if (isSoftwareGl) return [1, 1];
    const q: QualityLevel = settings.quality;
    if (q === 'low') return [0.75, 1];
    if (isMobile) return [1, Math.min(window.devicePixelRatio || 1, 1.35)];
    if (q === 'medium') return [1, 1.5];
    return [1, Math.min(window.devicePixelRatio || 1, 2)];
  }, [isSoftwareGl, isMobile, settings.quality]);

  // Avoid excessive real-time shadow maps on mobile browsers; keep fast contact shadows on all characters
  const shadowsEnabled =
    !isSoftwareGl &&
    settings.quality !== 'low' &&
    !(isMobile && settings.quality !== 'high');

  const shadowMapRes = isMobile ? 512 : settings.quality === 'high' ? 1536 : 1024;

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-white p-6">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-display font-bold mb-2">3D Context Paused</h2>
          <p className="text-slate-300 text-sm mb-4">
            WebGL graphics context was interrupted. Click below to restore the arena.
          </p>
          <button
            onClick={() => setContextLost(false)}
            className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold hover:bg-amber-300 transition"
          >
            Restore 3D View
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows={shadowsEnabled}
        dpr={dpr}
        camera={{ fov: mode === 'menu-stage' ? 42 : 58, near: 0.2, far: 450, position: [0, 2, 7] }}
        gl={{
          antialias: !isSoftwareGl && !isMobile && settings.quality !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <Environment resolution={64} environmentIntensity={0.45}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#FFFFFF"
            position={[0, 10, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[20, 20, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            color="#BAE6FD"
            position={[-10, 4, 6]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[14, 8, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#FDE68A"
            position={[10, 4, -6]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[14, 8, 1]}
          />
        </Environment>

        {mode === 'menu-stage' ? (
          <>
            <color attach="background" args={['#1D9BF0']} />
            <FogAndExposure fogColor="#38BDF8" />
            <MenuStageScene
              characterId={localCharacterId}
              skinId={localSkinId}
              hatId={localHatId}
              costumeId={localCostumeId}
              faceId={localFaceId}
              celebrationId={localCelebrationId}
              victoryPoseId={localVictoryPoseId}
            />
          </>
        ) : (
          <>
            <FogAndExposure fogColor={mapMeta.fogColor} />
            <hemisphereLight args={[mapMeta.skyBottom, '#1E293B', 0.8]} />
            <directionalLight
              position={[28, 52, 18]}
              intensity={1.55}
              color="#FFFBEB"
              castShadow={shadowsEnabled}
              shadow-mapSize-width={shadowMapRes}
              shadow-mapSize-height={shadowMapRes}
              shadow-camera-near={1}
              shadow-camera-far={180}
              shadow-camera-left={-55}
              shadow-camera-right={55}
              shadow-camera-top={75}
              shadow-camera-bottom={-75}
              shadow-bias={-0.0005}
            />
            <directionalLight position={[-25, 20, -40]} intensity={0.45} color={mapMeta.accentColor} />

            <PhysicsWorld>
              <MapBuilder
                mapId={mapId}
                activeCheckpoint={checkpointIndex}
                difficultyMultiplier={difficultyMultiplier}
                forceCollapseRing={forceCollapseRing}
                onReachCheckpoint={onReachCheckpoint}
                onReachFinish={onReachFinish}
              />

              <PlayerController
                key={`local-${matchKey}-${mapId}`}
                playerId={localPlayerId}
                mapId={mapId}
                characterId={localCharacterId}
                skinId={localSkinId}
                hatId={localHatId}
                costumeId={localCostumeId}
                faceId={localFaceId}
                celebrationId={localCelebrationId}
                victoryPoseId={localVictoryPoseId}
                name={localName}
                team={localTeam}
                showName={settings.showPlayerNames}
                canMove={canMove}
                qualified={localQualified}
                eliminated={localEliminated}
                checkpointIndex={checkpointIndex}
                spectatorIndex={spectatorIndex}
                spectatorOverview={spectatorOverview}
                spawnOffset={localSpawnOffset}
                inputRef={inputRef}
                onEliminated={onLocalEliminated}
                onUseAbility={onUseAbility}
                onAbilityCooldownUpdate={onAbilityCooldownUpdate}
                onLocalStatusUpdate={onLocalStatusUpdate}
                onSpectatorLabelChange={onSpectatorLabelChange}
                onSyncPose={onSyncPose}
                onProgressUpdate={onLocalProgress}
              />

              {bots.map((bot) => {
                const st = botStates[bot.id] ?? { qualified: false, eliminated: false };
                return (
                  <BotController
                    key={`${matchKey}-${bot.id}`}
                    id={bot.id}
                    name={bot.name}
                    characterId={bot.characterId}
                    skinId={bot.skinId}
                    hatId={bot.hatId}
                    costumeId={bot.costumeId}
                    faceId={bot.faceId}
                    celebrationId={bot.celebrationId}
                    mapId={mapId}
                    team={bot.team}
                    spawnPos={bot.spawnPos}
                    laneOffset={bot.laneOffset}
                    speedFactor={bot.speedFactor}
                    canMove={canMove}
                    showName={settings.showPlayerNames}
                    qualified={st.qualified}
                    eliminated={st.eliminated}
                    onBotQualify={onBotQualify}
                    onBotEliminated={onBotEliminated}
                    onBotProgress={onBotProgress}
                  />
                );
              })}

              {remotePlayers.map((rp) => (
                <RemotePlayer key={rp.id} player={rp} showName={settings.showPlayerNames} />
              ))}

              <ParticleEffects />
            </PhysicsWorld>

            <AbilityVfxLayer
              mapId={mapId}
              checkpointIndex={checkpointIndex}
              localPlayerId={localPlayerId}
            />
          </>
        )}
      </Canvas>
    </div>
  );
};
