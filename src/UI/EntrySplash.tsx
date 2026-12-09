import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Crown, Gamepad2, Palette, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface EntrySplashProps {
  onComplete: () => void;
}

const LOGO_SRC = '/assets/aistudio/Rumble_Club_Obstacle_Course____bb736d51.png';

export const EntrySplash: React.FC<EntrySplashProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const durationMs = prefersReducedMotion ? 1700 : 4500;
    const timer = window.setTimeout(() => {
      onComplete();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [onComplete, prefersReducedMotion]);

  const handleEnter = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    onComplete();
  };

  return (
    <motion.div
      key="entry-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.03 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-slate-950/94 backdrop-blur-md px-4 py-5 text-white"
    >
      {/* Radial sky-arcade stage glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(56, 189, 248, 0.38) 0%, rgba(29, 78, 216, 0.24) 36%, rgba(2, 6, 23, 0.96) 76%)',
        }}
      />

      {/* Expanding concentric burst rings */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.72, scale: 0.45 }}
            animate={{ opacity: 0, scale: 2.35 }}
            transition={{ duration: 1.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute w-72 h-72 rounded-full border-4 border-amber-300/60"
          />
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.55, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.0 }}
            transition={{ duration: 1.65, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
            className="pointer-events-none absolute w-64 h-64 rounded-full border-4 border-sky-300/50"
          />
        </>
      )}

      {/* Main Centered Reveal */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        {/* Animated Logo Centerpiece */}
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 26, scale: 0.72, rotate: -2 }
          }
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 250, damping: 18, delay: 0.08 }}
          className="relative w-full max-w-xl"
        >
          {/* Animated outer golden aura */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              animate={{
                scale: [1, 1.045, 1],
                opacity: [0.55, 0.85, 0.55],
              }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-2 rounded-[28px] bg-gradient-to-r from-amber-400/50 via-sky-400/45 to-pink-500/50 blur-xl"
            />
          )}

          {/* Twinkling corner star sparkles */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: [0, 1, 0.35, 1],
                  scale: [0.5, 1.15, 0.85, 1.1],
                  rotate: [0, 22, -10, 18],
                }}
                transition={{ duration: 2.2, repeat: Infinity, delay: 0.35 }}
                className="pointer-events-none absolute -top-3 -left-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300 border-2 border-slate-950 shadow-[0_3px_0_#78350f]"
              >
                <Sparkles className="h-5 w-5 text-slate-950" />
              </motion.div>
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: [0, 1, 0.4, 1],
                  scale: [0.5, 1.15, 0.9, 1.1],
                  rotate: [0, -18, 12, -16],
                }}
                transition={{ duration: 2.4, repeat: Infinity, delay: 0.65 }}
                className="pointer-events-none absolute -top-3 -right-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl bg-sky-300 border-2 border-slate-950 shadow-[0_3px_0_#0c4a6e]"
              >
                <Crown className="h-5 w-5 text-slate-950" />
              </motion.div>
            </>
          )}

          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-[4px] border-slate-950 bg-slate-900 shadow-[0_16px_44px_rgba(14,165,233,0.38),0_8px_0_#0f172a]">
            {!imgError ? (
              <motion.img
                src={LOGO_SRC}
                alt="Rumble Club Logo"
                onError={() => setImgError(true)}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scale: [1.01, 1.065, 1.01],
                        y: [0, -4, 0],
                        rotate: [-0.35, 0.35, -0.35],
                      }
                }
                transition={{
                  duration: 3.6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="h-full w-full object-cover select-none"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-800 px-6">
                <Crown className="mb-2 h-12 w-12 text-amber-300 drop-shadow-[0_3px_0_#0f172a]" />
                <div className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white arcade-stroke">
                  RUMBLE <span className="text-amber-300">CLUB</span>
                </div>
              </div>
            )}

            {/* Glossy diagonal sheen sweep across the logo */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '260%' }}
                transition={{
                  duration: 1.25,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.45,
                  repeat: 1,
                  repeatDelay: 1.15,
                }}
                style={{ willChange: 'transform' }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />
            )}

            {/* Crisp inner highlight border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/30"
            />
          </div>
        </motion.div>

        {/* Credits Card */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1], delay: 0.55 }}
          className="mt-5 w-full max-w-md rounded-2xl arcade-panel-blue px-5 sm:px-6 py-4 text-left"
        >
          <div className="border-b border-white/20 pb-2 mb-3 flex items-center justify-between">
            <span className="font-display text-sm sm:text-base font-bold tracking-wide text-amber-300 arcade-stroke-sm">
              Game Credits
            </span>
            <span className="text-xs font-semibold text-sky-100/90">
              Rumble Club
            </span>
          </div>

          <div className="space-y-3">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1], delay: 0.82 }}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Gamepad2 className="h-5 w-5 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm font-bold tracking-wide text-sky-100">
                  Developer &amp; Coder
                </span>
              </div>
              <span className="font-display text-lg sm:text-xl font-bold text-white arcade-stroke-sm whitespace-nowrap shrink-0">
                Sahil
              </span>
            </motion.div>

            <div className="h-px bg-white/15" />

            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1], delay: 1.02 }}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Palette className="h-5 w-5 text-pink-300 shrink-0" />
                <span className="text-xs sm:text-sm font-bold tracking-wide text-sky-100">
                  Characters Designer
                </span>
              </div>
              <span className="font-display text-lg sm:text-xl font-bold text-amber-300 arcade-stroke-sm whitespace-nowrap shrink-0">
                Shreyanshi
              </span>
            </motion.div>
          </div>
        </motion.div>

        {/* Smooth Progress Bar + Enter Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.7 }}
          className="mt-4 flex w-full max-w-md flex-col items-center gap-3.5"
        >
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/90 border border-white/15">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: prefersReducedMotion ? 1.5 : 4.25,
                ease: 'linear',
              }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-gradient-to-r from-amber-300 via-orange-400 to-sky-400"
            />
          </div>

          <button
            type="button"
            onClick={handleEnter}
            className="min-h-[44px] px-6 py-2.5 rounded-2xl arcade-btn-yellow font-display text-base font-bold text-white arcade-stroke-sm flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span>Enter Arena</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};
