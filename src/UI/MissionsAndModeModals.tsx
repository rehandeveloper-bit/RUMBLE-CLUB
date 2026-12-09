import React, { useState } from 'react';
import {
  CalendarCheck2,
  Check,
  Coins,
  Crown,
  Dices,
  Flame,
  Gamepad2,
  MapPin,
  Play,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { GAME_MODES, MAPS, getLevelFromXp, getMapById } from '../game-state/gameData';
import { canClaimDailyReward, getNextDailyRewardPreview } from '../game-state/storage';
import type { GameModeId, MapId, PlayerProfile } from '../game-state/types';
import { soundEngine } from '../audio/soundEngine';

const CLAIMED_MISSIONS_KEY = 'ufa_claimed_missions_v1';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  getProgress: (p: PlayerProfile) => number;
  rewardCoins: number;
  rewardXp: number;
}

export const ARENA_MISSIONS: MissionDef[] = [
  {
    id: 'mission-rounds-10',
    title: 'Complete 10 Rounds',
    description: 'Finish 10 total matches in Offline Practice or Online Multiplayer.',
    target: 10,
    getProgress: (p) => p.matchesPlayed,
    rewardCoins: 150,
    rewardXp: 120,
  },
  {
    id: 'mission-qualify-5',
    title: 'Qualify 5 Times',
    description: 'Cross the finish line in the qualifying pack 5 times.',
    target: 5,
    getProgress: (p) => p.qualifications,
    rewardCoins: 120,
    rewardXp: 100,
  },
  {
    id: 'mission-win-1',
    title: 'Claim Your First Crown',
    description: 'Win a Final Round or Survival Arena match.',
    target: 1,
    getProgress: (p) => p.wins,
    rewardCoins: 200,
    rewardXp: 180,
  },
  {
    id: 'mission-roster-2',
    title: 'Expand Challenger Roster',
    description: 'Unlock at least 2 playable characters in the Shop.',
    target: 2,
    getProgress: (p) => p.unlockedCharacters.length,
    rewardCoins: 175,
    rewardXp: 140,
  },
];

