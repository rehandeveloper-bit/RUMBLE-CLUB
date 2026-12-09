import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ACCESSORIES,
  CELEBRATIONS,
  COSTUMES,
  DAILY_REWARD_TIERS,
  FACE_DESIGNS,
  PLAYABLE_CHARACTERS,
  SKINS,
  VICTORY_POSES,
  getCatalogItemById,
  getEffectiveItemPrice,
  getLevelFromXp,
  getMapById,
  getPreviousUtcDateKey,
  getUtcDateKey,
} from '../src/game-state/gameData.ts';
import type { GameModeId, MapId, MatchHistoryEntry, PlayerProfile } from '../src/game-state/types.ts';
import { sanitizeDisplayName, sanitizeId } from './auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');

const STARTER_PROFILE: Omit<PlayerProfile, 'playerId' | 'nickname'> = {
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

function sanitizeProfileRecord(playerId: string, raw: Partial<PlayerProfile>, fallbackName: string): PlayerProfile {
  const xp = Math.max(0, Math.floor(Number(raw.xp ?? 0)));
  const level = getLevelFromXp(xp).level;
  return {
    playerId,
    nickname: sanitizeDisplayName(raw.nickname, fallbackName),
    coins: Math.max(0, Math.min(1_000_000, Math.floor(Number(raw.coins ?? STARTER_PROFILE.coins)))),
    xp,
    level,
    crowns: Math.max(0, Math.min(100_000, Math.floor(Number(raw.crowns ?? 0)))),
    wins: Math.max(0, Math.min(100_000, Math.floor(Number(raw.wins ?? 0)))),
    matchesPlayed: Math.max(0, Math.min(1_000_000, Math.floor(Number(raw.matchesPlayed ?? 0)))),
    qualifications: Math.max(0, Math.min(1_000_000, Math.floor(Number(raw.qualifications ?? 0)))),
    bestRank: typeof raw.bestRank === 'number' && raw.bestRank > 0 ? Math.floor(raw.bestRank) : null,
    bestTimeSec: typeof raw.bestTimeSec === 'number' && raw.bestTimeSec >= 5 && raw.bestTimeSec <= 600
      ? Number(raw.bestTimeSec.toFixed(2))
      : null,
    dailyLoginStreak: Math.max(0, Math.floor(Number(raw.dailyLoginStreak ?? 0))),
    lastDailyClaimDate: typeof raw.lastDailyClaimDate === 'string' ? raw.lastDailyClaimDate.slice(0, 10) : null,
    unlockedCharacters: Array.isArray(raw.unlockedCharacters) && raw.unlockedCharacters.length
      ? Array.from(new Set(['char-classic', ...raw.unlockedCharacters]))
      : [...STARTER_PROFILE.unlockedCharacters],
    unlockedSkins: Array.isArray(raw.unlockedSkins) && raw.unlockedSkins.length
      ? Array.from(new Set(raw.unlockedSkins))
      : [...STARTER_PROFILE.unlockedSkins],
    unlockedCostumes: Array.isArray(raw.unlockedCostumes) && raw.unlockedCostumes.length
      ? Array.from(new Set(raw.unlockedCostumes))
      : [...STARTER_PROFILE.unlockedCostumes],
    unlockedFaces: Array.isArray(raw.unlockedFaces) && raw.unlockedFaces.length
      ? Array.from(new Set(raw.unlockedFaces))
      : [...STARTER_PROFILE.unlockedFaces],
    unlockedCelebrations: Array.isArray(raw.unlockedCelebrations) && raw.unlockedCelebrations.length
      ? Array.from(new Set(raw.unlockedCelebrations))
      : [...STARTER_PROFILE.unlockedCelebrations],
    unlockedVictoryPoses: Array.isArray(raw.unlockedVictoryPoses) && raw.unlockedVictoryPoses.length
      ? Array.from(new Set(raw.unlockedVictoryPoses))
      : [...STARTER_PROFILE.unlockedVictoryPoses],
    unlockedAccessories: Array.isArray(raw.unlockedAccessories) && raw.unlockedAccessories.length
      ? Array.from(new Set(raw.unlockedAccessories))
      : [...STARTER_PROFILE.unlockedAccessories],
    equippedCharacterId: typeof raw.equippedCharacterId === 'string' ? raw.equippedCharacterId : 'char-classic',
    equippedSkinId: typeof raw.equippedSkinId === 'string' ? raw.equippedSkinId : 'bumble-bean',
    equippedCostumeId: typeof raw.equippedCostumeId === 'string' ? raw.equippedCostumeId : 'costume-none',
    equippedFaceId: typeof raw.equippedFaceId === 'string' ? raw.equippedFaceId : 'face-classic',
    equippedHatId: typeof raw.equippedHatId === 'string' ? raw.equippedHatId : 'hat-none',
    equippedCelebrationId: typeof raw.equippedCelebrationId === 'string' ? raw.equippedCelebrationId : 'celeb-cheer',
    equippedVictoryPoseId: typeof raw.equippedVictoryPoseId === 'string' ? raw.equippedVictoryPoseId : 'pose-champion',
    equippedTrailId: typeof raw.equippedTrailId === 'string' ? raw.equippedTrailId : 'trail-none',
    matchHistory: Array.isArray(raw.matchHistory) ? raw.matchHistory.slice(0, 25) : [],
  };
}

class ProgressionStore {
  private profiles = new Map<string, PlayerProfile>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (!fs.existsSync(PROFILES_FILE)) return;
      const raw = fs.readFileSync(PROFILES_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, PlayerProfile>;
      if (parsed && typeof parsed === 'object') {
        for (const [id, prof] of Object.entries(parsed)) {
          const safeId = sanitizeId(id, '');
          if (!safeId) continue;
          this.profiles.set(safeId, sanitizeProfileRecord(safeId, prof, 'Challenger'));
        }
      }
    } catch (err) {
      console.warn('[progressionStore] Could not load persisted profiles:', err);
    }
  }

  private saveToDisk() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const obj: Record<string, PlayerProfile> = {};
      for (const [id, prof] of this.profiles.entries()) {
        obj[id] = prof;
      }
      const tmpPath = `${PROFILES_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(obj, null, 2), 'utf-8');
      fs.renameSync(tmpPath, PROFILES_FILE);
    } catch (err) {
      console.warn('[progressionStore] Could not persist profiles:', err);
    }
  }

  public getOrCreateProfile(playerId: string, nickname = 'Challenger'): PlayerProfile {
    const safeId = sanitizeId(playerId, 'guest');
    const existing = this.profiles.get(safeId);
    if (existing) return existing;

    const created = sanitizeProfileRecord(safeId, { ...STARTER_PROFILE, nickname }, nickname);
    this.profiles.set(safeId, created);
    this.saveToDisk();
    return created;
  }

  public updateNickname(playerId: string, nickname: string): PlayerProfile {
    const prof = this.getOrCreateProfile(playerId, nickname);
    const updated = { ...prof, nickname: sanitizeDisplayName(nickname, prof.nickname) };
    this.profiles.set(prof.playerId, updated);
    this.saveToDisk();
    return updated;
  }

  public purchaseCosmetic(
    playerId: string,
    nickname: string,
    rawItemId: unknown
  ):
    | { ok: true; profile: PlayerProfile; itemId: string; pricePaid: number }
    | { ok: false; status: number; error: string } {
    if (typeof rawItemId !== 'string' || !rawItemId.trim()) {
      return { ok: false, status: 400, error: 'Invalid cosmetic item ID.' };
    }
    const itemId = sanitizeId(rawItemId.trim(), '', 40);
    const item = getCatalogItemById(itemId);
    const price = getEffectiveItemPrice(itemId);
    if (!item || price === null) {
      return { ok: false, status: 404, error: 'Cosmetic item does not exist in the shop.' };
    }

    const profile = this.getOrCreateProfile(playerId, nickname);

    const alreadyOwned =
      profile.unlockedCharacters.includes(itemId) ||
      profile.unlockedSkins.includes(itemId) ||
      profile.unlockedCostumes.includes(itemId) ||
      profile.unlockedFaces.includes(itemId) ||
      profile.unlockedCelebrations.includes(itemId) ||
      profile.unlockedVictoryPoses.includes(itemId) ||
      profile.unlockedAccessories.includes(itemId);

    if (alreadyOwned) {
      return { ok: false, status: 409, error: 'You already own this item.' };
    }

    if (profile.coins < price) {
      return {
        ok: false,
        status: 400,
        error: `Insufficient coins. Need ${price} coins, but you have ${profile.coins}.`,
      };
    }

    const updated: PlayerProfile = {
      ...profile,
      coins: profile.coins - price,
    };

    if (item.category === 'character') {
      updated.unlockedCharacters = [...profile.unlockedCharacters, itemId];
      updated.equippedCharacterId = itemId;
    } else if (item.category === 'skin') {
      updated.unlockedSkins = [...profile.unlockedSkins, itemId];
      updated.equippedSkinId = itemId;
    } else if (item.category === 'costume') {
      updated.unlockedCostumes = [...profile.unlockedCostumes, itemId];
      updated.equippedCostumeId = itemId;
    } else if (item.category === 'face') {
      updated.unlockedFaces = [...profile.unlockedFaces, itemId];
      updated.equippedFaceId = itemId;
    } else if (item.category === 'celebration') {
      updated.unlockedCelebrations = [...profile.unlockedCelebrations, itemId];
      updated.equippedCelebrationId = itemId;
    } else if (item.category === 'victoryPose') {
      updated.unlockedVictoryPoses = [...profile.unlockedVictoryPoses, itemId];
      updated.equippedVictoryPoseId = itemId;
    } else {
      updated.unlockedAccessories = [...profile.unlockedAccessories, itemId];
      if (item.category === 'hat') updated.equippedHatId = itemId;
      if (item.category === 'trail') updated.equippedTrailId = itemId;
    }

    this.profiles.set(profile.playerId, updated);
    this.saveToDisk();
    return { ok: true, profile: updated, itemId, pricePaid: price };
  }

  public equipCosmetics(
    playerId: string,
    nickname: string,
    payload: {
      nickname?: unknown;
      characterId?: unknown;
      skinId?: unknown;
      costumeId?: unknown;
      faceId?: unknown;
      hatId?: unknown;
      celebrationId?: unknown;
      victoryPoseId?: unknown;
      trailId?: unknown;
      equippedCharacterId?: unknown;
      equippedSkinId?: unknown;
      equippedCostumeId?: unknown;
      equippedFaceId?: unknown;
      equippedHatId?: unknown;
      equippedCelebrationId?: unknown;
      equippedVictoryPoseId?: unknown;
      equippedTrailId?: unknown;
    }
  ): { ok: true; profile: PlayerProfile } | { ok: false; status: number; error: string } {
    const profile = this.getOrCreateProfile(playerId, nickname);
    const next: PlayerProfile = { ...profile };

    if (typeof payload.nickname === 'string' && payload.nickname.trim()) {
      next.nickname = sanitizeDisplayName(payload.nickname, profile.nickname);
    }

    const charRaw = payload.characterId ?? payload.equippedCharacterId;
    if (typeof charRaw === 'string') {
      const id = sanitizeId(charRaw, '', 40);
      if (!PLAYABLE_CHARACTERS.some((c) => c.id === id) || !profile.unlockedCharacters.includes(id)) {
        return { ok: false, status: 403, error: 'Character is not unlocked.' };
      }
      next.equippedCharacterId = id;
    }

    const skinRaw = payload.skinId ?? payload.equippedSkinId;
    if (typeof skinRaw === 'string') {
      const id = sanitizeId(skinRaw, '', 40);
      if (!SKINS.some((s) => s.id === id) || !profile.unlockedSkins.includes(id)) {
        return { ok: false, status: 403, error: 'Skin is not unlocked.' };
      }
      next.equippedSkinId = id;
    }

    const costumeRaw = payload.costumeId ?? payload.equippedCostumeId;
    if (typeof costumeRaw === 'string') {
      const id = sanitizeId(costumeRaw, '', 40);
      if (!COSTUMES.some((c) => c.id === id) || !profile.unlockedCostumes.includes(id)) {
        return { ok: false, status: 403, error: 'Costume is not unlocked.' };
      }
      next.equippedCostumeId = id;
    }

    const faceRaw = payload.faceId ?? payload.equippedFaceId;
    if (typeof faceRaw === 'string') {
      const id = sanitizeId(faceRaw, '', 40);
      if (!FACE_DESIGNS.some((f) => f.id === id) || !profile.unlockedFaces.includes(id)) {
        return { ok: false, status: 403, error: 'Face design is not unlocked.' };
      }
      next.equippedFaceId = id;
    }

    const hatRaw = payload.hatId ?? payload.equippedHatId;
    if (typeof hatRaw === 'string') {
      const id = sanitizeId(hatRaw, '', 40);
      if (
        !ACCESSORIES.some((a) => a.type === 'hat' && a.id === id) ||
        !profile.unlockedAccessories.includes(id)
      ) {
        return { ok: false, status: 403, error: 'Headgear is not unlocked.' };
      }
      next.equippedHatId = id;
    }

    const trailRaw = payload.trailId ?? payload.equippedTrailId;
    if (typeof trailRaw === 'string') {
      const id = sanitizeId(trailRaw, '', 40);
      if (
        !ACCESSORIES.some((a) => a.type === 'trail' && a.id === id) ||
        !profile.unlockedAccessories.includes(id)
      ) {
        return { ok: false, status: 403, error: 'Trail is not unlocked.' };
      }
      next.equippedTrailId = id;
    }

    const celebRaw = payload.celebrationId ?? payload.equippedCelebrationId;
    if (typeof celebRaw === 'string') {
      const id = sanitizeId(celebRaw, '', 40);
      if (!CELEBRATIONS.some((c) => c.id === id) || !profile.unlockedCelebrations.includes(id)) {
        return { ok: false, status: 403, error: 'Celebration animation is not unlocked.' };
      }
      next.equippedCelebrationId = id;
    }

    const poseRaw = payload.victoryPoseId ?? payload.equippedVictoryPoseId;
    if (typeof poseRaw === 'string') {
      const id = sanitizeId(poseRaw, '', 40);
      if (!VICTORY_POSES.some((v) => v.id === id) || !profile.unlockedVictoryPoses.includes(id)) {
        return { ok: false, status: 403, error: 'Victory pose is not unlocked.' };
      }
      next.equippedVictoryPoseId = id;
    }

    this.profiles.set(profile.playerId, next);
    this.saveToDisk();
    return { ok: true, profile: next };
  }

  public claimDailyLoginReward(
    playerId: string,
    nickname: string,
    now = new Date()
  ):
    | {
        ok: true;
        profile: PlayerProfile;
        coins: number;
        xp: number;
        streak: number;
        leveledUp: boolean;
      }
    | { ok: false; status: number; error: string } {
    const profile = this.getOrCreateProfile(playerId, nickname);
    const today = getUtcDateKey(now);

    if (profile.lastDailyClaimDate === today) {
      return {
        ok: false,
        status: 409,
        error: 'Daily login reward already claimed today. Come back tomorrow!',
      };
    }

    const yesterday = getPreviousUtcDateKey(now);
    const nextStreak = profile.lastDailyClaimDate === yesterday ? profile.dailyLoginStreak + 1 : 1;
    const tier = DAILY_REWARD_TIERS[(nextStreak - 1) % DAILY_REWARD_TIERS.length];

    const previousLevel = profile.level;
    const nextXp = profile.xp + tier.xp;
    const nextLevel = getLevelFromXp(nextXp).level;

    const updated: PlayerProfile = {
      ...profile,
      coins: Math.min(1_000_000, profile.coins + tier.coins),
      xp: nextXp,
      level: nextLevel,
      dailyLoginStreak: nextStreak,
      lastDailyClaimDate: today,
    };

    this.profiles.set(profile.playerId, updated);
    this.saveToDisk();

    return {
      ok: true,
      profile: updated,
      coins: tier.coins,
      xp: tier.xp,
      streak: nextStreak,
      leveledUp: nextLevel > previousLevel,
    };
  }

  public recordMatchReward(
    playerId: string,
    nickname: string,
    params: {
      matchId: string;
      mode: GameModeId;
      mapId: MapId;
      coins: number;
      xp: number;
      crowns: number;
      qualified: boolean;
      won: boolean;
      rank: number | null;
      durationSec: number | null;
      isFinalRound: boolean;
    }
  ): { profile: PlayerProfile; leveledUp: boolean; previousLevel: number } {
    const profile = this.getOrCreateProfile(playerId, nickname);
    const previousLevel = profile.level;

    const safeCoins = Math.max(0, Math.min(500, Math.floor(params.coins)));
    const safeXp = Math.max(0, Math.min(500, Math.floor(params.xp)));
    const safeCrowns = Math.max(0, Math.min(2, Math.floor(params.crowns)));

    const nextXp = profile.xp + safeXp;
    const nextLevel = getLevelFromXp(nextXp).level;

    const entry: MatchHistoryEntry = {
      id: params.matchId,
      mode: params.mode,
      mapId: params.mapId,
      mapName: getMapById(params.mapId).name,
      rank: params.rank,
      qualified: params.qualified,
      won: params.won,
      coinsEarned: safeCoins,
      xpEarned: safeXp,
      durationSec:
        params.durationSec && params.durationSec >= 5 && params.durationSec <= 600
          ? Number(params.durationSec.toFixed(2))
          : null,
      playedAt: new Date().toISOString(),
    };

    const nextBestRank =
      params.rank && params.rank > 0
        ? profile.bestRank === null
          ? params.rank
          : Math.min(profile.bestRank, params.rank)
        : profile.bestRank;

    const nextBestTime =
      entry.durationSec !== null
        ? profile.bestTimeSec === null
          ? entry.durationSec
          : Math.min(profile.bestTimeSec, entry.durationSec)
        : profile.bestTimeSec;

    const updated: PlayerProfile = {
      ...profile,
      coins: Math.min(1_000_000, profile.coins + safeCoins),
      xp: nextXp,
      level: nextLevel,
      crowns: profile.crowns + safeCrowns,
      wins: profile.wins + (params.won ? 1 : 0),
      qualifications: profile.qualifications + (params.qualified ? 1 : 0),
      matchesPlayed: profile.matchesPlayed + (params.isFinalRound || !params.qualified ? 1 : 0),
      bestRank: nextBestRank,
      bestTimeSec: nextBestTime,
      matchHistory: [entry, ...profile.matchHistory].slice(0, 25),
    };

    this.profiles.set(profile.playerId, updated);
    this.saveToDisk();

    return {
      profile: updated,
      leveledUp: nextLevel > previousLevel,
      previousLevel,
    };
  }
}

export const progressionStore = new ProgressionStore();
