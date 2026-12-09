import { getCharacterById } from '../game-state/gameData';
import type { AbilityEventPayload, MapId, TeamColor } from '../game-state/types';
import { COURSE_DATA } from '../scenes/levelDefinitions';

export interface AbilityParticipant {
  id: string;
  name: string;
  isBot: boolean;
  isLocal: boolean;
  team: TeamColor;
  x: number;
  y: number;
  z: number;
  active: boolean;
}

export interface ParticipantEffectState {
  blindUntil: number;
  shakeUntil: number;
  balloonUntil: number;
  vanishedUntil: number;
  turboUntil: number;
  speedBoostUntil: number;
  zeroGravityUntil: number;
  howlHighlightedUntil: number;
  howlRadarUntil: number;
  wobbledUntil: number;
  snowSlipUntil: number;
  distractedUntil: number;
  distractTarget: [number, number, number] | null;
  shieldUntil: number;
  shieldType: 'bamboo' | 'royal' | null;
  shieldCharges: number;
}

export interface ParticipantStatus {
  blinded: boolean;
  shaken: boolean;
  trappedInBalloon: boolean;
  vanished: boolean;
  turboBoosting: boolean;
  speedBoosted: boolean;
  zeroGravity: boolean;
  howlHighlighted: boolean;
  howlRadar: boolean;
  wobbled: boolean;
  snowSlipped: boolean;
  distractTarget: [number, number, number] | null;
  shieldType: 'bamboo' | 'royal' | null;
}

export interface AbilityPulse {
  id: string;
  characterId: string;
  abilityId: AbilityEventPayload['abilityId'];
  origin: [number, number, number];
  radiusMeters: number;
  color: string;
  createdAt: number;
  durationMs: number;
}

export interface SnowPatch {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  casterId: string;
  casterTeam: TeamColor;
  createdAt: number;
  expiresAt: number;
}

export interface WorldDecoy {
  id: string;
  kind: 'balloon' | 'hologram';
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
  speed: number;
  casterId: string;
  casterTeam: TeamColor;
  color: string;
  createdAt: number;
  expiresAt: number;
}

export interface SlashTrail {
  id: string;
  origin: [number, number, number];
  targetPos: [number, number, number];
  color: string;
  kind: 'sword' | 'electric';
  createdAt: number;
  durationMs: number;
}

type AbilityEventListener = (event: AbilityEventPayload) => void;

export interface PendingKnockback {
  vx: number;
  vy: number;
  vz: number;
  until: number;
  kind?: 'bounce' | 'dragonBurst' | 'dinoStomp';
}

const participants = new Map<string, AbilityParticipant>();
const effects = new Map<string, ParticipantEffectState>();
const knockbacks = new Map<string, PendingKnockback>();
const pulses: AbilityPulse[] = [];
const snowPatches: SnowPatch[] = [];
const worldDecoys: WorldDecoy[] = [];
const slashTrails: SlashTrail[] = [];
const listeners = new Set<AbilityEventListener>();

function createDefaultEffectState(): ParticipantEffectState {
  return {
    blindUntil: 0,
    shakeUntil: 0,
    balloonUntil: 0,
    vanishedUntil: 0,
    turboUntil: 0,
    speedBoostUntil: 0,
    zeroGravityUntil: 0,
    howlHighlightedUntil: 0,
    howlRadarUntil: 0,
    wobbledUntil: 0,
    snowSlipUntil: 0,
    distractedUntil: 0,
    distractTarget: null,
    shieldUntil: 0,
    shieldType: null,
    shieldCharges: 0,
  };
}

export function clearAbilityBus(): void {
  participants.clear();
  effects.clear();
  knockbacks.clear();
  pulses.length = 0;
  snowPatches.length = 0;
  worldDecoys.length = 0;
  slashTrails.length = 0;
}

export function updateAbilityParticipant(
  id: string,
  name: string,
  isBot: boolean,
  isLocal: boolean,
  team: TeamColor,
  x: number,
  y: number,
  z: number,
  active: boolean
): void {
  participants.set(id, { id, name, isBot, isLocal, team, x, y, z, active });
}

