import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  LogIn,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Timer,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import type {
  AuthSession,
  GameModeId,
  MapId,
  MultiplayerRoomState,
  MultiplayerRoomSummary,
  PlayerProfile,
} from '../game-state/types';
import { GAME_MODES, MAPS, getMapById, getSkinById } from '../game-state/gameData';
import { colyseusClient } from '../multiplayer/colyseusClient';
import type { ServerAvailability } from '../multiplayer/config';
import { soundEngine } from '../audio/soundEngine';

interface MultiplayerLobbyProps {
  profile: PlayerProfile;
  session: AuthSession | null;
  room: MultiplayerRoomState | null;
  roomsList: MultiplayerRoomSummary[];
  serverAvailability: ServerAvailability;
  initialMode?: GameModeId;
  initialMap?: MapId;
  initialFocus?: 'browse' | 'create';
  errorMsg: string | null;
  onGoogleLogin: (nickname?: string) => Promise<void>;
  onGuestLogin: (nickname: string) => Promise<void>;
  onPlayOffline: () => void;
  onClearError: () => void;
  onBack: () => void;
}

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  profile,
  session,
  room,
  roomsList,
  serverAvailability,
  initialMode = 'race',
  initialMap = 'sky-rush',
  initialFocus = 'browse',
  errorMsg,
  onGoogleLogin,
  onGuestLogin,
  onPlayOffline,
  onClearError,
  onBack,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [createMode, setCreateMode] = useState<GameModeId>(
    initialMode === 'practice' ? 'race' : initialMode
  );
  const [createMap, setCreateMap] = useState<MapId>(initialMap);
  const [fillBots, setFillBots] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState(profile.nickname || 'Challenger');
  const [authError, setAuthError] = useState<string | null>(null);
  const highlightCreate = initialFocus === 'create';

  useEffect(() => {
    void colyseusClient.connect();
    const timer = window.setInterval(() => {
      if (!room && colyseusClient.getAvailability() === 'online') {
        void colyseusClient.requestRoomsList();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [room]);

  const activePlayerId = session?.playerId ?? profile.playerId;
  const localPlayer = room?.players.find((p) => !p.isBot && p.id === activePlayerId);
  const isHost = room ? room.hostId === activePlayerId : false;
  const humanPlayers = room ? room.players.filter((p) => !p.isBot) : [];
  const connectedHumans = humanPlayers.filter((p) => p.connected);
  const canHostStart = room ? connectedHumans.length >= room.minPlayers : false;

  const copyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const runAction = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    onClearError();
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/92 p-4 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (room) {
                  void colyseusClient.leaveRoom();
                } else {
                  onBack();
                }
              }}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                {room ? `Room ${room.roomCode}` : 'Online Multiplayer'}
              </h1>
              <p className="text-xs text-slate-400">
                {serverAvailability === 'online'
                  ? 'Colyseus WebSocket Server · Server-Authoritative (Up to 20 Players)'
                  : serverAvailability === 'checking'
                  ? 'Checking multiplayer server availability...'
                  : 'Multiplayer server not detected — Offline Practice Mode is ready'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {session && (
              <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-300">
                {session.nickname}{' '}
                <span className="text-emerald-400">
                  ({session.authType === 'google' ? 'Google' : 'Guest'})
                </span>
              </div>
            )}

            {room && (
              <button
                type="button"
                onClick={copyCode}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-mono-nums font-bold flex items-center gap-2 transition"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-amber-400" />
                )}
                <span>{copied ? 'Copied!' : `Code: ${room.roomCode}`}</span>
              </button>
            )}
          </div>
        </div>

        {(errorMsg || authError) && (
          <div className="mb-5 rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 flex items-center justify-between text-sm text-rose-200">
            <span>{errorMsg || authError}</span>
            <button
              type="button"
              onClick={() => {
                onClearError();
                setAuthError(null);
              }}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Server Availability Gate when not currently inside a room */}
        {!room && serverAvailability === 'checking' ? (
          <div className="max-w-md mx-auto py-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto" />
            <h2 className="font-display text-xl font-bold">Checking Multiplayer Server...</h2>
            <p className="text-xs text-slate-400">
              Looking for a local or configured Colyseus server. You can play Offline Practice Mode anytime.
            </p>
          </div>
        ) : !room && serverAvailability === 'offline' ? (
          <div className="max-w-lg mx-auto py-6 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-400 flex items-center justify-center mx-auto">
              <WifiOff className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold">Multiplayer Server Not Running</h2>
              <p className="text-sm text-slate-300">
                No deployed Colyseus backend is currently reachable. Online rooms are ready whenever you start or deploy the server, and full 3D Offline Practice Mode works right now with zero server setup.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 text-left text-xs text-slate-400 space-y-1.5">
              <div className="font-bold text-slate-200">Optional Local / Deployment Setup:</div>
              <p>
                Run <code className="text-sky-400">npm run dev</code> for full-stack local play, or deploy the standalone server and optionally set{' '}
                <code className="text-sky-400">VITE_COLYSEUS_URL</code> on the frontend.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onPlayOffline();
                }}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Offline Practice Now</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  void colyseusClient.checkAvailability();
                }}
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Connection</span>
              </button>
            </div>
          </div>
        ) : !session ? (
          <div className="max-w-md mx-auto py-6 space-y-4">
            <div className="text-center space-y-1 mb-4">
              <h2 className="font-display text-2xl font-bold">Sign In to Play Online</h2>
              <p className="text-xs text-slate-400">
                Choose Google Sign-In to save your career profile in the cloud, or enter immediately as a Guest.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Challenger Username
              </label>
              <input
                type="text"
                maxLength={20}
                value={guestNameInput}
                onChange={(e) => setGuestNameInput(e.target.value)}
                placeholder="Enter Display Name"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  try {
                    await onGoogleLogin(guestNameInput.trim() || undefined);
                  } catch (err: any) {
                    setAuthError(err?.message || 'Google login failed.');
                  }
                })
              }
              className="w-full py-3 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow transition"
            >
              <Shield className="w-4 h-4 text-sky-600" />
              <span>{busy ? 'Signing In...' : 'Sign In with Google'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  try {
                    await onGuestLogin(guestNameInput.trim() || 'GuestRunner');
                  } catch (err: any) {
                    setAuthError(err?.message || 'Guest login failed.');
                  }
                })
              }
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <LogIn className="w-4 h-4" />
              <span>Continue as Guest</span>
            </button>
          </div>
        ) : !room ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Quick Match, Join Code, Create Room */}
            <div className="lg:col-span-5 space-y-5">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  soundEngine.playClick();
                  void runAction(() =>
                    colyseusClient.quickJoin(
                      {
                        characterId: profile.equippedCharacterId,
                        skinId: profile.equippedSkinId,
                        hatId: profile.equippedHatId,
                        costumeId: profile.equippedCostumeId,
                        faceId: profile.equippedFaceId,
                        celebrationId: profile.equippedCelebrationId,
                        victoryPoseId: profile.equippedVictoryPoseId,
                      },
                      fillBots
                    )
                  );
                }}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-60 text-slate-950 font-display font-bold text-lg flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Zap className="w-5 h-5" />
                <span>{busy ? 'Matchmaking...' : 'Quick Matchmaking'}</span>
              </button>

              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                <h3 className="text-sm font-bold mb-2.5">Join by Room Code</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ENTER CODE"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm font-mono-nums uppercase focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    disabled={busy || joinCode.trim().length < 4}
                    onClick={() => {
                      soundEngine.playClick();
                      void runAction(() =>
                        colyseusClient.joinRoom(joinCode.trim(), {
                          characterId: profile.equippedCharacterId,
                          skinId: profile.equippedSkinId,
                          hatId: profile.equippedHatId,
                          costumeId: profile.equippedCostumeId,
                          faceId: profile.equippedFaceId,
                          celebrationId: profile.equippedCelebrationId,
                          victoryPoseId: profile.equippedVictoryPoseId,
                        })
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition"
                  >
                    Join
                  </button>
                </div>
              </div>

              <div
                className={`rounded-2xl bg-slate-950 p-4 space-y-3 border ${
                  highlightCreate ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-slate-800'
                }`}
              >
                <h3 className="text-sm font-bold">Create Arena Room</h3>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Game Mode</label>
                  <select
                    value={createMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as GameModeId;
                      setCreateMode(nextMode);
                      const meta = GAME_MODES.find((g) => g.id === nextMode);
                      if (meta) setCreateMap(meta.defaultMap);
                    }}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
                  >
                    {GAME_MODES.filter((m) => m.id !== 'practice').map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Starting Arena</label>
                  <select
                    value={createMap}
                    onChange={(e) => setCreateMap(e.target.value as MapId)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
                  >
                    {MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
                  <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-sky-400" />
                    Fill Empty Slots with AI Bots
                  </span>
                  <input
                    type="checkbox"
                    checked={fillBots}
                    onChange={(e) => setFillBots(e.target.checked)}
                    className="w-4 h-4 accent-sky-400"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    soundEngine.playClick();
                    void runAction(() =>
                      colyseusClient.createRoom(
                        {
                          characterId: profile.equippedCharacterId,
                          skinId: profile.equippedSkinId,
                          hatId: profile.equippedHatId,
                          costumeId: profile.equippedCostumeId,
                          faceId: profile.equippedFaceId,
                          celebrationId: profile.equippedCelebrationId,
                          victoryPoseId: profile.equippedVictoryPoseId,
                        },
                        createMode,
                        createMap,
                        fillBots
                      )
                    );
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Room</span>
                </button>
              </div>
            </div>

            {/* Right: Open Rooms List */}
            <div className="lg:col-span-7 flex flex-col rounded-2xl bg-slate-950 border border-slate-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span>Live Rooms ({roomsList.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => void colyseusClient.requestRoomsList()}
                  className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {roomsList.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-slate-400">
                  <p className="text-sm font-medium text-slate-300 mb-1">No active rooms right now</p>
                  <p className="text-xs max-w-xs">
                    Create a room or click Quick Matchmaking to open a fresh 20-player Colyseus lobby!
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 overflow-y-auto max-h-80">
                  {roomsList.map((r) => {
                    const map = getMapById(r.mapId);
                    return (
                      <div
                        key={r.roomCode}
                        className="rounded-xl bg-slate-900 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-sm">
                            {r.hostName}&apos;s Room ·{' '}
                            <span className="font-mono-nums text-sky-400">{r.roomCode}</span>
                          </div>
                          <div className="text-xs text-slate-400">
                            {map.name} · {r.mode.toUpperCase()} ·{' '}
                            {r.status === 'waiting' ? 'Open Lobby' : 'In Match'}
                            {r.fillBots ? ' · AI Fill On' : ' · Humans Only'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono-nums text-xs font-bold text-slate-300">
                            {r.humanCount ?? r.playerCount}/{r.maxPlayers}
                          </span>
                          <button
                            type="button"
                            disabled={busy || r.status !== 'waiting' || r.playerCount >= r.maxPlayers}
                            onClick={() => {
                              soundEngine.playClick();
                              void runAction(() =>
                                colyseusClient.joinRoom(r.roomCode, {
                                  characterId: profile.equippedCharacterId,
                                  skinId: profile.equippedSkinId,
                                  hatId: profile.equippedHatId,
                                  costumeId: profile.equippedCostumeId,
                                  faceId: profile.equippedFaceId,
                                  celebrationId: profile.equippedCelebrationId,
                                  victoryPoseId: profile.equippedVictoryPoseId,
                                })
                              );
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Inside Active Room */
          <div className="space-y-4">
            {room.lobbyCountdown >= 0 && (
              <div className="rounded-2xl bg-amber-400/15 border border-amber-400/50 px-5 py-3 flex items-center justify-between text-amber-200">
                <div className="flex items-center gap-2.5 font-display font-bold text-lg">
                  <Timer className="w-5 h-5 text-amber-400" />
                  <span>All players ready! Match starting in {room.lobbyCountdown}s...</span>
                </div>
                <span className="text-xs text-amber-300">Cancel Ready to pause</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-300">
                    Online Players ({connectedHumans.length} / {room.maxPlayers})
                    {room.fillBots && (
                      <span className="ml-2 text-xs text-sky-400 font-normal">
                        + AI Bots will fill empty slots on start
                      </span>
                    )}
                  </h3>
                  <span className="text-xs text-slate-400">Min players: {room.minPlayers}</span>
                </div>

                <div className="rounded-2xl bg-slate-950 border border-slate-800 divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
                  {room.players.map((p) => {
                    const skin = getSkinById(p.skinId);
                    return (
                      <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: skin.primaryColor }}
                          />
                          <span className="text-sm font-semibold truncate">
                            {p.name} {p.id === activePlayerId && !p.isBot ? '(You)' : ''}
                          </span>
                          {p.isBot ? (
                            <span className="text-[11px] font-bold text-sky-400 shrink-0">
                              AI BOT
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 shrink-0 uppercase">
                              {p.authType}
                            </span>
                          )}
                          {p.isHost && (
                            <span className="text-[11px] font-bold text-amber-400 shrink-0">
                              HOST
                            </span>
                          )}
                          {!p.connected && !p.isBot && (
                            <span className="text-[11px] font-bold text-rose-400 flex items-center gap-1 shrink-0">
                              <WifiOff className="w-3 h-3" /> Reconnecting
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            p.ready ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {p.ready ? 'Ready' : 'Not Ready'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                  <h3 className="text-sm font-bold">Match Settings</h3>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Mode</label>
                    <select
                      disabled={!isHost}
                      value={room.mode}
                      onChange={(e) =>
                        colyseusClient.configureRoom(
                          e.target.value as GameModeId,
                          room.mapId,
                          room.fillBots
                        )
                      }
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm disabled:opacity-60"
                    >
                      {GAME_MODES.filter((m) => m.id !== 'practice').map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Arena</label>
                    <select
                      disabled={!isHost}
                      value={room.mapId}
                      onChange={(e) =>
                        colyseusClient.configureRoom(
                          room.mode,
                          e.target.value as MapId,
                          room.fillBots
                        )
                      }
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm disabled:opacity-60"
                    >
                      {MAPS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
                    <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5 text-sky-400" />
                      Fill Empty Slots with AI Bots
                    </span>
                    <input
                      type="checkbox"
                      disabled={!isHost}
                      checked={room.fillBots}
                      onChange={(e) =>
                        colyseusClient.configureRoom(room.mode, room.mapId, e.target.checked)
                      }
                      className="w-4 h-4 accent-sky-400 disabled:opacity-50"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      colyseusClient.setReady(!localPlayer?.ready);
                    }}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition ${
                      localPlayer?.ready
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    {localPlayer?.ready ? 'Ready! (Click to Cancel)' : 'Mark Ready'}
                  </button>

                  {isHost ? (
                    <button
                      type="button"
                      disabled={!canHostStart}
                      onClick={() => {
                        soundEngine.playClick();
                        colyseusClient.startMatch();
                      }}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-45 text-slate-950 font-display font-bold text-lg flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      <span>
                        {canHostStart
                          ? 'Start Online Match'
                          : `Waiting for ${room.minPlayers}+ Players`}
                      </span>
                    </button>
                  ) : (
                    <div className="text-center text-xs text-slate-400 py-2">
                      Mark Ready to trigger lobby countdown or wait for host...
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      void colyseusClient.leaveRoom();
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-200 font-semibold text-sm transition"
                  >
                    Leave Room
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
