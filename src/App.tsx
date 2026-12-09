import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  ACCESSORIES,
  BOT_NAMES,
  CELEBRATIONS,
  COSTUMES,
  FACE_DESIGNS,
  GAME_MODES,
  RACE_COURSE_MAP_IDS,
  SKINS,
  getCharacterById,
  getLevelFromXp,
  getMapById,
  rollRandomMapId,
} from './game-state/gameData';
import {
  type ParticipantStatus,
  applyAbilityEvent,
  clearAbilityBus,
  subscribeAbilityEvents,
} from './characters/abilityBus';
import type {
  AuthSession,
  CharacterAnimState,
  DailyShopCatalog,
  GameModeId,
  GameSettings,
  InputState,
  LeaderboardEntry,
  MapId,
  MatchPhase,
  MultiplayerRoomState,
  MultiplayerRoomSummary,
  ParticipantState,
  PlayerProfile,
} from './game-state/types';
import {
  appendMatchHistoryEntry,
  applyOfflineDailyReward,
  applyOfflineShopPurchase,
  loadLeaderboard,
  loadProfile,
  loadSettings,
  normalizeProfile,
  recordBestTime,
  saveProfile,
  saveSettings,
} from './game-state/storage';
import { soundEngine } from './audio/soundEngine';
import { colyseusClient } from './multiplayer/colyseusClient';
import { authClient } from './multiplayer/authClient';
import { probeMultiplayerBackend, type ServerAvailability } from './multiplayer/config';
import {
  auth,
  fetchCloudLeaderboard,
  loadOrCreateCloudProfile,
  onAuthStateChanged,
  saveCloudProfile,
  type User,
} from './firebase';
import { BotConfig, GameCanvas } from './scenes/GameCanvas';
import { COURSE_DATA } from './scenes/levelDefinitions';
import { MainMenu } from './UI/MainMenu';
import { EntrySplash } from './UI/EntrySplash';
import { GameHUD } from './UI/GameHUD';
import { ResultsOverlay } from './UI/ResultsOverlay';
import { MultiplayerLobby } from './UI/MultiplayerLobby';
import { AuthModal } from './UI/AuthModal';
import { ProfileModal } from './UI/ProfileModal';
import { MissionsModal, ModeAndMapModal } from './UI/MissionsAndModeModals';
import { LoadingScreen } from './components/LoadingScreen';
import { MobileControls } from './components/MobileControls';
import {
  CharacterModal,
  LeaderboardModal,
  SettingsModal,
  ShopModal,
} from './components/Modals';

const SURVIVAL_CANDIDATE_MAPS: MapId[] = [
  'lava-land',
  'jungle-run',
  'ice-kingdom',
  'cyber-city',
];

