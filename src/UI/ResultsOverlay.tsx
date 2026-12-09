import React from 'react';
import { motion } from 'motion/react';
import { Crown, Coins, ArrowRight, RotateCcw, Home, ShieldAlert, Sparkles } from 'lucide-react';
import type { GameModeId, MatchPhase, ParticipantState, PlayerProfile } from '../game-state/types';
import { CharacterPreview3D } from '../components/CharacterPreview3D';

interface ResultsOverlayProps {
  phase: MatchPhase;
  mode?: GameModeId;
  roundNumber: number;
  totalRounds: number;
  localQualified: boolean;
  localRank: number | null;
  coinsEarned: number;
  xpEarned: number;
  crownsEarned: number;
  leveledUp: boolean;
  profile: PlayerProfile;
  participants: ParticipantState[];
  isMultiplayer: boolean;
  isHost: boolean;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onReturnToLobby?: () => void;
  onReturnMenu: () => void;
}

export const ResultsOverlay: React.FC<ResultsOverlayProps> = ({
  phase,
  mode,
  roundNumber,
  totalRounds,
  localQualified,
  localRank,
  coinsEarned,
  xpEarned,
  crownsEarned,
  leveledUp,
  profile,
  participants,
  isMultiplayer,
  isHost,
  onNextRound,
  onPlayAgain,
  onReturnToLobby,
  onReturnMenu,
}) => {
  const isVictory = phase === 'victory';
  const isEliminated = phase === 'eliminated';
  const isRoundResults = phase === 'round-results';
  const isTeamMode = mode === 'team';

  const redQualifiers = participants.filter((p) => p.team === 'red' && p.qualified);
  const blueQualifiers = participants.filter((p) => p.team === 'blue' && p.qualified);
  const redTeamScore = redQualifiers.length * 20;
  const blueTeamScore = blueQualifiers.length * 20;

  const sorted = [...participants].sort((a, b) => {
    if (a.qualified && !b.qualified) return -1;
    if (!a.qualified && b.qualified) return 1;
    if (a.finishRank !== null && b.finishRank !== null) return a.finishRank - b.finishRank;
    if (a.eliminated && !b.eliminated) return 1;
    if (!a.eliminated && b.eliminated) return -1;
    return b.score - a.score;
  });

  const qualifiedList = sorted.filter((p) => p.qualified || (!p.eliminated && isVictory));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 sm:p-6 overflow-y-auto">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl text-white"
      >
        <div className="text-center mb-5">
          {isVictory ? (
            <div className="max-w-xs mx-auto mb-3">
              <CharacterPreview3D
                characterId={profile.equippedCharacterId}
                skinId={profile.equippedSkinId}
                hatId={profile.equippedHatId}
                costumeId={profile.equippedCostumeId}
                faceId={profile.equippedFaceId}
                celebrationId={profile.equippedCelebrationId}
                victoryPoseId={profile.equippedVictoryPoseId}
                animState="victory"
                heightClassName="h-44"
              />
            </div>
          ) : isEliminated ? (
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 mb-3">
              <ShieldAlert className="w-8 h-8" />
            </div>
          ) : null}

          <div className="flex items-center justify-center gap-2 mb-1">
            <p className="text-xs font-semibold text-amber-400">
              Round {roundNumber} of {totalRounds}
            </p>
            {leveledUp && (
              <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 text-[11px] font-bold">
                LEVEL UP · Lv.{profile.level}!
              </span>
            )}
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold">
            {isVictory
              ? 'ARENA CHAMPION!'
              : isEliminated
              ? 'ELIMINATED!'
              : localQualified
              ? 'ROUND QUALIFIED!'
              : 'ROUND COMPLETE'}
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            {isVictory
              ? isTeamMode
                ? 'Your team dominated the relay sprint and claimed the Crown!'
                : 'You conquered Rumble Club and claimed the Crown!'
              : isEliminated
              ? isTeamMode
                ? 'The rival team took this match! Grab your rewards and jump back in.'
                : 'Better luck next run! Grab your rewards and jump back in.'
              : localRank
              ? `You finished in #${localRank} place. Advancing to the next round!`
              : 'Standings locked for this round.'}
          </p>
        </div>

        {/* Rewards Strip */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-400" />
              <span className="text-xs sm:text-sm font-medium text-slate-300">Coins</span>
            </div>
            <span className="font-mono-nums text-lg font-bold text-amber-400">+{coinsEarned}</span>
          </div>
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-sky-400" />
              <span className="text-xs sm:text-sm font-medium text-slate-300">XP</span>
            </div>
            <span className="font-mono-nums text-lg font-bold text-sky-400">+{xpEarned}</span>
          </div>
          <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-yellow-300" />
              <span className="text-xs sm:text-sm font-medium text-slate-300">Crowns</span>
            </div>
            <span className="font-mono-nums text-lg font-bold text-yellow-300">+{crownsEarned}</span>
          </div>
        </div>

        {/* Team Score Comparison */}
        {isTeamMode && (
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                  Red Team
                </div>
                <div className="text-xs text-slate-300">
                  {redQualifiers.length} Qualified
                </div>
              </div>
              <div className="font-mono-nums text-2xl font-bold text-rose-300">
                {redTeamScore}
              </div>
            </div>
            <div className="rounded-2xl bg-sky-500/15 border border-sky-500/40 px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Blue Team
                </div>
                <div className="text-xs text-slate-300">
                  {blueQualifiers.length} Qualified
                </div>
              </div>
              <div className="font-mono-nums text-2xl font-bold text-sky-300">
                {blueTeamScore}
              </div>
            </div>
          </div>
        )}

        {/* Standings List */}
        <div className="mb-6">
          <div className="text-xs font-semibold text-slate-400 mb-2">
            Match Standings ({qualifiedList.length} Qualified)
          </div>
          <div className="max-h-48 overflow-y-auto rounded-2xl bg-slate-950 border border-slate-800 divide-y divide-slate-800/80">
            {sorted.slice(0, 12).map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                  p.isLocal ? 'bg-amber-500/10 text-amber-300 font-semibold' : 'text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-nums text-xs text-slate-400 w-6">#{idx + 1}</span>
                  {isTeamMode && p.team && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                        p.team === 'red'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      }`}
                    >
                      {p.team}
                    </span>
                  )}
                  <span className="truncate">
                    {p.name} {p.isLocal ? '(You)' : p.isBot ? '· AI' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-nums text-xs">
                  {p.finishTimeMs !== null && (
                    <span className="text-slate-400">{(p.finishTimeMs / 1000).toFixed(2)}s</span>
                  )}
                  <span
                    className={
                      p.qualified
                        ? 'text-emerald-400 font-semibold'
                        : p.eliminated
                        ? 'text-rose-400 font-semibold'
                        : 'text-sky-400 font-semibold'
                    }
                  >
                    {p.qualified ? 'Qualified' : p.eliminated ? 'Eliminated' : 'Active'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isRoundResults && (isMultiplayer ? isHost : localQualified) && (
            <button
              type="button"
              onClick={onNextRound}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 transition"
            >
              <span>Next Round</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {isRoundResults && isMultiplayer && !isHost && (
            <div className="px-5 py-3 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium">
              Waiting for room host to start next round...
            </div>
          )}

          {(isVictory || isEliminated) && (!isMultiplayer || isHost) && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
          )}

          {isMultiplayer && isHost && (isVictory || isEliminated) && onReturnToLobby && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition"
            >
              Return to Lobby
            </button>
          )}

          <button
            type="button"
            onClick={onReturnMenu}
            className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center gap-2 transition"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
