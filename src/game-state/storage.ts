import type {
  GameModeId,
  GameSettings,
  LeaderboardEntry,
  MapId,
  MatchHistoryEntry,
  PlayerProfile,
} from './types';
import {
  DAILY_REWARD_TIERS,
  SEED_LEADERBOARD,
  getCatalogItemById,
  getEffectiveItemPrice,
  getLevelFromXp,
  getMapById,
  getPreviousUtcDateKey,
  getUtcDateKey,
} from './gameData';

const PROFILE_KEY = 'ufa_player_profile_v1';
const SETTINGS_KEY = 'ufa_settings_v1';
const LEADERBOARD_KEY = 'ufa_leaderboard_v1';

function generatePlayerId(): string {
  return 'p_' + Math.random().toString(36).substring(2, 10);
}

export const DEFAULT_PROFILE: PlayerProfile = {
  playerId: generatePlayerId(),
  nickname: 'Challenger',
  coins: 350,
  xp: 0,
  level: 1,
  crowns: 0,
  wins: 0,
  matchesPlayed: 0,
  qualifications: 0,
  bestRank: null,
  bestTimeSec: null,
  dailyLoginStreak: 0,
  lastDailyClaimDate: null,
  unlockedCharacters: ['char-classic'],
  unlockedSkins: ['bumble-bean', 'coral-hopper', 'minty-fox'],
  unlockedCostumes: ['costume-none'],
  unlockedFaces: ['face-classic'],
  unlockedCelebrations: ['celeb-cheer'],
  unlockedVictoryPoses: ['pose-champion'],
  unlockedAccessories: ['hat-none', 'trail-none'],
  equippedCharacterId: 'char-classic',
  equippedSkinId: 'bumble-bean',
  equippedCostumeId: 'costume-none',
  equippedFaceId: 'face-classic',
  equippedHatId: 'hat-none',
  equippedCelebrationId: 'celeb-cheer',
  equippedVictoryPoseId: 'pose-champion',
  equippedTrailId: 'trail-none',
  matchHistory: [],
};

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'high',
  musicVolume: 0.45,
  sfxVolume: 0.7,
  cameraSensitivity: 1.0,
  invertY: false,
  showMobileControls: 'auto',
  showPlayerNames: true,
};

export function normalizeProfile(raw: Partial<PlayerProfile> | null | undefined): PlayerProfile {
  const base = { ...DEFAULT_PROFILE, ...(raw || {}) };
  const xp = Math.max(0, Math.floor(Number(base.xp ?? 0)));
  const lvl = getLevelFromXp(xp).level;
  return {
    ...DEFAULT_PROFILE,
    ...base,
    coins: Math.max(0, Math.floor(Number(base.coins ?? 350))),
    xp,
    level: lvl,
    crowns: Math.max(0, Math.floor(Number(base.crowns ?? 0))),
    wins: Math.max(0, Math.floor(Number(base.wins ?? 0))),
    matchesPlayed: Math.max(0, Math.floor(Number(base.matchesPlayed ?? 0))),
    qualifications: Math.max(0, Math.floor(Number(base.qualifications ?? 0))),
    bestRank: typeof base.bestRank === 'number' && base.bestRank > 0 ? base.bestRank : null,
    bestTimeSec: typeof base.bestTimeSec === 'number' && base.bestTimeSec > 0 ? base.bestTimeSec : null,
    dailyLoginStreak: Math.max(0, Math.floor(Number(base.dailyLoginStreak ?? 0))),
    lastDailyClaimDate: typeof base.lastDailyClaimDate === 'string' ? base.lastDailyClaimDate : null,
    unlockedCharacters: Array.isArray(base.unlockedCharacters) && base.unlockedCharacters.length
      ? Array.from(new Set(['char-classic', ...base.unlockedCharacters]))
      : [...DEFAULT_PROFILE.unlockedCharacters],
    unlockedSkins: Array.isArray(base.unlockedSkins) && base.unlockedSkins.length
      ? Array.from(new Set(base.unlockedSkins))
      : [...DEFAULT_PROFILE.unlockedSkins],
    unlockedCostumes: Array.isArray(base.unlockedCostumes) && base.unlockedCostumes.length
      ? Array.from(new Set(base.unlockedCostumes))
      : [...DEFAULT_PROFILE.unlockedCostumes],
    unlockedFaces: Array.isArray(base.unlockedFaces) && base.unlockedFaces.length
      ? Array.from(new Set(base.unlockedFaces))
      : [...DEFAULT_PROFILE.unlockedFaces],
    unlockedCelebrations: Array.isArray(base.unlockedCelebrations) && base.unlockedCelebrations.length
      ? Array.from(new Set(base.unlockedCelebrations))
      : [...DEFAULT_PROFILE.unlockedCelebrations],
    unlockedVictoryPoses: Array.isArray(base.unlockedVictoryPoses) && base.unlockedVictoryPoses.length
      ? Array.from(new Set(base.unlockedVictoryPoses))
      : [...DEFAULT_PROFILE.unlockedVictoryPoses],
    unlockedAccessories: Array.isArray(base.unlockedAccessories) && base.unlockedAccessories.length
      ? Array.from(new Set(base.unlockedAccessories))
      : [...DEFAULT_PROFILE.unlockedAccessories],
    equippedCharacterId: base.equippedCharacterId || 'char-classic',
    equippedSkinId: base.equippedSkinId || 'bumble-bean',
    equippedCostumeId: base.equippedCostumeId || 'costume-none',
    equippedFaceId: base.equippedFaceId || 'face-classic',
    equippedHatId: base.equippedHatId || 'hat-none',
    equippedCelebrationId: base.equippedCelebrationId || 'celeb-cheer',
    equippedVictoryPoseId: base.equippedVictoryPoseId || 'pose-champion',
    equippedTrailId: base.equippedTrailId || 'trail-none',
    matchHistory: Array.isArray(base.matchHistory) ? base.matchHistory.slice(0, 25) : [],
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      const fresh = normalizeProfile({ ...DEFAULT_PROFILE, playerId: generatePlayerId() });
      localStorage.setItem(PROFILE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return normalizeProfile(JSON.parse(raw));
  } catch {
    return normalizeProfile({ ...DEFAULT_PROFILE, playerId: generatePlayerId() });
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(normalizeProfile(profile)));
  } catch {
    // ignore storage quota errors
  }
}