export function removeAbilityParticipant(id: string): void {
  participants.delete(id);
  knockbacks.delete(id);
}

export function getAbilityParticipant(id: string): AbilityParticipant | undefined {
  return participants.get(id);
}

export function subscribeAbilityEvents(cb: AbilityEventListener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function consumeAbilityKnockback(
  id: string,
  now = Date.now()
): { vx: number; vy: number; vz: number; kind?: 'bounce' | 'dragonBurst' | 'dinoStomp' } | null {
  const kb = knockbacks.get(id);
  if (!kb) return null;
  knockbacks.delete(id);
  if (kb.until < now) return null;
  return { vx: kb.vx, vy: kb.vy, vz: kb.vz, kind: kb.kind };
}

export function consumeTrapShield(id: string, now = Date.now()): boolean {
  const st = effects.get(id);
  if (!st || st.shieldType !== 'royal' || st.shieldCharges <= 0 || st.shieldUntil <= now) {
    return false;
  }
  st.shieldCharges -= 1;
  if (st.shieldCharges <= 0) {
    st.shieldType = null;
    st.shieldUntil = 0;
  }
  effects.set(id, st);

  const p = participants.get(id);
  if (p) {
    pulses.push({
      id: `shield_trap_${id}_${now}`,
      characterId: 'char-king-gamer',
      abilityId: 'royalGuard',
      origin: [p.x, p.y + 0.3, p.z],
      radiusMeters: 2.8,
      color: '#FACC15',
      createdAt: now,
      durationMs: 650,
    });
  }
  return true;
}

export function triggerSnowSlipEffect(id: string, durationMs = 1500, now = Date.now()): void {
  const prev = effects.get(id) ?? createDefaultEffectState();
  if (
    prev.shieldType === 'bamboo' &&
    prev.shieldCharges > 0 &&
    prev.shieldUntil > now
  ) {
    return;
  }
  prev.snowSlipUntil = Math.max(prev.snowSlipUntil, now + durationMs);
  effects.set(id, prev);
}

export function getParticipantStatus(
  id: string,
  now = Date.now()
): ParticipantStatus {
  const st = effects.get(id);
  if (!st) {
    return {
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
  }
  const hasShield = st.shieldCharges > 0 && st.shieldUntil > now;
  return {
    blinded: st.blindUntil > now,
    shaken: st.shakeUntil > now,
    trappedInBalloon: st.balloonUntil > now,
    vanished: st.vanishedUntil > now,
    turboBoosting: st.turboUntil > now,
    speedBoosted: st.speedBoostUntil > now,
    zeroGravity: st.zeroGravityUntil > now,
    howlHighlighted: st.howlHighlightedUntil > now,
    howlRadar: st.howlRadarUntil > now,
    wobbled: st.wobbledUntil > now,
    snowSlipped: st.snowSlipUntil > now,
    distractTarget: st.distractedUntil > now ? st.distractTarget : null,
    shieldType: hasShield ? st.shieldType : null,
  };
}

export function getActiveAbilityPulses(now = Date.now()): AbilityPulse[] {
  for (let i = pulses.length - 1; i >= 0; i--) {
    if (now - pulses[i].createdAt > pulses[i].durationMs) {
      pulses.splice(i, 1);
    }
  }
  return pulses;
}

export function getActiveSnowPatches(now = Date.now()): SnowPatch[] {
  for (let i = snowPatches.length - 1; i >= 0; i--) {
    if (snowPatches[i].expiresAt <= now) {
      snowPatches.splice(i, 1);
    }
  }
  return snowPatches;
}

export function isPointOnEnemySnowPatch(
  x: number,
  y: number,
  z: number,
  participantId: string,
  team: TeamColor,
  now = Date.now()
): boolean {
  const patches = getActiveSnowPatches(now);
  for (let i = 0; i < patches.length; i++) {
    const patch = patches[i];
    if (patch.casterId === participantId) continue;
    if (team && patch.casterTeam === team) continue;
    if (Math.abs(y - patch.y) > 2.1) continue;
    const dx = x - patch.x;
    const dz = z - patch.z;
    if (dx * dx + dz * dz <= patch.radius * patch.radius) {
      return true;
    }
  }
  return false;
}

export function getWorldDecoyPosition(decoy: WorldDecoy, now = Date.now()): [number, number, number] {
  if (decoy.kind === 'balloon') {
    const t = (now - decoy.createdAt) / 1000;
    return [
      decoy.x + Math.sin(t * 2.4) * 0.45,
      decoy.y + Math.sin(t * 4.2) * 0.18,
      decoy.z + Math.cos(t * 2.1) * 0.45,
    ];
  }
  const elapsed = Math.max(0, (now - decoy.createdAt) / 1000);
  return [
    decoy.x + decoy.dirX * decoy.speed * elapsed,
    decoy.y,
    decoy.z + decoy.dirZ * decoy.speed * elapsed,
  ];
}

export function getActiveWorldDecoys(now = Date.now()): WorldDecoy[] {
  for (let i = worldDecoys.length - 1; i >= 0; i--) {
    if (worldDecoys[i].expiresAt <= now) {
      worldDecoys.splice(i, 1);
    }
  }
  return worldDecoys;
}

export function getNearbyDistractingDecoy(
  x: number,
  y: number,
  z: number,
  participantId: string,
  team: TeamColor,
  maxRadius = 9.5,
  now = Date.now()
): [number, number, number] | null {
  const decoys = getActiveWorldDecoys(now);
  let bestDistSq = maxRadius * maxRadius;
  let bestPos: [number, number, number] | null = null;
  for (let i = 0; i < decoys.length; i++) {
    const d = decoys[i];
    if (d.casterId === participantId) continue;
    if (team && d.casterTeam === team) continue;
    const pos = getWorldDecoyPosition(d, now);
    if (Math.abs(pos[1] - y) > 4.5) continue;
    const dx = pos[0] - x;
    const dz = pos[2] - z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      bestPos = pos;
    }
  }
  return bestPos;
}

export function getActiveSlashTrails(now = Date.now()): SlashTrail[] {
  for (let i = slashTrails.length - 1; i >= 0; i--) {
    if (now - slashTrails[i].createdAt > slashTrails[i].durationMs) {
      slashTrails.splice(i, 1);
    }
  }
  return slashTrails;
}

function tryConsumeIncomingAbilityShield(
  targetId: string,
  abilityId: AbilityEventPayload['abilityId'],
  now: number
): boolean {
  const st = effects.get(targetId);
  if (!st || st.shieldCharges <= 0 || st.shieldUntil <= now || !st.shieldType) {
    return false;
  }

  const bambooBlocks = new Set<AbilityEventPayload['abilityId']>([
    'blindness',
    'quake',
    'balloon',
    'bounce',
    'dragonBurst',
    'dinoStomp',
    'partyDecoy',
    'howlRadar',
    'neonBeat',
  ]);
  const royalBlocks = new Set<AbilityEventPayload['abilityId']>([
    'bounce',
    'dragonBurst',
    'dinoStomp',
    'balloon',
    'quake',
    'neonBeat',
  ]);

  const shouldBlock =
    st.shieldType === 'bamboo' ? bambooBlocks.has(abilityId) : royalBlocks.has(abilityId);
  if (!shouldBlock) return false;

  const shieldColor = st.shieldType === 'royal' ? '#FACC15' : '#22C55E';
  st.shieldCharges -= 1;
  if (st.shieldCharges <= 0) {
    st.shieldType = null;
    st.shieldUntil = 0;
  }
  effects.set(targetId, st);

  const p = participants.get(targetId);
  if (p) {
    pulses.push({
      id: `shield_block_${targetId}_${now}_${Math.random().toString(36).slice(2, 5)}`,
      characterId: st.shieldType === 'royal' ? 'char-king-gamer' : 'char-panda-boy',
      abilityId: st.shieldType === 'royal' ? 'royalGuard' : 'bambooShield',
      origin: [p.x, p.y + 0.35, p.z],
      radiusMeters: 2.6,
      color: shieldColor,
      createdAt: now,
      durationMs: 650,
    });
  }
  return true;
}

export function applyAbilityEvent(payload: AbilityEventPayload): void {
  const now = Date.now();
  const expireAt = now + payload.durationMs;
  const casterParticipant = participants.get(payload.casterId);
  const casterTeam = casterParticipant?.team ?? null;

  // Caster self-effects
  const casterState = effects.get(payload.casterId) ?? createDefaultEffectState();
  if (payload.abilityId === 'vanish') {
    casterState.vanishedUntil = Math.max(casterState.vanishedUntil, expireAt);
    casterState.howlHighlightedUntil = 0;
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'turboDash') {
    casterState.turboUntil = Math.max(casterState.turboUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'bambooShield') {
    casterState.shieldType = 'bamboo';
    casterState.shieldCharges = 1;
    casterState.shieldUntil = Math.max(casterState.shieldUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'royalGuard') {
    casterState.shieldType = 'royal';
    casterState.shieldCharges = 1;
    casterState.shieldUntil = Math.max(casterState.shieldUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'howlRadar') {
    casterState.howlRadarUntil = Math.max(casterState.howlRadarUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'zeroGravity') {
    casterState.zeroGravityUntil = Math.max(casterState.zeroGravityUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'neonBeat') {
    casterState.speedBoostUntil = Math.max(casterState.speedBoostUntil, expireAt);
    effects.set(payload.casterId, casterState);
  } else if (payload.abilityId === 'mirrorDouble') {
    casterState.speedBoostUntil = Math.max(casterState.speedBoostUntil, now + 1600);
    effects.set(payload.casterId, casterState);
  }

  // World-spawned ability objects
  if (payload.abilityId === 'snowGlobe') {
    snowPatches.push({
      id: `snow_${payload.casterId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
      x: payload.origin[0],
      y: payload.origin[1] - 0.55,
      z: payload.origin[2],
      radius: payload.radiusMeters > 0 ? payload.radiusMeters : 4.5,
      casterId: payload.casterId,
      casterTeam,
      createdAt: now,
      expiresAt: expireAt,
    });
  } else if (payload.abilityId === 'partyDecoy') {
    worldDecoys.push({
      id: `decoy_balloon_${payload.casterId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'balloon',
      x: payload.origin[0],
      y: payload.origin[1] + 0.35,
      z: payload.origin[2],
      dirX: 0,
      dirZ: 0,
      speed: 0,
      casterId: payload.casterId,
      casterTeam,
      color: '#FACC15',
      createdAt: now,
      expiresAt: expireAt,
    });
  } else if (payload.abilityId === 'mirrorDouble') {
    let dirX = 0;
    let dirZ = -1;
    if (payload.targetPos) {
      const dx = payload.targetPos[0] - payload.origin[0];
      const dz = payload.targetPos[2] - payload.origin[2];
      const len = Math.hypot(dx, dz);
      if (len > 0.1) {
        dirX = dx / len;
        dirZ = dz / len;
      }
    }
    worldDecoys.push({
      id: `decoy_holo_${payload.casterId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'hologram',
      x: payload.origin[0],
      y: payload.origin[1],
      z: payload.origin[2],
      dirX,
      dirZ,
      speed: 9.6,
      casterId: payload.casterId,
      casterTeam,
      color: '#38BDF8',
      createdAt: now,
      expiresAt: expireAt,
    });
  } else if (payload.abilityId === 'swiftSlice' || payload.abilityId === 'turboDash') {
    const dest: [number, number, number] = payload.targetPos ?? [
      payload.origin[0],
      payload.origin[1],
      payload.origin[2] - 8,
    ];
    slashTrails.push({
      id: `trail_${payload.casterId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
      origin: payload.origin,
      targetPos: dest,
      color: payload.abilityId === 'swiftSlice' ? '#FACC15' : '#22D3EE',
      kind: payload.abilityId === 'swiftSlice' ? 'sword' : 'electric',
      createdAt: now,
      durationMs: payload.abilityId === 'swiftSlice' ? 950 : 1200,
    });
  }

  // Affected rival effects
  for (const targetId of payload.affectedIds) {
    if (targetId === payload.casterId) continue;

    if (tryConsumeIncomingAbilityShield(targetId, payload.abilityId, now)) {
      continue;
    }

    if (payload.abilityId === 'bounce' || payload.abilityId === 'dragonBurst' || payload.abilityId === 'dinoStomp') {
      const target = participants.get(targetId);
      let dx = target ? target.x - payload.origin[0] : (Math.random() - 0.5) * 2;
      let dz = target ? target.z - payload.origin[2] : (Math.random() - 0.5) * 2;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        dx = 0;
        dz = 1;
      } else {
        dx /= dist;
        dz /= dist;
      }

      if (payload.abilityId === 'bounce') {
        knockbacks.set(targetId, {
          vx: dx * 15.5,
          vy: 11.5,
          vz: dz * 15.5,
          until: now + 900,
          kind: 'bounce',
        });
      } else if (payload.abilityId === 'dragonBurst') {
        knockbacks.set(targetId, {
          vx: dx * 10.5,
          vy: 5.5,
          vz: dz * 10.5,
          until: now + 700,
          kind: 'dragonBurst',
        });
      } else {
        knockbacks.set(targetId, {
          vx: dx * 1.6,
          vy: 8.6,
          vz: dz * 1.6,
          until: now + 600,
          kind: 'dinoStomp',
        });
      }
      continue;
    }

    const prev = effects.get(targetId) ?? createDefaultEffectState();
    if (payload.abilityId === 'blindness') {
      prev.blindUntil = Math.max(prev.blindUntil, expireAt);
    } else if (payload.abilityId === 'quake') {
      prev.shakeUntil = Math.max(prev.shakeUntil, expireAt);
    } else if (payload.abilityId === 'balloon') {
      prev.balloonUntil = Math.max(prev.balloonUntil, expireAt);
    } else if (payload.abilityId === 'howlRadar') {
      if (prev.vanishedUntil <= now) {
        prev.howlHighlightedUntil = Math.max(prev.howlHighlightedUntil, expireAt);
      }
    } else if (payload.abilityId === 'neonBeat') {
      prev.wobbledUntil = Math.max(prev.wobbledUntil, now + 2200);
    } else if (payload.abilityId === 'partyDecoy') {
      prev.distractedUntil = Math.max(prev.distractedUntil, now + 1800);
      prev.distractTarget = payload.origin;
    }
    effects.set(targetId, prev);
  }

  const charDef = getCharacterById(payload.characterId);
  pulses.push({
    id: `${payload.casterId}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    characterId: payload.characterId,
    abilityId: payload.abilityId,
    origin: payload.origin,
    radiusMeters:
      payload.abilityId === 'teleport'
        ? 3.5
        : payload.radiusMeters > 0
        ? Math.max(3, payload.radiusMeters)
        : 3.4,
    color: charDef.accentColor || '#A855F7',
    createdAt: now,
    durationMs:
      payload.abilityId === 'balloon' || payload.abilityId === 'howlRadar' ? 1100 : 900,
  });

  if (payload.abilityId === 'teleport' && payload.targetPos) {
    pulses.push({
      id: `${payload.casterId}_tp_${now}_${Math.random().toString(36).slice(2, 6)}`,
      characterId: payload.characterId,
      abilityId: 'teleport',
      origin: payload.targetPos,
      radiusMeters: 4.2,
      color: '#FACC15',
      createdAt: now,
      durationMs: 1100,
    });
  }

  listeners.forEach((cb) => cb(payload));
}

export function triggerLocalAbilityEffect(
  casterId: string,
  casterName: string,
  characterId: string,
  origin: [number, number, number],
  casterTeam: TeamColor = null,
  targetPos?: [number, number, number]
): AbilityEventPayload | null {
  const charDef = getCharacterById(characterId);
  if (charDef.abilityId === 'none') return null;

  const selfOnlyAbilities = new Set<AbilityEventPayload['abilityId']>([
    'teleport',
    'vanish',
    'turboDash',
    'bambooShield',
    'royalGuard',
    'bunnyBounce',
    'zeroGravity',
    'swiftSlice',
    'snowGlobe',
    'mirrorDouble',
  ]);

  const candidates: Array<{ id: string; dist: number }> = [];
  if (!selfOnlyAbilities.has(charDef.abilityId) && charDef.radiusMeters > 0) {
    participants.forEach((p) => {
      if (!p.active || p.id === casterId) return;
      if (casterTeam && p.team === casterTeam) return;
      const dx = p.x - origin[0];
      const dy = p.y - origin[1];
      const dz = p.z - origin[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= charDef.radiusMeters) {
        candidates.push({ id: p.id, dist });
      }
    });

    candidates.sort((a, b) => a.dist - b.dist);
  }

  const selected =
    typeof charDef.maxTargets === 'number' && charDef.maxTargets > 0
      ? candidates.slice(0, charDef.maxTargets)
      : candidates;

  const payload: AbilityEventPayload = {
    casterId,
    casterName,
    characterId: charDef.id,
    abilityId: charDef.abilityId,
    origin,
    targetPos,
    affectedIds: selected.map((c) => c.id),
    radiusMeters: charDef.radiusMeters,
    durationMs: Math.round(charDef.durationSec * 1000),
  };

  applyAbilityEvent(payload);
  return payload;
}

export function computeTeleportDestination(
  mapId: MapId,
  currentPos: { x: number; y: number; z: number },
  checkpointIndex: number
): [number, number, number] {
  const course = COURSE_DATA[mapId];
  if (!course || course.isSurvivalArena || course.checkpoints.length === 0) {
    return [0, 4.5, 0];
  }

  const orderedCps = [...course.checkpoints].sort((a, b) => a.index - b.index);
  const nextCp = orderedCps.find(
    (cp) => cp.index > checkpointIndex && cp.position[2] < currentPos.z - 2.5
  );
  if (nextCp) {
    return [nextCp.position[0], nextCp.position[1] + 1.8, nextCp.position[2]];
  }

  // If already past the final checkpoint, warp to the final safe pre-finish approach
  if (course.finishZ !== null) {
    const finishSafeLimit = course.finishZ + 11;
    const aheadWaypoints = course.waypoints.filter(
      (wp) => wp[2] < currentPos.z - 3 && wp[2] >= finishSafeLimit
    );
    if (aheadWaypoints.length > 0) {
      const targetWp = aheadWaypoints[aheadWaypoints.length - 1];
      return [targetWp[0], targetWp[1] + 2.0, targetWp[2]];
    }
    const lastCp = orderedCps[orderedCps.length - 1];
    return [
      lastCp.position[0],
      Math.max(lastCp.position[1], course.finishY ?? 1.5) + 2.0,
      Math.min(currentPos.z - 6, Math.max(finishSafeLimit, lastCp.position[2] - 10)),
    ];
  }

  const fallbackCp = orderedCps[orderedCps.length - 1];
  return [fallbackCp.position[0], fallbackCp.position[1] + 1.8, fallbackCp.position[2]];
}

export function getNextCheckpointPosition(
  mapId: MapId,
  currentPos: { x: number; y: number; z: number },
  checkpointIndex: number
): [number, number, number] {
  const course = COURSE_DATA[mapId];
  if (!course) return [0, 4, 0];
  if (course.isSurvivalArena) {
    return [0, 3.2, 0];
  }
  const orderedCps = [...course.checkpoints].sort((a, b) => a.index - b.index);
  const nextCp = orderedCps.find(
    (cp) => cp.index > checkpointIndex && cp.position[2] < currentPos.z - 2
  );
  if (nextCp) {
    return [nextCp.position[0], nextCp.position[1] + 1.5, nextCp.position[2]];
  }
  if (course.finishZ !== null) {
    return [0, (course.finishY ?? 1) + 1.5, course.finishZ];
  }
  const lastCp = orderedCps[orderedCps.length - 1];
  return lastCp ? [lastCp.position[0], lastCp.position[1] + 1.5, lastCp.position[2]] : [0, 2, -145];
}
