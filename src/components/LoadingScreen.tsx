import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Dices, Lock, Sparkles } from 'lucide-react';
import type { MapId } from '../game-state/types';
import { MAPS, getMapById } from '../game-state/gameData';
import { soundEngine } from '../audio/soundEngine';

interface LoadingScreenProps {
  mapId: MapId;
  roundNumber: number;
  totalRounds: number;
  isRandomRoll?: boolean;
  candidateMapIds?: MapId[];
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  mapId,
  roundNumber,
  totalRounds,
  isRandomRoll = false,
  candidateMapIds,
}) => {
  const poolIds = useMemo<MapId[]>(() => {
    const base =
      candidateMapIds && candidateMapIds.length > 0
        ? candidateMapIds
        : MAPS.map((m) => m.id);
    return base.includes(mapId) ? base : [...base, mapId];
  }, [candidateMapIds, mapId]);

  const [displayMapId, setDisplayMapId] = useState<MapId>(() =>
    isRandomRoll && poolIds.length > 1 ? poolIds[0] : mapId
  );
  const [locked, setLocked] = useState<boolean>(() => !isRandomRoll);

  useEffect(() => {
    if (!isRandomRoll || poolIds.length <= 1) {
      setDisplayMapId(mapId);
      setLocked(true);
      return;
    }

    setLocked(false);
    const otherIds = poolIds.filter((id) => id !== mapId);
    let step = 0;
    const totalTicks = 9;
    let timerId = 0;

    const scheduleNext = () => {
      step += 1;
      if (step >= totalTicks) {
        setDisplayMapId(mapId);
        setLocked(true);
        soundEngine.playCheckpoint();
        return;
      }

      const pick =
        otherIds[(step - 1 + Math.floor(Math.random() * otherIds.length)) % otherIds.length] ??
        mapId;
      setDisplayMapId(pick);
      soundEngine.playClick();

      const delay = 85 + step * 16;
      timerId = window.setTimeout(scheduleNext, delay);
    };

    timerId = window.setTimeout(scheduleNext, 80);
    return () => window.clearTimeout(timerId);
  }, [isRandomRoll, mapId, poolIds]);

  const map = getMapById(displayMapId);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-sm text-white p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-lg rounded-3xl bg-slate-900 border-2 p-7 sm:p-8 text-center shadow-2xl transition-colors duration-200"
        style={{
          borderColor: locked ? map.accentColor : '#334155',
          boxShadow: locked ? `0 0 42px ${map.accentColor}45` : undefined,
        }}
      >
        <div className="flex items-center justify-center gap-2 mb-3">
          {isRandomRoll && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-display font-bold uppercase tracking-wider border ${
                locked
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                  : 'bg-amber-400/20 text-amber-300 border-amber-400/50 animate-pulse'
              }`}
            >
              {locked ? <Lock className="w-3.5 h-3.5" /> : <Dices className="w-3.5 h-3.5" />}
              {locked ? 'Arena Locked!' : 'Rolling Random Arena...'}
            </span>
          )}
        </div>

        <p className="text-xs font-semibold tracking-wider text-amber-400 mb-2">
          Round {roundNumber} of {totalRounds} · {map.subtitle}
        </p>

        <motion.h1
          key={displayMapId}
          initial={isRandomRoll ? { y: -12, opacity: 0.5, scale: 0.96 } : false}
          animate={{ y: 0, opacity: 1, scale: locked && isRandomRoll ? [1.06, 1] : 1 }}
          transition={{ duration: 0.14 }}
          className="font-display text-3xl sm:text-4xl font-bold text-white mb-3 flex items-center justify-center gap-2"
        >
          {locked && isRandomRoll && <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />}
          <span>{map.name}</span>
        </motion.h1>

        {/* Mini Roulette Strip */}
        {isRandomRoll && (
          <div className="flex items-center justify-center gap-1.5 mb-4">
            {poolIds.map((id) => {
              const item = getMapById(id);
              const active = id === displayMapId;
              return (
                <span
                  key={id}
                  title={item.name}
                  className="h-2 rounded-full transition-all duration-150"
                  style={{
                    width: active ? 24 : 8,
                    backgroundColor: active ? item.accentColor : '#334155',
                    opacity: active ? 1 : 0.65,
                  }}
                />
              );
            })}
          </div>
        )}

        <p className="text-sm text-slate-300 leading-relaxed mb-6 min-h-[3.25rem]">
          {locked ? map.description : 'Spinning the arena wheel across 6 obstacle courses...'}
        </p>

        <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden mb-4">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: isRandomRoll ? 1.75 : 0.9, ease: 'easeOut' }}
            className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400"
          />
        </div>

        <p className="text-xs text-slate-400">
          Tip: Press Shift while airborne to dive across wide gaps or cross the finish line first.
        </p>
      </motion.div>
    </div>
  );
};