export function canClaimDailyReward(profile: PlayerProfile, now = new Date()): boolean {
  return profile.lastDailyClaimDate !== getUtcDateKey(now);
}

export function getNextDailyRewardPreview(profile: PlayerProfile, now = new Date()) {
  const today = getUtcDateKey(now);
  const yesterday = getPreviousUtcDateKey(now);
  const claimedToday = profile.lastDailyClaimDate === today;
  const currentStreak =
    profile.lastDailyClaimDate === today || profile.lastDailyClaimDate === yesterday
      ? profile.dailyLoginStreak
      : 0;
  const nextDayIndex = claimedToday
    ? Math.max(0, (currentStreak - 1) % DAILY_REWARD_TIERS.length)
    : currentStreak % DAILY_REWARD_TIERS.length;
  return {
    claimedToday,
    streak: currentStreak,
    activeDayNumber: nextDayIndex + 1,
    tier: DAILY_REWARD_TIERS[nextDayIndex],
  };
}

export function applyOfflineDailyReward(profile: PlayerProfile, now = new Date()): {
  profile: PlayerProfile;
  coins: number;
  xp: number;
  streak: number;
} {
  const today = getUtcDateKey(now);
  if (profile.lastDailyClaimDate === today) {
    throw new Error('Daily login reward already claimed today.');
  }
  const yesterday = getPreviousUtcDateKey(now);
  const nextStreak = profile.lastDailyClaimDate === yesterday ? profile.dailyLoginStreak + 1 : 1;
  const tier = DAILY_REWARD_TIERS[(nextStreak - 1) % DAILY_REWARD_TIERS.length];
  const nextXp = profile.xp + tier.xp;
  const nextLevel = getLevelFromXp(nextXp).level;

  return {
    coins: tier.coins,
    xp: tier.xp,
    streak: nextStreak,
    profile: normalizeProfile({
      ...profile,
      coins: profile.coins + tier.coins,
      xp: nextXp,
      level: nextLevel,
      dailyLoginStreak: nextStreak,
      lastDailyClaimDate: today,
    }),
  };
}

