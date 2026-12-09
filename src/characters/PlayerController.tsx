import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import type { CharacterAnimState, InputState, MapId, TeamColor } from '../game-state/types';
import { COURSE_DATA, sampleZoneForces } from '../scenes/levelDefinitions';
import { CharacterModel } from './CharacterModel';
import { spawnParticles } from '../scenes/ParticleEffects';
import { soundEngine } from '../audio/soundEngine';
import { getActiveSpectatorTargets } from './spectatorRegistry';
import { colyseusClient } from '../multiplayer/colyseusClient';
import { getCharacterById } from '../game-state/gameData';
import {
  type ParticipantStatus,
  computeTeleportDestination,
  consumeAbilityKnockback,
  getParticipantStatus,
  isPointOnEnemySnowPatch,
  removeAbilityParticipant,
  triggerLocalAbilityEffect,
  triggerSnowSlipEffect,
  updateAbilityParticipant,
} from './abilityBus';

interface PlayerControllerProps {
  playerId: string;
  mapId: MapId;
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  victoryPoseId?: string;
  name: string;
  team: TeamColor;
  showName: boolean;
  canMove: boolean;
  qualified: boolean;
  eliminated: boolean;
  checkpointIndex: number;
  spectatorIndex: number;
  spectatorOverview: boolean;
  spawnOffset: [number, number, number];
  inputRef: React.MutableRefObject<InputState>;
  onEliminated: () => void;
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
  onProgressUpdate?: (z: number) => void;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

const INITIAL_STATUS: ParticipantStatus = {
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

function statusChanged(a: ParticipantStatus, b: ParticipantStatus): boolean {
  return (
    a.blinded !== b.blinded ||
    a.shaken !== b.shaken ||
    a.trappedInBalloon !== b.trappedInBalloon ||
    a.vanished !== b.vanished ||
    a.turboBoosting !== b.turboBoosting ||
    a.speedBoosted !== b.speedBoosted ||
    a.zeroGravity !== b.zeroGravity ||
    a.howlHighlighted !== b.howlHighlighted ||
    a.howlRadar !== b.howlRadar ||
    a.wobbled !== b.wobbled ||
    a.snowSlipped !== b.snowSlipped ||
    a.shieldType !== b.shieldType
  );
}

export const PlayerController: React.FC<PlayerControllerProps> = ({
  playerId,
  mapId,
  characterId = 'char-classic',
  skinId,
  hatId,
  costumeId = 'costume-none',
  faceId = 'face-classic',
  celebrationId = 'celeb-cheer',
  victoryPoseId = 'pose-champion',
  name,
  team,
  showName,
  canMove,
  qualified,
  eliminated,
  checkpointIndex,
  spectatorIndex,
  spectatorOverview,
  spawnOffset,
  inputRef,
  onEliminated,
  onUseAbility,
  onAbilityCooldownUpdate,
  onLocalStatusUpdate,
  onSpectatorLabelChange,
  onSyncPose,
  onProgressUpdate,
}) => {
  const course = COURSE_DATA[mapId];
  const characterDef = getCharacterById(characterId);
  const rbRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const { rapier, world } = useRapier();
  const { camera } = useThree();

  const yawRef = useRef(Math.PI);
  const animRef = useRef<CharacterAnimState>('idle');
  const [animState, setAnimState] = React.useState<CharacterAnimState>('idle');
  const [statusFlags, setStatusFlags] = React.useState<ParticipantStatus>(INITIAL_STATUS);
  const statusFlagsRef = useRef<ParticipantStatus>(INITIAL_STATUS);

  const coyoteTimerRef = useRef(0);
  const jumpBufferRef = useRef(0);
  const prevJumpRef = useRef(false);
  const prevDiveRef = useRef(false);
  const prevAbilityRef = useRef(false);
  const diveTimerRef = useRef(0);
  const diveCooldownRef = useRef(0);
  const sliceTimerRef = useRef(0);
  const sliceDirRef = useRef(new THREE.Vector2(0, -1));
  const knockbackStunRef = useRef(0);
  const abilityCooldownRef = useRef(0);
  const lastReportedCooldownRef = useRef(-1);
  const lastTrailParticleRef = useRef(0);
  const lastBoosterAudioRef = useRef(0);
  const lastSyncRef = useRef(0);
  const eliminatedSentRef = useRef(false);
  const camInitRef = useRef(false);
  const lastSpectateLabelRef = useRef<string | null>(null);
  const wasGroundedRef = useRef(true);
  const prevVelYRef = useRef(0);
  const lastFootstepDustRef = useRef(0);
  const landCamDipRef = useRef(0);
  const lastFovRef = useRef(58);

  const spawnPos: [number, number, number] = [
    course.spawnCenter[0] + spawnOffset[0],
    course.spawnCenter[1] + spawnOffset[1],
    course.spawnCenter[2] + spawnOffset[2],
  ];

  useEffect(() => {
    eliminatedSentRef.current = false;
    camInitRef.current = false;
    wasGroundedRef.current = true;
    prevVelYRef.current = 0;
    landCamDipRef.current = 0;
    yawRef.current = Math.PI;
    abilityCooldownRef.current = 0;
    sliceTimerRef.current = 0;
    lastReportedCooldownRef.current = 0;
    onAbilityCooldownUpdate?.(0);
    if (rbRef.current) {
      rbRef.current.setTranslation({ x: spawnPos[0], y: spawnPos[1], z: spawnPos[2] }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId]);

  useEffect(() => {
    return () => {
      removeAbilityParticipant(playerId);
    };
  }, [playerId]);

  useEffect(() => {
    if (!onSyncPose) return;
    return colyseusClient.onPoseCorrection(([cx, cy, cz]) => {
      if (rbRef.current) {
        rbRef.current.setTranslation({ x: cx, y: cy, z: cz }, true);
        rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
    });
  }, [onSyncPose]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const rb = rbRef.current;
    if (!rb) return;

    const pos = rb.translation();
    const vel = rb.linvel();
    const yaw = inputRef.current.cameraYaw;
    const pitch = THREE.MathUtils.clamp(inputRef.current.cameraPitch, 0.12, 1.05);

    updateAbilityParticipant(
      playerId,
      name,
      false,
      true,
      team,
      pos.x,
      pos.y,
      pos.z,
      !eliminated && !qualified
    );

    if (canMove && !qualified && !eliminated && isPointOnEnemySnowPatch(pos.x, pos.y, pos.z, playerId, team)) {
      triggerSnowSlipEffect(playerId, 1400);
    }

    const effectStatus = getParticipantStatus(playerId);
    if (statusChanged(effectStatus, statusFlagsRef.current)) {
      statusFlagsRef.current = effectStatus;
      setStatusFlags(effectStatus);
      onLocalStatusUpdate?.(effectStatus);
    }

    const isSpectating = qualified || eliminated;
    if (isSpectating) {
      const targets = getActiveSpectatorTargets();
      if (spectatorOverview || targets.length === 0) {
        const label = 'Arena Overview';
        if (lastSpectateLabelRef.current !== label) {
          lastSpectateLabelRef.current = label;
          onSpectatorLabelChange?.(label);
        }
        const orbitYaw = state.clock.elapsedTime * 0.25 + yaw;
        const centerZ = course.isSurvivalArena ? 0 : (course.finishZ ?? -120) * 0.5;
        _camTarget.set(0, course.isSurvivalArena ? 2 : 5, centerZ);
        _camDesired.set(
          Math.sin(orbitYaw) * 28,
          course.isSurvivalArena ? 18 : 24,
          centerZ + Math.cos(orbitYaw) * 28
        );
      } else {
        const chosen = targets[((spectatorIndex % targets.length) + targets.length) % targets.length];
        if (lastSpectateLabelRef.current !== chosen.name) {
          lastSpectateLabelRef.current = chosen.name;
          onSpectatorLabelChange?.(chosen.name);
        }
        const dist = 9.2;
        _camTarget.set(chosen.position.x, chosen.position.y + 1.1, chosen.position.z);
        const horizDist = Math.cos(pitch) * dist;
        const vertDist = Math.sin(pitch) * dist;
        _camDesired.set(
          _camTarget.x + Math.sin(yaw) * horizDist,
          _camTarget.y + vertDist,
          _camTarget.z + Math.cos(yaw) * horizDist
        );
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 8, dt);
      camera.lookAt(_camTarget);
    } else {
      if (lastSpectateLabelRef.current !== null) {
        lastSpectateLabelRef.current = null;
        onSpectatorLabelChange?.(null);
      }
      const dist = 8.6;
      const shakeX = effectStatus.shaken ? Math.sin(state.clock.elapsedTime * 54) * 0.28 : 0;
      const shakeY = effectStatus.shaken ? Math.cos(state.clock.elapsedTime * 47) * 0.22 : 0;
      landCamDipRef.current = THREE.MathUtils.damp(landCamDipRef.current, 0, 14, dt);
      _camTarget.set(pos.x + shakeX, pos.y + 1.1 + shakeY - landCamDipRef.current, pos.z);
      const horizDist = Math.cos(pitch) * dist;
      const vertDist = Math.sin(pitch) * dist;
      _camDesired.set(
        _camTarget.x + Math.sin(yaw) * horizDist,
        _camTarget.y + vertDist,
        _camTarget.z + Math.cos(yaw) * horizDist
      );

      if (!camInitRef.current) {
        camera.position.copy(_camDesired);
        camInitRef.current = true;
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 12, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 10, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 12, dt);
      }
      camera.lookAt(_camTarget);
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const turboOrDive =
        !isSpectating &&
        (diveTimerRef.current > 0 || sliceTimerRef.current > 0 || effectStatus.turboBoosting);
      const fastRun =
        !isSpectating && (effectStatus.speedBoosted || Math.hypot(vel.x, vel.z) > 12.2);
      const desiredFov = turboOrDive ? 64.5 : fastRun ? 61.2 : 58;
      const nextFov = THREE.MathUtils.damp(camera.fov, desiredFov, 7, dt);
      if (Math.abs(nextFov - lastFovRef.current) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
        lastFovRef.current = nextFov;
      }
    }

    if (eliminated) return;

    // Fall / Elimination / Checkpoint Respawn
    if (pos.y < course.fallY) {
      if (course.isSurvivalArena) {
        if (!eliminatedSentRef.current) {
          eliminatedSentRef.current = true;
          soundEngine.playEliminated();
          onEliminated();
        }
        return;
      } else {
        const cp = course.checkpoints.find((c) => c.index === checkpointIndex);
        const rx = cp ? cp.position[0] : course.spawnCenter[0] + spawnOffset[0];
        const ry = cp ? cp.position[1] + 2.4 : course.spawnCenter[1] + 2.0;
        const rz = cp ? cp.position[2] : course.spawnCenter[2] + spawnOffset[2];
        rb.setTranslation({ x: rx, y: ry, z: rz }, true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        spawnParticles([rx, ry, rz], '#38BDF8', 12);
        soundEngine.playCollision(0.6);
        return;
      }
    }

    if (onProgressUpdate) {
      onProgressUpdate(pos.z);
    }

    // Ground detection raycast slightly inside capsule bottom
    const ray = new rapier.Ray({ x: pos.x, y: pos.y - 0.55, z: pos.z }, { x: 0, y: -1, z: 0 });
    const hit = world.castRay(ray, 0.42, true, undefined, undefined, undefined, rb);
    const grounded = hit !== null;
    if (grounded && !wasGroundedRef.current && prevVelYRef.current < -4.2) {
      spawnParticles([pos.x, pos.y - 0.72, pos.z], '#F1F5F9', 8, {
        spreadMin: 1.5,
        spreadMax: 3.4,
        upMin: 0.6,
        upMax: 1.9,
        sizeMin: 0.055,
        sizeMax: 0.11,
        lifeMin: 0.26,
        lifeMax: 0.44,
        gravity: 7,
        yJitter: 0.08,
      });
      landCamDipRef.current = THREE.MathUtils.clamp(-prevVelYRef.current * 0.022, 0.08, 0.34);
      if (prevVelYRef.current < -6.5) {
        soundEngine.playCollision(0.24);
      }
    }
    wasGroundedRef.current = grounded;
    prevVelYRef.current = vel.y;

    let onSlippery = effectStatus.snowSlipped;
    if (hit && hit.collider) {
      const parentObj = hit.collider.parent();
      const ud = (parentObj as unknown as { userData?: { slippery?: boolean } })?.userData;
      if (ud?.slippery) onSlippery = true;
    }

    if (grounded) {
      coyoteTimerRef.current = 0.14;
    } else {
      coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt);
    }

    diveTimerRef.current = Math.max(0, diveTimerRef.current - dt);
    diveCooldownRef.current = Math.max(0, diveCooldownRef.current - dt);
    sliceTimerRef.current = Math.max(0, sliceTimerRef.current - dt);
    knockbackStunRef.current = Math.max(0, knockbackStunRef.current - dt);
    abilityCooldownRef.current = Math.max(0, abilityCooldownRef.current - dt);

    const roundedCd = Math.ceil(abilityCooldownRef.current * 10) / 10;
    if (
      Math.abs(roundedCd - lastReportedCooldownRef.current) >= 0.1 ||
      (roundedCd === 0 && lastReportedCooldownRef.current !== 0)
    ) {
      lastReportedCooldownRef.current = roundedCd;
      onAbilityCooldownUpdate?.(roundedCd);
    }

    const input = inputRef.current;
    const jumpEdge = input.jumpPressed && !prevJumpRef.current;
    prevJumpRef.current = input.jumpPressed;
    const diveEdge = input.divePressed && !prevDiveRef.current;
    prevDiveRef.current = input.divePressed;
    const abilityEdge =
      (input.abilityPressed && !prevAbilityRef.current) || Boolean(input.abilityQueued);
    prevAbilityRef.current = input.abilityPressed;
    if (canMove && !qualified && input.abilityQueued) {
      input.abilityQueued = false;
    }

    if (jumpEdge) {
      jumpBufferRef.current = 0.14;
    } else {
      jumpBufferRef.current = Math.max(0, jumpBufferRef.current - dt);
    }

    let nextVx = vel.x;
    let nextVy = vel.y;
    let nextVz = vel.z;

    if (canMove && !qualified) {
      let teleportedThisFrame = false;

      _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_right, input.moveX);
      _moveDir.addScaledVector(_forward, input.moveZ);
      const preMoveMag = Math.min(1, _moveDir.length());
      if (preMoveMag > 0.05) {
        _moveDir.normalize();
      }
      const chosenDirX = preMoveMag > 0.05 ? _moveDir.x : Math.sin(yawRef.current);
      const chosenDirZ = preMoveMag > 0.05 ? _moveDir.z : Math.cos(yawRef.current);

      if (
        abilityEdge &&
        characterDef.abilityId !== 'none' &&
        abilityCooldownRef.current <= 0 &&
        !effectStatus.trappedInBalloon
      ) {
        abilityCooldownRef.current = characterDef.cooldownSec;
        lastReportedCooldownRef.current = characterDef.cooldownSec;
        onAbilityCooldownUpdate?.(characterDef.cooldownSec);
        soundEngine.playAbility(characterDef.abilityId);
        spawnParticles([pos.x, pos.y + 0.5, pos.z], characterDef.accentColor, 16);

        let targetPos: [number, number, number] | undefined;
        if (characterDef.abilityId === 'teleport') {
          targetPos = computeTeleportDestination(mapId, pos, checkpointIndex);
          rb.setTranslation({ x: targetPos[0], y: targetPos[1], z: targetPos[2] }, true);
          rb.setLinvel({ x: 0, y: 0.6, z: 0 }, true);
          spawnParticles(targetPos, '#FACC15', 22);
          nextVx = 0;
          nextVy = 0.6;
          nextVz = 0;
          teleportedThisFrame = true;
        } else if (characterDef.abilityId === 'bunnyBounce') {
          nextVy = 18.2;
          coyoteTimerRef.current = 0;
          jumpBufferRef.current = 0;
          spawnParticles([pos.x, pos.y - 0.5, pos.z], '#F472B6', 18);
          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        } else if (characterDef.abilityId === 'swiftSlice') {
          targetPos = [pos.x + chosenDirX * 7.5, pos.y, pos.z + chosenDirZ * 7.5];
          sliceTimerRef.current = 0.36;
          sliceDirRef.current.set(chosenDirX, chosenDirZ);
          yawRef.current = Math.atan2(chosenDirX, chosenDirZ);
          nextVx = chosenDirX * 22.0;
          nextVz = chosenDirZ * 22.0;
          nextVy = Math.max(nextVy, 2.4);
          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        } else if (characterDef.abilityId === 'turboDash') {
          targetPos = [pos.x + chosenDirX * 9.0, pos.y, pos.z + chosenDirZ * 9.0];
          nextVx = chosenDirX * 16.5;
          nextVz = chosenDirZ * 16.5;
          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        } else if (characterDef.abilityId === 'mirrorDouble') {
          targetPos = [pos.x + chosenDirX * 14.0, pos.y, pos.z + chosenDirZ * 14.0];
        }

        if (onUseAbility) {
          onUseAbility([pos.x, pos.y, pos.z], targetPos);
        } else {
          triggerLocalAbilityEffect(
            playerId,
            name,
            characterDef.id,
            [pos.x, pos.y, pos.z],
            team,
            targetPos
          );
        }
      }

      const pendingKb = consumeAbilityKnockback(playerId);
      if (pendingKb) {
        nextVx = pendingKb.vx;
        nextVy = pendingKb.vy;
        nextVz = pendingKb.vz;
        knockbackStunRef.current =
          pendingKb.kind === 'dinoStomp'
            ? 0.24
            : pendingKb.kind === 'dragonBurst'
            ? 0.32
            : 0.45;
        const pColor =
          pendingKb.kind === 'dinoStomp'
            ? '#4ADE80'
            : pendingKb.kind === 'dragonBurst'
            ? '#FB923C'
            : '#22C55E';
        spawnParticles([pos.x, pos.y + 0.4, pos.z], pColor, 14);
        soundEngine.playBounce();
        rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
      } else if (!teleportedThisFrame) {
        if (effectStatus.trappedInBalloon) {
          nextVx = vel.x * 0.85;
          nextVz = vel.z * 0.85;
          nextVy = pos.y < 10 ? 1.25 : 0.05;
          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        } else {
          if (preMoveMag > 0.05 && sliceTimerRef.current <= 0) {
            const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
            let diff = targetYaw - yawRef.current;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            yawRef.current += diff * Math.min(1, dt * 14);
          }

          let speedMod = effectStatus.blinded ? 0.78 : effectStatus.shaken ? 0.88 : 1.0;
          if (effectStatus.turboBoosting) speedMod *= 1.44;
          else if (effectStatus.speedBoosted) speedMod *= 1.24;
          if (effectStatus.wobbled) speedMod *= 0.86;

          const maxSpeed = 10.6 * speedMod;
          const accel = onSlippery ? 3.2 : grounded ? 14 : effectStatus.zeroGravity ? 9.5 : 7.5;
          const targetVx = _moveDir.x * maxSpeed * preMoveMag;
          const targetVz = _moveDir.z * maxSpeed * preMoveMag;

          if (sliceTimerRef.current > 0) {
            nextVx = sliceDirRef.current.x * 21.0;
            nextVz = sliceDirRef.current.y * 21.0;
          } else if (diveTimerRef.current <= 0 && knockbackStunRef.current <= 0) {
            nextVx = THREE.MathUtils.lerp(vel.x, targetVx, Math.min(1, dt * accel));
            nextVz = THREE.MathUtils.lerp(vel.z, targetVz, Math.min(1, dt * accel));
          }

          if (effectStatus.shaken) {
            nextVx += Math.sin(state.clock.elapsedTime * 34) * 0.85;
            nextVz += Math.cos(state.clock.elapsedTime * 29) * 0.85;
          }
          if (effectStatus.wobbled) {
            nextVx += Math.sin(state.clock.elapsedTime * 20) * 1.1;
            nextVz += Math.cos(state.clock.elapsedTime * 17) * 0.9;
          }

          if (effectStatus.zeroGravity && !grounded) {
            nextVy = Math.max(nextVy + 13.8 * dt, -5.6);
          }

          if (
            (effectStatus.turboBoosting || sliceTimerRef.current > 0 || effectStatus.snowSlipped) &&
            state.clock.elapsedTime - lastTrailParticleRef.current > 0.08
          ) {
            lastTrailParticleRef.current = state.clock.elapsedTime;
            spawnParticles(
              [pos.x, pos.y - 0.1, pos.z],
              sliceTimerRef.current > 0
                ? '#FACC15'
                : effectStatus.turboBoosting
                ? '#22D3EE'
                : '#E0F2FE',
              4
            );
          }

          if (jumpBufferRef.current > 0 && coyoteTimerRef.current > 0 && diveTimerRef.current <= 0) {
            nextVy = effectStatus.zeroGravity ? 13.6 : 11.8;
            coyoteTimerRef.current = 0;
            jumpBufferRef.current = 0;
            spawnParticles(
              [pos.x, pos.y - 0.72, pos.z],
              effectStatus.zeroGravity ? '#93C5FD' : '#FFFFFF',
              7
            );
            soundEngine.playJump();
          }

          if (diveEdge && diveCooldownRef.current <= 0) {
            diveTimerRef.current = 0.48;
            diveCooldownRef.current = 0.72;
            const fx = preMoveMag > 0.05 ? _moveDir.x : Math.sin(yawRef.current);
            const fz = preMoveMag > 0.05 ? _moveDir.z : Math.cos(yawRef.current);
            nextVx = fx * 14.5;
            nextVz = fz * 14.5;
            nextVy = Math.max(nextVy, 4.8);
            spawnParticles([pos.x, pos.y, pos.z], '#FACC15', 10);
            soundEngine.playDive();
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
            const nowMs = performance.now();
            if (nowMs - lastBoosterAudioRef.current > 450) {
              lastBoosterAudioRef.current = nowMs;
              spawnParticles([pos.x, pos.y + 0.1, pos.z], '#22D3EE', 10);
              soundEngine.playBounce();
            }
          }

          rb.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
        }
      }
    } else if (qualified) {
      rb.setLinvel({ x: vel.x * 0.88, y: vel.y, z: vel.z * 0.88 }, true);
    }

    const horizSpeed = Math.hypot(nextVx, nextVz);
    if (
      grounded &&
      horizSpeed > 5.8 &&
      diveTimerRef.current <= 0 &&
      !qualified &&
      state.clock.elapsedTime - lastFootstepDustRef.current > 0.17
    ) {
      lastFootstepDustRef.current = state.clock.elapsedTime;
      spawnParticles([pos.x, pos.y - 0.72, pos.z], '#E2E8F0', 2, {
        spreadMin: 0.6,
        spreadMax: 1.7,
        upMin: 0.45,
        upMax: 1.3,
        sizeMin: 0.045,
        sizeMax: 0.085,
        lifeMin: 0.22,
        lifeMax: 0.36,
        gravity: 6,
        yJitter: 0.06,
      });
    }

    let nextAnim: CharacterAnimState = 'idle';
    if (qualified) {
      nextAnim = 'celebrate';
    } else if (diveTimerRef.current > 0 || sliceTimerRef.current > 0) {
      nextAnim = 'dive';
    } else if (!grounded) {
      nextAnim = nextVy < -5.5 ? 'fall' : 'jump';
    } else if (horizSpeed > 1.0) {
      nextAnim = 'run';
    }

    if (nextAnim !== animRef.current) {
      animRef.current = nextAnim;
      setAnimState(nextAnim);
    }

    if (visualRef.current) {
      visualRef.current.rotation.y = yawRef.current;
    }

    if (onSyncPose && state.clock.elapsedTime - lastSyncRef.current >= 0.05) {
      lastSyncRef.current = state.clock.elapsedTime;
      onSyncPose(
        [pos.x, pos.y, pos.z],
        yawRef.current,
        [nextVx, nextVy, nextVz],
        nextAnim
      );
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={spawnPos}
      colliders={false}
      enabledRotations={[false, false, false]}
      ccd
      mass={1.2}
      linearDamping={0.35}
      userData={{ isLocal: true, participantId: playerId }}
    >
      <CapsuleCollider
        args={[0.38, characterDef.bodyType === 'heavy' ? 0.5 : 0.42]}
        friction={0.18}
        restitution={0.05}
      />
      <group ref={visualRef}>
        <CharacterModel
          characterId={characterId}
          skinId={skinId}
          hatId={hatId}
          costumeId={costumeId}
          faceId={faceId}
          celebrationId={celebrationId}
          victoryPoseId={victoryPoseId}
          animState={animState}
          team={team}
          name={name}
          showName={showName}
          isLocal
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