export function loadClaimedMissions(): string[] {
  try {
    const raw = localStorage.getItem(CLAIMED_MISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveClaimedMissions(ids: string[]): void {
  try {
    localStorage.setItem(CLAIMED_MISSIONS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function getActiveChallenge(profile: PlayerProfile): {
  mission: MissionDef;
  current: number;
  pct: number;
} {
  const claimed = loadClaimedMissions();
  const next =
    ARENA_MISSIONS.find((m) => !claimed.includes(m.id)) ?? ARENA_MISSIONS[0];
  const current = Math.min(next.target, next.getProgress(profile));
  const pct = Math.min(100, Math.round((current / next.target) * 100));
  return { mission: next, current, pct };
}

export function getClaimableMissionsCount(profile: PlayerProfile): number {
  const claimed = loadClaimedMissions();
  let count = canClaimDailyReward(profile) ? 1 : 0;
  for (const m of ARENA_MISSIONS) {
    if (!claimed.includes(m.id) && m.getProgress(profile) >= m.target) {
      count += 1;
    }
  }
  return count;
}

interface ModeAndMapModalProps {
  selectedMode: GameModeId;
  selectedMap: MapId;
  randomMapEnabled: boolean;
  onSelectMode: (mode: GameModeId) => void;
  onSelectMap: (map: MapId) => void;
  onToggleRandomMap: (enabled: boolean) => void;
  onPlayNow: () => void;
  onClose: () => void;
}

export const ModeAndMapModal: React.FC<ModeAndMapModalProps> = ({
  selectedMode,
  selectedMap,
  randomMapEnabled,
  onSelectMode,
  onSelectMap,
  onToggleRandomMap,
  onPlayNow,
  onClose,
}) => {
  const activeModeMeta = GAME_MODES.find((g) => g.id === selectedMode) ?? GAME_MODES[0];
  const activeMapMeta = getMapById(selectedMap);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl arcade-panel-blue text-white overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center text-slate-950 shadow">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold arcade-stroke-sm">
                Game Modes &amp; Arenas
              </h2>
              <p className="text-xs text-sky-100/90">
                Choose your match rules and starting obstacle course
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="w-10 h-10 rounded-xl bg-slate-950/40 hover:bg-slate-950/70 border border-white/20 flex items-center justify-center transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Modes */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2.5 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              Select Game Mode
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {GAME_MODES.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectMode(m.id);
                      onSelectMap(m.defaultMap);
                    }}
                    className={`p-3 rounded-2xl text-left border-2 transition ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-lg scale-[1.02]'
                        : 'bg-slate-950/45 text-white border-white/15 hover:border-amber-300/70'
                    }`}
                  >
                    <div className="font-display font-bold text-sm truncate">{m.name}</div>
                    <div
                      className={`text-[11px] font-semibold mt-0.5 ${
                        active ? 'text-slate-900' : 'text-sky-200/80'
                      }`}
                    >
                      {m.playerCount} Players · {m.rounds} {m.rounds === 1 ? 'Round' : 'Rounds'}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-xs text-sky-100 bg-slate-950/35 rounded-xl px-3.5 py-2 border border-white/10">
              {activeModeMeta.shortDesc}
            </p>
          </div>

          {/* Starting Arena */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-200 flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                Arena Pool ({MAPS.length} Courses)
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleRandomMap(!randomMapEnabled);
                }}
                className={`px-3.5 py-1.5 rounded-xl border-2 text-xs font-display font-bold flex items-center gap-2 transition ${
                  randomMapEnabled
                    ? 'bg-emerald-400 text-slate-950 border-slate-950 shadow-md'
                    : 'bg-slate-950/50 text-sky-100 border-white/20 hover:border-emerald-300/70'
                }`}
              >
                <Dices className="w-4 h-4" />
                <span>
                  {randomMapEnabled ? 'Random Roll on Start: ON' : 'Random Roll on Start: OFF'}
                </span>
              </button>
            </div>

            {randomMapEnabled && (
              <div className="mb-3 rounded-2xl bg-emerald-500/20 border border-emerald-300/45 px-4 py-2.5 text-xs text-emerald-100 flex items-center justify-between gap-3">
                <span>
                  Every time you press <strong>Play</strong>, a random obstacle arena rolls from the{' '}
                  {selectedMode === 'final' ? 'Championship Final' : 'eligible course pool'}!
                </span>
                <span className="font-mono-nums font-bold text-emerald-200 shrink-0">
                  {MAPS.length} Maps
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MAPS.map((map) => {
                const active = !randomMapEnabled && selectedMap === map.id;
                return (
                  <button
                    key={map.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectMap(map.id);
                      onToggleRandomMap(false);
                    }}
                    className={`p-3.5 rounded-2xl text-left border-2 transition ${
                      active
                        ? 'bg-sky-300 text-slate-950 border-slate-950 shadow-lg'
                        : 'bg-slate-950/45 text-white border-white/15 hover:border-sky-300/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-base truncate">
                        {map.name}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-950 shrink-0"
                        style={{ backgroundColor: map.accentColor }}
                      />
                    </div>
                    <div
                      className={`text-xs font-semibold mt-0.5 ${
                        active ? 'text-slate-800' : 'text-sky-200/85'
                      }`}
                    >
                      {map.subtitle} · {map.durationSec}s
                    </div>
                    <p
                      className={`text-[11px] mt-1.5 line-clamp-2 ${
                        active ? 'text-slate-900/85' : 'text-slate-300'
                      }`}
                    >
                      {map.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-4 border-t border-white/15 bg-slate-950/35 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs sm:text-sm text-sky-100">
            Ready: <strong className="text-amber-300">{activeModeMeta.name}</strong> ·{' '}
            <strong className="text-white">
              {randomMapEnabled ? 'Random Map Roll' : activeMapMeta.name}
            </strong>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="px-5 py-2.5 rounded-xl arcade-btn-blue text-white font-display font-bold text-sm"
            >
              Confirm Selection
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playClick();
                onClose();
                onPlayNow();
              }}
              className="px-6 py-2.5 rounded-xl arcade-btn-yellow text-white font-display font-bold text-base arcade-stroke-sm flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MissionsModalProps {
  profile: PlayerProfile;
  onClaimDailyReward: () => Promise<{ coins: number; xp: number; streak: number; leveledUp: boolean }>;
  onGrantMissionReward: (coins: number, xp: number) => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  profile,
  onClaimDailyReward,
  onGrantMissionReward,
  onClose,
}) => {
  const [claimedIds, setClaimedIds] = useState<string[]>(() => loadClaimedMissions());
  const [claimingDaily, setClaimingDaily] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dailyReady = canClaimDailyReward(profile);
  const dailyPreview = getNextDailyRewardPreview(profile);
  const levelInfo = getLevelFromXp(profile.xp);

  const handleDailyClaim = async () => {
    if (!dailyReady || claimingDaily) return;
    setClaimingDaily(true);
    setError(null);
    try {
      const res = await onClaimDailyReward();
      soundEngine.playPurchase();
      setBanner(`Daily Gift Claimed! +${res.coins} Coins & +${res.xp} XP`);
    } catch (err: any) {
      setError(err?.message || 'Unable to claim daily reward right now.');
    } finally {
      setClaimingDaily(false);
    }
  };

  const handleClaimMission = (mission: MissionDef) => {
    if (claimedIds.includes(mission.id)) return;
    if (mission.getProgress(profile) < mission.target) return;
    const nextClaimed = [...claimedIds, mission.id];
    saveClaimedMissions(nextClaimed);
    setClaimedIds(nextClaimed);
    soundEngine.playPurchase();
    onGrantMissionReward(mission.rewardCoins, mission.rewardXp);
    setBanner(`Mission Complete! +${mission.rewardCoins} Coins & +${mission.rewardXp} XP`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl arcade-panel-blue text-white overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center text-slate-950 shadow">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold arcade-stroke-sm">
                Missions &amp; Daily Rewards
              </h2>
              <p className="text-xs text-sky-100/90">
                Arena Pass Lv.{levelInfo.level} · Earn bonus Coins &amp; XP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="w-10 h-10 rounded-xl bg-slate-950/40 hover:bg-slate-950/70 border border-white/20 flex items-center justify-center transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {banner && (
            <div className="rounded-xl bg-emerald-500/25 border border-emerald-300/60 px-4 py-2.5 text-xs font-bold text-emerald-100">
              {banner}
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-rose-500/25 border border-rose-300/60 px-4 py-2.5 text-xs font-bold text-rose-100">
              {error}
            </div>
          )}

          {/* Daily Gift Strip */}
          <div className="rounded-2xl bg-slate-950/45 border border-white/15 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 border-2 border-slate-950 flex items-center justify-center text-slate-950 shrink-0">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-bold text-lg leading-tight">
                  Daily Login Bonus · Day {dailyPreview.activeDayNumber}
                </div>
                <div className="text-xs text-sky-100/90 flex items-center gap-2 mt-0.5">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    Streak: {dailyPreview.streak} day{dailyPreview.streak === 1 ? '' : 's'} · +
                    {dailyPreview.tier.coins} Coins &amp; +{dailyPreview.tier.xp} XP
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!dailyReady || claimingDaily}
              onClick={() => void handleDailyClaim()}
              className={`px-5 py-2.5 rounded-xl font-display font-bold text-sm transition ${
                dailyReady
                  ? 'arcade-btn-yellow text-white arcade-stroke-sm'
                  : 'bg-slate-900/70 border border-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              {claimingDaily ? 'Claiming...' : dailyReady ? 'Claim Daily Gift' : 'Claimed Today'}
            </button>
          </div>

          {/* Arena Missions */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Star className="w-4 h-4" />
              Arena Challenges
            </div>

            {ARENA_MISSIONS.map((m) => {
              const progress = Math.min(m.target, m.getProgress(profile));
              const pct = Math.min(100, Math.round((progress / m.target) * 100));
              const completed = progress >= m.target;
              const claimed = claimedIds.includes(m.id);

              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-slate-950/45 border border-white/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-white">
                        {m.title}
                      </span>
                      <span className="font-mono-nums text-xs font-bold text-amber-300">
                        {progress} / {m.target}
                      </span>
                    </div>
                    <p className="text-xs text-sky-100/80 mt-0.5">{m.description}</p>
                    <div className="mt-2 h-2.5 rounded-full bg-slate-950/80 border border-white/10 overflow-hidden max-w-sm">
                      <div
                        className="h-full bg-gradient-to-r from-pink-400 to-amber-300 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono-nums text-xs">
                      <div className="font-bold text-amber-300 flex items-center justify-end gap-1">
                        <Coins className="w-3.5 h-3.5" />+{m.rewardCoins}
                      </div>
                      <div className="text-sky-300 flex items-center justify-end gap-1">
                        <Sparkles className="w-3 h-3" />+{m.rewardXp} XP
                      </div>
                    </div>

                    {claimed ? (
                      <div className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Claimed
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!completed}
                        onClick={() => handleClaimMission(m)}
                        className={`px-4 py-2 rounded-xl font-display font-bold text-xs transition ${
                          completed
                            ? 'arcade-btn-yellow text-white arcade-stroke-sm'
                            : 'bg-slate-900/70 border border-white/10 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {completed ? 'Claim' : 'In Progress'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Season Pass Preview */}
          <div className="rounded-2xl bg-slate-950/45 border border-white/15 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Crown className="w-7 h-7 text-amber-300 shrink-0" />
              <div>
                <div className="font-display font-bold text-base">
                  Arena Pass · Level {levelInfo.level} ({levelInfo.rankTitle})
                </div>
                <div className="text-xs text-sky-100/80 font-mono-nums">
                  {levelInfo.xpIntoLevel} / {levelInfo.xpForNextLevel} XP to Level{' '}
                  {levelInfo.level + 1}
                </div>
              </div>
            </div>
            <div className="font-mono-nums text-sm font-bold text-amber-300">
              {levelInfo.progressPct}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
