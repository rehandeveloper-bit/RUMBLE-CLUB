import crypto from 'crypto';
import type { GameModeId, MapId } from '../src/game-state/types.ts';

export interface RewardGrant {
  grantId: string;
  playerId: string;
  matchId: string;
  roundNumber: number;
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
  claimed: boolean;
  expiresAt: number;
}

class RewardRegistry {
  private grants = new Map<string, RewardGrant>();
  private issuedKeySet = new Set<string>();

  constructor() {
    const cleanup = setInterval(() => {
      const now = Date.now();
      for (const [id, grant] of this.grants.entries()) {
        if (now >= grant.expiresAt) {
          this.grants.delete(id);
          this.issuedKeySet.delete(`${grant.matchId}:${grant.roundNumber}:${grant.playerId}`);
        }
      }
    }, 60_000);
    cleanup.unref?.();
  }

  public issueGrant(params: {
    playerId: string;
    matchId: string;
    roundNumber: number;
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
  }): RewardGrant | null {
    const dedupeKey = `${params.matchId}:${params.roundNumber}:${params.playerId}`;
    if (this.issuedKeySet.has(dedupeKey)) {
      return null;
    }
    this.issuedKeySet.add(dedupeKey);

    const grant: RewardGrant = {
      grantId: `rw_${crypto.randomUUID().replace(/-/g, '')}`,
      playerId: params.playerId,
      matchId: params.matchId,
      roundNumber: params.roundNumber,
      mode: params.mode,
      mapId: params.mapId,
      coins: Math.max(0, Math.min(500, Math.floor(params.coins))),
      xp: Math.max(0, Math.min(500, Math.floor(params.xp))),
      crowns: Math.max(0, Math.min(2, Math.floor(params.crowns))),
      qualified: params.qualified,
      won: params.won,
      rank: params.rank,
      durationSec: params.durationSec,
      isFinalRound: params.isFinalRound,
      claimed: false,
      expiresAt: Date.now() + 15 * 60 * 1000,
    };
    this.grants.set(grant.grantId, grant);
    return grant;
  }

  public claimGrant(
    grantId: string,
    authenticatedPlayerId: string
  ):
    | { ok: true; grant: RewardGrant }
    | { ok: false; status: number; error: string } {
    if (!grantId || typeof grantId !== 'string') {
      return { ok: false, status: 400, error: 'Missing reward grantId.' };
    }
    const grant = this.grants.get(grantId);
    if (!grant) {
      return { ok: false, status: 404, error: 'Reward grant not found or expired.' };
    }
    if (grant.playerId !== authenticatedPlayerId) {
      return { ok: false, status: 403, error: 'Cannot claim another player’s reward.' };
    }
    if (Date.now() > grant.expiresAt) {
      return { ok: false, status: 410, error: 'Reward grant has expired.' };
    }
    if (grant.claimed) {
      return { ok: false, status: 409, error: 'Reward has already been claimed.' };
    }

    grant.claimed = true;
    return { ok: true, grant };
  }
}

export const rewardRegistry = new RewardRegistry();
