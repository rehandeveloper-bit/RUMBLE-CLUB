import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { LeaderboardEntry, MatchHistoryEntry, PlayerProfile } from './game-state/types';
import { DEFAULT_PROFILE, normalizeProfile } from './game-state/storage';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export { onAuthStateChanged, signInWithPopup, signOut };
export type { User };

function sanitizeNickname(name: string | null | undefined): string {
  const cleaned = (name ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 20);
  return cleaned || 'Challenger';
}

function buildUserDocPayload(userId: string, profile: PlayerProfile) {
  const normalized = normalizeProfile(profile);
  const nickname = sanitizeNickname(normalized.nickname);
  const payload: Record<string, unknown> = {
    uid: userId,
    nickname,
    coins: Math.max(0, Math.min(1000000, Math.floor(normalized.coins))),
    xp: Math.max(0, Math.min(10000000, Math.floor(normalized.xp))),
    level: Math.max(1, Math.min(100, Math.floor(normalized.level))),
    crowns: Math.max(0, Math.min(100000, Math.floor(normalized.crowns))),
    wins: Math.max(0, Math.min(100000, Math.floor(normalized.wins))),
    matchesPlayed: Math.max(0, Math.min(1000000, Math.floor(normalized.matchesPlayed))),
    qualifications: Math.max(0, Math.min(1000000, Math.floor(normalized.qualifications))),
    dailyLoginStreak: Math.max(0, Math.min(3650, Math.floor(normalized.dailyLoginStreak))),
    unlockedCharacters: normalized.unlockedCharacters.slice(0, 20),
    unlockedSkins: normalized.unlockedSkins.slice(0, 60),
    unlockedCostumes: normalized.unlockedCostumes.slice(0, 60),
    unlockedFaces: normalized.unlockedFaces.slice(0, 60),
    unlockedCelebrations: normalized.unlockedCelebrations.slice(0, 60),
    unlockedVictoryPoses: normalized.unlockedVictoryPoses.slice(0, 60),
    unlockedAccessories: normalized.unlockedAccessories.slice(0, 60),
    equippedCharacterId: normalized.equippedCharacterId.slice(0, 40),
    equippedSkinId: normalized.equippedSkinId.slice(0, 40),
    equippedCostumeId: normalized.equippedCostumeId.slice(0, 40),
    equippedFaceId: normalized.equippedFaceId.slice(0, 40),
    equippedHatId: normalized.equippedHatId.slice(0, 40),
    equippedCelebrationId: normalized.equippedCelebrationId.slice(0, 40),
    equippedVictoryPoseId: normalized.equippedVictoryPoseId.slice(0, 40),
    equippedTrailId: normalized.equippedTrailId.slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  if (normalized.bestRank !== null && normalized.bestRank >= 1 && normalized.bestRank <= 20) {
    payload.bestRank = Math.floor(normalized.bestRank);
  }
  if (
    normalized.bestTimeSec !== null &&
    normalized.bestTimeSec >= 5 &&
    normalized.bestTimeSec <= 600
  ) {
    payload.bestTimeSec = Number(normalized.bestTimeSec.toFixed(2));
  }
  if (normalized.lastDailyClaimDate && normalized.lastDailyClaimDate.length === 10) {
    payload.lastDailyClaimDate = normalized.lastDailyClaimDate;
  }

  return payload;
}

export async function loadOrCreateCloudProfile(user: User): Promise<PlayerProfile> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      let matchHistory: MatchHistoryEntry[] = [];
      try {
        const matchesPath = `users/${user.uid}/matches`;
        const mq = query(
          collection(db, matchesPath),
          where('uid', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        const mSnap = await getDocs(mq);
        matchHistory = mSnap.docs.map((d) => {
          const m = d.data();
          return {
            id: String(m.matchId ?? d.id),
            mode: m.mode,
            mapId: m.mapId,
            mapName: String(m.mapName ?? m.mapId),
            rank: typeof m.rank === 'number' ? m.rank : null,
            qualified: Boolean(m.qualified),
            won: Boolean(m.won),
            coinsEarned: Number(m.coinsEarned ?? 0),
            xpEarned: Number(m.xpEarned ?? 0),
            durationSec: typeof m.durationSec === 'number' ? m.durationSec : null,
            playedAt: String(m.playedAt ?? ''),
          };
        });
      } catch {
        // Fallback silently if index not yet built or empty
      }

      return normalizeProfile({
        playerId: user.uid,
        nickname: sanitizeNickname(data.nickname ?? user.displayName),
        coins: Number.isInteger(data.coins) ? data.coins : DEFAULT_PROFILE.coins,
        xp: Number.isInteger(data.xp) ? data.xp : 0,
        level: Number.isInteger(data.level) ? data.level : 1,
        crowns: Number.isInteger(data.crowns) ? data.crowns : 0,
        wins: Number.isInteger(data.wins) ? data.wins : 0,
        matchesPlayed: Number.isInteger(data.matchesPlayed) ? data.matchesPlayed : 0,
        qualifications: Number.isInteger(data.qualifications) ? data.qualifications : 0,
        bestRank: typeof data.bestRank === 'number' ? data.bestRank : null,
        bestTimeSec: typeof data.bestTimeSec === 'number' ? data.bestTimeSec : null,
        dailyLoginStreak: Number.isInteger(data.dailyLoginStreak) ? data.dailyLoginStreak : 0,
        lastDailyClaimDate:
          typeof data.lastDailyClaimDate === 'string' ? data.lastDailyClaimDate : null,
        unlockedCharacters: data.unlockedCharacters,
        unlockedSkins: data.unlockedSkins,
        unlockedCostumes: data.unlockedCostumes,
        unlockedFaces: data.unlockedFaces,
        unlockedCelebrations: data.unlockedCelebrations,
        unlockedVictoryPoses: data.unlockedVictoryPoses,
        unlockedAccessories: data.unlockedAccessories,
        equippedCharacterId: data.equippedCharacterId,
        equippedSkinId: data.equippedSkinId,
        equippedCostumeId: data.equippedCostumeId,
        equippedFaceId: data.equippedFaceId,
        equippedHatId: data.equippedHatId,
        equippedCelebrationId: data.equippedCelebrationId,
        equippedVictoryPoseId: data.equippedVictoryPoseId,
        equippedTrailId: data.equippedTrailId,
        matchHistory,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const initial: PlayerProfile = normalizeProfile({
    ...DEFAULT_PROFILE,
    playerId: user.uid,
    nickname: sanitizeNickname(user.displayName),
  });

  try {
    await setDoc(docRef, {
      ...buildUserDocPayload(user.uid, initial),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return initial;
}

export async function saveCloudProfile(
  user: User,
  profile: PlayerProfile,
  bestTimeSec: number | null = null
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const normalized = normalizeProfile(profile);
  const nickname = sanitizeNickname(normalized.nickname);

  try {
    const existing = await getDoc(docRef);
    const payload = buildUserDocPayload(user.uid, normalized);

    if (existing.exists()) {
      await setDoc(
        docRef,
        { ...payload, createdAt: existing.data().createdAt ?? serverTimestamp() },
        { merge: true }
      );
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Record newest match entry to subcollection if not yet saved
  const latestMatch = normalized.matchHistory[0];
  if (latestMatch) {
    const safeMatchId = latestMatch.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (safeMatchId) {
      const matchPath = `users/${user.uid}/matches/${safeMatchId}`;
      const matchRef = doc(db, 'users', user.uid, 'matches', safeMatchId);
      try {
        const matchSnap = await getDoc(matchRef);
        if (!matchSnap.exists()) {
          const matchPayload: Record<string, unknown> = {
            uid: user.uid,
            matchId: safeMatchId,
            mode: String(latestMatch.mode).slice(0, 24),
            mapId: String(latestMatch.mapId).slice(0, 32),
            mapName: String(latestMatch.mapName).slice(0, 40),
            qualified: Boolean(latestMatch.qualified),
            won: Boolean(latestMatch.won),
            coinsEarned: Math.max(0, Math.min(500, Math.floor(latestMatch.coinsEarned))),
            xpEarned: Math.max(0, Math.min(500, Math.floor(latestMatch.xpEarned))),
            playedAt: String(latestMatch.playedAt).slice(0, 40),
            createdAt: serverTimestamp(),
          };
          if (latestMatch.rank !== null && latestMatch.rank >= 1 && latestMatch.rank <= 20) {
            matchPayload.rank = Math.floor(latestMatch.rank);
          }
          if (
            latestMatch.durationSec !== null &&
            latestMatch.durationSec >= 5 &&
            latestMatch.durationSec <= 600
          ) {
            matchPayload.durationSec = Number(latestMatch.durationSec.toFixed(2));
          }
          await setDoc(matchRef, matchPayload);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, matchPath);
      }
    }
  }

  const lbPath = `leaderboard/${user.uid}`;
  const lbRef = doc(db, 'leaderboard', user.uid);
  try {
    const existingLb = await getDoc(lbRef);
    const lbPayload: Record<string, unknown> = {
      uid: user.uid,
      name: nickname,
      crowns: Math.max(0, Math.min(100000, Math.floor(normalized.crowns))),
      wins: Math.max(0, Math.min(100000, Math.floor(normalized.wins))),
      level: Math.max(1, Math.min(100, Math.floor(normalized.level))),
      skinId: normalized.equippedSkinId.slice(0, 40),
      isPublic: true,
      updatedAt: serverTimestamp(),
    };
    const candidateTime = bestTimeSec ?? normalized.bestTimeSec;
    if (candidateTime !== null && candidateTime >= 5 && candidateTime <= 600) {
      lbPayload.bestTimeSec = Number(candidateTime.toFixed(2));
    }
    if (existingLb.exists()) {
      await setDoc(
        lbRef,
        {
          ...lbPayload,
          createdAt: existingLb.data().createdAt ?? serverTimestamp(),
          ...(lbPayload.bestTimeSec === undefined && existingLb.data().bestTimeSec !== undefined
            ? { bestTimeSec: existingLb.data().bestTimeSec }
            : {}),
        },
        { merge: true }
      );
    } else {
      await setDoc(lbRef, { ...lbPayload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export async function fetchCloudLeaderboard(): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      orderBy('crowns', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.uid ?? d.id),
        name: String(data.name ?? 'Challenger'),
        crowns: Number(data.crowns ?? 0),
        wins: Number(data.wins ?? 0),
        level: Number(data.level ?? 1),
        bestTimeSec: typeof data.bestTimeSec === 'number' ? data.bestTimeSec : null,
        skinId: String(data.skinId ?? 'bumble-bean'),
        isLocal: data.uid === auth.currentUser?.uid,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