export function applyOfflineShopPurchase(profile: PlayerProfile, itemId: string): {
  profile: PlayerProfile;
  pricePaid: number;
} {
  const item = getCatalogItemById(itemId);
  const price = getEffectiveItemPrice(itemId);
  if (!item || price === null) {
    throw new Error('Cosmetic item not found.');
  }
  if (profile.coins < price) {
    throw new Error('Insufficient coins to purchase this cosmetic.');
  }

  const next = { ...profile, coins: profile.coins - price };
  if (item.category === 'character') {
    if (profile.unlockedCharacters.includes(itemId)) throw new Error('Character already owned.');
    next.unlockedCharacters = [...profile.unlockedCharacters, itemId];
    next.equippedCharacterId = itemId;
  } else if (item.category === 'skin') {
    if (profile.unlockedSkins.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedSkins = [...profile.unlockedSkins, itemId];
    next.equippedSkinId = itemId;
  } else if (item.category === 'costume') {
    if (profile.unlockedCostumes.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedCostumes = [...profile.unlockedCostumes, itemId];
    next.equippedCostumeId = itemId;
  } else if (item.category === 'face') {
    if (profile.unlockedFaces.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedFaces = [...profile.unlockedFaces, itemId];
    next.equippedFaceId = itemId;
  } else if (item.category === 'celebration') {
    if (profile.unlockedCelebrations.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedCelebrations = [...profile.unlockedCelebrations, itemId];
    next.equippedCelebrationId = itemId;
  } else if (item.category === 'victoryPose') {
    if (profile.unlockedVictoryPoses.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedVictoryPoses = [...profile.unlockedVictoryPoses, itemId];
    next.equippedVictoryPoseId = itemId;
  } else {
    if (profile.unlockedAccessories.includes(itemId)) throw new Error('Item already owned.');
    next.unlockedAccessories = [...profile.unlockedAccessories, itemId];
    if (item.category === 'hat') next.equippedHatId = itemId;
    if (item.category === 'trail') next.equippedTrailId = itemId;
  }

  return { profile: normalizeProfile(next), pricePaid: price };
}

export function appendMatchHistoryEntry(
  profile: PlayerProfile,
  params: {
    mode: GameModeId;
    mapId: MapId;
    rank: number | null;
    qualified: boolean;
    won: boolean;
    coinsEarned: number;
    xpEarned: number;
    durationSec: number | null;
  }
): PlayerProfile {
  const entry: MatchHistoryEntry = {
    id: `mh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    mode: params.mode,
    mapId: params.mapId,
    mapName: getMapById(params.mapId).name,
    rank: params.rank,
    qualified: params.qualified,
    won: params.won,
    coinsEarned: params.coinsEarned,
    xpEarned: params.xpEarned,
    durationSec: params.durationSec,
    playedAt: new Date().toISOString(),
  };

  const nextBestRank =
    params.rank && params.rank > 0
      ? profile.bestRank === null
        ? params.rank
        : Math.min(profile.bestRank, params.rank)
      : profile.bestRank;

  const nextBestTime =
    params.durationSec && params.durationSec >= 5 && params.durationSec <= 600
      ? profile.bestTimeSec === null
        ? Number(params.durationSec.toFixed(2))
        : Math.min(profile.bestTimeSec, Number(params.durationSec.toFixed(2)))
      : profile.bestTimeSec;

  const nextXp = profile.xp + Math.max(0, Math.floor(params.xpEarned));
  const nextLevel = getLevelFromXp(nextXp).level;

  return normalizeProfile({
    ...profile,
    xp: nextXp,
    level: nextLevel,
    bestRank: nextBestRank,
    bestTimeSec: nextBestTime,
    matchHistory: [entry, ...profile.matchHistory].slice(0, 25),
  });
}

export function isItemOwned(profile: PlayerProfile, itemId: string): boolean {
  return (
    profile.unlockedCharacters.includes(itemId) ||
    profile.unlockedSkins.includes(itemId) ||
    profile.unlockedCostumes.includes(itemId) ||
    profile.unlockedFaces.includes(itemId) ||
    profile.unlockedCelebrations.includes(itemId) ||
    profile.unlockedVictoryPoses.includes(itemId) ||
    profile.unlockedAccessories.includes(itemId)
  );
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadLeaderboard(profile: PlayerProfile): LeaderboardEntry[] {
  let entries: LeaderboardEntry[] = [];
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    entries = raw ? JSON.parse(raw) : [...SEED_LEADERBOARD];
  } catch {
    entries = [...SEED_LEADERBOARD];
  }

  const localIdx = entries.findIndex((e) => e.id === profile.playerId || e.isLocal);
  const localEntry: LeaderboardEntry = {
    id: profile.playerId,
    name: profile.nickname,
    crowns: profile.crowns,
    wins: profile.wins,
    level: profile.level,
    bestTimeSec: profile.bestTimeSec ?? (localIdx >= 0 ? entries[localIdx].bestTimeSec : null),
    skinId: profile.equippedSkinId,
    isLocal: true,
  };

  if (localIdx >= 0) {
    entries[localIdx] = localEntry;
  } else {
    entries.push(localEntry);
  }

  return entries.sort((a, b) => b.crowns - a.crowns || b.wins - a.wins);
}

export function recordBestTime(profile: PlayerProfile, timeSec: number): void {
  try {
    const entries = loadLeaderboard(profile);
    const idx = entries.findIndex((e) => e.id === profile.playerId || e.isLocal);
    if (idx >= 0) {
      const prev = entries[idx].bestTimeSec;
      if (prev === null || timeSec < prev) {
        entries[idx].bestTimeSec = Number(timeSec.toFixed(2));
      }
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore
  }
}
