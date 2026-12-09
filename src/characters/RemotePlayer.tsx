import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MultiplayerPlayerInfo } from '../game-state/types';
import { CharacterModel } from './CharacterModel';
import { removeSpectatorTarget, updateSpectatorTarget } from './spectatorRegistry';
import {
  type ParticipantStatus,
  getParticipantStatus,
  removeAbilityParticipant,
  updateAbilityParticipant,
} from './abilityBus';

interface RemotePlayerProps {
  player: MultiplayerPlayerInfo;
  showName: boolean;
}

const INITIAL_REMOTE_STATUS: ParticipantStatus = {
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

function remoteStatusChanged(a: ParticipantStatus, b: ParticipantStatus): boolean {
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

export const RemotePlayer: React.FC<RemotePlayerProps> = ({ player, showName }) => {
  const groupRef = useRef<THREE.Group>(null);
  const currentYawRef = useRef(player.rotationY);
  const [statusFlags, setStatusFlags] = useState<ParticipantStatus>(INITIAL_REMOTE_STATUS);
  const statusFlagsRef = useRef<ParticipantStatus>(INITIAL_REMOTE_STATUS);

  useEffect(() => {
    return () => {
      removeSpectatorTarget(player.id);
      removeAbilityParticipant(player.id);
    };
  }, [player.id]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const [tx, ty, tz] = player.position;
    const [vx, vy, vz] = player.velocity;

    // Gentle dead-reckoning + exponential damping for smooth latency compensation
    const targetX = tx + vx * 0.025;
    const targetY = ty + vy * 0.015;
    const targetZ = tz + vz * 0.025;

    g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 14, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 14, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 14, dt);

    let diff = player.rotationY - currentYawRef.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    currentYawRef.current += diff * Math.min(1, dt * 14);
    g.rotation.y = currentYawRef.current;

    updateSpectatorTarget(
      player.id,
      player.isBot ? `[AI] ${player.name}` : player.name,
      g.position.x,
      g.position.y,
      g.position.z,
      !player.eliminated && !player.qualified
    );

    updateAbilityParticipant(
      player.id,
      player.name,
      player.isBot,
      false,
      player.team,
      g.position.x,
      g.position.y,
      g.position.z,
      !player.eliminated && !player.qualified
    );

    const effectStatus = getParticipantStatus(player.id);
    if (remoteStatusChanged(effectStatus, statusFlagsRef.current)) {
      statusFlagsRef.current = effectStatus;
      setStatusFlags(effectStatus);
    }
  });

  if (player.eliminated) return null;

  return (
    <group ref={groupRef} position={player.position}>
      <CharacterModel
        characterId={player.characterId}
        skinId={player.skinId}
        hatId={player.hatId}
        costumeId={player.costumeId}
        faceId={player.faceId}
        celebrationId={player.celebrationId}
        victoryPoseId={player.victoryPoseId}
        animState={player.animState}
        team={player.team}
        name={player.name}
        showName={showName}
        isBot={player.isBot}
        qualified={player.qualified}
        eliminated={player.eliminated}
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
  );
};