function buildBotsForRound(
  count: number,
  mapId: MapId,
  mode: GameModeId,
  existingBots?: BotConfig[]
): BotConfig[] {
  const isSurvival = Boolean(COURSE_DATA[mapId]?.isSurvivalArena);
  const list: BotConfig[] = [];
  for (let i = 0; i < count; i++) {
    const prev = existingBots?.[i];
    const col = (i + 1) % 5;
    const row = Math.floor((i + 1) / 5);
    const sx = isSurvival ? ((i % 4) - 1.5) * 3.2 : (col - 2) * 2.4;
    const sz = isSurvival ? (Math.floor(i / 4) - 2) * 2.6 : 4 + row * 2.2;
    const sy = isSurvival ? 4.2 : 2;

    const hats = ACCESSORIES.filter((a) => a.type === 'hat');
    const posterChars = [
      'char-arman',
      'char-zishan',
      'char-golu',
      'char-shreyanshi',
      'char-kritika',
      'char-shadow-ninja',
      'char-cyber-max',
      'char-dragon-boy',
      'char-panda-boy',
      'char-kanish',
      'char-king-gamer',
      'char-clown',
      'char-disha',
      'char-wolf-boy',
      'char-space-hero',
      'char-samurai',
      'char-santa',
      'char-agent-47',
      'char-mahi',
      'char-classic',
    ];
    const defaultBotChar = posterChars[i % posterChars.length];
    list.push({
      id: prev?.id ?? `bot-${i + 1}`,
      name: prev?.name ?? BOT_NAMES[i % BOT_NAMES.length],
      characterId: prev?.characterId ?? defaultBotChar,
      skinId: prev?.skinId ?? SKINS[(i + 2) % SKINS.length].id,
      hatId: prev?.hatId ?? hats[i % hats.length].id,
      costumeId: prev?.costumeId ?? COSTUMES[i % COSTUMES.length].id,
      faceId: prev?.faceId ?? FACE_DESIGNS[i % FACE_DESIGNS.length].id,
      celebrationId: prev?.celebrationId ?? CELEBRATIONS[i % CELEBRATIONS.length].id,
      team: mode === 'team' ? (i % 2 === 0 ? 'blue' : 'red') : null,
      spawnPos: [sx, sy, sz],
      laneOffset: ((i % 5) - 2) * 1.4,
      speedFactor: 0.78 + ((i * 17) % 35) / 100,
    });
  }
  return list;
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [phase, setPhase] = useState<MatchPhase>('menu');
  const [showEntryIntro, setShowEntryIntro] = useState(true);
  const [selectedMode, setSelectedMode] = useState<GameModeId>('race');
  const [selectedMap, setSelectedMap] = useState<MapId>('sky-rush');
  const [randomMapEnabled, setRandomMapEnabled] = useState(true);
  const [isRollingRandomMap, setIsRollingRandomMap] = useState(false);

  // Active match state
  const [activeMode, setActiveMode] = useState<GameModeId>('race');
  const [activeMap, setActiveMap] = useState<MapId>('sky-rush');
  const [roundNumber, setRoundNumber] = useState(1);
  const [totalRounds, setTotalRounds] = useState(3);
  const [matchKey, setMatchKey] = useState(1);
  const [countdown, setCountdown] = useState(3);
  const [timeRemaining, setTimeRemaining] = useState(90);

  const [localQualified, setLocalQualified] = useState(false);
  const [localEliminated, setLocalEliminated] = useState(false);
  const [localRank, setLocalRank] = useState<number | null>(null);
  const [localFinishTimeMs, setLocalFinishTimeMs] = useState<number | null>(null);
  const [checkpointIndex, setCheckpointIndex] = useState(0);

  const [bots, setBots] = useState<BotConfig[]>([]);
  const [botStates, setBotStates] = useState<
    Record<
      string,
      { qualified: boolean; eliminated: boolean; finishRank: number | null; finishTimeMs: number | null; z: number }
    >
  >({});

  const [coinsEarned, setCoinsEarned] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [crownsEarned, setCrownsEarned] = useState(0);
  const [leveledUp, setLeveledUp] = useState(false);
  const [dailyShop, setDailyShop] = useState<DailyShopCatalog | null>(null);
  const [feedMessage, setFeedMessage] = useState<string | null>(null);
  const [abilityCooldown, setAbilityCooldown] = useState(0);
  const [localEffectStatus, setLocalEffectStatus] = useState<ParticipantStatus>({
    blinded: false,
    shaken: false,
    trappedInBalloon: false,
    vanished: false,
    turboBoosting: false,
    speedBoosted: false,
    zeroGravity: false,
    howlHighlighted: false,
    howlRadar: false,
    wobbled: false,
    snowSlipped: false,
    distractTarget: null,
    shieldType: null,
  });
  const [isMuted, setIsMuted] = useState(false);

  // Spectator Camera state
  const [spectatorIndex, setSpectatorIndex] = useState(0);
  const [spectatorOverview, setSpectatorOverview] = useState(false);
  const [spectatorLabel, setSpectatorLabel] = useState<string | null>(null);

  // Modals
  const [openModal, setOpenModal] = useState<
    'characters' | 'shop' | 'profile' | 'leaderboard' | 'settings' | 'auth' | 'modes' | 'missions' | null
  >(null);
  const [mpInitialFocus, setMpInitialFocus] = useState<'browse' | 'create'>('browse');

  // Auth & Cloud Leaderboard state
  const [session, setSession] = useState<AuthSession | null>(() => authClient.getSession());
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Colyseus Multiplayer state
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpRoomsList, setMpRoomsList] = useState<MultiplayerRoomSummary[]>([]);
  const [serverAvailability, setServerAvailability] = useState<ServerAvailability>(() =>
    colyseusClient.getAvailability()
  );
  const [mpError, setMpError] = useState<string | null>(null);

  const isMultiplayerMatch = mpRoom !== null && phase !== 'menu' && phase !== 'multiplayer-browser';

  const inputRef = useRef<InputState>({
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
    divePressed: false,
    abilityPressed: false,
    abilityQueued: false,
    cameraYaw: 0,
    cameraPitch: 0.42,
  });

  const keysPressedRef = useRef<Set<string>>(new Set());
  const roundStartMsRef = useRef<number>(0);
  const localProgressZRef = useRef<number>(4);
  const finishHandledRef = useRef<boolean>(false);
  const loadingTimerRef = useRef<number | null>(null);
  const profileRef = useRef<PlayerProfile>(profile);
  const googleUserRef = useRef<User | null>(googleUser);
  const sessionRef = useRef<AuthSession | null>(session);
  const prevMpRoundRef = useRef<string>('');
  const googleSignInInFlightRef = useRef<boolean>(false);
  const localQualifiedRef = useRef<boolean>(false);
  const localEliminatedRef = useRef<boolean>(false);
  const checkpointIndexRef = useRef<number>(0);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    googleUserRef.current = googleUser;
  }, [googleUser]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const updateProfile = useCallback((rawNext: PlayerProfile) => {
    const next = normalizeProfile(rawNext);
    const prevName = profileRef.current.nickname;
    profileRef.current = next;
    setProfile(next);
    saveProfile(next);

    if (googleUserRef.current) {
      void saveCloudProfile(googleUserRef.current, next).catch((err) => {
        console.warn('Cloud profile sync warning:', err);
      });
    }
    if (sessionRef.current && next.nickname !== prevName) {
      void authClient.renameSession(next.nickname).catch(() => {});
    }
  }, []);

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    soundEngine.setVolumes(next.musicVolume, next.sfxVolume);
  }, []);

  useEffect(() => {
    soundEngine.setVolumes(
      isMuted ? 0 : settings.musicVolume,
      isMuted ? 0 : settings.sfxVolume
    );
  }, [isMuted, settings.musicVolume, settings.sfxVolume]);

  // Music manager
  useEffect(() => {
    if (phase === 'menu' || phase === 'multiplayer-browser' || phase === 'multiplayer-room') {
      soundEngine.startMusic('menu');
    } else if (phase === 'playing' || phase === 'countdown') {
      soundEngine.startMusic(
        activeMode === 'final' || activeMap === 'lava-land' || (roundNumber >= totalRounds && totalRounds > 1)
          ? 'final'
          : 'race'
      );
    } else if (phase === 'victory' || phase === 'eliminated' || phase === 'round-results') {
      soundEngine.stopMusic();
    }
  }, [phase, activeMap, activeMode, roundNumber, totalRounds]);

  // Auth & Firebase session synchronization
  useEffect(() => {
    const unsubSession = authClient.subscribe(setSession);
    const unsubFirebase = onAuthStateChanged(auth, async (user) => {
      setGoogleUser(user);
      if (user && user.emailVerified && !googleSignInInFlightRef.current) {
        try {
          const [cloudProf, idToken] = await Promise.all([
            loadOrCreateCloudProfile(user),
            user.getIdToken(),
          ]);
          const sess = await authClient.exchangeFirebaseUser(idToken, cloudProf.nickname, user.email);
          const chosen = sess.serverProfile && sess.serverProfile.xp >= cloudProf.xp
            ? sess.serverProfile
            : cloudProf;
          profileRef.current = chosen;
          setProfile(chosen);
          saveProfile(chosen);
          void colyseusClient.tryReconnectSavedSession();
        } catch (err) {
          console.warn('Google profile restoration warning:', err);
        }
      }
    });
    return () => {
      unsubSession();
      unsubFirebase();
    };
  }, []);

  // Load daily rotating shop catalog from backend when online
  useEffect(() => {
    if (serverAvailability === 'online' || openModal === 'shop') {
      void authClient
        .fetchShopCatalog()
        .then((res) => setDailyShop(res.daily))
        .catch(() => {});
    }
  }, [serverAvailability, openModal]);

  const handleGoogleLogin = useCallback(async (nickname?: string) => {
    googleSignInInFlightRef.current = true;
    try {
      const sess = await authClient.loginWithGoogle(nickname);
      if (auth.currentUser) {
        const cloudProf = await loadOrCreateCloudProfile(auth.currentUser);
        const base =
          sess.serverProfile && sess.serverProfile.xp >= cloudProf.xp
            ? sess.serverProfile
            : cloudProf;
        const merged = normalizeProfile(nickname ? { ...base, nickname: sess.nickname } : base);
        profileRef.current = merged;
        setProfile(merged);
        saveProfile(merged);
        if (nickname && merged.nickname !== cloudProf.nickname) {
          void saveCloudProfile(auth.currentUser, merged).catch(() => {});
        }
      }
      void colyseusClient.tryReconnectSavedSession();
    } finally {
      googleSignInInFlightRef.current = false;
    }
  }, []);

  const handleGuestLogin = useCallback(async (nickname: string) => {
    const sess = await authClient.loginAsGuest(nickname);
    const next = sess.serverProfile
      ? normalizeProfile({ ...sess.serverProfile, nickname: sess.nickname })
      : normalizeProfile({
          ...profileRef.current,
          playerId: sess.playerId,
          nickname: sess.nickname,
        });
    profileRef.current = next;
    setProfile(next);
    saveProfile(next);
    void colyseusClient.tryReconnectSavedSession();
  }, []);

  const handleLogout = useCallback(async () => {
    await colyseusClient.leaveRoom();
    await authClient.logout();
    setGoogleUser(null);
  }, []);

  const handleEquipCosmetics = useCallback(
    async (payload: {
      nickname?: string;
      characterId?: string;
      skinId?: string;
      costumeId?: string;
      faceId?: string;
      hatId?: string;
      celebrationId?: string;
      victoryPoseId?: string;
      trailId?: string;
    }) => {
      const curr = profileRef.current;
      const optimistic = normalizeProfile({
        ...curr,
        nickname: payload.nickname ?? curr.nickname,
        equippedCharacterId:
          payload.characterId && curr.unlockedCharacters.includes(payload.characterId)
            ? payload.characterId
            : curr.equippedCharacterId,
        equippedSkinId:
          payload.skinId && curr.unlockedSkins.includes(payload.skinId)
            ? payload.skinId
            : curr.equippedSkinId,
        equippedCostumeId:
          payload.costumeId && curr.unlockedCostumes.includes(payload.costumeId)
            ? payload.costumeId
            : curr.equippedCostumeId,
        equippedFaceId:
          payload.faceId && curr.unlockedFaces.includes(payload.faceId)
            ? payload.faceId
            : curr.equippedFaceId,
        equippedHatId:
          payload.hatId && curr.unlockedAccessories.includes(payload.hatId)
            ? payload.hatId
            : curr.equippedHatId,
        equippedCelebrationId:
          payload.celebrationId && curr.unlockedCelebrations.includes(payload.celebrationId)
            ? payload.celebrationId
            : curr.equippedCelebrationId,
        equippedVictoryPoseId:
          payload.victoryPoseId && curr.unlockedVictoryPoses.includes(payload.victoryPoseId)
            ? payload.victoryPoseId
            : curr.equippedVictoryPoseId,
        equippedTrailId:
          payload.trailId && curr.unlockedAccessories.includes(payload.trailId)
            ? payload.trailId
            : curr.equippedTrailId,
      });
      updateProfile(optimistic);

      const online = await probeMultiplayerBackend();
      if (online) {
        try {
          const authoritative = await authClient.equipServerCosmetics(
            payload,
            optimistic.nickname
          );
          updateProfile(authoritative);
        } catch {
          // Keep optimistic local update if offline/unauthenticated
        }
      }
    },
    [updateProfile]
  );

  const handlePurchaseItem = useCallback(
    async (itemId: string): Promise<{ pricePaid: number }> => {
      const online = await probeMultiplayerBackend();
      if (online) {
        const res = await authClient.purchaseCosmetic(itemId, profileRef.current.nickname);
        updateProfile(res.profile);
        return { pricePaid: res.pricePaid };
      }
      const res = applyOfflineShopPurchase(profileRef.current, itemId);
      updateProfile(res.profile);
      return { pricePaid: res.pricePaid };
    },
    [updateProfile]
  );

  const handleClaimDailyReward = useCallback(async () => {
    const online = await probeMultiplayerBackend();
    if (online) {
      const res = await authClient.claimDailyReward(profileRef.current.nickname);
      updateProfile(res.profile);
      return {
        coins: res.coins,
        xp: res.xp,
        streak: res.streak,
        leveledUp: res.leveledUp,
      };
    }
    const prevLvl = profileRef.current.level;
    const res = applyOfflineDailyReward(profileRef.current);
    updateProfile(res.profile);
    return {
      coins: res.coins,
      xp: res.xp,
      streak: res.streak,
      leveledUp: res.profile.level > prevLvl,
    };
  }, [updateProfile]);

  const handleGrantMissionReward = useCallback(
    (coins: number, xp: number) => {
      const curr = profileRef.current;
      const nextXp = curr.xp + xp;
      updateProfile({
        ...curr,
        coins: curr.coins + coins,
        xp: nextXp,
        level: getLevelFromXp(nextXp).level,
      });
    },
    [updateProfile]
  );

  // Load cloud leaderboard when Leaderboard modal opens
  useEffect(() => {
    if (openModal === 'leaderboard' && googleUser) {
      void fetchCloudLeaderboard()
        .then(setCloudLeaderboard)
        .catch(() => {});
    }
  }, [openModal, googleUser]);

  // Colyseus Multiplayer Listeners + Server-Verified Reward Claims
  useEffect(() => {
    const unsubRoom = colyseusClient.onRoomUpdate((room) => {
      setMpRoom(room);
      if (!room) {
        prevMpRoundRef.current = '';
        return;
      }

      const activeId = sessionRef.current?.playerId ?? profileRef.current.playerId;
      const me = room.players.find((p) => !p.isBot && p.id === activeId);
      setActiveMode(room.mode);
      setActiveMap(room.mapId);
      setRoundNumber(room.roundNumber);
      setTotalRounds(room.totalRounds);
      setCountdown(room.countdownRemaining);
      setTimeRemaining(room.timeRemaining);

      if (me) {
        localQualifiedRef.current = me.qualified;
        localEliminatedRef.current = me.eliminated;
        setLocalQualified(me.qualified);
        setLocalEliminated(me.eliminated);
        setLocalRank(me.finishRank);
        setLocalFinishTimeMs(me.finishTimeMs);
      }

      if (room.status === 'waiting') {
        localQualifiedRef.current = false;
        localEliminatedRef.current = false;
        checkpointIndexRef.current = 0;
        setPhase('multiplayer-room');
      } else if (room.status === 'countdown') {
        const roundSig = `${room.roomCode}-${room.roundNumber}-${room.mapId}`;
        if (prevMpRoundRef.current !== roundSig) {
          prevMpRoundRef.current = roundSig;
          localQualifiedRef.current = false;
          localEliminatedRef.current = false;
          checkpointIndexRef.current = 0;
          setCheckpointIndex(0);
          setMatchKey((k) => k + 1);
          inputRef.current.cameraYaw = 0;
          inputRef.current.cameraPitch = 0.42;
        }
        setPhase('countdown');
      } else if (room.status === 'playing') {
        setPhase('playing');
      } else if (room.status === 'results') {
        prevMpRoundRef.current = '';
        setPhase('round-results');
      } else if (room.status === 'finished') {
        prevMpRoundRef.current = '';
        let won = room.winnerId === activeId || Boolean(me?.qualified && !me?.eliminated);
        if (room.mode === 'team') {
          const redQualifiers = room.players.filter((p) => p.team === 'red' && p.qualified);
          const blueQualifiers = room.players.filter((p) => p.team === 'blue' && p.qualified);
          const redScoreVal = redQualifiers.length * 20;
          const blueScoreVal = blueQualifiers.length * 20;
          const bestRedRank = redQualifiers.reduce(
            (min, p) => (p.finishRank !== null && p.finishRank < min ? p.finishRank : min),
            Infinity
          );
          const bestBlueRank = blueQualifiers.reduce(
            (min, p) => (p.finishRank !== null && p.finishRank < min ? p.finishRank : min),
            Infinity
          );
          const winningTeam =
            redScoreVal > blueScoreVal ||
            (redScoreVal > 0 && redScoreVal === blueScoreVal && bestRedRank < bestBlueRank)
              ? 'red'
              : blueScoreVal > redScoreVal ||
                (blueScoreVal > 0 && blueScoreVal === redScoreVal && bestBlueRank < bestRedRank)
              ? 'blue'
              : null;
          won = Boolean(me?.team && winningTeam === me.team);
        }
        setPhase((prev) => {
          if (prev !== 'victory' && prev !== 'eliminated') {
            if (won) {
              soundEngine.playVictory();
            } else {
              soundEngine.playEliminated();
            }
          }
          return won ? 'victory' : 'eliminated';
        });
      }
    });

    const unsubReward = colyseusClient.onRewardGrant((grant) => {
      void authClient
        .claimReward(grant.grantId)
        .then((res) => {
          setCoinsEarned(res.coins);
          setXpEarned(res.xp);
          setCrownsEarned(res.crowns);
          setLeveledUp(res.leveledUp);
          if (res.profile) {
            updateProfile(res.profile);
          } else {
            const curr = profileRef.current;
            const nextXp = curr.xp + res.xp;
            updateProfile({
              ...curr,
              coins: curr.coins + res.coins,
              xp: nextXp,
              level: getLevelFromXp(nextXp).level,
              crowns: curr.crowns + res.crowns,
              wins: curr.wins + (res.won ? 1 : 0),
              qualifications: curr.qualifications + (res.qualified ? 1 : 0),
              matchesPlayed: curr.matchesPlayed + 1,
            });
          }
        })
        .catch(() => {
          // Duplicate or expired grant cleanly ignored
        });
    });

    const unsubList = colyseusClient.onRoomsList(setMpRoomsList);
    const unsubErr = colyseusClient.onError((msg) => setMpError(msg || null));
    const unsubAvail = colyseusClient.onAvailability(setServerAvailability);
    const unsubAbilityNet = colyseusClient.onAbilityEffect((payload) => {
      applyAbilityEvent(payload);
    });

    void colyseusClient.checkAvailability();

    return () => {
      unsubRoom();
      unsubReward();
      unsubList();
      unsubErr();
      unsubAvail();
      unsubAbilityNet();
    };
  }, [updateProfile]);

  // PC Keyboard & Mouse Drag Controls
  useEffect(() => {
    const syncKeysToInput = () => {
      const k = keysPressedRef.current;
      let mx = 0;
      let mz = 0;
      if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
      inputRef.current.moveX = mx;
      inputRef.current.moveZ = mz;
      inputRef.current.jumpPressed = k.has('Space');
      inputRef.current.divePressed = k.has('ShiftLeft') || k.has('ShiftRight');
      inputRef.current.abilityPressed = k.has('KeyF');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      soundEngine.unlock();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (phase === 'playing' && (localQualified || localEliminated)) {
        if (e.code === 'KeyQ' || e.code === 'ArrowLeft') {
          setSpectatorOverview(false);
          setSpectatorIndex((i) => i - 1);
        } else if (e.code === 'KeyE' || e.code === 'ArrowRight') {
          setSpectatorOverview(false);
          setSpectatorIndex((i) => i + 1);
        }
      }
      if (e.code === 'KeyF' && !e.repeat && phase === 'playing') {
        inputRef.current.abilityQueued = true;
      }
      keysPressedRef.current.add(e.code);
      syncKeysToInput();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
      syncKeysToInput();
    };

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && (phase === 'playing' || phase === 'countdown')) {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      inputRef.current.cameraYaw -= dx * 0.005 * settings.cameraSensitivity;
      const ySign = settings.invertY ? -1 : 1;
      inputRef.current.cameraPitch = Math.max(
        0.15,
        Math.min(1.0, inputRef.current.cameraPitch + dy * 0.004 * settings.cameraSensitivity * ySign)
      );
    };

    const onMouseUp = () => {
      dragging = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [phase, localQualified, localEliminated, settings.cameraSensitivity, settings.invertY]);

  const showToast = useCallback((msg: string) => {
    setFeedMessage(msg);
    setTimeout(() => {
      setFeedMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  useEffect(() => {
    return subscribeAbilityEvents((payload) => {
      const charDef = getCharacterById(payload.characterId);
      const hits = payload.affectedIds.length;
      if (payload.abilityId === 'blindness') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) blinded ${hits} player${hits === 1 ? '' : 's'} (10m · 5s)!`
            : `${payload.casterName} unleashed Eclipse Blindness (10m · 5s)!`
        );
      } else if (payload.abilityId === 'quake') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) shook ${hits} player${hits === 1 ? '' : 's'} (15m · 10s)!`
            : `${payload.casterName} unleashed Spectral Shake (15m · 10s)!`
        );
      } else if (payload.abilityId === 'bounce') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) bounced ${hits} player${hits === 1 ? '' : 's'} away!`
            : `${payload.casterName} (${charDef.name}) unleashed Bounce Back!`
        );
      } else if (payload.abilityId === 'balloon') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) captured ${hits} opponent${hits === 1 ? '' : 's'}!`
            : `${payload.casterName} launched Twin Capture Rings!`
        );
      } else if (payload.abilityId === 'teleport') {
        showToast(`${payload.casterName} (${charDef.name}) warped to the next Check Point!`);
      } else if (payload.abilityId === 'vanish') {
        showToast(`${payload.casterName} (${charDef.name}) vanished into the shadows!`);
      } else if (payload.abilityId === 'turboDash') {
        showToast(`${payload.casterName} (${charDef.name}) fired Turbo Dash!`);
      } else if (payload.abilityId === 'dragonBurst') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) pushed ${hits} rival${hits === 1 ? '' : 's'} with Dragon Burst!`
            : `${payload.casterName} (${charDef.name}) unleashed Dragon Burst!`
        );
      } else if (payload.abilityId === 'bambooShield') {
        showToast(`${payload.casterName} (${charDef.name}) raised Bamboo Shield!`);
      } else if (payload.abilityId === 'dinoStomp') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) bounced ${hits} rival${hits === 1 ? '' : 's'} with Dino Stomp!`
            : `${payload.casterName} (${charDef.name}) slammed Dino Stomp!`
        );
      } else if (payload.abilityId === 'royalGuard') {
        showToast(`${payload.casterName} (${charDef.name}) summoned Royal Guard!`);
      } else if (payload.abilityId === 'partyDecoy') {
        showToast(`${payload.casterName} (${charDef.name}) dropped a Party Decoy!`);
      } else if (payload.abilityId === 'bunnyBounce') {
        showToast(`${payload.casterName} (${charDef.name}) leaped with Bunny Bounce!`);
      } else if (payload.abilityId === 'howlRadar') {
        showToast(`${payload.casterName} (${charDef.name}) pulsed Howl Radar!`);
      } else if (payload.abilityId === 'zeroGravity') {
        showToast(`${payload.casterName} (${charDef.name}) entered Zero Gravity!`);
      } else if (payload.abilityId === 'swiftSlice') {
        showToast(`${payload.casterName} (${charDef.name}) dashed with Swift Slice!`);
      } else if (payload.abilityId === 'snowGlobe') {
        showToast(`${payload.casterName} (${charDef.name}) dropped a Snow Globe patch!`);
      } else if (payload.abilityId === 'mirrorDouble') {
        showToast(`${payload.casterName} (${charDef.name}) deployed a Mirror Double!`);
      } else if (payload.abilityId === 'neonBeat') {
        showToast(
          hits > 0
            ? `${payload.casterName} (${charDef.name}) wobbled ${hits} rival${hits === 1 ? '' : 's'} with Neon Beat!`
            : `${payload.casterName} (${charDef.name}) dropped a Neon Beat!`
        );
      }

      const activeId = sessionRef.current?.playerId ?? profileRef.current.playerId;
      if (payload.casterId !== activeId && payload.affectedIds.includes(activeId)) {
        soundEngine.playAbility(payload.abilityId);
      }
    });
  }, [showToast]);

  const handleTriggerAbilityButton = useCallback(() => {
    soundEngine.unlock();
    inputRef.current.abilityQueued = true;
    inputRef.current.abilityPressed = true;
    window.setTimeout(() => {
      inputRef.current.abilityPressed = false;
    }, 120);
  }, []);

  // Start Solo / AI Match Round
  const launchSoloRound = useCallback(
    (
      mode: GameModeId,
      mapId: MapId,
      rNum: number,
      tRounds: number,
      prevBots?: BotConfig[],
      isRandomRoll = false
    ) => {
      const modeMeta = GAME_MODES.find((g) => g.id === mode) ?? GAME_MODES[0];
      const mapMeta = getMapById(mapId);

      const botCount = prevBots ? prevBots.length : modeMeta.playerCount - 1;
      const nextBots = buildBotsForRound(botCount, mapId, mode, prevBots);

      const initialStates: Record<
        string,
        { qualified: boolean; eliminated: boolean; finishRank: number | null; finishTimeMs: number | null; z: number }
      > = {};
      nextBots.forEach((b) => {
        initialStates[b.id] = {
          qualified: false,
          eliminated: false,
          finishRank: null,
          finishTimeMs: null,
          z: b.spawnPos[2],
        };
      });

      setActiveMode(mode);
      setActiveMap(mapId);
      setIsRollingRandomMap(isRandomRoll);
      setRoundNumber(rNum);
      setTotalRounds(tRounds);
      setMatchKey((k) => k + 1);
      setBots(nextBots);
      setBotStates(initialStates);
      localQualifiedRef.current = false;
      localEliminatedRef.current = false;
      checkpointIndexRef.current = 0;
      setLocalQualified(false);
      setLocalEliminated(false);
      setLocalRank(null);
      setLocalFinishTimeMs(null);
      setCheckpointIndex(0);
      setSpectatorIndex(0);
      setSpectatorOverview(false);
      setSpectatorLabel(null);
      setCoinsEarned(0);
      setXpEarned(0);
      setCrownsEarned(0);
      setLeveledUp(false);
      setTimeRemaining(mapMeta.durationSec);
      setCountdown(3);
      setAbilityCooldown(0);
      setLocalEffectStatus({
        blinded: false,
        shaken: false,
        trappedInBalloon: false,
        vanished: false,
        turboBoosting: false,
        speedBoosted: false,
        zeroGravity: false,
        howlHighlighted: false,
        howlRadar: false,
        wobbled: false,
        snowSlipped: false,
        distractTarget: null,
        shieldType: null,
      });
      clearAbilityBus();
      finishHandledRef.current = false;
      localProgressZRef.current = 4;
      inputRef.current.cameraYaw = 0;
      inputRef.current.cameraPitch = 0.42;
      inputRef.current.abilityPressed = false;
      inputRef.current.abilityQueued = false;

      if (loadingTimerRef.current !== null) {
        window.clearTimeout(loadingTimerRef.current);
      }
      setPhase('loading');
      loadingTimerRef.current = window.setTimeout(
        () => {
          loadingTimerRef.current = null;
          setPhase('countdown');
        },
        isRandomRoll ? 1850 : 950
      );
    },
    []
  );

  const handlePlaySolo = () => {
    const modeMeta = GAME_MODES.find((g) => g.id === selectedMode) ?? GAME_MODES[0];
    const shouldRoll = randomMapEnabled;
    const chosenMap = shouldRoll
      ? rollRandomMapId(selectedMode, [activeMap])
      : selectedMap;
    launchSoloRound(selectedMode, chosenMap, 1, modeMeta.rounds, undefined, shouldRoll);
  };

  // Offline Countdown & Round Timer Loop
  useEffect(() => {
    if (isMultiplayerMatch) return;
    if (phase === 'countdown') {
      soundEngine.playCountdown(countdown === 0);
      const timer = window.setTimeout(() => {
        if (countdown > 1) {
          setCountdown((c) => c - 1);
        } else if (countdown === 1) {
          setCountdown(0);
          soundEngine.playCountdown(true);
          roundStartMsRef.current = Date.now();
          setPhase('playing');
        }
      }, 850);
      return () => clearTimeout(timer);
    }

    if (phase === 'playing') {
      const interval = window.setInterval(() => {
        setTimeRemaining((t) => {
          if (t <= 1) {
            clearInterval(interval);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [phase, countdown, isMultiplayerMatch]);

  const qualifyTarget = useMemo(() => {
    if (isMultiplayerMatch && mpRoom) return mpRoom.qualifyTarget;
    if (activeMode === 'final' || COURSE_DATA[activeMap]?.isSurvivalArena) {
      return 1;
    }
    const total = bots.length + 1;
    if (activeMode === 'survival') {
      return Math.max(1, Math.ceil(total * 0.55));
    }
    return Math.max(1, Math.ceil(total * 0.65));
  }, [isMultiplayerMatch, mpRoom, activeMode, activeMap, bots.length]);

  const concludeOfflineRound = useCallback(
    (forcedWin?: boolean) => {
      if (finishHandledRef.current || isMultiplayerMatch) return;
      finishHandledRef.current = true;

      const isFinal = roundNumber >= totalRounds || activeMode === 'final' || activeMode === 'survival';
      const isSurvival = Boolean(COURSE_DATA[activeMap]?.isSurvivalArena);

      let playerSurvivedOrQualified = localQualified;
      if (isSurvival) {
        playerSurvivedOrQualified = forcedWin ?? !localEliminated;
      } else if (activeMode === 'team') {
        const redQualifiers = [
          ...(localQualified ? [{ rank: localRank ?? Infinity }] : []),
          ...bots
            .filter((b) => b.team === 'red' && botStates[b.id]?.qualified)
            .map((b) => ({ rank: botStates[b.id]?.finishRank ?? Infinity })),
        ];
        const blueQualifiers = bots
          .filter((b) => b.team === 'blue' && botStates[b.id]?.qualified)
          .map((b) => ({ rank: botStates[b.id]?.finishRank ?? Infinity }));
        const redScoreVal = redQualifiers.length * 20;
        const blueScoreVal = blueQualifiers.length * 20;
        const bestRedRank = redQualifiers.reduce((m, r) => Math.min(m, r.rank), Infinity);
        const bestBlueRank = blueQualifiers.reduce((m, r) => Math.min(m, r.rank), Infinity);
        playerSurvivedOrQualified =
          redScoreVal > blueScoreVal ||
          (redScoreVal > 0 && redScoreVal === blueScoreVal && bestRedRank < bestBlueRank);
      }

      const won = isFinal && playerSurvivedOrQualified;
      const qualified = playerSurvivedOrQualified;
      const mapDuration = getMapById(activeMap).durationSec;
      const durationSec = localFinishTimeMs
        ? Number((localFinishTimeMs / 1000).toFixed(2))
        : qualified
        ? Number(Math.max(5, mapDuration - timeRemaining).toFixed(2))
        : null;

      let localCoins = 0;
      let localXp = 0;
      let localCrowns = 0;
      if (isFinal) {
        if (won) {
          localCoins = activeMode === 'practice' ? 95 : 200;
          localXp = activeMode === 'practice' ? 110 : 210;
          localCrowns = activeMode === 'practice' ? 0 : 1;
        } else {
          localCoins = 40;
          localXp = 50;
        }
      } else {
        localCoins = qualified ? 60 : 30;
        localXp = qualified ? 80 : 35;
      }
      if (qualified && localRank === 1) {
        localCoins += 20;
        localXp += 25;
      }

      if (won) {
        soundEngine.playVictory();
      } else if (!qualified) {
        soundEngine.playEliminated();
      }

      setCoinsEarned(localCoins);
      setXpEarned(localXp);
      setCrownsEarned(localCrowns);
      setPhase(isFinal ? (won ? 'victory' : 'eliminated') : qualified ? 'round-results' : 'eliminated');

      // Apply local progression + sync with authoritative server solo reward route when online
      const applyLocalProgress = () => {
        const curr = profileRef.current;
        const prevLevel = curr.level;
        const updatedWithMatch = appendMatchHistoryEntry(
          {
            ...curr,
            coins: curr.coins + localCoins,
            crowns: curr.crowns + localCrowns,
            wins: curr.wins + (won ? 1 : 0),
            qualifications: curr.qualifications + (qualified ? 1 : 0),
            matchesPlayed: curr.matchesPlayed + (isFinal || !qualified ? 1 : 0),
          },
          {
            mode: activeMode,
            mapId: activeMap,
            rank: localRank,
            qualified,
            won,
            coinsEarned: localCoins,
            xpEarned: localXp,
            durationSec,
          }
        );
        setLeveledUp(updatedWithMatch.level > prevLevel);
        updateProfile(updatedWithMatch);
      };

      void probeMultiplayerBackend().then(async (online) => {
        if (!online) {
          applyLocalProgress();
          return;
        }
        try {
          const res = await authClient.recordSoloMatchReward(
            {
              mode: activeMode,
              mapId: activeMap,
              qualified,
              won,
              rank: localRank,
              durationSec,
              isFinalRound: isFinal,
            },
            profileRef.current.nickname
          );
          setCoinsEarned(res.coins);
          setXpEarned(res.xp);
          setCrownsEarned(res.crowns);
          setLeveledUp(res.leveledUp);
          updateProfile(res.profile);
        } catch {
          applyLocalProgress();
        }
      });
    },
    [
      isMultiplayerMatch,
      roundNumber,
      totalRounds,
      activeMode,
      activeMap,
      localQualified,
      localEliminated,
      localFinishTimeMs,
      localRank,
      timeRemaining,
      bots,
      botStates,
      updateProfile,
    ]
  );

  // Offline timer expiration
  useEffect(() => {
    if (isMultiplayerMatch || phase !== 'playing') return;
    if (timeRemaining <= 0) {
      concludeOfflineRound();
    }
  }, [timeRemaining, phase, isMultiplayerMatch, concludeOfflineRound]);

  // Check if offline race quota filled or survival last-man-standing
  useEffect(() => {
    if (isMultiplayerMatch || phase !== 'playing') return;
    const isSurvival = Boolean(COURSE_DATA[activeMap]?.isSurvivalArena);

    if (isSurvival) {
      const aliveBots = bots.filter((b) => !botStates[b.id]?.eliminated).length;
      const totalAlive = aliveBots + (localEliminated ? 0 : 1);
      if (localEliminated) {
        concludeOfflineRound(false);
      } else if (totalAlive <= 1) {
        concludeOfflineRound(true);
      }
    } else {
      const qualifiedBots = bots.filter((b) => botStates[b.id]?.qualified).length;
      const totalQualified = qualifiedBots + (localQualified ? 1 : 0);
      if (totalQualified >= qualifyTarget) {
        concludeOfflineRound();
      }
    }
  }, [
    isMultiplayerMatch,
    phase,
    activeMode,
    activeMap,
    bots,
    botStates,
    localQualified,
    localEliminated,
    qualifyTarget,
    concludeOfflineRound,
  ]);

  const handleReachCheckpoint = useCallback(
    (idx: number) => {
      if (idx > checkpointIndexRef.current) {
        checkpointIndexRef.current = idx;
        setCheckpointIndex(idx);
        soundEngine.playCheckpoint();
        showToast(`Checkpoint ${idx} Reached!`);
      }
    },
    [showToast]
  );

  const handleReachFinish = useCallback(() => {
    if (phase !== 'playing' || localQualifiedRef.current || localEliminatedRef.current) return;
    localQualifiedRef.current = true;
    if (isMultiplayerMatch) {
      setLocalQualified(true);
      soundEngine.playQualify();
      colyseusClient.sendQualify();
      return;
    }

    const elapsedMs = Date.now() - roundStartMsRef.current;
    const qualifiedBefore = Object.values(botStates).filter((b) => b.qualified).length;
    const rank = qualifiedBefore + 1;

    setLocalQualified(true);
    setLocalRank(rank);
    setLocalFinishTimeMs(elapsedMs);
    soundEngine.playQualify();
    const elapsedSec = elapsedMs / 1000;
    if (elapsedSec >= 5 && elapsedSec <= 600) {
      recordBestTime(profileRef.current, elapsedSec);
    }
  }, [phase, isMultiplayerMatch, botStates]);

  const handleLocalEliminated = useCallback(() => {
    if (phase !== 'playing' || localEliminatedRef.current || localQualifiedRef.current) return;
    localEliminatedRef.current = true;
    setLocalEliminated(true);
    if (isMultiplayerMatch) {
      colyseusClient.sendEliminate();
    }
  }, [phase, isMultiplayerMatch]);

  const handleBotQualify = useCallback(
    (botId: string) => {
      if (phase !== 'playing') return;
      setBotStates((prev) => {
        if (prev[botId]?.qualified || prev[botId]?.eliminated) return prev;
        const count =
          Object.values(prev).filter((b) => b.qualified).length +
          (localQualifiedRef.current ? 1 : 0);
        return {
          ...prev,
          [botId]: {
            ...prev[botId],
            qualified: true,
            finishRank: count + 1,
            finishTimeMs: Date.now() - roundStartMsRef.current,
          },
        };
      });
    },
    [phase]
  );

  const handleBotEliminated = useCallback(
    (botId: string) => {
      if (phase !== 'playing') return;
      setBotStates((prev) => {
        if (prev[botId]?.eliminated) return prev;
        const bot = bots.find((b) => b.id === botId);
        if (bot) showToast(`${bot.name} was eliminated!`);
        return {
          ...prev,
          [botId]: {
            ...prev[botId],
            eliminated: true,
          },
        };
      });
    },
    [phase, bots, showToast]
  );

  const handleNextRound = () => {
    if (isMultiplayerMatch) {
      colyseusClient.nextRound();
      return;
    }
    const nextRoundNum = roundNumber + 1;
    const isFinalRound = nextRoundNum >= totalRounds;
    const nextMap = isFinalRound
      ? rollRandomMapId('final', [activeMap])
      : rollRandomMapId(activeMode, [activeMap]);

    const survivingBots = bots.filter((b) => botStates[b.id]?.qualified);
    const keepBots =
      survivingBots.length > 0
        ? survivingBots
        : bots.slice(0, Math.max(4, Math.floor(bots.length / 2)));

    launchSoloRound(activeMode, nextMap, nextRoundNum, totalRounds, keepBots, !isFinalRound);
  };

  const handlePlayAgain = () => {
    if (isMultiplayerMatch) {
      colyseusClient.startMatch();
      return;
    }
    handlePlaySolo();
  };

  const handleReturnMenu = () => {
    if (loadingTimerRef.current !== null) {
      window.clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    if (mpRoom) {
      void colyseusClient.leaveRoom();
    }
    clearAbilityBus();
    localQualifiedRef.current = false;
    localEliminatedRef.current = false;
    checkpointIndexRef.current = 0;
    setAbilityCooldown(0);
    setLocalEffectStatus({
      blinded: false,
      shaken: false,
      trappedInBalloon: false,
      vanished: false,
      turboBoosting: false,
      speedBoosted: false,
      zeroGravity: false,
      howlHighlighted: false,
      howlRadar: false,
      wobbled: false,
      snowSlipped: false,
      distractTarget: null,
      shieldType: null,
    });
    setBots([]);
    setBotStates({});
    setPhase('menu');
  };

  // Build unified participants list for Results screen
  const activeLocalId = session?.playerId ?? profile.playerId;
  const participants: ParticipantState[] = useMemo(() => {
    if (isMultiplayerMatch && mpRoom) {
      return mpRoom.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        isLocal: !p.isBot && p.id === activeLocalId,
        characterId: p.characterId,
        skinId: p.skinId,
        hatId: p.hatId,
        costumeId: p.costumeId,
        faceId: p.faceId,
        celebrationId: p.celebrationId,
        victoryPoseId: p.victoryPoseId,
        team: p.team,
        position: p.position,
        rotationY: p.rotationY,
        velocity: p.velocity,
        animState: p.animState,
        qualified: p.qualified,
        eliminated: p.eliminated,
        finishTimeMs: p.finishTimeMs,
        finishRank: p.finishRank,
        checkpointIndex: 0,
        score: p.score,
      }));
    }

    const list: ParticipantState[] = [
      {
        id: profile.playerId,
        name: profile.nickname,
        isBot: false,
        isLocal: true,
        characterId: profile.equippedCharacterId,
        skinId: profile.equippedSkinId,
        hatId: profile.equippedHatId,
        costumeId: profile.equippedCostumeId,
        faceId: profile.equippedFaceId,
        celebrationId: profile.equippedCelebrationId,
        victoryPoseId: profile.equippedVictoryPoseId,
        team: activeMode === 'team' ? 'red' : null,
        position: [0, 0, localProgressZRef.current],
        rotationY: 0,
        velocity: [0, 0, 0],
        animState: 'idle',
        qualified: localQualified,
        eliminated: localEliminated,
        finishTimeMs: localFinishTimeMs,
        finishRank: localRank,
        checkpointIndex,
        score: localQualified ? 100 - (localRank ?? 1) : Math.round(-localProgressZRef.current),
      },
    ];

    bots.forEach((b) => {
      const st = botStates[b.id];
      list.push({
        id: b.id,
        name: b.name,
        isBot: true,
        isLocal: false,
        characterId: b.characterId,
        skinId: b.skinId,
        hatId: b.hatId,
        costumeId: b.costumeId,
        faceId: b.faceId,
        celebrationId: b.celebrationId,
        team: b.team,
        position: b.spawnPos,
        rotationY: 0,
        velocity: [0, 0, 0],
        animState: 'idle',
        qualified: st?.qualified ?? false,
        eliminated: st?.eliminated ?? false,
        finishTimeMs: st?.finishTimeMs ?? null,
        finishRank: st?.finishRank ?? null,
        checkpointIndex: 0,
        score: st?.qualified ? 100 - (st.finishRank ?? 10) : Math.round(-(st?.z ?? 0)),
      });
    });
    return list;
  }, [
    isMultiplayerMatch,
    mpRoom,
    activeLocalId,
    profile,
    activeMode,
    localQualified,
    localEliminated,
    localFinishTimeMs,
    localRank,
    checkpointIndex,
    bots,
    botStates,
  ]);

  const qualifiedCount = participants.filter((p) => p.qualified).length;
  const aliveCount = participants.filter((p) => !p.eliminated).length;
  const redScore = participants.filter((p) => p.team === 'red' && p.qualified).length * 20;
  const blueScore = participants.filter((p) => p.team === 'blue' && p.qualified).length * 20;

  const remotePlayers = useMemo(() => {
    if (!isMultiplayerMatch || !mpRoom) return [];
    return mpRoom.players.filter((p) => (p.isBot || p.id !== activeLocalId) && p.connected);
  }, [isMultiplayerMatch, mpRoom, activeLocalId]);

  const localSpawnOffset: [number, number, number] = useMemo(() => {
    if (isMultiplayerMatch && mpRoom) {
      const idx = mpRoom.players.findIndex((p) => !p.isBot && p.id === activeLocalId);
      if (idx >= 0) {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        const course = COURSE_DATA[activeMap];
        const targetX = (col - 2) * 2.2;
        const targetZ = course.isSurvivalArena ? (row - 1.5) * 2.2 : 4 + row * 2.2;
        return [targetX - course.spawnCenter[0], 0, targetZ - course.spawnCenter[2]];
      }
    }
    return [0, 0, 0];
  }, [isMultiplayerMatch, mpRoom, activeLocalId, activeMap]);

  const localTeam = useMemo(() => {
    if (isMultiplayerMatch && mpRoom) {
      return mpRoom.players.find((p) => !p.isBot && p.id === activeLocalId)?.team ?? null;
    }
    return activeMode === 'team' ? 'red' : null;
  }, [isMultiplayerMatch, mpRoom, activeLocalId, activeMode]);

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const showMobileHud =
    (phase === 'playing' || phase === 'countdown') &&
    (settings.showMobileControls === 'always' ||
      (settings.showMobileControls === 'auto' && isTouchDevice));

  const inGameplayScene =
    phase === 'loading' ||
    phase === 'countdown' ||
    phase === 'playing' ||
    phase === 'round-results' ||
    phase === 'victory' ||
    phase === 'eliminated';

  const mapDuration = getMapById(activeMap).durationSec;
  const elapsedSec = Math.max(0, mapDuration - timeRemaining);
  const difficultyMultiplier =
    (activeMap === 'lava-land' || activeMode === 'survival' || activeMode === 'final') &&
    phase === 'playing'
      ? 1 + Math.min(0.4, (elapsedSec / Math.max(1, mapDuration)) * 0.4)
      : 1;
  const forceCollapseRing = 0;

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-slate-950">
      {/* 3D Viewport */}
      <GameCanvas
        mode={inGameplayScene ? 'gameplay' : 'menu-stage'}
        mapId={inGameplayScene ? activeMap : selectedMap}
        matchKey={matchKey}
        settings={settings}
        localPlayerId={activeLocalId}
        localCharacterId={profile.equippedCharacterId}
        localSkinId={profile.equippedSkinId}
        localHatId={profile.equippedHatId}
        localCostumeId={profile.equippedCostumeId}
        localFaceId={profile.equippedFaceId}
        localCelebrationId={profile.equippedCelebrationId}
        localVictoryPoseId={profile.equippedVictoryPoseId}
        localName={profile.nickname}
        localTeam={localTeam}
        localSpawnOffset={localSpawnOffset}
        localQualified={localQualified}
        localEliminated={localEliminated}
        canMove={phase === 'playing'}
        checkpointIndex={checkpointIndex}
        difficultyMultiplier={difficultyMultiplier}
        forceCollapseRing={forceCollapseRing}
        spectatorIndex={spectatorIndex}
        spectatorOverview={spectatorOverview}
        inputRef={inputRef}
        bots={isMultiplayerMatch ? [] : bots}
        botStates={botStates}
        remotePlayers={remotePlayers}
        onReachCheckpoint={handleReachCheckpoint}
        onReachFinish={handleReachFinish}
        onLocalEliminated={handleLocalEliminated}
        onBotQualify={handleBotQualify}
        onBotEliminated={handleBotEliminated}
        onUseAbility={
          isMultiplayerMatch
            ? (origin, targetPos) => colyseusClient.sendAbility(origin, targetPos)
            : undefined
        }
        onAbilityCooldownUpdate={setAbilityCooldown}
        onLocalStatusUpdate={setLocalEffectStatus}
        onSpectatorLabelChange={setSpectatorLabel}
        onSyncPose={
          isMultiplayerMatch
            ? (pos, rotY, vel, anim: CharacterAnimState) => {
                colyseusClient.sendPose(pos, rotY, vel, anim);
              }
            : undefined
        }
        onLocalProgress={(z) => {
          localProgressZRef.current = z;
        }}
      />

      {/* Entry Animation & Credits */}
      <AnimatePresence>
        {phase === 'menu' && showEntryIntro && (
          <EntrySplash onComplete={() => setShowEntryIntro(false)} />
        )}
      </AnimatePresence>

      {/* Main Menu */}
      {phase === 'menu' && !showEntryIntro && (
        <MainMenu
          profile={profile}
          session={session}
          serverAvailability={serverAvailability}
          selectedMode={selectedMode}
          selectedMap={selectedMap}
          randomMapEnabled={randomMapEnabled}
          onPlaySolo={handlePlaySolo}
          onOpenMultiplayer={(focus = 'browse') => {
            setMpInitialFocus(focus);
            setPhase('multiplayer-browser');
          }}
          onOpenModePicker={() => setOpenModal('modes')}
          onOpenCharacters={() => setOpenModal('characters')}
          onOpenShop={() => setOpenModal('shop')}
          onOpenProfile={() => setOpenModal('profile')}
          onOpenMissions={() => setOpenModal('missions')}
          onOpenLeaderboard={() => setOpenModal('leaderboard')}
          onOpenSettings={() => setOpenModal('settings')}
          onOpenAuth={() => setOpenModal('auth')}
          onReplayIntro={() => setShowEntryIntro(true)}
        />
      )}

      {/* Online Multiplayer Browser / Room Lobby */}
      {(phase === 'multiplayer-browser' || phase === 'multiplayer-room') && (
        <MultiplayerLobby
          profile={profile}
          session={session}
          room={mpRoom}
          roomsList={mpRoomsList}
          serverAvailability={serverAvailability}
          initialMode={selectedMode}
          initialMap={selectedMap}
          initialFocus={mpInitialFocus}
          errorMsg={mpError}
          onGoogleLogin={handleGoogleLogin}
          onGuestLogin={handleGuestLogin}
          onPlayOffline={handlePlaySolo}
          onClearError={() => setMpError(null)}
          onBack={() => setPhase('menu')}
        />
      )}

      {/* Loading Screen */}
      {phase === 'loading' && (
        <LoadingScreen
          mapId={activeMap}
          roundNumber={roundNumber}
          totalRounds={totalRounds}
          isRandomRoll={isRollingRandomMap}
          candidateMapIds={
            activeMode === 'survival' ? SURVIVAL_CANDIDATE_MAPS : RACE_COURSE_MAP_IDS
          }
        />
      )}

      {/* Network alert during gameplay */}
      {isMultiplayerMatch && mpError && (phase === 'playing' || phase === 'countdown') && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-rose-600/95 border border-rose-400 text-xs font-bold text-white shadow-lg flex items-center gap-3">
          <span>{mpError}</span>
          <button type="button" onClick={() => setMpError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* In-Game HUD */}
      {(phase === 'countdown' || phase === 'playing') && (
        <GameHUD
          phase={phase}
          mode={activeMode}
          mapId={activeMap}
          characterId={profile.equippedCharacterId}
          roundNumber={roundNumber}
          totalRounds={totalRounds}
          countdown={countdown}
          timeRemaining={timeRemaining}
          difficultyMultiplier={difficultyMultiplier}
          qualifiedCount={qualifiedCount}
          qualifyTarget={qualifyTarget}
          aliveCount={aliveCount}
          totalPlayers={participants.length}
          localQualified={localQualified}
          localEliminated={localEliminated}
          localRank={localRank}
          redScore={redScore}
          blueScore={blueScore}
          feedMessage={feedMessage}
          spectatorLabel={spectatorLabel}
          spectatorOverview={spectatorOverview}
          abilityCooldown={abilityCooldown}
          localStatus={localEffectStatus}
          isMuted={isMuted}
          isMultiplayer={isMultiplayerMatch}
          roomCode={mpRoom?.roomCode ?? null}
          onTriggerAbility={handleTriggerAbilityButton}
          onPrevSpectator={() => {
            setSpectatorOverview(false);
            setSpectatorIndex((i) => i - 1);
          }}
          onNextSpectator={() => {
            setSpectatorOverview(false);
            setSpectatorIndex((i) => i + 1);
          }}
          onToggleSpectatorOverview={() => setSpectatorOverview((o) => !o)}
          onToggleMute={() => setIsMuted((m) => !m)}
          onExitMatch={handleReturnMenu}
        />
      )}

      {/* Mobile Touch Controls */}
      {showMobileHud && (
        <MobileControls
          inputRef={inputRef}
          sensitivity={settings.cameraSensitivity}
          invertY={settings.invertY}
          hasAbility={getCharacterById(profile.equippedCharacterId).abilityId !== 'none'}
          abilityCooldown={abilityCooldown}
        />
      )}

      {/* Round Results / Victory / Eliminated */}
      {(phase === 'round-results' || phase === 'victory' || phase === 'eliminated') && (
        <ResultsOverlay
          phase={phase}
          mode={activeMode}
          roundNumber={roundNumber}
          totalRounds={totalRounds}
          localQualified={localQualified}
          localRank={localRank}
          coinsEarned={coinsEarned}
          xpEarned={xpEarned}
          crownsEarned={crownsEarned}
          leveledUp={leveledUp}
          profile={profile}
          participants={participants}
          isMultiplayer={isMultiplayerMatch}
          isHost={!isMultiplayerMatch || mpRoom?.hostId === activeLocalId}
          onNextRound={handleNextRound}
          onPlayAgain={handlePlayAgain}
          onReturnToLobby={isMultiplayerMatch ? () => colyseusClient.returnToLobby() : undefined}
          onReturnMenu={handleReturnMenu}
        />
      )}

      {/* Modals */}
      {openModal === 'auth' && (
        <AuthModal
          session={session}
          serverAvailability={serverAvailability}
          defaultNickname={profile.nickname}
          onGoogleLogin={handleGoogleLogin}
          onGuestLogin={handleGuestLogin}
          onLogout={handleLogout}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'characters' && (
        <CharacterModal
          profile={profile}
          onEquipCosmetics={handleEquipCosmetics}
          onOpenShop={() => setOpenModal('shop')}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'shop' && (
        <ShopModal
          profile={profile}
          dailyShop={dailyShop}
          onPurchaseItem={handlePurchaseItem}
          onEquipCosmetics={handleEquipCosmetics}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'profile' && (
        <ProfileModal
          profile={profile}
          onRename={(nickname) => handleEquipCosmetics({ nickname })}
          onClaimDailyReward={handleClaimDailyReward}
          onOpenCharacters={() => setOpenModal('characters')}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'leaderboard' && (
        <LeaderboardModal
          entries={
            cloudLeaderboard.length > 0
              ? cloudLeaderboard
              : loadLeaderboard(profile)
          }
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={updateSettings}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'modes' && (
        <ModeAndMapModal
          selectedMode={selectedMode}
          selectedMap={selectedMap}
          randomMapEnabled={randomMapEnabled}
          onSelectMode={setSelectedMode}
          onSelectMap={setSelectedMap}
          onToggleRandomMap={setRandomMapEnabled}
          onPlayNow={handlePlaySolo}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'missions' && (
        <MissionsModal
          profile={profile}
          onClaimDailyReward={handleClaimDailyReward}
          onGrantMissionReward={handleGrantMissionReward}
          onClose={() => setOpenModal(null)}
        />
      )}
    </div>
  );
}
