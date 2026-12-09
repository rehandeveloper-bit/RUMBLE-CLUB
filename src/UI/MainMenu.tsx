import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Dices,
  Gamepad2,
  Pencil,
  Play,
  Plus,
  Rocket,
  Settings,
  Shirt,
  Star,
  Store,
  Ticket,
  Trophy,
  UserCircle2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GAME_MODES,
  MAPS,
  getCharacterById,
  getLevelFromXp,
  getMapById,
} from '../game-state/gameData';
import { canClaimDailyReward } from '../game-state/storage';
import type { AuthSession, GameModeId, MapId, PlayerProfile } from '../game-state/types';
import type { ServerAvailability } from '../multiplayer/config';
import { soundEngine } from '../audio/soundEngine';
import { getActiveChallenge, getClaimableMissionsCount } from './MissionsAndModeModals';

interface MainMenuProps {
  profile: PlayerProfile;
  session: AuthSession | null;
  serverAvailability: ServerAvailability;
  selectedMode: GameModeId;
  selectedMap: MapId;
  randomMapEnabled: boolean;
  onPlaySolo: () => void;
  onOpenMultiplayer: (initialTab?: 'browse' | 'create') => void;
  onOpenModePicker: () => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onOpenProfile: () => void;
  onOpenMissions: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onReplayIntro?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  session,
  serverAvailability,
  selectedMode,
  selectedMap,
  randomMapEnabled,
  onPlaySolo,
  onOpenMultiplayer,
  onOpenModePicker,
  onOpenCharacters,
  onOpenShop,
  onOpenProfile,
  onOpenMissions,
  onOpenLeaderboard,
  onOpenSettings,
  onOpenAuth,
  onReplayIntro,
}) => {
  const character = getCharacterById(profile.equippedCharacterId);
  const levelInfo = getLevelFromXp(profile.xp);
  const dailyReady = canClaimDailyReward(profile);
  const claimableCount = getClaimableMissionsCount(profile);
  const activeChallenge = getActiveChallenge(profile);
  const activeMode = GAME_MODES.find((m) => m.id === selectedMode) ?? GAME_MODES[0];
  const activeMap = getMapById(selectedMap);
  const trophyScore =
    profile.wins * 150 + profile.qualifications * 35 + profile.matchesPlayed * 10;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5 lg:p-6">
      {/* Subtle top-bottom edge contrast scrim so HUD stays crisp over bright sky */}
      <div
        className="fixed inset-x-0 top-0 h-28 pointer-events-none -z-10"
        style={{
          background: 'linear-gradient(180deg, rgba(14, 116, 204, 0.45) 0%, transparent 100%)',
        }}
      />

      {/* TOP BAR */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-auto flex items-start justify-between gap-2 sm:gap-4"
      >
        {/* Top-Left Player Profile Card */}
        <div className="flex items-center gap-2 sm:gap-3 rounded-2xl arcade-panel-blue px-2.5 py-2 sm:px-3 sm:py-2 max-w-[60vw] sm:max-w-xs">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenCharacters();
            }}
            title="Customize Character"
            className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl border-2 border-slate-950 shrink-0 flex flex-col items-center justify-center relative overflow-hidden shadow-md hover:brightness-110 transition"
            style={{
              background: `linear-gradient(135deg, ${character.primaryColor}, ${character.secondaryColor})`,
            }}
          >
            <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 drop-shadow-[0_2px_0_#0f172a]" />
            <span className="text-[9px] font-display font-bold text-white uppercase tracking-tight arcade-stroke-sm truncate max-w-[90%]">
              {character.name.split(' ')[0]}
            </span>
          </button>

          <div className="min-w-0 pr-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenProfile();
              }}
              className="flex items-center gap-1.5 text-left group"
            >
              <span className="font-display text-sm sm:text-lg font-bold text-white arcade-stroke-sm truncate max-w-[115px] sm:max-w-[160px]">
                {profile.nickname}
              </span>
              <Pencil className="w-3.5 h-3.5 text-sky-200 group-hover:text-amber-300 shrink-0 transition" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenProfile();
              }}
              className="mt-0.5 flex items-center gap-2.5 font-mono-nums text-[11px] sm:text-xs font-bold text-white"
            >
              <span className="flex items-center gap-1 text-amber-300">
                <Trophy className="w-3.5 h-3.5" />
                {trophyScore}
              </span>
              <span className="flex items-center gap-1 text-yellow-200">
                <Crown className="w-3.5 h-3.5 text-orange-400" />
                Lv.{levelInfo.level}
              </span>
            </button>
          </div>
        </div>

        {/* Top-Right Currency, Account & Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end">
          {/* Coins Box */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenShop();
            }}
            className="h-10 sm:h-11 rounded-2xl bg-slate-950/75 border-2 border-slate-950 pl-2 pr-1.5 flex items-center gap-1.5 sm:gap-2 shadow-lg hover:bg-slate-900/90 transition"
            title="Open Shop"
          >
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-fuchsia-400 to-purple-600 border border-slate-950 flex items-center justify-center shadow">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </span>
            <span className="font-mono-nums text-xs sm:text-base font-bold text-white px-0.5">
              {profile.coins}
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500 border border-slate-950 flex items-center justify-center text-white shadow">
              <Plus className="w-4 h-4 stroke-[3]" />
            </span>
          </button>

          {/* Crowns Box */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenMissions();
            }}
            className="h-10 sm:h-11 rounded-2xl bg-slate-950/75 border-2 border-slate-950 pl-2 pr-1.5 flex items-center gap-1.5 sm:gap-2 shadow-lg hover:bg-slate-900/90 transition"
            title="View Crowns & Missions"
          >
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 border border-slate-950 flex items-center justify-center shadow">
              <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-200" />
            </span>
            <span className="font-mono-nums text-xs sm:text-base font-bold text-white px-0.5">
              {profile.crowns}
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500 border border-slate-950 flex items-center justify-center text-white shadow">
              <Plus className="w-4 h-4 stroke-[3]" />
            </span>
          </button>

          {/* Account / Sign-In */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenAuth();
            }}
            className="h-10 sm:h-11 px-2.5 sm:px-3 rounded-2xl arcade-btn-blue text-white text-xs font-bold flex items-center gap-1.5"
            title={session ? `Signed in as ${session.nickname}` : 'Sign In'}
          >
            <UserCircle2
              className={`w-5 h-5 ${session ? 'text-emerald-300' : 'text-white'}`}
            />
            <span className="hidden md:inline whitespace-nowrap">
              {session ? session.nickname : 'Sign In'}
            </span>
          </button>

          {/* Settings Gear */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl arcade-btn-blue text-white flex items-center justify-center"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </motion.header>

      {/* MIDDLE ROW: LEFT ICON DOCK + CENTER LOGO/STAGE + RIGHT EVENT CARDS */}
      <div className="flex-1 flex items-center justify-between gap-2 sm:gap-4 my-2 min-h-0 relative">
        {/* Left Vertical Navigation Rail */}
        <motion.nav
          aria-label="Lobby Actions"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
          className="pointer-events-auto flex flex-col gap-2 sm:gap-2.5 z-10 shrink-0"
        >
          {/* Shop (Yellow featured button) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenShop();
            }}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl arcade-btn-yellow flex flex-col items-center justify-center gap-0.5 text-white transition"
          >
            <Store className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow-[0_2px_0_#78350f]" />
            <span className="font-display text-[11px] sm:text-xs font-bold arcade-stroke-sm">
              Shop
            </span>
          </button>

          {/* Customize / Locker */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenCharacters();
            }}
            className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl arcade-btn-blue flex flex-col items-center justify-center gap-0.5 text-white transition"
          >
            <Shirt className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-300 drop-shadow-[0_2px_0_#091d42]" />
            <span className="font-display text-[11px] sm:text-xs font-bold arcade-stroke-sm">
              Customize
            </span>
          </button>

          {/* Ranking / Leaderboard */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLeaderboard();
            }}
            className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl arcade-btn-blue flex flex-col items-center justify-center gap-0.5 text-white transition"
          >
            <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300 drop-shadow-[0_2px_0_#091d42]" />
            <span className="font-display text-[11px] sm:text-xs font-bold arcade-stroke-sm">
              Ranking
            </span>
          </button>

          {/* Missions + Daily Rewards */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenMissions();
            }}
            className="relative w-16 h-14 sm:w-20 sm:h-16 rounded-2xl arcade-btn-blue flex flex-col items-center justify-center gap-0.5 text-white transition"
          >
            {claimableCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 border-2 border-slate-950 font-mono-nums text-[11px] font-bold text-white flex items-center justify-center shadow">
                {claimableCount}
              </span>
            )}
            <Trophy className="w-6 h-6 sm:w-7 sm:h-7 text-yellow-300 drop-shadow-[0_2px_0_#091d42]" />
            <span className="font-display text-[11px] sm:text-xs font-bold arcade-stroke-sm">
              Missions
            </span>
          </button>

          {/* Friends / Online Party */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenMultiplayer('browse');
            }}
            className="relative w-16 h-14 sm:w-20 sm:h-16 rounded-2xl arcade-btn-blue flex flex-col items-center justify-center gap-0.5 text-white transition"
          >
            {serverAvailability === 'online' && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-500 border-2 border-slate-950 text-[9px] font-bold text-slate-950 shadow">
                LIVE
              </span>
            )}
            <Users className="w-6 h-6 sm:w-7 sm:h-7 text-pink-300 drop-shadow-[0_2px_0_#091d42]" />
            <span className="font-display text-[11px] sm:text-xs font-bold arcade-stroke-sm">
              Friends
            </span>
          </button>
        </motion.nav>

        {/* Center-Top Title Logo above the Live 3D Character Podium */}
        <div className="pointer-events-none absolute inset-x-0 top-1 sm:top-2 flex flex-col items-center sm:items-start sm:left-28 md:left-32 lg:left-36">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center sm:items-start select-none"
          >
            <div className="flex items-center gap-1.5">
              <span className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white arcade-stroke">
                RUMBLE
              </span>
              <Crown className="w-6 h-6 sm:w-8 sm:h-8 text-amber-300 fill-amber-400 drop-shadow-[0_3px_0_#0f172a] -rotate-12 -mt-2" />
            </div>
            <div className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-amber-300 arcade-stroke -mt-1.5 sm:-mt-2.5 -rotate-1">
              CLUB
            </div>
            {character.abilityId !== 'none' && (
              <div className="mt-1.5 px-3 py-0.5 rounded-lg bg-slate-950/65 border border-white/20 text-[11px] font-bold text-amber-200 backdrop-blur-xs">
                {character.name} · {character.abilityName}
              </div>
            )}
          </motion.div>
        </div>

        {/* Right Stack: Special Event, Tournaments, Challenges */}
        <motion.aside
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="pointer-events-auto hidden md:flex flex-col gap-2.5 w-60 lg:w-64 z-10 shrink-0"
        >
          {/* Special Event Card */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenModePicker();
            }}
            className="rounded-2xl arcade-card-magenta overflow-hidden text-left hover:brightness-110 transition shadow-xl"
          >
            <div className="px-3 py-1 bg-gradient-to-r from-pink-500 to-fuchsia-600 border-b border-slate-950 flex items-center justify-between text-[11px] font-display font-bold text-white">
              <span className="arcade-stroke-sm">
                {randomMapEnabled ? 'Random Map Roll' : 'Selected Arena'}
              </span>
              <span className="flex items-center gap-1 text-pink-100">
                <Clock className="w-3 h-3" />
                {randomMapEnabled ? `${MAPS.length} Maps` : 'Fixed'}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display font-bold text-base text-white arcade-stroke-sm truncate">
                  {randomMapEnabled ? 'Random Roll!' : activeMap.name}
                </div>
                <div className="text-[11px] font-semibold text-fuchsia-200 truncate">
                  {randomMapEnabled ? 'Rolls on Game Start' : activeMap.subtitle}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {randomMapEnabled ? (
                  <Dices className="w-7 h-7 text-amber-300 drop-shadow" />
                ) : (
                  <Rocket className="w-7 h-7 text-amber-300 drop-shadow" />
                )}
                <ChevronRight className="w-4 h-4 text-white" />
              </div>
            </div>
          </button>

          {/* Tournaments / Mode Card */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenModePicker();
            }}
            className="rounded-2xl arcade-card-cobalt overflow-hidden text-left hover:brightness-110 transition shadow-xl"
          >
            <div className="px-3 py-1 bg-gradient-to-r from-sky-500 to-blue-600 border-b border-slate-950 flex items-center justify-between text-[11px] font-display font-bold text-white">
              <span className="arcade-stroke-sm">Tournaments</span>
              <span className="text-sky-100">{activeMode.playerCount} Players</span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Trophy className="w-6 h-6 text-amber-300 shrink-0 drop-shadow" />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-white arcade-stroke-sm truncate">
                    {activeMode.name}
                  </div>
                  <div className="text-[10px] font-semibold text-sky-200 truncate">
                    {activeMode.rounds} {activeMode.rounds === 1 ? 'Round' : 'Rounds'} · Change
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white shrink-0" />
            </div>
          </button>

          {/* Challenges Card */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenMissions();
            }}
            className="rounded-2xl arcade-card-magenta overflow-hidden text-left hover:brightness-110 transition shadow-xl"
          >
            <div className="px-3 py-1 bg-gradient-to-r from-violet-500 to-purple-700 border-b border-slate-950 flex items-center gap-1.5 text-[11px] font-display font-bold text-white">
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <span className="arcade-stroke-sm">Challenges</span>
            </div>
            <div className="px-3.5 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white truncate">
                  {activeChallenge.mission.title}
                </span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-300 shrink-0">
                  {activeChallenge.current}/{activeChallenge.mission.target}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-950/80 border border-slate-950 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-pink-400 to-amber-300 transition-all duration-300"
                  style={{ width: `${activeChallenge.pct}%` }}
                />
              </div>
            </div>
          </button>
        </motion.aside>
      </div>

      {/* BOTTOM BAR */}
      <motion.footer
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
        className="pointer-events-auto flex flex-wrap items-end justify-between gap-3 pt-1"
      >
        {/* Bottom-Left: ARENA PASS */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenMissions();
          }}
          className="relative rounded-2xl arcade-panel-blue px-3.5 py-2.5 flex items-center gap-3 min-w-[220px] sm:min-w-[270px] hover:brightness-105 transition text-left"
        >
          {dailyReady && (
            <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 border-2 border-slate-950 text-white font-display font-bold text-xs flex items-center justify-center shadow">
              !
            </span>
          )}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-slate-950 flex items-center justify-center text-slate-950 shrink-0 shadow">
            <Ticket className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm sm:text-base font-bold text-white arcade-stroke-sm">
                ARENA PASS
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 border border-slate-950 font-mono-nums text-[11px] font-bold text-slate-950">
                Lv.{levelInfo.level}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
              <div className="flex-1 h-2.5 rounded-full bg-slate-950/75 border border-slate-950 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-orange-400"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
              <span className="font-mono-nums text-[10px] font-bold text-sky-100 shrink-0">
                {levelInfo.xpIntoLevel}/{levelInfo.xpForNextLevel}
              </span>
            </div>
          </div>
        </button>

        {/* Bottom-Right: Mode Switcher, Party, Create Room & Big Yellow PLAY */}
        <div className="flex items-end gap-2 sm:gap-3 ml-auto flex-wrap justify-end">
          {/* Quick Mode/Map Picker Button (always visible including mobile) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenModePicker();
            }}
            className="h-12 sm:h-14 px-3 sm:px-3.5 rounded-2xl arcade-btn-blue text-white flex items-center gap-2 text-xs font-bold"
            title="Select Mode & Arena"
          >
            <Gamepad2 className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="text-left leading-tight hidden sm:block">
              <div className="font-display text-xs arcade-stroke-sm truncate max-w-[110px]">
                {activeMode.name}
              </div>
              <div className="text-[10px] text-sky-100 truncate max-w-[110px]">
                {randomMapEnabled ? 'Random Map Roll' : activeMap.name}
              </div>
            </div>
          </button>

          {/* Party (Quick Online / Browse Rooms) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              onOpenMultiplayer('browse');
            }}
            className="h-12 sm:h-14 px-3.5 sm:px-4 rounded-2xl arcade-btn-blue text-white flex flex-col items-center justify-center"
          >
            <Users className="w-5 h-5 text-amber-300" />
            <span className="font-display text-[11px] font-bold arcade-stroke-sm leading-none mt-0.5">
              Party
            </span>
          </button>

          {/* Create Room */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              onOpenMultiplayer('create');
            }}
            className="h-12 sm:h-14 px-3.5 sm:px-4 rounded-2xl arcade-btn-blue text-white flex flex-col items-center justify-center"
          >
            <UserPlus className="w-5 h-5 text-sky-200" />
            <span className="font-display text-[11px] font-bold arcade-stroke-sm leading-none mt-0.5 whitespace-nowrap">
              Create Room
            </span>
          </button>

          {/* Big Yellow PLAY Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              onPlaySolo();
            }}
            className="h-14 sm:h-16 px-7 sm:px-10 rounded-2xl arcade-btn-yellow text-white font-display font-bold text-2xl sm:text-3xl arcade-stroke flex items-center justify-center gap-2.5 transition"
          >
            <span>Play</span>
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white text-slate-950 drop-shadow-[0_2px_0_#0f172a]" />
          </button>
        </div>
      </motion.footer>

      {/* Clean Credits Footer Strip (replays entry animation on click) */}
      <div className="pointer-events-auto flex justify-center pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onReplayIntro?.();
          }}
          className="px-3 py-1 rounded-lg bg-slate-950/60 hover:bg-slate-950/80 text-[11px] sm:text-xs font-medium text-sky-100/90 hover:text-amber-300 transition flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 backdrop-blur-xs"
          title="Replay Entry Animation & Credits"
        >
          <span>Developer &amp; Coder: <strong className="text-white">Sahil</strong></span>
          <span aria-hidden="true" className="text-sky-300/60">·</span>
          <span>Characters Designer: <strong className="text-amber-300">Shreyanshi</strong></span>
        </button>
      </div>
    </div>
  );
};
