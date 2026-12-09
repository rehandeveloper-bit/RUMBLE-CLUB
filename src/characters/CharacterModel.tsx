import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  getCelebrationById,
  getCharacterById,
  getCostumeById,
  getFaceById,
  getSkinById,
  getVictoryPoseById,
} from '../game-state/gameData';
import type { CharacterAnimState, TeamColor } from '../game-state/types';
import { getContactShadowTexture } from '../scenes/textures';

const _charWorldPos = new THREE.Vector3();
const _charWorldQuat = new THREE.Quaternion();
const _charEuler = new THREE.Euler();

export interface CharacterModelProps {
  characterId?: string;
  skinId: string;
  hatId?: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  victoryPoseId?: string;
  animState: CharacterAnimState;
  team?: TeamColor;
  name?: string;
  showName?: boolean;
  isLocal?: boolean;
  isBot?: boolean;
  qualified?: boolean;
  eliminated?: boolean;
  trappedInBalloon?: boolean;
  blinded?: boolean;
  shaken?: boolean;
  vanished?: boolean;
  shieldType?: 'bamboo' | 'royal' | null;
  howlHighlighted?: boolean;
  zeroGravity?: boolean;
  turboBoosting?: boolean;
  snowSlipped?: boolean;
  wobbled?: boolean;
  scale?: number;
}

