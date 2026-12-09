import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LogOut,
  Volume2,
  VolumeX,
  Users,
  Trophy,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Zap,
  Sparkles,
} from 'lucide-react';
import type { GameModeId, MapId, MatchPhase } from '../game-state/types';
import type { ParticipantStatus } from '../characters/abilityBus';
import { getCharacterById, getMapById } from '../game-state/gameData';
import { COURSE_DATA } from '../scenes/levelDefinitions';

interface GameHUDProps {
  phase: MatchPhase;
  mode: GameModeId;
  mapId: MapId;
  characterId: string;
  roundNumber: number;
  totalRounds: number;
  countdown: number;
  timeRemaining: number;
  difficultyMultiplier: number;
  qualifiedCount: number;
  qualifyTarget: number;
  aliveCount: number;
  totalPlayers: number;
  localQualified: boolean;
  localEliminated: boolean;
  localRank: number | null;
  redScore: number;
  blueScore: number;
  feedMessage: string | null;
  spectatorLabel: string | null;
  spectatorOverview: boolean;
  abilityCooldown: number;
  localStatus: ParticipantStatus;
  isMuted: boolean;
  isMultiplayer: boolean;
  roomCode: string | null;
  onTriggerAbility: () => void;
  onPrevSpectator: () => void;
  onNextSpectator: () => void;
  onToggleSpectatorOverview: () => void;
  onToggleMute: () => void;
  onExitMatch: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  phase,
  mode,
  mapId,
  characterId,
  roundNumber,
  totalRounds,
  countdown,
  timeRemaining,
  difficultyMultiplier,
  qualifiedCount,
  qualifyTarget,
  aliveCount,
  totalPlayers,
  localQualified,
  localEliminated,
  localRank,
  redScore,
  blueScore,
  feedMessage,
  spectatorLabel,
  spectatorOverview,
  abilityCooldown,
  localStatus,
  isMuted,
  isMultiplayer,
  roomCode,
  onTriggerAbility,
  onPrevSpectator,
  onNextSpectator,
  onToggleSpectatorOverview,
  onToggleMute,
  onExitMatch,
}) => {
  const map = getMapById(mapId);
  const charDef = getCharacterById(characterId);
  const isSurvival = Boolean(COURSE_DATA[mapId]?.isSurvivalArena);
  const isSpectating = phase === 'playing' && (localQualified || localEliminated);
  const showActiveEffects = phase === 'playing' && !localQualified && !localEliminated;

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <>
      {/* Fullscreen Blindness Effect (ARMAN 10m Radius) */}
      {showActiveEffects && localStatus.blinded && (
        <div
          className="fixed inset-0 z-[5] pointer-events-none transition-opacity duration-200"
          style={{
            background:
              'radial-gradient(circle at center, rgba(15, 23, 42, 0.88) 12%, rgba(2, 6, 23, 0.98) 65%)',
          }}
        />
      )}

      <div
        className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5 ${
          showActiveEffects && localStatus.shaken ? 'animate-pulse' : ''
        }`}
      >
        {/* Top Bar HUD */}
        <div className="flex items-start justify-between gap-4">
          {/* Top-Left: Round, Qualification / Alive Count */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-slate-950/90 border border-slate-800 px-4 py-2.5 shadow-lg">
              <div className="text-[11px] font-semibold text-amber-400">
                Round {roundNumber} / {totalRounds} · {map.name}
              </div>
              <div className="flex items-center gap-4 mt-0.5">
                {mode === 'team' ? (
                  <div className="flex items-center gap-3 font-mono-nums text-base font-bold">
                    <span className="text-red-400">RED {redScore}</span>
                    <span className="text-slate-500">vs</span>
                    <span className="text-sky-400">BLUE {blueScore}</span>
                  </div>
                ) : isSurvival ? (
                  <div className="flex items-center gap-3 font-mono-nums text-lg font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-sky-400" />
                      Alive {aliveCount} / {totalPlayers}
                    </span>
                    {difficultyMultiplier > 1.05 && (
                      <span className="text-xs font-bold text-amber-400">
                        Speed {difficultyMultiplier.toFixed(1)}x
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-mono-nums text-lg font-bold text-white">
                    <Trophy className="w-4 h-4 text-emerald-400" />
                    <span>
                      Qualified {qualifiedCount} / {qualifyTarget}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {isMultiplayer && roomCode && (
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
                <div className="text-[11px] text-slate-400">Online Room</div>
                <div className="font-mono-nums text-sm font-bold text-sky-400">{roomCode}</div>
              </div>
            )}
          </div>

          {/* Top-Center: Timer */}
          <div className="rounded-2xl bg-slate-950/90 border border-slate-800 px-5 py-2 text-center shadow-lg">
            <div className="text-[11px] font-medium text-slate-400">Time Left</div>
            <div
              className={`font-mono-nums text-2xl font-bold ${
                timeRemaining <= 10 ? 'text-rose-400' : 'text-white'
              }`}
            >
              {formatTime(timeRemaining)}
            </div>
          </div>

          {/* Top-Right: Actions */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="w-10 h-10 rounded-xl bg-slate-950/90 border border-slate-800 hover:bg-slate-800 text-white flex items-center justify-center transition"
            >
              {isMuted ? (
                <VolumeX className="w-5 h-5 text-slate-400" />
              ) : (
                <Volume2 className="w-5 h-5 text-amber-400" />
              )}
            </button>
            <button
              type="button"
              onClick={onExitMatch}
              className="h-10 px-3.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:bg-rose-600 hover:border-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Leave</span>
            </button>
          </div>
        </div>

        {/* Center Overlays: Countdown, Status Effects, Qualified Banner, Feed Toast */}
        <div className="flex flex-col items-center justify-center my-auto gap-3">
          <AnimatePresence>
            {phase === 'countdown' && (
              <motion.div
                key={countdown}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.4, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="font-display text-7xl sm:text-8xl font-bold text-amber-400 drop-shadow-[0_6px_0_rgba(15,23,42,0.95)]"
              >
                {countdown > 0 ? countdown : 'GO!'}
              </motion.div>
            )}
          </AnimatePresence>

          {showActiveEffects && localStatus.blinded && (
            <div className="rounded-2xl bg-violet-950/95 border border-violet-400/70 px-5 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-bold text-violet-100 shadow-2xl">
              <EyeOff className="w-4 h-4 text-violet-300" />
              <span>BLINDED BY ECLIPSE FLASH!</span>
            </div>
          )}

          {showActiveEffects && localStatus.shaken && (
            <div className="rounded-2xl bg-amber-950/95 border border-amber-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-200 shadow-xl">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>SEISMIC SHOCKWAVE SHAKE!</span>
            </div>
          )}

          {showActiveEffects && localStatus.trappedInBalloon && (
            <div className="rounded-2xl bg-pink-950/95 border border-pink-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-pink-200 shadow-xl">
              <Sparkles className="w-4 h-4 text-pink-300" />
              <span>CAPTURED IN TWIN RINGS!</span>
            </div>
          )}

          {showActiveEffects && localStatus.vanished && (
            <div className="rounded-2xl bg-purple-950/95 border border-purple-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-purple-200 shadow-xl">
              <Sparkles className="w-4 h-4 text-purple-300" />
              <span>SHADOW VANISH ACTIVE</span>
            </div>
          )}

          {showActiveEffects && localStatus.shieldType === 'bamboo' && (
            <div className="rounded-2xl bg-emerald-950/95 border border-emerald-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-200 shadow-xl">
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>BAMBOO SHIELD READY</span>
            </div>
          )}

          {showActiveEffects && localStatus.shieldType === 'royal' && (
            <div className="rounded-2xl bg-amber-950/95 border border-yellow-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-yellow-200 shadow-xl">
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span>ROYAL GUARD ACTIVE</span>
            </div>
          )}

          {showActiveEffects && localStatus.zeroGravity && (
            <div className="rounded-2xl bg-sky-950/95 border border-sky-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-200 shadow-xl">
              <Sparkles className="w-4 h-4 text-sky-300" />
              <span>ZERO GRAVITY</span>
            </div>
          )}

          {showActiveEffects && localStatus.turboBoosting && (
            <div className="rounded-2xl bg-cyan-950/95 border border-cyan-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-cyan-200 shadow-xl">
              <Zap className="w-4 h-4 text-cyan-300" />
              <span>TURBO DASH!</span>
            </div>
          )}

          {showActiveEffects && localStatus.howlRadar && (
            <div className="rounded-2xl bg-sky-950/95 border border-sky-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-200 shadow-xl">
              <Eye className="w-4 h-4 text-sky-300" />
              <span>HOWL RADAR SCANNING</span>
            </div>
          )}

          {showActiveEffects && localStatus.snowSlipped && (
            <div className="rounded-2xl bg-cyan-950/95 border border-sky-300/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-sky-100 shadow-xl">
              <Sparkles className="w-4 h-4 text-sky-300" />
              <span>SLIPPING ON SNOW PATCH!</span>
            </div>
          )}

          {showActiveEffects && localStatus.wobbled && (
            <div className="rounded-2xl bg-fuchsia-950/95 border border-fuchsia-400/70 px-5 py-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-fuchsia-200 shadow-xl">
              <Zap className="w-4 h-4 text-fuchsia-300" />
              <span>NEON BEAT WOBBLE!</span>
            </div>
          )}

          {phase === 'playing' && localQualified && (
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-3xl bg-emerald-600/95 border-2 border-emerald-300 px-8 py-4 text-center shadow-2xl"
            >
              <div className="font-display text-3xl font-bold text-white">QUALIFIED!</div>
              <div className="text-sm font-semibold text-emerald-100 mt-1">
                {localRank
                  ? `Finished #${localRank} — Waiting for other challengers...`
                  : 'Waiting for round finish...'}
              </div>
            </motion.div>
          )}

          {phase === 'playing' && localEliminated && (
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-3xl bg-rose-700/95 border-2 border-rose-300 px-8 py-4 text-center shadow-2xl"
            >
              <div className="font-display text-3xl font-bold text-white">ELIMINATED!</div>
              <div className="text-sm font-semibold text-rose-100 mt-1">
                Spectating active challengers until round concludes...
              </div>
            </motion.div>
          )}

          {feedMessage && phase === 'playing' && !localQualified && !localEliminated && (
            <div className="rounded-xl bg-slate-950/88 border border-slate-700 px-4 py-1.5 text-xs font-semibold text-amber-300 shadow">
              {feedMessage}
            </div>
          )}
        </div>

        {/* Bottom Bar: Ability Card + Spectator Switcher OR Desktop Controls Hint */}
        <div className="flex flex-col gap-2.5">
          {!isSpectating && charDef.abilityId !== 'none' && phase === 'playing' && (
            <div className="pointer-events-auto flex justify-center md:justify-start">
              <button
                type="button"
                disabled={abilityCooldown > 0 || localStatus.trappedInBalloon}
                onClick={onTriggerAbility}
                className={`rounded-2xl border px-4 py-2.5 flex items-center gap-3 shadow-xl transition ${
                  abilityCooldown <= 0 && !localStatus.trappedInBalloon
                    ? 'bg-slate-950/92 border-amber-400 hover:bg-slate-900 text-white'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center font-display font-bold text-sm text-slate-950 shrink-0"
                  style={{ backgroundColor: charDef.accentColor }}
                >
                  F
                </span>
                <div className="text-left">
                  <div className="text-xs font-bold text-white">
                    {charDef.name} · {charDef.abilityName}
                  </div>
                  <div className="font-mono-nums text-[11px] text-amber-300">
                    {localStatus.trappedInBalloon
                      ? 'Captured!'
                      : abilityCooldown > 0
                      ? `Cooldown ${abilityCooldown.toFixed(1)}s`
                      : charDef.abilityId === 'teleport'
                      ? 'READY (Next CP)'
                      : charDef.abilityId === 'bounce'
                      ? `READY (${charDef.radiusMeters}m Bounce)`
                      : charDef.abilityId === 'vanish'
                      ? 'READY (4s Vanish)'
                      : charDef.abilityId === 'turboDash'
                      ? 'READY (2.2s Turbo)'
                      : charDef.abilityId === 'dragonBurst'
                      ? `READY (${charDef.radiusMeters}m Fire Ring)`
                      : charDef.abilityId === 'bambooShield'
                      ? 'READY (3s Block)'
                      : charDef.abilityId === 'dinoStomp'
                      ? `READY (${charDef.radiusMeters}m Hop Wave)`
                      : charDef.abilityId === 'royalGuard'
                      ? 'READY (4.5s Guard)'
                      : charDef.abilityId === 'partyDecoy'
                      ? 'READY (4.5s Decoy)'
                      : charDef.abilityId === 'bunnyBounce'
                      ? 'READY (Super Jump)'
                      : charDef.abilityId === 'howlRadar'
                      ? `READY (${charDef.radiusMeters}m Radar)`
                      : charDef.abilityId === 'zeroGravity'
                      ? 'READY (4s Low-G)'
                      : charDef.abilityId === 'swiftSlice'
                      ? 'READY (Dash Slice)'
                      : charDef.abilityId === 'snowGlobe'
                      ? 'READY (6s Snow Patch)'
                      : charDef.abilityId === 'mirrorDouble'
                      ? 'READY (3.5s Hologram)'
                      : charDef.abilityId === 'neonBeat'
                      ? 'READY (Beat Boost)'
                      : charDef.maxTargets
                      ? `READY (Captures ${charDef.maxTargets})`
                      : `READY (${charDef.radiusMeters}m · ${charDef.durationSec}s)`}
                  </div>
                </div>
              </button>
            </div>
          )}

          {isSpectating ? (
            <div className="pointer-events-auto flex justify-center">
              <div className="rounded-2xl bg-slate-950/92 border border-slate-700 px-4 py-2.5 flex items-center gap-3 text-white shadow-2xl">
                <Eye className="w-4 h-4 text-sky-400 shrink-0" />
                <button
                  type="button"
                  onClick={onPrevSpectator}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
                  aria-label="Previous Spectator Target"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="text-xs font-semibold min-w-[140px] text-center truncate">
                  {spectatorLabel ?? 'Arena Camera'}
                </div>
                <button
                  type="button"
                  onClick={onNextSpectator}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
                  aria-label="Next Spectator Target"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleSpectatorOverview}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    spectatorOverview
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {spectatorOverview ? 'Follow Player' : 'Aerial Cam'}
                </button>
              </div>
            </div>
          ) : (
            <div className="hidden md:flex justify-center">
              <div className="rounded-xl bg-slate-950/85 border border-slate-800 px-4 py-1.5 text-xs text-slate-300 flex items-center gap-4">
                <span>WASD / Arrows: Move</span>
                <span className="text-slate-600">·</span>
                <span>Space: Jump</span>
                <span className="text-slate-600">·</span>
                <span>Shift: Dive</span>
                {charDef.abilityId !== 'none' && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-amber-300 font-semibold">F: Ability</span>
                  </>
                )}
                <span className="text-slate-600">·</span>
                <span>Drag Mouse: Rotate Camera</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
