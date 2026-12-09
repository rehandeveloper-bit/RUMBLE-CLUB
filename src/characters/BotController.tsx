import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { CharacterAnimState, MapId, TeamColor } from '../game-state/types';
import { getCharacterById } from '../game-state/gameData';
import { COURSE_DATA, sampleZoneForces } from '../scenes/levelDefinitions';
import { CharacterModel } from './CharacterModel';
import { spawnParticles } from '../scenes/ParticleEffects';
import { removeSpectatorTarget, updateSpectatorTarget } from './spectatorRegistry';
import {
  type ParticipantStatus,
  computeTeleportDestination,
  consumeAbilityKnockback,
  getNearbyDistractingDecoy,
  getParticipantStatus,
  isPointOnEnemySnowPatch,
  removeAbilityParticipant,
  triggerLocalAbilityEffect,
  triggerSnowSlipEffect,
  updateAbilityParticipant,
} from './abilityBus';

interface BotControllerProps {
  id: string;
  name: string;
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  mapId: MapId;
  team: TeamColor;
  spawnPos: [number, number, number];
  laneOffset: number;
  speedFactor: number;
  canMove: boolean;
  showName: boolean;
  qualified: boolean;
  eliminated: boolean;
  onBotQualify: (id: string) => void;
  onBotEliminated: (id: string) => void;
  onBotProgress?: (id: string, z: number) => void;
}

const INITIAL_BOT_STATUS: ParticipantStatus = {
  blinded: false,
  shaken: false,
  trappedInBalloon: false,
  vanished: false,
  turboBoosting: false,
  speedBoosted: false,
  zeroGravity: false,
  howlHighlighted: false,
  howlRadar: false,
  wobbled: false,
  snowSlipped: false,
  distractTarget: null,
  shieldType: null,
};

function botStatusChanged(a: ParticipantStatus, b: ParticipantStatus): boolean {
  return (
    a.blinded !== b.blinded ||
    a.shaken !== b.shaken ||
    a.trappedInBalloon !== b.trappedInBalloon ||
    a.vanished !== b.vanished ||
    a.turboBoosting !== b.turboBoosting ||
    a.speedBoosted !== b.speedBoosted ||
    a.zeroGravity !== b.zeroGravity ||
    a.howlHighlighted !== b.howlHighlighted ||
    a.wobbled !== b.wobbled ||
    a.snowSlipped !== b.snowSlipped ||
    a.shieldType !== b.shieldType
  );
}