export const CharacterModel: React.FC<CharacterModelProps> = ({
  characterId = 'char-classic',
  skinId,
  hatId = 'hat-none',
  costumeId = 'costume-none',
  faceId = 'face-classic',
  celebrationId = 'celeb-cheer',
  victoryPoseId = 'pose-champion',
  animState,
  team = null,
  name,
  showName = false,
  isLocal = false,
  isBot = false,
  qualified = false,
  eliminated = false,
  trappedInBalloon = false,
  blinded = false,
  shaken = false,
  vanished = false,
  shieldType = null,
  howlHighlighted = false,
  zeroGravity = false,
  turboBoosting = false,
  snowSlipped = false,
  wobbled = false,
  scale = 1,
}) => {
  const character = useMemo(() => getCharacterById(characterId), [characterId]);
  const isHeavy = character.bodyType === 'heavy';
  const skin = useMemo(() => getSkinById(skinId), [skinId]);
  const costume = useMemo(() => getCostumeById(costumeId), [costumeId]);
  const face = useMemo(() => getFaceById(faceId), [faceId]);
  const celebration = useMemo(() => getCelebrationById(celebrationId), [celebrationId]);
  const victoryPose = useMemo(() => getVictoryPoseById(victoryPoseId), [victoryPoseId]);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);

  const bodyGroupRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const propellerRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const balloonRef = useRef<THREE.Group>(null);
  const ghostOrbitRef = useRef<THREE.Group>(null);
  const voidOrbRef = useRef<THREE.Group>(null);
  const portalRingRef = useRef<THREE.Group>(null);
  const boostArrowsRef = useRef<THREE.Group>(null);
  const heartRingsRef = useRef<THREE.Group>(null);
  const shieldGroupRef = useRef<THREE.Group>(null);
  const howlMarkerRef = useRef<THREE.Group>(null);

  const prevAnimRef = useRef<CharacterAnimState>(animState);
  const posInitRef = useRef(false);
  const prevWorldPosRef = useRef(new THREE.Vector3());
  const prevWorldYawRef = useRef(0);
  const smoothSpeedRef = useRef(0);
  const smoothVelYRef = useRef(0);
  const smoothTurnRef = useRef(0);
  const stridePhaseRef = useRef(0);
  const squashYRef = useRef(1);
  const diveElapsedRef = useRef(0);
  const wasAirborneRef = useRef(false);

  const isCustomHero = characterId !== 'char-classic';
  const isArman = characterId === 'char-arman';
  const isZishan = characterId === 'char-zishan';
  const isGolu = characterId === 'char-golu';
  const isShreyanshi = characterId === 'char-shreyanshi';
  const isKritika = characterId === 'char-kritika';
  const isShadowNinja = characterId === 'char-shadow-ninja';
  const isCyberMax = characterId === 'char-cyber-max';
  const isDragonBoy = characterId === 'char-dragon-boy';
  const isPandaBoy = characterId === 'char-panda-boy';
  const isKanish = characterId === 'char-kanish';
  const isKingGamer = characterId === 'char-king-gamer';
  const isClown = characterId === 'char-clown';
  const isDisha = characterId === 'char-disha';
  const isWolfBoy = characterId === 'char-wolf-boy';
  const isSpaceHero = characterId === 'char-space-hero';
  const isSamurai = characterId === 'char-samurai';
  const isSanta = characterId === 'char-santa';
  const isAgent47 = characterId === 'char-agent-47';
  const isMahi = characterId === 'char-mahi';

  const bodyColor = useMemo(() => {
    if (team === 'red') return '#EF4444';
    if (team === 'blue') return '#3B82F6';
    if (isArman) return '#111827';
    if (isZishan) return '#E0F2FE';
    if (isGolu) return '#EF4444';
    if (isShreyanshi) return '#EC4899';
    if (isKritika) return '#F8FAFC';
    if (isShadowNinja) return '#18181B';
    if (isCyberMax) return '#2563EB';
    if (isDragonBoy) return '#DC2626';
    if (isPandaBoy) return '#F8FAFC';
    if (isKanish) return '#22C55E';
    if (isKingGamer) return '#B91C1C';
    if (isClown) return '#FACC15';
    if (isDisha) return '#F472B6';
    if (isWolfBoy) return '#64748B';
    if (isSpaceHero) return '#F8FAFC';
    if (isSamurai) return '#B91C1C';
    if (isSanta) return '#DC2626';
    if (isAgent47) return '#090D16';
    if (isMahi) return '#9333EA';
    return skin.primaryColor;
  }, [
    team,
    isArman,
    isZishan,
    isGolu,
    isShreyanshi,
    isKritika,
    isShadowNinja,
    isCyberMax,
    isDragonBoy,
    isPandaBoy,
    isKanish,
    isKingGamer,
    isClown,
    isDisha,
    isWolfBoy,
    isSpaceHero,
    isSamurai,
    isSanta,
    isAgent47,
    isMahi,
    skin.primaryColor,
  ]);

  const legColor = useMemo(() => {
    if (team === 'red') return '#991B1B';
    if (team === 'blue') return '#1D4ED8';
    if (isArman || isGolu || isShreyanshi || isAgent47) return '#0F172A';
    if (isZishan) return '#BAE6FD';
    if (isKritika || isSpaceHero) return '#F8FAFC';
    if (isShadowNinja) return '#09090B';
    if (isCyberMax) return '#1E293B';
    if (isDragonBoy) return '#991B1B';
    if (isPandaBoy) return '#1E293B';
    if (isKanish) return '#16A34A';
    if (isKingGamer) return '#1E293B';
    if (isClown) return '#38BDF8';
    if (isDisha) return '#FBCFE8';
    if (isWolfBoy) return '#334155';
    if (isSamurai) return '#1E293B';
    if (isSanta) return '#991B1B';
    if (isMahi) return '#EC4899';
    return skin.primaryColor;
  }, [
    team,
    isArman,
    isZishan,
    isGolu,
    isShreyanshi,
    isKritika,
    isShadowNinja,
    isCyberMax,
    isDragonBoy,
    isPandaBoy,
    isKanish,
    isKingGamer,
    isClown,
    isDisha,
    isWolfBoy,
    isSpaceHero,
    isSamurai,
    isSanta,
    isAgent47,
    isMahi,
    skin.primaryColor,
  ]);

  const shoeColor = useMemo(() => {
    if (isArman) return '#F8FAFC';
    if (isGolu) return '#EF4444';
    if (isShreyanshi) return '#EC4899';
    if (isKritika || isSanta || isAgent47) return '#0F172A';
    if (isShadowNinja) return '#7E22CE';
    if (isCyberMax) return '#22D3EE';
    if (isDragonBoy) return '#F59E0B';
    if (isPandaBoy) return '#0F172A';
    if (isKanish) return '#FACC15';
    if (isKingGamer) return '#FACC15';
    if (isClown) return '#EF4444';
    if (isDisha) return '#EC4899';
    if (isWolfBoy) return '#1E293B';
    if (isSpaceHero) return '#2563EB';
    if (isSamurai) return '#F59E0B';
    if (isMahi) return '#22D3EE';
    return skin.accentColor;
  }, [
    isArman,
    isGolu,
    isShreyanshi,
    isKritika,
    isShadowNinja,
    isCyberMax,
    isDragonBoy,
    isPandaBoy,
    isKanish,
    isKingGamer,
    isClown,
    isDisha,
    isWolfBoy,
    isSpaceHero,
    isSamurai,
    isSanta,
    isAgent47,
    isMahi,
    skin.accentColor,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const safeDt = Math.max(dt, 0.001);
    const t = state.clock.elapsedTime;
    const body = bodyGroupRef.current;
    const lArm = leftArmRef.current;
    const rArm = rightArmRef.current;
    const lLeg = leftLegRef.current;
    const rLeg = rightLegRef.current;

    if (!body || !lArm || !rArm || !lLeg || !rLeg) return;

    // Infer world-space horizontal speed, vertical velocity, and turn rate without React re-renders
    body.getWorldPosition(_charWorldPos);
    body.getWorldQuaternion(_charWorldQuat);
    _charEuler.setFromQuaternion(_charWorldQuat, 'YXZ');

    if (!posInitRef.current) {
      prevWorldPosRef.current.copy(_charWorldPos);
      prevWorldYawRef.current = _charEuler.y;
      posInitRef.current = true;
    } else {
      const vx = (_charWorldPos.x - prevWorldPosRef.current.x) / safeDt;
      const vz = (_charWorldPos.z - prevWorldPosRef.current.z) / safeDt;
      const vy = (_charWorldPos.y - prevWorldPosRef.current.y) / safeDt;
      const rawSpeed = Math.min(28, Math.hypot(vx, vz));
      const rawVelY = THREE.MathUtils.clamp(vy, -26, 26);

      let dyaw = _charEuler.y - prevWorldYawRef.current;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      const rawTurn = THREE.MathUtils.clamp(dyaw / safeDt, -8, 8);

      smoothSpeedRef.current = THREE.MathUtils.damp(smoothSpeedRef.current, rawSpeed, 14, dt);
      smoothVelYRef.current = THREE.MathUtils.damp(smoothVelYRef.current, rawVelY, 16, dt);
      smoothTurnRef.current = THREE.MathUtils.damp(smoothTurnRef.current, rawTurn, 12, dt);

      prevWorldPosRef.current.copy(_charWorldPos);
      prevWorldYawRef.current = _charEuler.y;
    }

    // Trigger expressive squash-and-stretch on takeoff and landing transitions
    if (prevAnimRef.current !== animState) {
      if (animState === 'jump') {
        squashYRef.current = 1.24;
      } else if (animState === 'dive') {
        squashYRef.current = 1.2;
        diveElapsedRef.current = 0;
      } else if (wasAirborneRef.current && (animState === 'run' || animState === 'idle')) {
        squashYRef.current = smoothVelYRef.current < -5.5 ? 0.72 : 0.8;
      }
      prevAnimRef.current = animState;
    }
    wasAirborneRef.current = animState === 'jump' || animState === 'fall' || animState === 'dive';
    squashYRef.current = THREE.MathUtils.damp(squashYRef.current, 1.0, 14, dt);

    let targetRotX = 0;
    let targetRotY = 0;
    let targetRotZ = 0;
    let targetPosY = isZishan ? 0.08 + Math.sin(t * 3.5) * 0.08 : -0.06;
    let targetScaleY = 1;
    let targetScaleXZ = 1;

    let targetLLegX = 0;
    let targetRLegX = 0;
    let targetLArmX = isGolu ? -0.45 : 0;
    let targetRArmX = isGolu ? -0.45 : 0;
    let targetLArmZ = isGolu ? 0.35 : 0.2;
    let targetRArmZ = isGolu ? -0.35 : -0.2;
    let limbDamp = 18;

    if (animState === 'run') {
      const effectiveSpeed = Math.max(smoothSpeedRef.current, turboBoosting ? 13 : 7.8);
      const speedRatio = THREE.MathUtils.clamp(effectiveSpeed / 10.6, 0.55, 1.55);
      const strideFreq = (turboBoosting ? 19 : 13.5) * (0.72 + 0.28 * speedRatio);
      stridePhaseRef.current += dt * strideFreq;
      const swing = Math.sin(stridePhaseRef.current);
      const bounce = Math.abs(Math.cos(stridePhaseRef.current));

      targetLLegX = swing * (0.75 + 0.2 * speedRatio);
      targetRLegX = -swing * (0.75 + 0.2 * speedRatio);
      targetLArmX = -swing * (0.68 + 0.18 * speedRatio);
      targetRArmX = swing * (0.68 + 0.18 * speedRatio);
      targetLArmZ = 0.28 + Math.abs(swing) * 0.08;
      targetRArmZ = -0.28 - Math.abs(swing) * 0.08;

      const turnBank = THREE.MathUtils.clamp(smoothTurnRef.current * 0.055, -0.22, 0.22);
      targetPosY = (isZishan ? 0.12 : -0.06) + bounce * 0.095;
      targetRotY = swing * 0.12;
      targetRotZ = swing * 0.065 - turnBank;
      targetRotX = turboBoosting ? 0.28 : 0.13 * speedRatio;
      limbDamp = 24;
    } else if (animState === 'jump') {
      const rising = smoothVelYRef.current > 1.0;
      if (rising) {
        targetLLegX = -0.58;
        targetRLegX = 0.28;
        targetLArmX = -0.48;
        targetRArmX = -0.48;
        targetLArmZ = 1.28;
        targetRArmZ = -1.28;
        targetRotX = -0.08;
        targetScaleY = 1.1;
        targetScaleXZ = 0.93;
      } else {
        targetLLegX = -0.24;
        targetRLegX = 0.42;
        targetLArmX = 0.12;
        targetRArmX = 0.12;
        targetLArmZ = 1.45;
        targetRArmZ = -1.45;
        targetRotX = 0.12;
        targetScaleY = 0.98;
        targetScaleXZ = 1.02;
      }
      limbDamp = 16;
    } else if (animState === 'dive') {
      diveElapsedRef.current += dt;
      const kick = Math.sin(diveElapsedRef.current * 28);
      const diveTwist =
        diveElapsedRef.current < 0.28
          ? Math.sin((diveElapsedRef.current / 0.28) * Math.PI) * 0.34
          : 0;
      targetRotX = 1.24;
      targetRotZ = diveTwist - THREE.MathUtils.clamp(smoothTurnRef.current * 0.04, -0.18, 0.18);
      targetPosY = 0.1;
      targetLArmX = -2.25;
      targetRArmX = -2.25;
      targetLArmZ = 0.24;
      targetRArmZ = -0.24;
      targetLLegX = 0.38 + kick * 0.28;
      targetRLegX = 0.38 - kick * 0.28;
      targetScaleY = 1.14;
      targetScaleXZ = 0.88;
      limbDamp = 22;
    } else if (animState === 'fall') {
      const flail = Math.sin(t * 21);
      targetLArmZ = 1.38 + flail * 0.55;
      targetRArmZ = -1.38 - flail * 0.55;
      targetLArmX = Math.cos(t * 16) * 0.62;
      targetRArmX = -Math.cos(t * 16) * 0.62;
      targetLLegX = flail * 0.78;
      targetRLegX = -flail * 0.78;
      targetRotX = -0.26 + Math.sin(t * 9) * 0.08;
      targetRotZ = Math.cos(t * 12) * 0.12;
      limbDamp = 22;
    } else if (animState === 'celebrate') {
      limbDamp = 16;
      if (celebration.style === 'spin') {
        targetPosY = -0.04 + Math.abs(Math.sin(t * 7)) * 0.28;
        targetRotY = t * 7.5;
        targetLArmZ = 1.65;
        targetRArmZ = -1.65;
        targetLLegX = 0.2;
        targetRLegX = -0.2;
      } else if (celebration.style === 'backflip') {
        targetPosY = 0.2 + Math.abs(Math.sin(t * 4.5)) * 0.4;
        targetRotX = -t * 6.5;
        targetLArmZ = 2.1;
        targetRArmZ = -2.1;
        targetLLegX = 0.55;
        targetRLegX = 0.55;
      } else if (celebration.style === 'disco') {
        const beat = Math.sin(t * 8);
        targetPosY = -0.06 + Math.abs(beat) * 0.16;
        targetRotZ = beat * 0.15;
        targetLArmZ = beat > 0 ? 2.4 : 0.35;
        targetRArmZ = beat > 0 ? -0.35 : -2.4;
        targetLArmX = beat * 0.35;
        targetRArmX = -beat * 0.35;
        targetLLegX = beat * 0.24;
        targetRLegX = -beat * 0.24;
      } else if (celebration.style === 'rocket') {
        targetPosY = 0.24 + Math.sin(t * 6) * 0.14;
        targetRotX = -0.08;
        targetLArmZ = 2.4;
        targetRArmZ = -0.45;
        targetLLegX = 0.15;
        targetRLegX = -0.15;
      } else {
        const hop = Math.abs(Math.sin(t * 9));
        targetPosY = (isZishan ? 0.1 : -0.06) + hop * 0.26;
        targetScaleY = 0.96 + hop * 0.1;
        targetLArmZ = isGolu ? 0.5 : 2.2 + Math.sin(t * 12) * 0.3;
        targetRArmZ = isGolu ? -0.5 : -2.2 - Math.sin(t * 12) * 0.3;
        targetLLegX = Math.sin(t * 9) * 0.28;
        targetRLegX = -Math.sin(t * 9) * 0.28;
      }
    } else if (animState === 'victory') {
      const sway = Math.sin(t * 2.8);
      limbDamp = 10;
      if (victoryPose.style === 'hero') {
        targetPosY = -0.12;
        targetRotX = 0.14;
        targetLArmZ = 0.75;
        targetLArmX = 0.4;
        targetRArmZ = -2.55;
        targetRArmX = -0.25;
        targetLLegX = -0.28;
        targetRLegX = 0.28;
        targetScaleY = 0.96;
        targetScaleXZ = 1.04;
      } else if (victoryPose.style === 'flex') {
        targetPosY = -0.04;
        targetLArmZ = 1.85 + sway * 0.08;
        targetRArmZ = -1.85 - sway * 0.08;
        targetLArmX = -0.5;
        targetRArmX = -0.5;
        targetScaleY = 1.04;
      } else if (victoryPose.style === 'zen') {
        targetPosY = 0.28 + Math.sin(t * 2.4) * 0.12;
        targetRotY = sway * 0.22;
        targetLArmZ = 0.9;
        targetRArmZ = -0.9;
        targetLArmX = -0.45;
        targetRArmX = -0.45;
        targetLLegX = 0.75;
        targetRLegX = 0.75;
      } else if (victoryPose.style === 'salute') {
        targetPosY = -0.05;
        targetLArmZ = 0.25;
        targetRArmZ = -2.25;
        targetRArmX = -0.65;
      } else {
        targetPosY = -0.05 + Math.abs(sway) * 0.06;
        targetLArmZ = 0.35;
        targetRArmZ = -2.35 + sway * 0.22;
      }
    } else {
      const breath = Math.sin(t * 3.2);
      const shift = Math.sin(t * 1.45);
      limbDamp = 12;
      targetLArmZ = (isGolu ? 0.35 : 0.2) + breath * 0.045;
      targetRArmZ = (isGolu ? -0.35 : -0.2) - breath * 0.045;
      targetRotZ = shift * 0.025;
      targetRotY = shift * 0.05;
      targetScaleY = 1 + breath * 0.028;
      targetScaleXZ = 1 - breath * 0.016;
    }

    lLeg.rotation.x = THREE.MathUtils.damp(lLeg.rotation.x, targetLLegX, limbDamp, dt);
    rLeg.rotation.x = THREE.MathUtils.damp(rLeg.rotation.x, targetRLegX, limbDamp, dt);
    lArm.rotation.x = THREE.MathUtils.damp(lArm.rotation.x, targetLArmX, limbDamp, dt);
    rArm.rotation.x = THREE.MathUtils.damp(rArm.rotation.x, targetRArmX, limbDamp, dt);
    lArm.rotation.z = THREE.MathUtils.damp(lArm.rotation.z, targetLArmZ, limbDamp, dt);
    rArm.rotation.z = THREE.MathUtils.damp(rArm.rotation.z, targetRArmZ, limbDamp, dt);

    if (wobbled) {
      targetRotZ += Math.sin(t * 17) * 0.28;
    }

    if (celebration.style === 'spin' && animState === 'celebrate') {
      body.rotation.y = targetRotY;
    } else if (celebration.style === 'backflip' && animState === 'celebrate') {
      body.rotation.x = targetRotX;
    } else {
      body.rotation.x = THREE.MathUtils.damp(body.rotation.x, targetRotX, 15, dt);
      body.rotation.y = THREE.MathUtils.damp(body.rotation.y, targetRotY, 13, dt);
    }

    body.rotation.z = THREE.MathUtils.damp(body.rotation.z, targetRotZ, 15, dt);
    body.position.y = THREE.MathUtils.damp(
      body.position.y,
      trappedInBalloon
        ? Math.sin(t * 5) * 0.14
        : zeroGravity
        ? targetPosY + 0.12 + Math.sin(t * 4.5) * 0.07
        : targetPosY,
      15,
      dt
    );
    if (shaken) {
      body.position.x = Math.sin(t * 58) * 0.085;
      body.position.z = Math.cos(t * 51) * 0.085;
    } else {
      body.position.x = THREE.MathUtils.damp(body.position.x, 0, 18, dt);
      body.position.z = THREE.MathUtils.damp(body.position.z, 0, 18, dt);
    }

    const squashY = squashYRef.current;
    const squashXZ = 1 / Math.sqrt(Math.max(0.62, squashY));
    const heavyWidth = isHeavy ? 1.24 : 1;
    body.scale.y = THREE.MathUtils.damp(body.scale.y, targetScaleY * squashY, 16, dt);
    body.scale.x = THREE.MathUtils.damp(
      body.scale.x,
      targetScaleXZ * squashXZ * heavyWidth,
      16,
      dt
    );
    body.scale.z = THREE.MathUtils.damp(
      body.scale.z,
      targetScaleXZ * squashXZ * (isHeavy ? 1.22 : 1),
      16,
      dt
    );

    if (propellerRef.current) {
      propellerRef.current.rotation.y += dt * 18;
    }
    if (haloRef.current) {
      haloRef.current.position.y = 0.96 + Math.sin(t * 4) * 0.04;
      haloRef.current.rotation.z = Math.sin(t * 2) * 0.08;
    }
    if (balloonRef.current) {
      balloonRef.current.position.y = 0.15 + Math.sin(t * 4.5) * 0.07;
      balloonRef.current.rotation.y = t * 0.9;
    }
    if (ghostOrbitRef.current) {
      ghostOrbitRef.current.rotation.y = t * 1.4;
      ghostOrbitRef.current.position.y = Math.sin(t * 3) * 0.08;
    }
    if (voidOrbRef.current) {
      voidOrbRef.current.rotation.z = t * 2.8;
      voidOrbRef.current.rotation.x = t * 1.6;
      voidOrbRef.current.position.y = 0.18 + Math.sin(t * 4) * 0.06;
    }
    if (portalRingRef.current) {
      portalRingRef.current.rotation.z = t * 1.8;
    }
    if (boostArrowsRef.current) {
      boostArrowsRef.current.position.y = ((t * 0.9) % 0.45) - 0.15;
    }
    if (heartRingsRef.current) {
      heartRingsRef.current.rotation.y = -t * 1.6;
    }
    if (shieldGroupRef.current) {
      shieldGroupRef.current.rotation.y = t * 2.1;
    }
    if (howlMarkerRef.current) {
      howlMarkerRef.current.rotation.y = t * 2.6;
      howlMarkerRef.current.position.y = 1.45 + Math.sin(t * 4) * 0.08;
    }
  });

  if (eliminated) return null;

  const skinPeach = '#FCD5B5';
  const fadeProps = vanished ? { transparent: true, opacity: 0.28, depthWrite: false } : {};
  const usesSunglasses = isArman || isGolu || isShreyanshi || isKritika || isAgent47;

  return (
    <group scale={scale}>
      <mesh position={[0, -0.795, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={false}>
        <planeGeometry args={[1.18, 1.18]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          opacity={vanished ? 0.22 : 0.58}
        />
      </mesh>

      {/* Signature Character Ground Ring */}
      {isCustomHero && !vanished && (
        <mesh position={[0, -0.77, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.68, 0.035, 8, 32]} />
          <meshStandardMaterial
            color={character.accentColor}
            emissive={character.accentColor}
            emissiveIntensity={0.85}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      {/* Shadow Ninja Fair Purple Outline When Vanished */}
      {vanished && (
        <group position={[0, -0.02, 0]}>
          <mesh position={[0, 0.12, 0]}>
            <capsuleGeometry args={[0.45, 0.54, 8, 14]} />
            <meshBasicMaterial
              color="#A855F7"
              wireframe
              transparent
              opacity={0.48}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -0.77, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.56, 0.025, 6, 28]} />
            <meshBasicMaterial color="#C084FC" transparent opacity={0.55} depthWrite={false} />
          </mesh>
        </group>
      )}

      <group ref={bodyGroupRef} position={[0, -0.06, 0]}>
        {/* Main Torso */}
        <mesh position={[0, 0.12, 0]} castShadow={!vanished} receiveShadow>
          <capsuleGeometry args={[isHeavy ? 0.44 : 0.38, isHeavy ? 0.44 : 0.48, 12, 24]} />
          <meshStandardMaterial
            color={bodyColor}
            emissive={isZishan ? '#06B6D4' : '#000000'}
            emissiveIntensity={isZishan ? 0.25 : 0}
            roughness={isZishan || isSpaceHero || isCyberMax ? 0.22 : 0.35}
            metalness={isCyberMax || isSamurai ? 0.35 : 0.05}
            {...fadeProps}
          />
        </mesh>

        {/* Belly Accent Patch for Classic Bean only */}
        {!isCustomHero && (
          <mesh position={[0, 0.02, 0.25]} scale={[0.72, 0.85, 0.45]} castShadow={!vanished}>
            <sphereGeometry args={[0.32, 16, 16]} />
            <meshStandardMaterial
              color={skin.secondaryColor}
              roughness={0.55}
              metalness={0.05}
              {...fadeProps}
            />
          </mesh>
        )}

        {/* ==================== 1. ARMAN ==================== */}
        {isArman && (
          <group>
            <group position={[0, 0.62, -0.02]}>
              <mesh position={[0, 0.06, 0]}>
                <sphereGeometry args={[0.32, 14, 12]} />
                <meshStandardMaterial color="#0F172A" roughness={0.7} {...fadeProps} />
              </mesh>
              {[
                [-0.18, 0.22, 0.12, 0.3, -0.3],
                [0.18, 0.22, 0.12, 0.3, 0.3],
                [0, 0.28, 0.04, 0.1, 0],
                [-0.22, 0.16, -0.1, -0.25, -0.45],
                [0.22, 0.16, -0.1, -0.25, 0.45],
                [0, 0.24, -0.18, -0.4, 0],
              ].map(([x, y, z, rx, rz], idx) => (
                <mesh key={idx} position={[x, y, z]} rotation={[rx, 0, rz]} castShadow={!vanished}>
                  <coneGeometry args={[0.1, 0.28, 6]} />
                  <meshStandardMaterial color="#090D16" roughness={0.65} {...fadeProps} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, 0.22, -0.04]} rotation={[Math.PI / 2 - 0.18, 0, 0]}>
              <torusGeometry args={[0.34, 0.07, 10, 24]} />
              <meshStandardMaterial color="#1E293B" roughness={0.55} {...fadeProps} />
            </mesh>
            <group position={[0, 0.06, 0.385]}>
              <mesh position={[0, -0.04, 0]}>
                <boxGeometry args={[0.2, 0.045, 0.02]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#E2E8F0" emissiveIntensity={0.2} {...fadeProps} />
              </mesh>
              {[-0.07, 0, 0.07].map((cx, idx) => (
                <mesh key={idx} position={[cx, 0.01, 0]}>
                  <coneGeometry args={[0.036, 0.09, 4]} />
                  <meshStandardMaterial color="#FFFFFF" {...fadeProps} />
                </mesh>
              ))}
            </group>
            <mesh position={[0.31, -0.2, 0.1]} rotation={[0.2, 0.4, 0.6]}>
              <torusGeometry args={[0.11, 0.016, 6, 16, Math.PI]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} {...fadeProps} />
            </mesh>
            <group ref={voidOrbRef} position={[0.62, 0.18, 0.32]}>
              <mesh>
                <sphereGeometry args={[0.14, 14, 14]} />
                <meshStandardMaterial color="#020617" roughness={0.2} {...fadeProps} />
              </mesh>
              <mesh rotation={[0.5, 0.4, 0]}>
                <torusGeometry args={[0.22, 0.03, 8, 22]} />
                <meshStandardMaterial color="#C084FC" emissive="#A855F7" emissiveIntensity={1.2} {...fadeProps} />
              </mesh>
            </group>
          </group>
        )}

        {/* ==================== 2. ZISHAN ==================== */}
        {isZishan && (
          <group>
            <group position={[0, 0.62, -0.02]}>
              <mesh position={[0, 0.04, 0]}>
                <sphereGeometry args={[0.31, 14, 12]} />
                <meshStandardMaterial color="#F8FAFC" emissive="#BAE6FD" emissiveIntensity={0.3} roughness={0.35} {...fadeProps} />
              </mesh>
              {[
                [-0.17, 0.23, 0.1, 0.25, -0.35],
                [0.17, 0.23, 0.1, 0.25, 0.35],
                [0, 0.3, 0.02, 0.08, 0],
                [-0.22, 0.16, -0.12, -0.3, -0.45],
                [0.22, 0.16, -0.12, -0.3, 0.45],
              ].map(([x, y, z, rx, rz], idx) => (
                <mesh key={idx} position={[x, y, z]} rotation={[rx, 0, rz]}>
                  <coneGeometry args={[0.1, 0.3, 6]} />
                  <meshStandardMaterial color="#F1F5F9" emissive="#7DD3FC" emissiveIntensity={0.35} roughness={0.3} {...fadeProps} />
                </mesh>
              ))}
            </group>
            <group position={[0, -0.22, 0]}>
              <mesh position={[0, -0.04, 0]}>
                <cylinderGeometry args={[0.37, 0.48, 0.38, 12]} />
                <meshStandardMaterial color="#E0F2FE" emissive="#22D3EE" emissiveIntensity={0.3} transparent opacity={vanished ? 0.25 : 0.9} roughness={0.25} />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const a = (i / 6) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 0.32, -0.32, Math.sin(a) * 0.32]} rotation={[Math.PI, 0, 0]}>
                    <coneGeometry args={[0.14, 0.34, 5]} />
                    <meshStandardMaterial color="#BAE6FD" emissive="#06B6D4" emissiveIntensity={0.45} transparent opacity={vanished ? 0.25 : 0.85} />
                  </mesh>
                );
              })}
            </group>
            <group ref={ghostOrbitRef}>
              {[0, 1, 2, 3].map((i) => {
                const a = (i / 4) * Math.PI * 2;
                const yOff = i % 2 === 0 ? 0.55 : -0.05;
                return (
                  <group key={i} position={[Math.cos(a) * 0.78, yOff, Math.sin(a) * 0.78]}>
                    <mesh>
                      <sphereGeometry args={[0.11, 10, 10]} />
                      <meshStandardMaterial color="#E0F2FE" emissive="#38BDF8" emissiveIntensity={0.75} transparent opacity={vanished ? 0.25 : 0.88} />
                    </mesh>
                    <mesh position={[0, -0.1, 0]} rotation={[Math.PI, 0, 0]}>
                      <coneGeometry args={[0.1, 0.16, 6]} />
                      <meshStandardMaterial color="#BAE6FD" emissive="#22D3EE" emissiveIntensity={0.75} transparent opacity={vanished ? 0.25 : 0.8} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          </group>
        )}

        {/* ==================== 3. GOLU ==================== */}
        {isGolu && (
          <group>
            <group position={[0, 0.62, -0.02]}>
              <mesh position={[0, 0.05, 0]}>
                <sphereGeometry args={[0.31, 14, 12]} />
                <meshStandardMaterial color="#0F172A" roughness={0.7} {...fadeProps} />
              </mesh>
              {[
                [-0.16, 0.21, 0.1, 0.25, -0.25],
                [0.16, 0.21, 0.1, 0.25, 0.25],
                [0, 0.26, 0.05, 0.1, 0],
              ].map(([x, y, z, rx, rz], idx) => (
                <mesh key={idx} position={[x, y, z]} rotation={[rx, 0, rz]}>
                  <coneGeometry args={[0.095, 0.24, 6]} />
                  <meshStandardMaterial color="#090D16" roughness={0.65} {...fadeProps} />
                </mesh>
              ))}
            </group>
            <group position={[0.04, 0.02, 0.45]} rotation={[0.12, 0.15, 0.58]}>
              <mesh castShadow={!vanished}>
                <capsuleGeometry args={[0.12, 0.92, 8, 14]} />
                <meshStandardMaterial color="#D97706" roughness={0.55} {...fadeProps} />
              </mesh>
              {[-0.28, -0.08, 0.12, 0.3].map((by, idx) => (
                <mesh key={idx} position={[0, by, 0.1]} rotation={[0, 0, 0.45]}>
                  <boxGeometry args={[0.15, 0.035, 0.04]} />
                  <meshStandardMaterial color="#FDE68A" roughness={0.45} {...fadeProps} />
                </mesh>
              ))}
            </group>
            <group ref={boostArrowsRef}>
              {[
                [-0.64, 0.05, -0.15],
                [0.64, 0.28, -0.1],
                [-0.55, 0.55, 0.2],
              ].map(([ax, ay, az], idx) => (
                <group key={idx} position={[ax, ay, az]}>
                  <mesh position={[0, 0.08, 0]}>
                    <coneGeometry args={[0.09, 0.16, 4]} />
                    <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.1} {...fadeProps} />
                  </mesh>
                  <mesh position={[0, -0.05, 0]}>
                    <boxGeometry args={[0.06, 0.14, 0.04]} />
                    <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={1.1} {...fadeProps} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        )}

        {/* ==================== 4. SHREYANSHI ==================== */}
        {isShreyanshi && (
          <group>
            <group position={[0, 0.58, -0.04]}>
              <mesh position={[0, 0.06, 0]}>
                <sphereGeometry args={[0.32, 14, 12]} />
                <meshStandardMaterial color="#3B1F14" roughness={0.6} {...fadeProps} />
              </mesh>
              <mesh position={[0, 0.16, -0.32]} rotation={[0.75, 0, 0]} castShadow={!vanished}>
                <capsuleGeometry args={[0.11, 0.42, 8, 12]} />
                <meshStandardMaterial color="#2D160D" roughness={0.55} {...fadeProps} />
              </mesh>
              <mesh position={[-0.08, 0.28, -0.2]} rotation={[0.2, 0.2, 0.35]}>
                <boxGeometry args={[0.14, 0.09, 0.05]} />
                <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={0.35} {...fadeProps} />
              </mesh>
              <mesh position={[0.08, 0.28, -0.2]} rotation={[0.2, -0.2, -0.35]}>
                <boxGeometry args={[0.14, 0.09, 0.05]} />
                <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={0.35} {...fadeProps} />
              </mesh>
            </group>
            <group position={[0, 0.06, 0.385]}>
              <mesh position={[0, -0.04, 0]}>
                <boxGeometry args={[0.2, 0.045, 0.02]} />
                <meshStandardMaterial color="#FFFFFF" {...fadeProps} />
              </mesh>
              {[-0.07, 0, 0.07].map((cx, idx) => (
                <mesh key={idx} position={[cx, 0.01, 0]}>
                  <coneGeometry args={[0.036, 0.09, 4]} />
                  <meshStandardMaterial color="#FFFFFF" {...fadeProps} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.37, 0.04, 8, 24]} />
              <meshStandardMaterial color="#0F172A" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[-0.31, -0.24, 0.1]} rotation={[0.2, -0.4, -0.6]}>
              <torusGeometry args={[0.11, 0.016, 6, 16, Math.PI]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} {...fadeProps} />
            </mesh>
            <group ref={heartRingsRef}>
              <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
                <torusGeometry args={[0.72, 0.024, 8, 32]} />
                <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={1.0} transparent opacity={vanished ? 0.25 : 0.78} />
              </mesh>
              {[0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 0.66, 0.45 + i * 0.12, Math.sin(a) * 0.66]}>
                    <octahedronGeometry args={[0.09, 0]} />
                    <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={1.1} {...fadeProps} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}

        {/* ==================== 5. KRITIKA ==================== */}
        {isKritika && (
          <group>
            <group position={[0, 0.58, -0.04]}>
              <mesh position={[0, 0.06, 0]}>
                <sphereGeometry args={[0.32, 14, 12]} />
                <meshStandardMaterial color="#452315" roughness={0.55} {...fadeProps} />
              </mesh>
              <mesh position={[0, -0.2, -0.28]} rotation={[0.12, 0, 0]} castShadow={!vanished}>
                <boxGeometry args={[0.48, 0.62, 0.14]} />
                <meshStandardMaterial color="#3B1D11" roughness={0.55} {...fadeProps} />
              </mesh>
            </group>
            <mesh position={[0, 0.06, 0.388]} rotation={[0, 0, Math.PI / 5]}>
              <cylinderGeometry args={[0.09, 0.09, 0.02, 5]} />
              <meshStandardMaterial color="#0F172A" roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.37, 0.04, 8, 24]} />
              <meshStandardMaterial color="#0F172A" roughness={0.3} {...fadeProps} />
            </mesh>
            <group ref={portalRingRef} position={[0, 0.18, -0.45]}>
              <mesh>
                <torusGeometry args={[0.74, 0.045, 10, 32]} />
                <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.15} roughness={0.2} {...fadeProps} />
              </mesh>
              <mesh>
                <torusGeometry args={[0.56, 0.025, 8, 28]} />
                <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={0.9} {...fadeProps} />
              </mesh>
            </group>
          </group>
        )}

        {/* ==================== 6. SHADOW NINJA ==================== */}
        {isShadowNinja && (
          <group>
            {/* Ninja Hood Crown */}
            <mesh position={[0, 0.56, -0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.37, 16, 14]} />
              <meshStandardMaterial color="#18181B" roughness={0.6} {...fadeProps} />
            </mesh>
            {/* Lower Ninja Mask Scarf */}
            <mesh position={[0, 0.22, 0.2]} scale={[1.05, 0.72, 0.85]}>
              <cylinderGeometry args={[0.29, 0.33, 0.24, 16]} />
              <meshStandardMaterial color="#09090B" roughness={0.55} {...fadeProps} />
            </mesh>
            {/* Glowing Purple Headband & Knot Tails */}
            <mesh position={[0, 0.53, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.365, 0.048, 8, 24]} />
              <meshStandardMaterial color="#9333EA" emissive="#7E22CE" emissiveIntensity={0.55} roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[-0.1, 0.45, -0.44]} rotation={[-0.45, -0.2, -0.28]}>
              <boxGeometry args={[0.07, 0.36, 0.03]} />
              <meshStandardMaterial color="#A855F7" emissive="#7E22CE" emissiveIntensity={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[0.1, 0.45, -0.44]} rotation={[-0.45, 0.2, 0.28]}>
              <boxGeometry args={[0.07, 0.36, 0.03]} />
              <meshStandardMaterial color="#A855F7" emissive="#7E22CE" emissiveIntensity={0.45} {...fadeProps} />
            </mesh>
            {/* Purple Waist Sash & Silver Shuriken Badge */}
            <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.375, 0.045, 8, 24]} />
              <meshStandardMaterial color="#9333EA" emissive="#7E22CE" emissiveIntensity={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.05, 0.39]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.13, 0.13, 0.025]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 7. CYBER MAX ==================== */}
        {isCyberMax && (
          <group>
            {/* Futuristic Silver-Blue Helmet Dome */}
            <mesh position={[0, 0.5, -0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.38, 16, 14]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.65} roughness={0.22} {...fadeProps} />
            </mesh>
            {/* Cyan Helmet Crest Fin */}
            <mesh position={[0, 0.77, -0.04]} rotation={[-0.2, 0, 0]}>
              <boxGeometry args={[0.09, 0.22, 0.36]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.85} {...fadeProps} />
            </mesh>
            {/* Side Tech Ear Fins */}
            <mesh position={[-0.39, 0.44, 0]}>
              <boxGeometry args={[0.08, 0.2, 0.2]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.5} metalness={0.5} {...fadeProps} />
            </mesh>
            <mesh position={[0.39, 0.44, 0]}>
              <boxGeometry args={[0.08, 0.2, 0.2]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.5} metalness={0.5} {...fadeProps} />
            </mesh>
            {/* Chest Reactor Core */}
            <mesh position={[0, 0.08, 0.39]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 0.04, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.25} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 8. DRAGON BOY ==================== */}
        {isDragonBoy && (
          <group>
            {/* Red Dragon Hoodie Cap & Golden Horns */}
            <mesh position={[0, 0.55, -0.04]} castShadow={!vanished}>
              <sphereGeometry args={[0.37, 16, 14]} />
              <meshStandardMaterial color="#B91C1C" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[-0.22, 0.78, 0.04]} rotation={[0.18, 0, 0.45]}>
              <coneGeometry args={[0.09, 0.32, 10]} />
              <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.25} roughness={0.3} {...fadeProps} />
            </mesh>
            <mesh position={[0.22, 0.78, 0.04]} rotation={[0.18, 0, -0.45]}>
              <coneGeometry args={[0.09, 0.32, 10]} />
              <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.25} roughness={0.3} {...fadeProps} />
            </mesh>
            {/* Orange Hair Tuft */}
            <mesh position={[0, 0.58, 0.32]} rotation={[0.4, 0, 0]}>
              <coneGeometry args={[0.12, 0.2, 6]} />
              <meshStandardMaterial color="#FB923C" roughness={0.5} {...fadeProps} />
            </mesh>
            {/* Golden Belly Scale Plate */}
            <mesh position={[0, 0.02, 0.29]} scale={[0.78, 0.9, 0.45]}>
              <sphereGeometry args={[0.3, 14, 14]} />
              <meshStandardMaterial color="#FACC15" roughness={0.45} {...fadeProps} />
            </mesh>
            {/* Mini Red Dragon Wings & Tail */}
            <mesh position={[-0.36, 0.22, -0.34]} rotation={[0.25, -0.5, 0.45]}>
              <boxGeometry args={[0.36, 0.28, 0.05]} />
              <meshStandardMaterial color="#F97316" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0.36, 0.22, -0.34]} rotation={[0.25, 0.5, -0.45]}>
              <boxGeometry args={[0.36, 0.28, 0.05]} />
              <meshStandardMaterial color="#F97316" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.25, -0.48]} rotation={[-1.0, 0, 0]}>
              <coneGeometry args={[0.12, 0.44, 8]} />
              <meshStandardMaterial color="#DC2626" roughness={0.4} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 9. PANDA BOY ==================== */}
        {isPandaBoy && (
          <group>
            {/* Round Black Panda Ears */}
            <mesh position={[-0.28, 0.72, -0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.65} {...fadeProps} />
            </mesh>
            <mesh position={[0.28, 0.72, -0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.65} {...fadeProps} />
            </mesh>
            {/* Black Shoulder Saddle Band & Golden Belt */}
            <mesh position={[0, 0.2, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.41, 0.085, 8, 24]} />
              <meshStandardMaterial color="#0F172A" roughness={0.55} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.43, 0.045, 8, 24]} />
              <meshStandardMaterial color="#D97706" roughness={0.4} {...fadeProps} />
            </mesh>
            {/* Green Bamboo Shoot on Back */}
            <group position={[0.1, 0.14, -0.45]} rotation={[0.05, 0, 0.35]}>
              <mesh castShadow={!vanished}>
                <cylinderGeometry args={[0.07, 0.075, 0.72, 10]} />
                <meshStandardMaterial color="#22C55E" roughness={0.35} {...fadeProps} />
              </mesh>
              <mesh position={[0.07, 0.24, 0]} rotation={[0, 0, -0.6]}>
                <boxGeometry args={[0.16, 0.05, 0.04]} />
                <meshStandardMaterial color="#4ADE80" roughness={0.4} {...fadeProps} />
              </mesh>
            </group>
          </group>
        )}

        {/* ==================== 10. KANISH (Dino Hoodie) ==================== */}
        {isKanish && (
          <group>
            {/* Green Dino Hood Dome */}
            <mesh position={[0, 0.56, -0.03]} castShadow={!vanished}>
              <sphereGeometry args={[0.37, 16, 14]} />
              <meshStandardMaterial color="#16A34A" roughness={0.45} {...fadeProps} />
            </mesh>
            {/* Jagged White Dino Teeth Along Brow */}
            {[-0.14, -0.05, 0.05, 0.14].map((tx, idx) => (
              <mesh key={idx} position={[tx, 0.51, 0.35]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.042, 0.09, 4]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.25} {...fadeProps} />
              </mesh>
            ))}
            {/* Dorsal Green Spikes & Tail */}
            {[0.58, 0.34, 0.1, -0.12].map((sy, idx) => (
              <mesh key={idx} position={[0, sy, -0.39]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.08, 0.22, 5]} />
                <meshStandardMaterial color="#84CC16" roughness={0.35} {...fadeProps} />
              </mesh>
            ))}
            <mesh position={[0, -0.26, -0.5]} rotation={[-1.05, 0, 0]}>
              <coneGeometry args={[0.14, 0.44, 8]} />
              <meshStandardMaterial color="#22C55E" roughness={0.4} {...fadeProps} />
            </mesh>
            {/* Purple Inner Chest Strip */}
            <mesh position={[0, 0.01, 0.34]} scale={[0.7, 0.85, 0.3]}>
              <boxGeometry args={[0.26, 0.36, 0.15]} />
              <meshStandardMaterial color="#7C3AED" roughness={0.45} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 11. KING GAMER ==================== */}
        {isKingGamer && (
          <group>
            {/* Brown Hair & Beard */}
            <mesh position={[0, 0.62, -0.05]}>
              <sphereGeometry args={[0.33, 14, 12]} />
              <meshStandardMaterial color="#5C3A21" roughness={0.65} {...fadeProps} />
            </mesh>
            {/* Gaming Headset + Glowing Cyan Earcups + Mic */}
            <mesh position={[0, 0.56, 0.02]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.41, 0.036, 8, 24, Math.PI]} />
              <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.3} {...fadeProps} />
            </mesh>
            <mesh position={[-0.41, 0.36, 0.06]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.85} {...fadeProps} />
            </mesh>
            <mesh position={[0.41, 0.36, 0.06]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.85} {...fadeProps} />
            </mesh>
            <mesh position={[0.25, 0.25, 0.3]} rotation={[0.15, -0.6, 0]}>
              <boxGeometry args={[0.22, 0.028, 0.028]} />
              <meshStandardMaterial color="#1E293B" {...fadeProps} />
            </mesh>
            {/* Golden King Crown */}
            <group position={[0, 0.84, 0]}>
              <mesh>
                <cylinderGeometry args={[0.23, 0.19, 0.17, 6]} />
                <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.2} {...fadeProps} />
              </mesh>
              {[0, 1, 2, 3, 4].map((i) => {
                const a = (i / 5) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 0.17, 0.13, Math.sin(a) * 0.17]}>
                    <coneGeometry args={[0.05, 0.12, 4]} />
                    <meshStandardMaterial color="#FDE047" metalness={0.85} roughness={0.18} {...fadeProps} />
                  </mesh>
                );
              })}
            </group>
            {/* Royal Crimson Cape & Gold Epaulettes */}
            <mesh position={[0, 0.02, -0.46]} rotation={[0.2, 0, 0]} castShadow={!vanished}>
              <boxGeometry args={[0.64, 0.78, 0.05]} />
              <meshStandardMaterial color="#991B1B" roughness={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[-0.42, 0.26, 0]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial color="#FACC15" metalness={0.75} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[0.42, 0.26, 0]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial color="#FACC15" metalness={0.75} roughness={0.25} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 12. CLOWN ==================== */}
        {isClown && (
          <group>
            {/* Fluffy Fiery Orange-Red Clown Wig Tufts */}
            <mesh position={[-0.36, 0.56, 0]}>
              <sphereGeometry args={[0.18, 12, 12]} />
              <meshStandardMaterial color="#EF4444" roughness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.36, 0.56, 0]}>
              <sphereGeometry args={[0.18, 12, 12]} />
              <meshStandardMaterial color="#EF4444" roughness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[-0.26, 0.7, -0.08]}>
              <sphereGeometry args={[0.15, 10, 10]} />
              <meshStandardMaterial color="#F97316" roughness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.26, 0.7, -0.08]}>
              <sphereGeometry args={[0.15, 10, 10]} />
              <meshStandardMaterial color="#F97316" roughness={0.6} {...fadeProps} />
            </mesh>
            {/* White Ruffled Collar */}
            <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.075, 10, 24]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.45} {...fadeProps} />
            </mesh>
            {/* Polka-Dot Chest Buttons */}
            <mesh position={[0, 0.08, 0.39]}>
              <sphereGeometry args={[0.055, 10, 10]} />
              <meshStandardMaterial color="#EF4444" {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.08, 0.39]}>
              <sphereGeometry args={[0.055, 10, 10]} />
              <meshStandardMaterial color="#38BDF8" {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 13. DISHA (Bunny Hoodie) ==================== */}
        {isDisha && (
          <group>
            {/* Brown Hair & Bangs */}
            <mesh position={[0, 0.58, -0.03]}>
              <sphereGeometry args={[0.34, 14, 12]} />
              <meshStandardMaterial color="#4A2511" roughness={0.55} {...fadeProps} />
            </mesh>
            {/* Pink Bunny Hoodie Rim */}
            <mesh position={[0, 0.56, -0.06]}>
              <sphereGeometry args={[0.36, 14, 12]} />
              <meshStandardMaterial color="#F472B6" roughness={0.45} {...fadeProps} />
            </mesh>
            {/* Tall Pink & Cream Bunny Ears */}
            <group position={[-0.17, 0.9, -0.02]} rotation={[0.08, 0, 0.18]}>
              <mesh castShadow={!vanished}>
                <capsuleGeometry args={[0.085, 0.34, 8, 12]} />
                <meshStandardMaterial color="#F472B6" roughness={0.4} {...fadeProps} />
              </mesh>
              <mesh position={[0, -0.01, 0.055]} scale={[0.55, 0.78, 0.4]}>
                <capsuleGeometry args={[0.085, 0.3, 8, 10]} />
                <meshStandardMaterial color="#FFF1F2" roughness={0.45} {...fadeProps} />
              </mesh>
            </group>
            <group position={[0.17, 0.9, -0.02]} rotation={[0.08, 0, -0.18]}>
              <mesh castShadow={!vanished}>
                <capsuleGeometry args={[0.085, 0.34, 8, 12]} />
                <meshStandardMaterial color="#F472B6" roughness={0.4} {...fadeProps} />
              </mesh>
              <mesh position={[0, -0.01, 0.055]} scale={[0.55, 0.78, 0.4]}>
                <capsuleGeometry args={[0.085, 0.3, 8, 10]} />
                <meshStandardMaterial color="#FFF1F2" roughness={0.45} {...fadeProps} />
              </mesh>
            </group>
            {/* White Heart Patch */}
            <mesh position={[0, 0.04, 0.38]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#FFF1F2" roughness={0.4} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 14. WOLF BOY ==================== */}
        {isWolfBoy && (
          <group>
            {/* Grey Wolf Hood & Pointed Wolf Ears */}
            <mesh position={[0, 0.56, -0.03]}>
              <sphereGeometry args={[0.36, 14, 12]} />
              <meshStandardMaterial color="#475569" roughness={0.5} {...fadeProps} />
            </mesh>
            <mesh position={[-0.22, 0.84, 0.02]} rotation={[0.1, 0, 0.32]} castShadow={!vanished}>
              <coneGeometry args={[0.11, 0.3, 5]} />
              <meshStandardMaterial color="#64748B" roughness={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[0.22, 0.84, 0.02]} rotation={[0.1, 0, -0.32]} castShadow={!vanished}>
              <coneGeometry args={[0.11, 0.3, 5]} />
              <meshStandardMaterial color="#64748B" roughness={0.45} {...fadeProps} />
            </mesh>
            {/* Slate Vest Front & Silver Hair Bangs */}
            <mesh position={[0, 0.54, 0.3]} rotation={[0.45, 0, 0]}>
              <coneGeometry args={[0.14, 0.22, 5]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.5} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.375, 0.045, 8, 24]} />
              <meshStandardMaterial color="#1E293B" {...fadeProps} />
            </mesh>
            {/* Bushy Wolf Tail */}
            <mesh position={[0, -0.22, -0.48]} rotation={[-0.95, 0, 0]}>
              <capsuleGeometry args={[0.12, 0.3, 8, 10]} />
              <meshStandardMaterial color="#94A3B8" roughness={0.55} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 15. SPACE HERO ==================== */}
        {isSpaceHero && (
          <group>
            {/* Bulbous White Astronaut Helmet */}
            <mesh position={[0, 0.44, 0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.42, 18, 16]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.2} metalness={0.15} {...fadeProps} />
            </mesh>
            {/* Blue Neck Ring */}
            <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.055, 8, 24]} />
              <meshStandardMaterial color="#2563EB" roughness={0.3} {...fadeProps} />
            </mesh>
            {/* Dual Jetpack Thrusters */}
            <mesh position={[-0.14, 0.14, -0.44]} castShadow={!vanished}>
              <cylinderGeometry args={[0.095, 0.095, 0.36, 12]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[0.14, 0.14, -0.44]} castShadow={!vanished}>
              <cylinderGeometry args={[0.095, 0.095, 0.36, 12]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.25} {...fadeProps} />
            </mesh>
            {/* Chest Telemetry Panel */}
            <mesh position={[0, 0.04, 0.38]}>
              <boxGeometry args={[0.24, 0.16, 0.04]} />
              <meshStandardMaterial color="#2563EB" emissive="#38BDF8" emissiveIntensity={0.45} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 16. SAMURAI ==================== */}
        {isSamurai && (
          <group>
            {/* Red Kabuto Helmet + Neck Guard */}
            <mesh position={[0, 0.56, -0.02]} castShadow={!vanished}>
              <sphereGeometry args={[0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color="#991B1B" metalness={0.45} roughness={0.28} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.44, -0.14]} rotation={[0.2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.48, 0.18, 16, 1, true, Math.PI * 0.45, Math.PI * 1.1]} />
              <meshStandardMaterial color="#7F1D1D" side={THREE.DoubleSide} roughness={0.35} {...fadeProps} />
            </mesh>
            {/* Iconic Golden Crescent Kabuto Horns */}
            <mesh position={[-0.17, 0.72, 0.3]} rotation={[0.2, 0, 0.55]}>
              <boxGeometry args={[0.06, 0.32, 0.04]} />
              <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.2} {...fadeProps} />
            </mesh>
            <mesh position={[0.17, 0.72, 0.3]} rotation={[0.2, 0, -0.55]}>
              <boxGeometry args={[0.06, 0.32, 0.04]} />
              <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.2} {...fadeProps} />
            </mesh>
            {/* Golden Armor Trim & Katana on Back */}
            <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.045, 8, 24]} />
              <meshStandardMaterial color="#FACC15" metalness={0.75} roughness={0.22} {...fadeProps} />
            </mesh>
            <group position={[0.05, 0.15, -0.44]} rotation={[0, 0, -0.65]}>
              <mesh>
                <cylinderGeometry args={[0.036, 0.036, 1.05, 8]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} {...fadeProps} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.18, 8]} />
                <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={0.45} {...fadeProps} />
              </mesh>
            </group>
          </group>
        )}

        {/* ==================== 17. SANTA ==================== */}
        {isSanta && (
          <group>
            {/* Red Santa Hat & White Fur Rim + Pom-Pom */}
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[0.36, 0.38, 0.14, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.7} {...fadeProps} />
            </mesh>
            <mesh position={[-0.06, 0.85, -0.06]} rotation={[-0.25, 0, 0.3]}>
              <coneGeometry args={[0.31, 0.52, 14]} />
              <meshStandardMaterial color="#DC2626" roughness={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[-0.2, 1.06, -0.16]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.6} {...fadeProps} />
            </mesh>
            {/* Fluffy White Beard & Mustache */}
            <mesh position={[0, 0.16, 0.36]} scale={[1.15, 0.9, 0.6]}>
              <sphereGeometry args={[0.24, 14, 12]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.65} {...fadeProps} />
            </mesh>
            {/* Black Belt & Gold Buckle */}
            <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.435, 0.055, 8, 24]} />
              <meshStandardMaterial color="#0F172A" roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.12, 0.45]}>
              <boxGeometry args={[0.16, 0.13, 0.04]} />
              <meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.2} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 18. AGENT 47 ==================== */}
        {isAgent47 && (
          <group>
            {/* Crisp White Shirt V-Front & Red Tie */}
            <mesh position={[0, 0.12, 0.36]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.14, 0.34, 3]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.06, 0.39]}>
              <boxGeometry args={[0.055, 0.28, 0.025]} />
              <meshStandardMaterial color="#EF4444" roughness={0.35} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* ==================== 19. MAHI ==================== */}
        {isMahi && (
          <group>
            {/* Bright Electric-Cyan Hair Crown & Twin-Tails */}
            <mesh position={[0, 0.58, -0.02]}>
              <sphereGeometry args={[0.35, 14, 12]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.25} roughness={0.35} {...fadeProps} />
            </mesh>
            <group position={[-0.4, 0.46, -0.08]} rotation={[0.15, 0, 0.42]}>
              <mesh castShadow={!vanished}>
                <capsuleGeometry args={[0.11, 0.45, 8, 12]} />
                <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.3} roughness={0.3} {...fadeProps} />
              </mesh>
            </group>
            <group position={[0.4, 0.46, -0.08]} rotation={[0.15, 0, -0.42]}>
              <mesh castShadow={!vanished}>
                <capsuleGeometry args={[0.11, 0.45, 8, 12]} />
                <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.3} roughness={0.3} {...fadeProps} />
              </mesh>
            </group>
            {/* Neon Popstar Headphones */}
            <mesh position={[0, 0.58, 0.04]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.39, 0.036, 8, 24, Math.PI]} />
              <meshStandardMaterial color="#EC4899" emissive="#EC4899" emissiveIntensity={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[-0.39, 0.42, 0.04]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 14]} />
              <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={0.9} {...fadeProps} />
            </mesh>
            <mesh position={[0.39, 0.42, 0.04]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 14]} />
              <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={0.9} {...fadeProps} />
            </mesh>
            {/* Cyan Star Belt */}
            <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.375, 0.042, 8, 24]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.65} {...fadeProps} />
            </mesh>
          </group>
        )}

        {/* Stripe / Neon Pattern Belt for Classic Bean */}
        {!isCustomHero &&
          (skin.pattern === 'stripe' || skin.pattern === 'neon' || skin.pattern === 'duo') && (
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.375, 0.032, 8, 28]} />
              <meshStandardMaterial
                color={skin.pattern === 'neon' ? skin.secondaryColor : skin.accentColor}
                emissive={skin.pattern === 'neon' ? skin.secondaryColor : '#000000'}
                emissiveIntensity={skin.pattern === 'neon' ? 0.45 : 0}
                roughness={0.3}
                {...fadeProps}
              />
            </mesh>
          )}

        {/* Face Visor Plate */}
        <mesh position={[0, 0.32, 0.29]} scale={[1.1, 0.72, 0.55]}>
          <sphereGeometry args={[0.25, 18, 18]} />
          <meshStandardMaterial
            color={
              isZishan
                ? '#E0F2FE'
                : isPandaBoy || isClown
                ? '#FFFFFF'
                : isSpaceHero
                ? '#0F172A'
                : isCyberMax
                ? '#1E293B'
                : isCustomHero
                ? skinPeach
                : skin.visorColor
            }
            roughness={isSpaceHero ? 0.1 : 0.25}
            metalness={isSpaceHero ? 0.65 : 0.08}
            {...fadeProps}
          />
        </mesh>

        {/* Face Designs */}
        {isZishan ? (
          <group position={[0, 0.34, 0.43]}>
            <mesh position={[-0.095, 0, -0.01]} scale={[1.1, 1.35, 0.6]}>
              <sphereGeometry args={[0.068, 12, 12]} />
              <meshStandardMaterial color="#020617" roughness={0.3} {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0, -0.01]} scale={[1.1, 1.35, 0.6]}>
              <sphereGeometry args={[0.068, 12, 12]} />
              <meshStandardMaterial color="#020617" roughness={0.3} {...fadeProps} />
            </mesh>
            <mesh position={[-0.095, 0, 0.025]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color="#67E8F9" emissive="#22D3EE" emissiveIntensity={1.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0, 0.025]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color="#67E8F9" emissive="#22D3EE" emissiveIntensity={1.6} {...fadeProps} />
            </mesh>
          </group>
        ) : isCyberMax ? (
          <group position={[0, 0.35, 0.445]}>
            <mesh>
              <boxGeometry args={[0.34, 0.1, 0.05]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.35} {...fadeProps} />
            </mesh>
          </group>
        ) : isSpaceHero ? (
          <group position={[0, 0.37, 0.43]}>
            <mesh position={[-0.08, 0.04, 0]} rotation={[0, 0, 0.35]}>
              <boxGeometry args={[0.12, 0.03, 0.02]} />
              <meshBasicMaterial color="#60A5FA" {...fadeProps} />
            </mesh>
          </group>
        ) : isPandaBoy ? (
          <group position={[0, 0.34, 0.43]}>
            <mesh position={[-0.1, 0.01, -0.01]} rotation={[0, 0, 0.25]} scale={[1.1, 1.35, 0.5]}>
              <sphereGeometry args={[0.068, 12, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0.1, 0.01, -0.01]} rotation={[0, 0, -0.25]} scale={[1.1, 1.35, 0.5]}>
              <sphereGeometry args={[0.068, 12, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[-0.095, 0.02, 0.025]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0.02, 0.025]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.06, 0.02]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#0F172A" {...fadeProps} />
            </mesh>
          </group>
        ) : isClown ? (
          <group position={[0, 0.34, 0.435]}>
            <mesh position={[-0.095, 0.03, 0]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#0F172A" {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0.03, 0]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#0F172A" {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.02, 0.045]}>
              <sphereGeometry args={[0.065, 12, 12]} />
              <meshStandardMaterial color="#EF4444" roughness={0.2} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.1, 0]}>
              <boxGeometry args={[0.14, 0.025, 0.02]} />
              <meshStandardMaterial color="#DC2626" {...fadeProps} />
            </mesh>
          </group>
        ) : usesSunglasses ? (
          <group position={[0, 0.35, 0.445]}>
            <mesh position={[-0.095, 0, 0]}>
              <boxGeometry args={[0.145, 0.095, 0.04]} />
              <meshStandardMaterial color="#020617" roughness={0.12} metalness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0, 0]}>
              <boxGeometry args={[0.145, 0.095, 0.04]} />
              <meshStandardMaterial color="#020617" roughness={0.12} metalness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.07, 0.026, 0.036]} />
              <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.5} {...fadeProps} />
            </mesh>
            <mesh position={[-0.12, 0.022, 0.022]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.055, 0.015, 0.005]} />
              <meshBasicMaterial color="#94A3B8" {...fadeProps} />
            </mesh>
            <mesh position={[0.07, 0.022, 0.022]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.055, 0.015, 0.005]} />
              <meshBasicMaterial color="#94A3B8" {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.095, -0.015]}>
              <boxGeometry args={[0.085, 0.018, 0.02]} />
              <meshStandardMaterial color="#7C2D12" roughness={0.5} {...fadeProps} />
            </mesh>
          </group>
        ) : isCustomHero ? (
          <group position={[0, 0.35, 0.43]}>
            <mesh position={[-0.095, 0.01, 0]} scale={[0.85, 1.2, 0.6]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial
                color={isShadowNinja ? '#C084FC' : '#0F172A'}
                emissive={isShadowNinja ? '#9333EA' : '#000000'}
                emissiveIntensity={isShadowNinja ? 0.9 : 0}
                roughness={0.15}
                {...fadeProps}
              />
            </mesh>
            <mesh position={[0.095, 0.01, 0]} scale={[0.85, 1.2, 0.6]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial
                color={isShadowNinja ? '#C084FC' : '#0F172A'}
                emissive={isShadowNinja ? '#9333EA' : '#000000'}
                emissiveIntensity={isShadowNinja ? 0.9 : 0}
                roughness={0.15}
                {...fadeProps}
              />
            </mesh>
            <mesh position={[-0.08, 0.035, 0.025]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            <mesh position={[0.11, 0.035, 0.025]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            {isKingGamer && (
              <mesh position={[0, -0.09, -0.01]} scale={[1.2, 0.75, 0.7]}>
                <sphereGeometry args={[0.11, 10, 10]} />
                <meshStandardMaterial color="#4A2511" roughness={0.7} {...fadeProps} />
              </mesh>
            )}
            {!isShadowNinja && !isSanta && (
              <mesh position={[0, -0.085, 0]}>
                <boxGeometry args={[0.09, 0.02, 0.02]} />
                <meshStandardMaterial color="#7C2D12" roughness={0.5} {...fadeProps} />
              </mesh>
            )}
          </group>
        ) : face.style === 'cyclops' ? (
          <group position={[0, 0.34, 0.43]}>
            <mesh>
              <sphereGeometry args={[0.105, 16, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.15} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0, 0.075]}>
              <sphereGeometry args={[0.058, 14, 14]} />
              <meshStandardMaterial color={face.eyeColor} emissive={face.eyeColor} emissiveIntensity={0.45} roughness={0.1} {...fadeProps} />
            </mesh>
            <mesh position={[0.02, 0.025, 0.115]}>
              <sphereGeometry args={[0.02, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
          </group>
        ) : face.style === 'cyber' ? (
          <group position={[0, 0.34, 0.44]}>
            <mesh position={[-0.095, 0, 0]}>
              <boxGeometry args={[0.11, 0.042, 0.04]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.2} {...fadeProps} />
            </mesh>
            <mesh position={[0.095, 0, 0]}>
              <boxGeometry args={[0.11, 0.042, 0.04]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.2} {...fadeProps} />
            </mesh>
          </group>
        ) : face.style === 'wink' ? (
          <group>
            <mesh position={[-0.095, 0.34, 0.425]} scale={[0.8, 1.25, 0.6]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial color="#0F172A" roughness={0.1} metalness={0.2} {...fadeProps} />
            </mesh>
            <mesh position={[-0.08, 0.365, 0.452]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            <mesh position={[0.1, 0.34, 0.445]} rotation={[0, 0, 0.18]}>
              <boxGeometry args={[0.095, 0.024, 0.03]} />
              <meshStandardMaterial color="#0F172A" roughness={0.2} {...fadeProps} />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position={[-0.095, 0.34, 0.425]} scale={[0.8, 1.25, 0.6]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial
                color={face.style === 'fierce' ? '#F97316' : face.style === 'starry' ? '#FACC15' : '#0F172A'}
                emissive={face.style === 'fierce' ? '#EA580C' : face.style === 'starry' ? '#FDE047' : '#000000'}
                emissiveIntensity={face.style === 'fierce' || face.style === 'starry' ? 0.95 : 0}
                roughness={0.1}
                metalness={0.2}
                {...fadeProps}
              />
            </mesh>
            <mesh position={[0.095, 0.34, 0.425]} scale={[0.8, 1.25, 0.6]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial
                color={face.style === 'fierce' ? '#F97316' : face.style === 'starry' ? '#FACC15' : '#0F172A'}
                emissive={face.style === 'fierce' ? '#EA580C' : face.style === 'starry' ? '#FDE047' : '#000000'}
                emissiveIntensity={face.style === 'fierce' || face.style === 'starry' ? 0.95 : 0}
                roughness={0.1}
                metalness={0.2}
                {...fadeProps}
              />
            </mesh>
            <mesh position={[-0.08, 0.365, 0.452]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            <mesh position={[0.11, 0.365, 0.452]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" {...fadeProps} />
            </mesh>
            {(face.style === 'determined' || face.style === 'fierce') && (
              <>
                <mesh position={[-0.1, 0.415, 0.435]} rotation={[0, 0, -0.32]}>
                  <boxGeometry args={[0.1, 0.026, 0.03]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.3} {...fadeProps} />
                </mesh>
                <mesh position={[0.1, 0.415, 0.435]} rotation={[0, 0, 0.32]}>
                  <boxGeometry args={[0.1, 0.026, 0.03]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.3} {...fadeProps} />
                </mesh>
              </>
            )}
          </group>
        )}

        {/* Cheeks (classic bean) */}
        {!isCustomHero && (
          <>
            <mesh position={[-0.19, 0.26, 0.37]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color={skin.accentColor} roughness={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.19, 0.26, 0.37]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color={skin.accentColor} roughness={0.6} {...fadeProps} />
            </mesh>
          </>
        )}

        {/* Booster Backpack (classic bean) */}
        {!isCustomHero && (
          <>
            <mesh position={[0, 0.14, -0.37]} castShadow={!vanished}>
              <boxGeometry args={[0.34, 0.34, 0.16]} />
              <meshStandardMaterial color={skin.accentColor} roughness={0.35} metalness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[-0.09, -0.02, -0.39]}>
              <cylinderGeometry args={[0.045, 0.06, 0.1, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.7} {...fadeProps} />
            </mesh>
            <mesh position={[0.09, -0.02, -0.39]}>
              <cylinderGeometry args={[0.045, 0.06, 0.1, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.7} {...fadeProps} />
            </mesh>
          </>
        )}

        {/* Costumes */}
        {costumeId === 'costume-hoodie' && (
          <group>
            <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.34, 0.075, 10, 24]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.55} {...fadeProps} />
            </mesh>
            <mesh position={[0, -0.1, 0.31]} scale={[1.15, 0.72, 0.4]}>
              <boxGeometry args={[0.34, 0.24, 0.18]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.55} {...fadeProps} />
            </mesh>
            <mesh position={[-0.06, 0.12, 0.39]}>
              <cylinderGeometry args={[0.015, 0.015, 0.16, 8]} />
              <meshStandardMaterial color={costume.accentColor} roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0.06, 0.12, 0.39]}>
              <cylinderGeometry args={[0.015, 0.015, 0.16, 8]} />
              <meshStandardMaterial color={costume.accentColor} roughness={0.4} {...fadeProps} />
            </mesh>
          </group>
        )}

        {(costumeId === 'costume-cape' || costumeId === 'costume-royal') && (
          <group>
            <mesh position={[0, 0.06, -0.44]} rotation={[0.22, 0, 0]} castShadow={!vanished}>
              <boxGeometry args={[0.56, 0.74, 0.05]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.45} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.2, 0.38]}>
              <cylinderGeometry args={[0.07, 0.07, 0.03, 14]} />
              <meshStandardMaterial color={costume.accentColor} metalness={0.75} roughness={0.2} {...fadeProps} />
            </mesh>
            {costumeId === 'costume-royal' && (
              <>
                <mesh position={[-0.36, 0.26, 0]}>
                  <sphereGeometry args={[0.13, 12, 12]} />
                  <meshStandardMaterial color={costume.accentColor} metalness={0.8} roughness={0.2} {...fadeProps} />
                </mesh>
                <mesh position={[0.36, 0.26, 0]}>
                  <sphereGeometry args={[0.13, 12, 12]} />
                  <meshStandardMaterial color={costume.accentColor} metalness={0.8} roughness={0.2} {...fadeProps} />
                </mesh>
              </>
            )}
          </group>
        )}

        {costumeId === 'costume-mech' && (
          <group>
            <mesh position={[-0.4, 0.28, 0]} rotation={[0, 0, 0.3]} castShadow={!vanished}>
              <boxGeometry args={[0.24, 0.14, 0.3]} />
              <meshStandardMaterial color={costume.primaryColor} metalness={0.65} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[0.4, 0.28, 0]} rotation={[0, 0, -0.3]} castShadow={!vanished}>
              <boxGeometry args={[0.24, 0.14, 0.3]} />
              <meshStandardMaterial color={costume.primaryColor} metalness={0.65} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.12, 0.39]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.05, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={1.1} roughness={0.15} {...fadeProps} />
            </mesh>
          </group>
        )}

        {costumeId === 'costume-dino' && (
          <group>
            {[0.48, 0.24, 0.0, -0.2].map((yPos, idx) => (
              <mesh key={idx} position={[0, yPos, -0.39]} rotation={[-Math.PI / 2, 0, 0]} castShadow={!vanished}>
                <coneGeometry args={[0.08, 0.22, 5]} />
                <meshStandardMaterial color={costume.accentColor} roughness={0.35} {...fadeProps} />
              </mesh>
            ))}
            <mesh position={[0, -0.26, -0.52]} rotation={[-1.05, 0, 0]} castShadow={!vanished}>
              <coneGeometry args={[0.15, 0.45, 8]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.4} {...fadeProps} />
            </mesh>
          </group>
        )}

        {costumeId === 'costume-astronaut' && (
          <group>
            <mesh position={[0, 0.23, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.37, 0.06, 10, 24]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.7} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[-0.14, 0.15, -0.45]}>
              <cylinderGeometry args={[0.09, 0.09, 0.34, 12]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[0.14, 0.15, -0.45]}>
              <cylinderGeometry args={[0.09, 0.09, 0.34, 12]} />
              <meshStandardMaterial color={costume.primaryColor} roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.08, 0.38]}>
              <boxGeometry args={[0.18, 0.12, 0.04]} />
              <meshStandardMaterial color={costume.accentColor} roughness={0.3} {...fadeProps} />
            </mesh>
          </group>
        )}

        {team && (
          <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.35, 0.045, 8, 24]} />
            <meshStandardMaterial
              color={team === 'red' ? '#DC2626' : '#2563EB'}
              emissive={team === 'red' ? '#991B1B' : '#1D4ED8'}
              emissiveIntensity={0.4}
              roughness={0.3}
              {...fadeProps}
            />
          </mesh>
        )}

        {/* Arms */}
        <group ref={leftArmRef} position={[isHeavy ? -0.47 : -0.41, 0.22, 0]}>
          <mesh position={[-0.04, -0.14, 0]} castShadow={!vanished}>
            <capsuleGeometry args={[0.09, 0.22, 8, 12]} />
            <meshStandardMaterial
              color={isGolu || isKritika ? skinPeach : isPandaBoy ? '#0F172A' : bodyColor}
              roughness={0.35}
              {...fadeProps}
            />
          </mesh>
          <mesh position={[-0.04, -0.28, 0]} castShadow={!vanished}>
            <sphereGeometry args={[0.105, 10, 10]} />
            <meshStandardMaterial
              color={
                isKritika || isPandaBoy || isShadowNinja
                  ? '#0F172A'
                  : isZishan
                  ? '#67E8F9'
                  : isSpaceHero || isSanta
                  ? '#F8FAFC'
                  : isClown
                  ? '#FFFFFF'
                  : isCustomHero
                  ? skinPeach
                  : skin.secondaryColor
              }
              emissive={isZishan ? '#22D3EE' : '#000000'}
              emissiveIntensity={isZishan ? 0.65 : 0}
              roughness={0.45}
              {...fadeProps}
            />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[isHeavy ? 0.47 : 0.41, 0.22, 0]}>
          <mesh position={[0.04, -0.14, 0]} castShadow={!vanished}>
            <capsuleGeometry args={[0.09, 0.22, 8, 12]} />
            <meshStandardMaterial
              color={isGolu || isKritika ? skinPeach : isPandaBoy ? '#0F172A' : bodyColor}
              roughness={0.35}
              {...fadeProps}
            />
          </mesh>
          <mesh position={[0.04, -0.28, 0]} castShadow={!vanished}>
            <sphereGeometry args={[0.105, 10, 10]} />
            <meshStandardMaterial
              color={
                isKritika || isPandaBoy || isShadowNinja
                  ? '#0F172A'
                  : isZishan
                  ? '#67E8F9'
                  : isSpaceHero || isSanta
                  ? '#F8FAFC'
                  : isClown
                  ? '#FFFFFF'
                  : isCustomHero
                  ? skinPeach
                  : skin.secondaryColor
              }
              emissive={isZishan ? '#22D3EE' : '#000000'}
              emissiveIntensity={isZishan ? 0.65 : 0}
              roughness={0.45}
              {...fadeProps}
            />
          </mesh>
        </group>

        {/* Legs (Hidden for floating Zishan ghost) */}
        <group ref={leftLegRef} position={[-0.17, -0.32, 0]} visible={!isZishan}>
          <mesh position={[0, -0.18, 0]} castShadow={!vanished}>
            <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
            <meshStandardMaterial color={legColor} roughness={0.38} {...fadeProps} />
          </mesh>
          <mesh position={[0, -0.34, 0.05]} castShadow={!vanished}>
            <boxGeometry args={[isClown ? 0.25 : 0.21, 0.14, isClown ? 0.36 : 0.3]} />
            <meshStandardMaterial color={shoeColor} roughness={0.38} metalness={0.12} {...fadeProps} />
          </mesh>
          {(isGolu || isShreyanshi || isKritika || isSanta) && (
            <mesh position={[0, -0.4, 0.05]}>
              <boxGeometry args={[0.215, 0.045, 0.305]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} {...fadeProps} />
            </mesh>
          )}
        </group>

        <group ref={rightLegRef} position={[0.17, -0.32, 0]} visible={!isZishan}>
          <mesh position={[0, -0.18, 0]} castShadow={!vanished}>
            <capsuleGeometry args={[0.1, 0.18, 8, 12]} />
            <meshStandardMaterial color={legColor} roughness={0.38} {...fadeProps} />
          </mesh>
          <mesh position={[0, -0.34, 0.05]} castShadow={!vanished}>
            <boxGeometry args={[isClown ? 0.25 : 0.21, 0.14, isClown ? 0.36 : 0.3]} />
            <meshStandardMaterial color={shoeColor} roughness={0.38} metalness={0.12} {...fadeProps} />
          </mesh>
          {(isGolu || isShreyanshi || isKritika || isSanta) && (
            <mesh position={[0, -0.4, 0.05]}>
              <boxGeometry args={[0.215, 0.045, 0.305]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} {...fadeProps} />
            </mesh>
          )}
        </group>

        {/* Hats */}
        {hatId === 'hat-crown' && (
          <group position={[0, 0.78, 0]}>
            <mesh castShadow={!vanished}>
              <cylinderGeometry args={[0.22, 0.18, 0.18, 6]} />
              <meshStandardMaterial color="#FACC15" roughness={0.2} metalness={0.85} {...fadeProps} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.18, 0.12, Math.sin(a) * 0.18]}
                  castShadow={!vanished}
                >
                  <coneGeometry args={[0.05, 0.12, 4]} />
                  <meshStandardMaterial color="#FDE047" roughness={0.18} metalness={0.9} {...fadeProps} />
                </mesh>
              );
            })}
          </group>
        )}

        {hatId === 'hat-propeller' && (
          <group position={[0, 0.72, 0]}>
            <mesh>
              <sphereGeometry args={[0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#EF4444" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.12, 8]} />
              <meshStandardMaterial color="#FACC15" metalness={0.7} roughness={0.2} {...fadeProps} />
            </mesh>
            <group ref={propellerRef} position={[0, 0.28, 0]}>
              <mesh>
                <boxGeometry args={[0.54, 0.025, 0.08]} />
                <meshStandardMaterial color="#38BDF8" roughness={0.3} {...fadeProps} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[0.54, 0.025, 0.08]} />
                <meshStandardMaterial color="#FACC15" roughness={0.3} {...fadeProps} />
              </mesh>
            </group>
          </group>
        )}

        {hatId === 'hat-visor' && (
          <mesh position={[0, 0.36, 0.36]}>
            <boxGeometry args={[0.52, 0.14, 0.22]} />
            <meshStandardMaterial color="#06B6D4" emissive="#0891B2" emissiveIntensity={0.65} roughness={0.15} metalness={0.8} {...fadeProps} />
          </mesh>
        )}

        {hatId === 'hat-horns' && (
          <group position={[0, 0.65, 0]}>
            <mesh position={[-0.22, 0.08, 0]} rotation={[0, 0, 0.55]}>
              <coneGeometry args={[0.08, 0.28, 10]} />
              <meshStandardMaterial color="#F97316" roughness={0.3} metalness={0.2} {...fadeProps} />
            </mesh>
            <mesh position={[0.22, 0.08, 0]} rotation={[0, 0, -0.55]}>
              <coneGeometry args={[0.08, 0.28, 10]} />
              <meshStandardMaterial color="#F97316" roughness={0.3} metalness={0.2} {...fadeProps} />
            </mesh>
          </group>
        )}

        {hatId === 'hat-halo' && (
          <mesh ref={haloRef} position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.035, 10, 28]} />
            <meshStandardMaterial color="#38BDF8" emissive="#7DD3FC" emissiveIntensity={1.1} roughness={0.15} {...fadeProps} />
          </mesh>
        )}

        {hatId === 'hat-cat-ears' && (
          <group position={[0, 0.62, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.28, 0.025, 8, 24]} />
              <meshStandardMaterial color="#F472B6" roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[-0.2, 0.14, 0.04]} rotation={[0, 0, 0.35]}>
              <coneGeometry args={[0.095, 0.22, 4]} />
              <meshStandardMaterial color="#F472B6" roughness={0.35} {...fadeProps} />
            </mesh>
            <mesh position={[0.2, 0.14, 0.04]} rotation={[0, 0, -0.35]}>
              <coneGeometry args={[0.095, 0.22, 4]} />
              <meshStandardMaterial color="#F472B6" roughness={0.35} {...fadeProps} />
            </mesh>
          </group>
        )}

        {hatId === 'hat-wizard' && (
          <group position={[0, 0.72, 0]} rotation={[-0.1, 0, 0.08]}>
            <mesh>
              <cylinderGeometry args={[0.38, 0.38, 0.04, 18]} />
              <meshStandardMaterial color="#4F46E5" roughness={0.4} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.21, 0.22, 0.08, 16]} />
              <meshStandardMaterial color="#FACC15" metalness={0.6} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[0, 0.28, 0]} castShadow={!vanished}>
              <coneGeometry args={[0.22, 0.48, 16]} />
              <meshStandardMaterial color="#6366F1" roughness={0.4} {...fadeProps} />
            </mesh>
          </group>
        )}

        {hatId === 'hat-headphones' && (
          <group position={[0, 0.48, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.41, 0.032, 8, 24, Math.PI]} />
              <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.5} {...fadeProps} />
            </mesh>
            <mesh position={[-0.41, -0.1, 0.04]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.6} {...fadeProps} />
            </mesh>
            <mesh position={[0.41, -0.1, 0.04]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
              <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={0.6} {...fadeProps} />
            </mesh>
          </group>
        )}

        {hatId === 'hat-viking' && (
          <group position={[0, 0.68, 0]}>
            <mesh>
              <sphereGeometry args={[0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} {...fadeProps} />
            </mesh>
            <mesh position={[-0.32, 0.06, 0]} rotation={[0, 0, 0.9]}>
              <coneGeometry args={[0.075, 0.3, 10]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.3} {...fadeProps} />
            </mesh>
            <mesh position={[0.32, 0.06, 0]} rotation={[0, 0, -0.9]}>
              <coneGeometry args={[0.075, 0.3, 10]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.3} {...fadeProps} />
            </mesh>
          </group>
        )}
      </group>

      {/* Active Status Effect Overlays */}
      {blinded && (
        <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.52, 0.055, 8, 24]} />
          <meshStandardMaterial color="#4C1D95" emissive="#9333EA" emissiveIntensity={1.1} roughness={0.2} />
        </mesh>
      )}

      {shieldType && (
        <group ref={shieldGroupRef} position={[0, 0.1, 0]}>
          <mesh>
            <sphereGeometry args={[0.92, 20, 16]} />
            <meshStandardMaterial
              color={shieldType === 'royal' ? '#FACC15' : '#22C55E'}
              emissive={shieldType === 'royal' ? '#F59E0B' : '#16A34A'}
              emissiveIntensity={0.45}
              transparent
              opacity={0.24}
              roughness={0.15}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2 + 0.18, 0, 0]}>
            <torusGeometry args={[0.9, 0.045, 8, 32]} />
            <meshStandardMaterial
              color={shieldType === 'royal' ? '#FDE047' : '#4ADE80'}
              emissive={shieldType === 'royal' ? '#FACC15' : '#22C55E'}
              emissiveIntensity={1.1}
            />
          </mesh>
          {shieldType === 'royal' && (
            <mesh position={[0, 0.98, 0]}>
              <cylinderGeometry args={[0.2, 0.16, 0.15, 6]} />
              <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.8} metalness={0.7} />
            </mesh>
          )}
        </group>
      )}

      {howlHighlighted && (
        <group>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.78, 12, 10]} />
            <meshBasicMaterial color="#38BDF8" wireframe transparent opacity={0.5} depthWrite={false} />
          </mesh>
          <group ref={howlMarkerRef} position={[0, 1.45, 0]}>
            <mesh>
              <octahedronGeometry args={[0.16, 0]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.3} />
            </mesh>
          </group>
        </group>
      )}

      {zeroGravity && (
        <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.04, 8, 28]} />
          <meshStandardMaterial color="#93C5FD" emissive="#3B82F6" emissiveIntensity={1.1} />
        </mesh>
      )}

      {turboBoosting && (
        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.64, 0.05, 8, 28]} />
          <meshStandardMaterial color="#22D3EE" emissive="#06B6D4" emissiveIntensity={1.25} />
        </mesh>
      )}

      {snowSlipped && (
        <mesh position={[0, -0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.58, 0.045, 8, 24]} />
          <meshStandardMaterial color="#E0F2FE" emissive="#38BDF8" emissiveIntensity={0.85} />
        </mesh>
      )}

      {wobbled && (
        <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.045, 8, 24]} />
          <meshStandardMaterial color="#EC4899" emissive="#A855F7" emissiveIntensity={1.15} />
        </mesh>
      )}

      {trappedInBalloon && (
        <group ref={balloonRef} position={[0, 0.15, 0]}>
          <mesh>
            <sphereGeometry args={[0.96, 22, 18]} />
            <meshStandardMaterial
              color="#EC4899"
              emissive="#F472B6"
              emissiveIntensity={0.38}
              transparent
              opacity={0.34}
              roughness={0.12}
              metalness={0.05}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
            <torusGeometry args={[0.92, 0.05, 8, 28]} />
            <meshStandardMaterial color="#F472B6" emissive="#EC4899" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
            <torusGeometry args={[0.88, 0.04, 8, 28]} />
            <meshStandardMaterial color="#FBCFE8" emissive="#F472B6" emissiveIntensity={0.95} />
          </mesh>
        </group>
      )}

      {showName && name && !vanished && (
        <Billboard
          position={[0, trappedInBalloon ? 1.55 : howlHighlighted ? 1.72 : 1.35, 0]}
          follow
          lockX={false}
          lockY={false}
          lockZ={false}
        >
          <React.Suspense fallback={null}>
            <Text
              fontSize={0.24}
              color={
                qualified
                  ? '#4ADE80'
                  : howlHighlighted
                  ? '#38BDF8'
                  : isLocal
                  ? '#FDE047'
                  : isBot
                  ? '#38BDF8'
                  : '#FFFFFF'
              }
              outlineWidth={0.03}
              outlineColor="#0F172A"
              anchorX="center"
              anchorY="middle"
            >
              {qualified
                ? `★ ${isBot ? `[AI] ${name}` : name}`
                : isBot
                ? `[AI] ${name}`
                : name}
            </Text>
          </React.Suspense>
        </Billboard>
      )}
    </group>
  );
};
