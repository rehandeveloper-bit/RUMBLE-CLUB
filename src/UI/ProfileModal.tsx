import React, { useState } from 'react';
import {
  Award,
  CalendarCheck2,
  Coins,
  Crown,
  Flame,
  History,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  DAILY_REWARD_TIERS,
  getAccessoryById,
  getCelebrationById,
  getCharacterById,
  getCostumeById,
  getFaceById,
  getLevelFromXp,
  getSkinById,
  getVictoryPoseById,
} from '../game-state/gameData';
import { canClaimDailyReward, getNextDailyRewardPreview } from '../game-state/storage';
import type { CharacterAnimState, PlayerProfile } from '../game-state/types';
import { CharacterPreview3D } from '../components/CharacterPreview3D';
import { soundEngine } from '../audio/soundEngine';

interface ProfileModalProps {
  profile: PlayerProfile;
  onRename: (nickname: string) => Promise<void> | void;
  onClaimDailyReward: () => Promise<{ coins: number; xp: number; streak: number; leveledUp: boolean }>;
  onOpenCharacters: () => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onRename,
  onClaimDailyReward,
  onOpenCharacters,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.nickname);
  const [previewAnim, setPreviewAnim] = useState<CharacterAnimState>('victory');
  const [claiming, setClaiming] = useState(false);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  const levelInfo = getLevelFromXp(profile.xp);
  const dailyPreview = getNextDailyRewardPreview(profile);
  const dailyAvailable = canClaimDailyReward(profile);

  const character = getCharacterById(profile.equippedCharacterId);
  const skin = getSkinById(profile.equippedSkinId);
  const costume = getCostumeById(profile.equippedCostumeId);
  const hat = getAccessoryById(profile.equippedHatId);
  const face = getFaceById(profile.equippedFaceId);
  const celebration = getCelebrationById(profile.equippedCelebrationId);
  const victoryPose = getVictoryPoseById(profile.equippedVictoryPoseId);

  const winRate =
    profile.matchesPlayed > 0
      ? `${Math.round((profile.wins / profile.matchesPlayed) * 100)}%`
      : '0%';

  const handleSaveName = async () => {
    const cleaned = nameInput.trim().slice(0, 20) || 'Challenger';
    setNameInput(cleaned);
    soundEngine.playClick();
    await onRename(cleaned);
  };

  const handleClaimDaily = async () => {
    if (claiming || !dailyAvailable) return;
    setClaiming(true);
    setClaimError(null);
    setClaimBanner(null);
    try {
      const res = await onClaimDailyReward();
      soundEngine.playPurchase();
      setClaimBanner(
        `Day ${res.streak} Claimed! +${res.coins} Coins & +${res.xp} XP${
          res.leveledUp ? ' · LEVEL UP!' : ''
        }`
      );
    } catch (err: any) {
      setClaimError(err?.message || 'Unable to claim daily reward right now.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-display font-bold flex items-center justify-center text-lg">
              {levelInfo.level}
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold leading-none">
                {profile.nickname}
              </h2>
              <p className="text-xs text-amber-400 font-semibold mt-1">
                Level {levelInfo.level} · {levelInfo.rankTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-1.5 font-mono-nums text-sm font-bold">
              <span className="flex items-center gap-1.5 text-amber-400">
                <Coins className="w-4 h-4" />
                {profile.coins}
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1.5 text-yellow-300">
                <Crown className="w-4 h-4" />
                {profile.crowns}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: 3D Avatar Showcase + Equipped Loadout */}
          <div className="lg:col-span-5 space-y-4">
            <CharacterPreview3D
              characterId={profile.equippedCharacterId}
              skinId={profile.equippedSkinId}
              hatId={profile.equippedHatId}
              costumeId={profile.equippedCostumeId}
              faceId={profile.equippedFaceId}
              celebrationId={profile.equippedCelebrationId}
              victoryPoseId={profile.equippedVictoryPoseId}
              animState={previewAnim}
              heightClassName="h-64"
            />

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['idle', 'Idle'],
                  ['celebrate', 'Celebrate'],
                  ['victory', 'Victory Pose'],
                ] as Array<[CharacterAnimState, string]>
              ).map(([st, label]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPreviewAnim(st);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold border transition ${
                    previewAnim === st
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Username Edit */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-400">
                Challenger Username
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveName()}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Equipped Cosmetics */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Equipped Loadout
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenCharacters();
                  }}
                  className="text-xs font-bold text-sky-400 hover:text-sky-300"
                >
                  Customize
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="col-span-2 rounded-xl bg-slate-900 px-3 py-2 border border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-slate-500">Character</div>
                    <div className="font-semibold text-amber-300 truncate">{character.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500">Ability</div>
                    <div className="font-semibold text-sky-300 truncate">{character.abilityName}</div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Skin</div>
                  <div className="font-semibold text-white truncate">{skin.name}</div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Costume</div>
                  <div className="font-semibold text-white truncate">{costume.name}</div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Headgear</div>
                  <div className="font-semibold text-white truncate">{hat.name}</div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Face</div>
                  <div className="font-semibold text-white truncate">{face.name}</div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Celebration</div>
                  <div className="font-semibold text-white truncate">{celebration.name}</div>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-2 border border-slate-800">
                  <div className="text-slate-500">Victory Pose</div>
                  <div className="font-semibold text-white truncate">{victoryPose.name}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: XP, Stats, Daily Login Rewards & Match History */}
          <div className="lg:col-span-7 space-y-5">
            {/* Level & XP Bar */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Level {levelInfo.level} · {levelInfo.rankTitle}
                </span>
                <span className="font-mono-nums text-xs text-slate-300">
                  {levelInfo.xpIntoLevel} / {levelInfo.xpForNextLevel} XP ({profile.xp} Total)
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 transition-all duration-300"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </div>

            {/* Career Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Total Wins</div>
                <div className="font-mono-nums text-xl font-bold text-amber-400 mt-0.5 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  {profile.wins}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Total Matches</div>
                <div className="font-mono-nums text-xl font-bold text-white mt-0.5">
                  {profile.matchesPlayed}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Win Rate</div>
                <div className="font-mono-nums text-xl font-bold text-emerald-400 mt-0.5">
                  {winRate}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Qualifications</div>
                <div className="font-mono-nums text-xl font-bold text-sky-400 mt-0.5">
                  {profile.qualifications}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Best Finish Rank</div>
                <div className="font-mono-nums text-xl font-bold text-pink-400 mt-0.5 flex items-center gap-1">
                  <Award className="w-4 h-4" />
                  {profile.bestRank ? `#${profile.bestRank}` : '—'}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3.5">
                <div className="text-xs text-slate-400">Best Sprint Time</div>
                <div className="font-mono-nums text-xl font-bold text-cyan-300 mt-0.5">
                  {profile.bestTimeSec !== null ? `${profile.bestTimeSec.toFixed(2)}s` : '—'}
                </div>
              </div>
            </div>

            {/* Daily Login Rewards */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <CalendarCheck2 className="w-4 h-4 text-emerald-400" />
                    <span>Daily Login Rewards</span>
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    Current Streak: {dailyPreview.streak} day{dailyPreview.streak === 1 ? '' : 's'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!dailyAvailable || claiming}
                  onClick={() => void handleClaimDaily()}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    dailyAvailable
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {claiming
                    ? 'Claiming...'
                    : dailyAvailable
                    ? `Claim Day ${dailyPreview.activeDayNumber} (+${dailyPreview.tier.coins}c)`
                    : 'Claimed Today'}
                </button>
              </div>

              {claimBanner && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-300 font-semibold">
                  {claimBanner}
                </div>
              )}
              {claimError && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-300 font-semibold">
                  {claimError}
                </div>
              )}

              <div className="grid grid-cols-7 gap-1.5">
                {DAILY_REWARD_TIERS.map((tier) => {
                  const completed =
                    dailyPreview.streak >= tier.day &&
                    (dailyPreview.claimedToday || dailyPreview.activeDayNumber > tier.day);
                  const isToday = !dailyPreview.claimedToday && dailyPreview.activeDayNumber === tier.day;
                  return (
                    <div
                      key={tier.day}
                      className={`rounded-xl p-2 text-center border text-[11px] ${
                        isToday
                          ? 'bg-amber-400/15 border-amber-400 text-amber-200 font-bold'
                          : completed
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="font-bold">D{tier.day}</div>
                      <div className="font-mono-nums text-amber-400 mt-0.5">{tier.coins}c</div>
                      <div className="font-mono-nums text-[10px] text-sky-300">+{tier.xp}xp</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Match History */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-sky-400" />
                <span>Recent Match History</span>
              </h3>

              {profile.matchHistory.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Complete any solo or online match to record your race history and best times.
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-800/80 rounded-xl bg-slate-900/70 border border-slate-800">
                  {profile.matchHistory.map((m) => (
                    <div
                      key={m.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {m.mapName} ·{' '}
                          <span className="uppercase text-slate-400">{m.mode}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {m.rank ? `Rank #${m.rank} · ` : ''}
                          {m.durationSec !== null ? `${m.durationSec.toFixed(2)}s · ` : ''}
                          {new Date(m.playedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono-nums">
                        <span
                          className={`font-bold ${
                            m.won
                              ? 'text-amber-400'
                              : m.qualified
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {m.won ? 'CHAMPION' : m.qualified ? 'QUALIFIED' : 'ELIMINATED'}
                        </span>
                        <span className="text-amber-300">+{m.coinsEarned}c</span>
                        <span className="text-sky-300">+{m.xpEarned}xp</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