export const BotController: React.FC<BotControllerProps> = ({
  id,
  name,
  characterId = 'char-classic',
  skinId,
  hatId,
  costumeId = 'costume-none',
  faceId = 'face-classic',
  celebrationId = 'celeb-cheer',
  mapId,
  team,
  spawnPos,
  laneOffset,
  speedFactor,
  canMove,
  showName,
  qualified,
  eliminated,
  onBotQualify,
  onBotEliminated,
  onBotProgress,
}) => {
  const course = COURSE_DATA[mapId];
  const characterDef = getCharacterById(characterId);
  const rbRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const { rapier, world } = useRapier();

  const waypointIdxRef = useRef(0);
  const yawRef = useRef(Math.PI);
  const animRef = useRef<CharacterAnimState>('idle');
  const [animState, setAnimState] = useState<CharacterAnimState>('idle');
  const [statusFlags, setStatusFlags] = useState<ParticipantStatus>(INITIAL_BOT_STATUS);
  const statusFlagsRef = useRef<ParticipantStatus>(INITIAL_BOT_STATUS);
  const jumpCooldownRef = useRef(Math.random() * 1.5);
  const knockbackStunRef = useRef(0);
  const sliceTimerRef = useRef(0);
  const sliceDirRef = useRef(new THREE.Vector2(0, -1));
  const abilityCooldownRef = useRef(8 + Math.random() * 7);
  const finishedRef = useRef(false);
  const eliminatedRef = useRef(false);
  const stuckTimerRef = useRef(0);
  const lastZRef = useRef(spawnPos[2]);
  const wasGroundedRef = useRef(true);
  const prevVelYRef = useRef(0);
  const lastFootstepDustRef = useRef(0);

  useEffect(() => {
    waypointIdxRef.current = 0;
    finishedRef.current = false;
    eliminatedRef.current = false;
    sliceTimerRef.current = 0;
    abilityCooldownRef.current = 8 + Math.random() * 7;
    if (rbRef.current) {
      rbRef.current.setTranslation({ x: spawnPos[0], y: spawnPos[1], z: spawnPos[2] }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId]);

  useEffect(() => {
    return () => {
      removeSpectatorTarget(id);
      removeAbilityParticipant(id);
    };
  }, [id]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const rb = rbRef.current;
    if (!rb || eliminated || eliminatedRef.current) {
      updateSpectatorTarget(id, name, 0, 0, 0, false);
      updateAbilityParticipant(id, name, true, false, team, 0, 0, 0, false);
      return;
    }

    const pos = rb.translation();
    const vel = rb.linvel();
    const isActive = !qualified && !eliminated && !finishedRef.current;
    updateSpectatorTarget(id, name, pos.x, pos.y, pos.z, !qualified && !eliminated);
    updateAbilityParticipant(id, name, true, false, team, pos.x, pos.y, pos.z, isActive);

    if (canMove && isActive && isPointOnEnemySnowPatch(pos.x, pos.y, pos.z, id, team)) {
      triggerSnowSlipEffect(id, 1400);
    }

    const effectStatus = getParticipantStatus(id);
    if (botStatusChanged(effectStatus, statusFlagsRef.current)) {
      statusFlagsRef.current = effectStatus;
      setStatusFlags(effectStatus);
    }

    if (pos.y < course.fallY) {
      if (course.isSurvivalArena) {
        eliminatedRef.current = true;
        onBotEliminated(id);
        return;
      } else {
        const wpIdx = Math.max(0, waypointIdxRef.current - 1);
        const wp = wpIdx > 0 ? course.waypoints[wpIdx] : spawnPos;
        rb.setTranslation({ x: wp[0] + laneOffset * 0.4, y: wp[1] + 2.5, z: wp[2] }, true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        return;
      }
    }

    if (onBotProgress) {
      onBotProgress(id, pos.z);
    }

    if (!course.isSurvivalArena && course.finishZ !== null && pos.z <= course.finishZ + 1.5) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onBotQualify(id);
      }
    }

    const ray = new rapier.Ray({ x: pos.x, y: pos.y - 0.55, z: pos.z }, { x: 0, y: -1, z: 0 });
    const hit = world.castRay(ray, 0.45, true, undefined, undefined, undefined, rb);
    const grounded = hit !== null;
    if (grounded && !wasGroundedRef.current && prevVelYRef.current < -5.0) {
      spawnParticles([pos.x, pos.y - 0.72, pos.z], '#F1F5F9', 5, {
        spreadMin: 1.2,
        spreadMax: 2.8,
        upMin: 0.5,
        upMax: 1.6,
        sizeMin: 0.05,
        sizeMax: 0.095,
        lifeMin: 0.24,
        lifeMax: 0.4,
        gravity: 7,
        yJitter: 0.06,
      });
    }
    wasGroundedRef.current = grounded;
    prevVelYRef.current = vel.y;

    jumpCooldownRef.current = Math.max(0, jumpCooldownRef.current - dt);
    knockbackStunRef.current = Math.max(0, knockbackStunRef.current - dt);
    sliceTimerRef.current = Math.max(0, sliceTimerRef.current - dt);
    abilityCooldownRef.current = Math.max(0, abilityCooldownRef.current - dt);

    let nextVx = vel.x;
    let nextVy = vel.y;
    let nextVz = vel.z;

    if (canMove && !qualified && !finishedRef.current) {
      const waypoints = course.waypoints;
      const target = waypoints[waypointIdxRef.current] ?? [0, 1, -135];

      let tx = course.isSurvivalArena
        ? target[0] + Math.sin(waypointIdxRef.current + laneOffset) * 2.5
        : target[0] + laneOffset;
      let tz = target[2];

      // Check decoy distraction (Clown Balloon Decoy / Agent 47 Mirror Double)
      const nearbyDecoy =
        effectStatus.distractTarget ??
        getNearbyDistractingDecoy(pos.x, pos.y, pos.z, id, team, 8.5);
      if (nearbyDecoy) {
        tx = nearbyDecoy[0];
        tz = nearbyDecoy[2];
      }

      const dx = tx - pos.x;
      const dz = tz - pos.z;
      const distSq = dx * dx + dz * dz;

      if (!nearbyDecoy && distSq < 9) {
        if (course.isSurvivalArena) {
          waypointIdxRef.current = (waypointIdxRef.current + 1) % waypoints.length;
        } else if (waypointIdxRef.current < waypoints.length - 1) {
          waypointIdxRef.current++;
        }
      }

      const len = Math.sqrt(distSq) || 1;
      let dirX = dx / len;
      let dirZ = dz / len;

      let teleportedThisFrame = false;

      if (
        characterDef.abilityId !== 'none' &&
        abilityCooldownRef.current <= 0 &&
        grounded &&
        !effectStatus.trappedInBalloon
      ) {
        abilityCooldownRef.current = characterDef.cooldownSec + 6 + Math.random() * 5;
        spawnParticles([pos.x, pos.y + 0.5, pos.z], characterDef.accentColor, 12);

        let targetPos: [number, number, number] | undefined;
        if (characterDef.abilityId === 'teleport') {
          targetPos = computeTeleportDestination(mapId, pos, 0);
          rb.setTranslation({ x: targetPos[0], y: targetPos[1], z: targetPos[2] }, true);
          rb.setLinvel({ x: 0, y: 0.5, z: 0 }, true);
          spawnParticles(targetPos, '#FACC15', 16);
          const nextWp = course.waypoints.findIndex((wp) => wp[2] < targetPos![2] - 2);
          if (nextWp >= 0) waypointIdxRef.current = nextWp;
          nextVx = 0;
          nextVy = 0.5;
          nextVz = 0;
          teleportedThisFrame = true;
        } else if (characterDef.abilityId === 'bunnyBounce') {
          nextVy = 17.8;
          jumpCooldownRef.current = 1.2;
          spawnParticles([pos.x, pos.y - 0.5, pos.z], '#F472B6', 14);
        } else if (characterDef.abilityId === 'swiftSlice') {
          targetPos = [pos.x + dirX * 7.5, pos.y, pos.z + dirZ * 7.5];
          sliceTimerRef.current = 0.34;
          sliceDirRef.current.set(dirX, dirZ);
          nextVx = dirX * 20.5;
          nextVz = dirZ * 20.5;
          nextVy = Math.max(nextVy, 2.0);
        } else if (characterDef.abilityId === 'turboDash') {
          targetPos = [pos.x + dirX * 9, pos.y, pos.z + dirZ * 9];
          nextVx = dirX * 15.0;
          nextVz = dirZ * 15.0;
        } else if (characterDef.abilityId === 'mirrorDouble') {
          targetPos = [pos.x + dirX * 14, pos.y, pos.z + dirZ * 14];
        }

        triggerLocalAbilityEffect(
          id,
          name,
          characterDef.id,
          [pos.x, pos.y, pos.z],
          team,
          targetPos
        );
      }

      const pendingKb = consumeAbilityKnockback(id);
      if (pendingKb) {
        nextVx = pendingKb.vx;
        nextVy = pendingKb.vy;
        nextVz = pendingKb.vz;
        knockbackStunRef.current =
          pendingKb.kind === 'dinoStomp'
            ? 0.25
            : pendingKb.kind === 'dragonBurst'
            ? 0.34
            : 0.48;
        const pColor =
          pendingKb.kind === 'dinoStomp'
            ? '#4ADE80'
            : pendingKb.kind === 'dragonBurst'
            ? '#FB923C'
            : '#22C55E';
        spawnParticles([pos.x, pos.y + 0.4, pos.z], pColor, 12);
        rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
      } else if (!teleportedThisFrame) {
        if (effectStatus.trappedInBalloon) {
          nextVx = vel.x * 0.85;
          nextVz = vel.z * 0.85;
          nextVy = pos.y < 10 ? 1.2 : 0.05;
          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        } else {
          if (effectStatus.blinded) {
            dirX += Math.sin(state.clock.elapsedTime * 3.8 + laneOffset) * 0.65;
            dirZ += Math.cos(state.clock.elapsedTime * 3.1 + laneOffset) * 0.35;
            const bLen = Math.hypot(dirX, dirZ) || 1;
            dirX /= bLen;
            dirZ /= bLen;
          }

          const targetYaw = Math.atan2(dirX, dirZ);
          let diff = targetYaw - yawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          yawRef.current += diff * Math.min(1, dt * 10);

          let speedMod = effectStatus.blinded ? 0.55 : effectStatus.shaken ? 0.82 : 1.0;
          if (effectStatus.turboBoosting) speedMod *= 1.38;
          else if (effectStatus.speedBoosted) speedMod *= 1.22;
          if (effectStatus.wobbled) speedMod *= 0.85;

          const botSpeed = 8.4 * speedFactor * speedMod;
          const steerLerp = effectStatus.snowSlipped ? 2.5 : 8;
          if (sliceTimerRef.current > 0) {
            nextVx = sliceDirRef.current.x * 20.5;
            nextVz = sliceDirRef.current.y * 20.5;
          } else if (knockbackStunRef.current <= 0) {
            nextVx = THREE.MathUtils.lerp(vel.x, dirX * botSpeed, Math.min(1, dt * steerLerp));
            nextVz = THREE.MathUtils.lerp(vel.z, dirZ * botSpeed, Math.min(1, dt * steerLerp));
          }

          if (effectStatus.shaken) {
            nextVx += Math.sin(state.clock.elapsedTime * 34 + laneOffset) * 1.1;
            nextVz += Math.cos(state.clock.elapsedTime * 29 + laneOffset) * 1.1;
          }
          if (effectStatus.wobbled) {
            nextVx += Math.sin(state.clock.elapsedTime * 19 + laneOffset) * 1.1;
            nextVz += Math.cos(state.clock.elapsedTime * 16 + laneOffset) * 0.9;
          }
          if (effectStatus.zeroGravity && !grounded) {
            nextVy = Math.max(nextVy + 13.8 * dt, -5.6);
          }

          if (Math.abs(pos.z - lastZRef.current) < 0.04 && !course.isSurvivalArena) {
            stuckTimerRef.current += dt;
          } else {
            stuckTimerRef.current = 0;
          }
          lastZRef.current = pos.z;

          if (grounded && jumpCooldownRef.current <= 0) {
            if (
              stuckTimerRef.current > 0.45 ||
              Math.random() < dt * (course.isSurvivalArena ? 1.4 : 0.75)
            ) {
              nextVy = effectStatus.zeroGravity ? 13.4 : 11.2;
              jumpCooldownRef.current = 0.9 + Math.random() * 1.1;
              stuckTimerRef.current = 0;
            }
          }

          const zone = sampleZoneForces(mapId, pos.x, pos.y, pos.z, Date.now() / 1000);
          if (zone.windX !== 0 || zone.windZ !== 0) {
            nextVx += zone.windX * dt * 6.5;
            nextVz += zone.windZ * dt * 6.5;
          }
          if (zone.boosterSpeed !== null) {
            nextVx = THREE.MathUtils.lerp(
              nextVx,
              zone.boostDirX * zone.boosterSpeed,
              Math.min(1, dt * 16)
            );
            nextVz = THREE.MathUtils.lerp(
              nextVz,
              zone.boostDirZ * zone.boosterSpeed,
              Math.min(1, dt * 16)
            );
          }

          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        }
      }
    } else if (qualified || finishedRef.current) {
      rb.setLinvel({ x: vel.x * 0.85, y: vel.y, z: vel.z * 0.85 }, true);
    }

    const horizSpeed = Math.hypot(nextVx, nextVz);
    if (
      grounded &&
      horizSpeed > 5.8 &&
      sliceTimerRef.current <= 0 &&
      !qualified &&
      !finishedRef.current &&
      state.clock.elapsedTime - lastFootstepDustRef.current > 0.32
    ) {
      lastFootstepDustRef.current = state.clock.elapsedTime;
      spawnParticles([pos.x, pos.y - 0.72, pos.z], '#E2E8F0', 1, {
        spreadMin: 0.5,
        spreadMax: 1.4,
        upMin: 0.4,
        upMax: 1.1,
        sizeMin: 0.045,
        sizeMax: 0.075,
        lifeMin: 0.2,
        lifeMax: 0.34,
        gravity: 6,
        yJitter: 0.05,
      });
    }

    let nextAnim: CharacterAnimState = 'idle';
    if (qualified || finishedRef.current) {
      nextAnim = 'celebrate';
    } else if (sliceTimerRef.current > 0) {
      nextAnim = 'dive';
    } else if (!grounded) {
      nextAnim = nextVy < -5 ? 'fall' : 'jump';
    } else if (horizSpeed > 0.9) {
      nextAnim = 'run';
    }

    if (visualRef.current) {
      visualRef.current.rotation.y = yawRef.current;
    }

    if (nextAnim !== animRef.current) {
      animRef.current = nextAnim;
      setAnimState(nextAnim);
    }
  });

  if (eliminated) return null;

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={spawnPos}
      colliders={false}
      enabledRotations={[false, false, false]}
      ccd
      mass={1.1}
      linearDamping={0.35}
      userData={{ isBot: true, botId: id, participantId: id }}
    >
      <CapsuleCollider
        args={[0.38, characterDef.bodyType === 'heavy' ? 0.5 : 0.42]}
        friction={0.18}
        restitution={0.1}
      />
      <group ref={visualRef}>
        <CharacterModel
          characterId={characterId}
          skinId={skinId}
          hatId={hatId}
          costumeId={costumeId}
          faceId={faceId}
          celebrationId={celebrationId}
          animState={animState}
          team={team}
          name={name}
          showName={showName}
          qualified={qualified}
          eliminated={eliminated}
          trappedInBalloon={statusFlags.trappedInBalloon}
          blinded={statusFlags.blinded}
          shaken={statusFlags.shaken}
          vanished={statusFlags.vanished}
          shieldType={statusFlags.shieldType}
          howlHighlighted={statusFlags.howlHighlighted}
          zeroGravity={statusFlags.zeroGravity}
          turboBoosting={statusFlags.turboBoosting}
          snowSlipped={statusFlags.snowSlipped}
          wobbled={statusFlags.wobbled}
        />
      </group>
    </RigidBody>
  );
};
