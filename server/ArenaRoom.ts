import crypto from 'crypto';
import { Room, ServerError, type Client } from 'colyseus';
import { ArenaState, PlayerSchema, type ArenaStateType, type PlayerSchemaType } from './ArenaState.ts';
import {
  sanitizeDisplayName,
  sanitizeId,
  verifySessionToken,
  type AuthType,
  type SessionClaims,
} from './auth.ts';
import { ClientMessageLimiter } from './rateLimiter.ts';
import { rewardRegistry, type RewardGrant } from './rewards.ts';
import { COURSE_DATA } from '../src/scenes/levelDefinitions.ts';
import {
  ACCESSORIES,
  BOT_NAMES,
  CELEBRATIONS,
  COSTUMES,
  FACE_DESIGNS,
  SKINS,
  VICTORY_POSES,
  getCharacterById,
  rollRandomMapId,
} from '../src/game-state/gameData.ts';
import { progressionStore } from './progressionStore.ts';
import type {
  AbilityEventPayload,
  CharacterAnimState,
  GameModeId,
  MapId,
} from '../src/game-state/types.ts';

const VALID_MODES: GameModeId[] = ['race', 'survival', 'team', 'final', 'practice'];
const VALID_MAPS: MapId[] = [
  'sky-rush',
  'lava-land',
  'ice-kingdom',
  'cyber-city',
  'jungle-run',
  'candy-world',
];

export interface ArenaJoinOptions {
  sessionToken?: string;
  characterId?: string;
  skinId?: string;
  hatId?: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  victoryPoseId?: string;
  mode?: GameModeId;
  mapId?: MapId;
  randomMap?: boolean;
  roomCode?: string;
  fillBots?: boolean;
}

interface PlayerMeta {
  lastPoseAt: number;
  violations: number;
  lastActivityAt: number;
  lastAbilityAt?: number;
  teleportGraceUntil?: number;
  teleportTarget?: [number, number, number];
}

interface BotSimState {
  waypointIdx: number;
  speed: number;
  laneX: number;
  survivalAngle: number;
  survivalRadius: number;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeNumber(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export class ArenaRoom extends Room<{ state: ArenaStateType }> {
  maxClients = 20;
  private roundStartedAt = 0;
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private botInterval: ReturnType<typeof setInterval> | null = null;
  private limiter = new ClientMessageLimiter();
  private playerMeta = new Map<string, PlayerMeta>();
  private botSims = new Map<string, BotSimState>();
  private playerGrants = new Map<string, RewardGrant>();
  private emptySince: number | null = null;
  private randomMapOnStart = true;

  onAuth(_client: Client, options: ArenaJoinOptions): {
    playerId: string;
    name: string;
    authType: AuthType;
  } {
    const claims: SessionClaims | null = verifySessionToken(options?.sessionToken);
    if (!claims) {
      throw new ServerError(401, 'Authentication required. Please sign in with Google or Guest.');
    }

    // Prevent duplicate connected sessions for the same playerId inside the same room
    let duplicateConnected = false;
    this.state.players.forEach((p) => {
      if (!p.isBot && p.id === claims.sub && p.connected) {
        duplicateConnected = true;
      }
    });
    if (duplicateConnected) {
      throw new ServerError(409, 'This account is already connected to this room.');
    }

    return {
      playerId: claims.sub,
      name: claims.name,
      authType: claims.authType,
    };
  }

  onCreate(options: ArenaJoinOptions) {
    this.state = new ArenaState();
    const mode = VALID_MODES.includes(options?.mode as GameModeId)
      ? (options.mode as GameModeId)
      : 'race';
    const mapId = VALID_MAPS.includes(options?.mapId as MapId)
      ? (options.mapId as MapId)
      : 'sky-rush';
    this.randomMapOnStart = options?.randomMap !== undefined ? Boolean(options.randomMap) : true;
    const fillBots = options?.fillBots !== undefined ? Boolean(options.fillBots) : true;

    this.state.roomCode = sanitizeId(options?.roomCode, generateRoomCode(), 6).toUpperCase();
    this.state.matchId = `m_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    this.state.mode = mode;
    this.state.mapId = mapId;
    this.state.roundNumber = 1;
    this.state.totalRounds = mode === 'race' ? 3 : 1;
    this.state.maxPlayers = 20;
    this.state.fillBots = fillBots;
    this.state.minPlayers = fillBots ? 1 : 2;
    this.state.botCount = 0;
    this.state.lobbyCountdown = -1;
    this.state.status = 'waiting';
    this.state.countdownRemaining = 3;
    this.state.timeRemaining = 90;

    this.syncMetadata();

    this.onMessage('room:ready', (client, msg: { ready?: boolean }) => {
      if (!this.limiter.allow(client.sessionId, 'room:ready', 12, 5000)) return;
      if (this.state.status !== 'waiting') return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isBot) return;

      player.ready = Boolean(msg?.ready);
      this.touchActivity(client.sessionId);
      this.evaluateLobbyCountdown();
      this.syncMetadata();
    });

    this.onMessage(
      'room:config',
      (client, msg: { mode?: string; mapId?: string; fillBots?: boolean; randomMap?: boolean }) => {
        if (!this.limiter.allow(client.sessionId, 'room:config', 12, 5000)) return;
        const player = this.state.players.get(client.sessionId);
        if (!player || player.id !== this.state.hostId || this.state.status !== 'waiting') return;

        if (VALID_MODES.includes(msg?.mode as GameModeId)) {
          this.state.mode = msg.mode!;
          this.state.totalRounds = this.state.mode === 'race' ? 3 : 1;
        }
        if (VALID_MAPS.includes(msg?.mapId as MapId)) {
          this.state.mapId = msg.mapId!;
        }
        if (typeof msg?.randomMap === 'boolean') {
          this.randomMapOnStart = msg.randomMap;
        }
        if (typeof msg?.fillBots === 'boolean') {
          this.state.fillBots = msg.fillBots;
          this.state.minPlayers = msg.fillBots ? 1 : 2;
        }

        this.touchActivity(client.sessionId);
        this.resetPlayersForRound(false);
        this.evaluateLobbyCountdown();
        this.syncMetadata();
      }
    );

    this.onMessage('match:start', (client) => {
      if (!this.limiter.allow(client.sessionId, 'match:start', 6, 10000)) return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.id !== this.state.hostId) return;
      if (this.state.status !== 'waiting' && this.state.status !== 'finished') return;

      const humanCount = this.getHumanCount(true);
      if (humanCount < this.state.minPlayers) {
        client.send('action:rejected', {
          reason: `Need at least ${this.state.minPlayers} online players to start (or enable Fill with AI Bots).`,
        });
        return;
      }

      this.touchActivity(client.sessionId);
      this.launchMatch();
    });

    this.onMessage('match:nextRound', (client) => {
      if (!this.limiter.allow(client.sessionId, 'match:nextRound', 6, 10000)) return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.id !== this.state.hostId || this.state.status !== 'results') return;

      this.touchActivity(client.sessionId);
      this.state.roundNumber = Math.min(this.state.totalRounds, this.state.roundNumber + 1);
      const isFinalRound = this.state.roundNumber >= this.state.totalRounds;
      this.state.mapId = isFinalRound
        ? rollRandomMapId('final', [this.state.mapId as MapId])
        : rollRandomMapId(this.state.mode as GameModeId, [this.state.mapId as MapId]);
      this.resetPlayersForRound(true);
      this.initBotsSimulation();

      let activeCount = 0;
      this.state.players.forEach((p) => {
        if (!p.eliminated) activeCount++;
      });

      this.state.qualifyTarget =
        this.state.roundNumber >= this.state.totalRounds
          ? 1
          : Math.max(1, Math.ceil(activeCount * 0.65));
      this.state.countdownRemaining = 3;
      this.state.timeRemaining = 90;
      this.state.status = 'countdown';
      this.syncMetadata();
    });

    this.onMessage('room:returnToLobby', (client) => {
      if (!this.limiter.allow(client.sessionId, 'room:returnToLobby', 6, 10000)) return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.id !== this.state.hostId) return;
      if (this.state.status !== 'results' && this.state.status !== 'finished') return;

      this.touchActivity(client.sessionId);
      this.returnRoomToLobby();
    });

    this.onMessage(
      'player:pose',
      (
        client,
        msg: {
          position?: number[];
          rotationY?: number;
          velocity?: number[];
          animState?: string;
        }
      ) => {
        if (!this.limiter.allow(client.sessionId, 'player:pose', 38, 1000)) return;
        if (this.state.status !== 'playing' && this.state.status !== 'countdown') return;
        const player = this.state.players.get(client.sessionId);
        if (!player || player.isBot || player.qualified || player.eliminated) return;

        const now = Date.now();
        const meta = this.playerMeta.get(client.sessionId) ?? {
          lastPoseAt: now,
          violations: 0,
          lastActivityAt: now,
        };
        meta.lastActivityAt = now;

        const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];

        if (Array.isArray(msg?.position) && msg.position.length === 3) {
          const nx = sanitizeNumber(msg.position[0], NaN);
          const ny = sanitizeNumber(msg.position[1], NaN);
          const nz = sanitizeNumber(msg.position[2], NaN);

          if (
            !Number.isFinite(nx) ||
            !Number.isFinite(ny) ||
            !Number.isFinite(nz) ||
            Math.abs(nx) > 110 ||
            ny > 100 ||
            ny < -35 ||
            nz > 55 ||
            nz < -230
          ) {
            meta.violations += 1;
            this.playerMeta.set(client.sessionId, meta);
            client.send('pose:correction', { position: [player.x, player.y, player.z] });
            return;
          }

          // During countdown players must remain near start pad
          if (this.state.status === 'countdown') {
            if (Math.hypot(nx - player.x, nz - player.z) > 8) {
              return;
            }
          } else if (now >= (meta.teleportGraceUntil ?? 0)) {
            meta.teleportTarget = undefined;
            const dt = Math.max(0.035, Math.min(0.6, (now - meta.lastPoseAt) / 1000));
            const horizDist = Math.hypot(nx - player.x, nz - player.z);
            const vertDist = Math.abs(ny - player.y);
            const maxHoriz = 24 * dt + 6.5;
            const maxVert = 36 * dt + 8.0;

            if (horizDist > maxHoriz || vertDist > maxVert) {
              meta.violations += 1;
              meta.lastPoseAt = now;
              this.playerMeta.set(client.sessionId, meta);
              client.send('pose:correction', { position: [player.x, player.y, player.z] });
              return;
            }
          } else {
            // Within teleport grace window: accept once pose arrives near teleportTarget,
            // and ignore stale in-flight pre-teleport poses so they cannot revert player coords.
            if (meta.teleportTarget) {
              const distToTarget = Math.hypot(
                nx - meta.teleportTarget[0],
                ny - meta.teleportTarget[1],
                nz - meta.teleportTarget[2]
              );
              if (distToTarget > 12) {
                return;
              }
            }
            meta.teleportGraceUntil = 0;
            meta.teleportTarget = undefined;
          }

          player.x = nx;
          player.y = ny;
          player.z = nz;
        }

        meta.lastPoseAt = now;
        this.playerMeta.set(client.sessionId, meta);

        if (Array.isArray(msg?.velocity) && msg.velocity.length === 3) {
          player.vx = Math.max(-45, Math.min(45, sanitizeNumber(msg.velocity[0], 0)));
          player.vy = Math.max(-55, Math.min(55, sanitizeNumber(msg.velocity[1], 0)));
          player.vz = Math.max(-45, Math.min(45, sanitizeNumber(msg.velocity[2], 0)));
        }

        const rotY = sanitizeNumber(msg?.rotationY, player.rotationY);
        if (Number.isFinite(rotY)) {
          player.rotationY = rotY;
        }

        const anim = msg?.animState as CharacterAnimState;
        if (['idle', 'run', 'jump', 'dive', 'fall', 'celebrate'].includes(anim)) {
          player.animState = anim;
        }

        // Server-authoritative fall elimination check (only on pure survival arenas)
        if (this.state.status === 'playing' && player.y <= course.fallY - 1.5) {
          if (course.isSurvivalArena) {
            this.markPlayerEliminated(player);
          }
        }
      }
    );

    this.onMessage('player:qualify', (client) => {
      if (!this.limiter.allow(client.sessionId, 'player:qualify', 6, 10000)) return;
      if (this.state.status !== 'playing') return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isBot || player.qualified || player.eliminated) return;

      const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];
      if (course.isSurvivalArena || course.finishZ === null) {
        client.send('action:rejected', {
          reason: 'Survival arenas cannot be completed via finish line.',
        });
        return;
      }

      const elapsedMs = Date.now() - this.roundStartedAt;
      if (elapsedMs < 5000) {
        client.send('action:rejected', {
          reason: 'Finish validation rejected: minimum race duration not reached.',
        });
        return;
      }

      // Authoritative finish line position verification
      if (player.z > course.finishZ + 6.5) {
        client.send('action:rejected', {
          reason: 'Finish validation rejected: player has not reached the finish zone.',
        });
        return;
      }

      this.markPlayerQualified(player);
    });

    this.onMessage('player:eliminate', (client) => {
      if (!this.limiter.allow(client.sessionId, 'player:eliminate', 6, 10000)) return;
      if (this.state.status !== 'playing') return;
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isBot || player.eliminated || player.qualified) return;

      const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];
      if (player.y > course.fallY + 4.0) {
        client.send('action:rejected', {
          reason: 'Elimination check rejected: player is still inside arena bounds.',
        });
        return;
      }

      this.markPlayerEliminated(player);
    });

    this.onMessage(
      'player:ability',
      (client, msg?: { origin?: number[]; targetPos?: number[] }) => {
        if (!this.limiter.allow(client.sessionId, 'player:ability', 4, 5000)) return;
        if (this.state.status !== 'playing') return;
        const player = this.state.players.get(client.sessionId);
        if (!player || player.isBot || player.eliminated || player.qualified) return;

        const charDef = getCharacterById(player.characterId);
        if (charDef.abilityId === 'none') {
          client.send('action:rejected', {
            reason: `${charDef.name} has no active special ability.`,
          });
          return;
        }

        const now = Date.now();
        const meta = this.playerMeta.get(client.sessionId) ?? {
          lastPoseAt: now,
          violations: 0,
          lastActivityAt: now,
          lastAbilityAt: 0,
        };
        const elapsedMs = now - (meta.lastAbilityAt ?? 0);
        if (elapsedMs < charDef.cooldownSec * 1000 - 400) {
          client.send('action:rejected', {
            reason: `${charDef.abilityName} is still on cooldown.`,
          });
          return;
        }

        meta.lastAbilityAt = now;
        meta.lastActivityAt = now;

        const origin: [number, number, number] = [player.x, player.y, player.z];
        let validatedTargetPos: [number, number, number] | undefined;

        const selfOnlyAbilities = new Set<string>([
          'teleport',
          'vanish',
          'turboDash',
          'bambooShield',
          'royalGuard',
          'bunnyBounce',
          'zeroGravity',
          'swiftSlice',
          'snowGlobe',
          'mirrorDouble',
        ]);

        if (charDef.abilityId === 'teleport') {
          meta.teleportGraceUntil = now + 2200;
          meta.teleportTarget = undefined;
          if (Array.isArray(msg?.targetPos) && msg.targetPos.length === 3) {
            const tx = sanitizeNumber(msg.targetPos[0], NaN);
            const ty = sanitizeNumber(msg.targetPos[1], NaN);
            const tz = sanitizeNumber(msg.targetPos[2], NaN);
            if (
              Number.isFinite(tx) &&
              Number.isFinite(ty) &&
              Number.isFinite(tz) &&
              Math.abs(tx) <= 95 &&
              ty >= -20 &&
              ty <= 90 &&
              tz <= 45 &&
              tz >= -220
            ) {
              validatedTargetPos = [tx, ty, tz];
              meta.teleportTarget = validatedTargetPos;
              player.x = tx;
              player.y = ty;
              player.z = tz;
            }
          }
        } else if (
          charDef.abilityId === 'swiftSlice' ||
          charDef.abilityId === 'turboDash' ||
          charDef.abilityId === 'mirrorDouble'
        ) {
          if (Array.isArray(msg?.targetPos) && msg.targetPos.length === 3) {
            const tx = sanitizeNumber(msg.targetPos[0], NaN);
            const ty = sanitizeNumber(msg.targetPos[1], NaN);
            const tz = sanitizeNumber(msg.targetPos[2], NaN);
            if (
              Number.isFinite(tx) &&
              Number.isFinite(ty) &&
              Number.isFinite(tz) &&
              Math.hypot(tx - origin[0], ty - origin[1], tz - origin[2]) <= 25
            ) {
              validatedTargetPos = [tx, ty, tz];
            }
          }
        }

        this.playerMeta.set(client.sessionId, meta);

        const candidates: Array<{ id: string; dist: number }> = [];
        if (!selfOnlyAbilities.has(charDef.abilityId) && charDef.radiusMeters > 0) {
          this.state.players.forEach((target) => {
            if (target.id === player.id || target.eliminated || target.qualified) return;
            if (player.team && target.team === player.team) return;
            const dist = Math.hypot(
              target.x - origin[0],
              target.y - origin[1],
              target.z - origin[2]
            );
            if (dist <= charDef.radiusMeters) {
              candidates.push({ id: target.id, dist });
            }
          });
          candidates.sort((a, b) => a.dist - b.dist);
        }

        const selected =
          typeof charDef.maxTargets === 'number' && charDef.maxTargets > 0
            ? candidates.slice(0, charDef.maxTargets)
            : candidates;

        const payload: AbilityEventPayload = {
          casterId: player.id,
          casterName: player.name,
          characterId: charDef.id,
          abilityId: charDef.abilityId,
          origin,
          targetPos: validatedTargetPos,
          affectedIds: selected.map((c) => c.id),
          radiusMeters: charDef.radiusMeters,
          durationMs: Math.round(charDef.durationSec * 1000),
        };

        this.broadcast('ability:effect', payload);
      }
    );

    // Authoritative 1Hz timer for lobby countdown, match countdown, round time, and AFK/empty cleanup
    this.timerInterval = setInterval(() => {
      const now = Date.now();

      if (this.emptySince && now - this.emptySince > 25_000) {
        void this.disconnect();
        return;
      }

      if (this.state.status === 'waiting') {
        // Kick AFK players idle > 12 minutes in waiting room
        this.clients.forEach((c) => {
          const meta = this.playerMeta.get(c.sessionId);
          if (meta && now - meta.lastActivityAt > 12 * 60_000) {
            c.leave(4000, 'Disconnected due to lobby inactivity.');
          }
        });

        if (this.state.lobbyCountdown > 0) {
          this.state.lobbyCountdown -= 1;
        } else if (this.state.lobbyCountdown === 0) {
          this.state.lobbyCountdown = -1;
          this.launchMatch();
        }
      } else if (this.state.status === 'countdown') {
        if (this.state.countdownRemaining > 1) {
          this.state.countdownRemaining -= 1;
        } else {
          this.state.countdownRemaining = 0;
          this.state.status = 'playing';
          this.roundStartedAt = Date.now();
          this.syncMetadata();
        }
      } else if (this.state.status === 'playing') {
        if (this.state.timeRemaining > 1) {
          this.state.timeRemaining -= 1;
        } else {
          this.state.timeRemaining = 0;
          this.finishRound();
        }
      }
    }, 1000);

    // Server-authoritative 10Hz AI Bot tick during active gameplay
    this.botInterval = setInterval(() => {
      if (this.state.status !== 'playing' || this.botSims.size === 0) return;
      this.stepServerBots(0.1);
    }, 100);
  }

  onJoin(client: Client, options: ArenaJoinOptions) {
    const auth = (client.auth ?? {}) as {
      playerId?: string;
      name?: string;
      authType?: AuthType;
    };
    const playerId = sanitizeId(auth.playerId, client.sessionId, 64);
    const name = sanitizeDisplayName(auth.name, 'Challenger');
    const authType: AuthType = auth.authType === 'google' ? 'google' : 'guest';
    const storedProfile = progressionStore.getOrCreateProfile(playerId, name);
    const reqCharacter = sanitizeId(options?.characterId, storedProfile.equippedCharacterId, 40);
    const reqSkin = sanitizeId(options?.skinId, storedProfile.equippedSkinId, 40);
    const reqHat = sanitizeId(options?.hatId, storedProfile.equippedHatId, 40);
    const reqCostume = sanitizeId(options?.costumeId, storedProfile.equippedCostumeId, 40);
    const reqFace = sanitizeId(options?.faceId, storedProfile.equippedFaceId, 40);
    const reqCelebration = sanitizeId(
      options?.celebrationId,
      storedProfile.equippedCelebrationId,
      40
    );
    const reqPose = sanitizeId(options?.victoryPoseId, storedProfile.equippedVictoryPoseId, 40);

    const characterId = storedProfile.unlockedCharacters.includes(reqCharacter)
      ? reqCharacter
      : storedProfile.equippedCharacterId;
    const skinId = storedProfile.unlockedSkins.includes(reqSkin)
      ? reqSkin
      : storedProfile.equippedSkinId;
    const hatId = storedProfile.unlockedAccessories.includes(reqHat)
      ? reqHat
      : storedProfile.equippedHatId;
    const costumeId = storedProfile.unlockedCostumes.includes(reqCostume)
      ? reqCostume
      : storedProfile.equippedCostumeId;
    const faceId = storedProfile.unlockedFaces.includes(reqFace)
      ? reqFace
      : storedProfile.equippedFaceId;
    const celebrationId = storedProfile.unlockedCelebrations.includes(reqCelebration)
      ? reqCelebration
      : storedProfile.equippedCelebrationId;
    const victoryPoseId = storedProfile.unlockedVictoryPoses.includes(reqPose)
      ? reqPose
      : storedProfile.equippedVictoryPoseId;

    this.emptySince = null;

    if (!this.state.hostId || !this.hasHumanPlayer(this.state.hostId)) {
      this.state.hostId = playerId;
    }

    const humanIdx = this.getHumanCount(false);
    const player = new PlayerSchema();
    player.id = playerId;
    player.sessionId = client.sessionId;
    player.name = name;
    player.characterId = characterId;
    player.skinId = skinId;
    player.hatId = hatId;
    player.costumeId = costumeId;
    player.faceId = faceId;
    player.celebrationId = celebrationId;
    player.victoryPoseId = victoryPoseId;
    player.isBot = false;
    player.authType = authType;
    player.isHost = playerId === this.state.hostId;
    player.ready = false;
    player.connected = true;
    player.team = this.state.mode === 'team' ? (humanIdx % 2 === 0 ? 'red' : 'blue') : '';
    player.x = ((humanIdx % 5) - 2) * 2.2;
    player.y = 2;
    player.z = 4 + Math.floor(humanIdx / 5) * 2.2;
    player.rotationY = Math.PI;
    player.animState = 'idle';

    this.playerMeta.set(client.sessionId, {
      lastPoseAt: Date.now(),
      violations: 0,
      lastActivityAt: Date.now(),
      lastAbilityAt: 0,
    });

    this.state.players.set(client.sessionId, player);
    this.evaluateLobbyCountdown();
    this.syncMetadata();
  }

  async onDrop(client: Client) {
    const player = this.state.players.get(client.sessionId);
    if (player && !player.isBot) {
      player.connected = false;
      player.ready = false;
      if (this.state.status === 'waiting') {
        this.evaluateLobbyCountdown();
      }
      this.syncMetadata();
    }

    // Hold seat for reconnection (6s in lobby, 15s during active match/results)
    const graceSec = this.state.status === 'waiting' ? 6 : 15;
    try {
      await this.allowReconnection(client, graceSec);
    } catch {
      // Timed out — onLeave will run next
    }
  }

  onReconnect(client: Client) {
    const player = this.state.players.get(client.sessionId);
    if (player) {
      player.connected = true;
      player.sessionId = client.sessionId;
      this.touchActivity(client.sessionId);
      if (this.state.status === 'waiting') {
        this.evaluateLobbyCountdown();
      }
      this.syncMetadata();

      const pendingGrant = this.playerGrants.get(player.id);
      if (pendingGrant && !pendingGrant.claimed) {
        client.send('reward:grant', pendingGrant);
      }
    }
  }

  onLeave(client: Client) {
    const leaving = this.state.players.get(client.sessionId);
    this.limiter.clearSession(client.sessionId);
    this.playerMeta.delete(client.sessionId);

    if (!leaving) return;

    const wasHost = leaving.id === this.state.hostId;
    this.state.players.delete(client.sessionId);

    // Promote next connected human to host
    if (wasHost) {
      let nextHost: PlayerSchemaType | undefined;
      this.state.players.forEach((p) => {
        if (!nextHost && !p.isBot && p.connected) {
          nextHost = p;
        }
      });
      if (!nextHost) {
        this.state.players.forEach((p) => {
          if (!nextHost && !p.isBot) {
            nextHost = p;
          }
        });
      }
      if (nextHost) {
        this.state.hostId = nextHost.id;
        nextHost.isHost = true;
      } else {
        this.state.hostId = '';
      }
    }

    if (this.getHumanCount(false) === 0) {
      this.emptySince = Date.now();
      this.clearBots();
    }

    if (this.state.status === 'waiting') {
      this.evaluateLobbyCountdown();
    } else if (this.state.status === 'playing') {
      let remaining = 0;
      this.state.players.forEach((p) => {
        if (!p.eliminated) remaining++;
      });
      if (remaining <= 1 && (this.state.mode === 'survival' || this.state.mode === 'final')) {
        this.finishRound();
      }
    }

    this.syncMetadata();
  }

  onDispose() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.botInterval) {
      clearInterval(this.botInterval);
      this.botInterval = null;
    }
  }

  private touchActivity(sessionId: string) {
    const meta = this.playerMeta.get(sessionId);
    if (meta) {
      meta.lastActivityAt = Date.now();
    }
  }

  private hasHumanPlayer(playerId: string): boolean {
    let found = false;
    this.state.players.forEach((p) => {
      if (!p.isBot && p.id === playerId) found = true;
    });
    return found;
  }

  private getHumanCount(onlyConnected: boolean): number {
    let count = 0;
    this.state.players.forEach((p) => {
      if (!p.isBot && (!onlyConnected || p.connected)) count++;
    });
    return count;
  }

  private evaluateLobbyCountdown() {
    if (this.state.status !== 'waiting') {
      this.state.lobbyCountdown = -1;
      return;
    }

    const connectedHumans: PlayerSchemaType[] = [];
    this.state.players.forEach((p) => {
      if (!p.isBot && p.connected) connectedHumans.push(p);
    });

    if (connectedHumans.length < this.state.minPlayers) {
      this.state.lobbyCountdown = -1;
      return;
    }

    const allReady = connectedHumans.every((p) => p.ready);
    if (allReady) {
      if (this.state.lobbyCountdown < 0) {
        this.state.lobbyCountdown = 5;
      }
    } else {
      this.state.lobbyCountdown = -1;
    }
  }

  private launchMatch() {
    this.state.matchId = `m_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    this.playerGrants.clear();
    this.state.roundNumber = 1;
    this.state.winnerId = '';
    this.state.lobbyCountdown = -1;
    this.state.totalRounds = this.state.mode === 'race' ? 3 : 1;

    if (this.randomMapOnStart) {
      this.state.mapId = rollRandomMapId(this.state.mode as GameModeId, [
        this.state.mapId as MapId,
      ]);
    }

    this.clearBots();
    if (this.state.fillBots) {
      this.populateBots();
    }

    this.resetPlayersForRound(false);
    this.initBotsSimulation();

    this.state.qualifyTarget =
      this.state.mode === 'final'
        ? 1
        : this.state.mode === 'survival'
        ? Math.max(1, Math.ceil(this.state.players.size * 0.55))
        : Math.max(1, Math.ceil(this.state.players.size * 0.7));
    this.state.countdownRemaining = 3;
    this.state.timeRemaining = 90;
    this.state.status = 'countdown';
    this.lock();
    this.syncMetadata();
  }

  private returnRoomToLobby() {
    this.clearBots();
    this.playerGrants.clear();
    this.state.roundNumber = 1;
    this.state.winnerId = '';
    this.state.lobbyCountdown = -1;
    this.state.countdownRemaining = 3;
    this.state.timeRemaining = 90;
    this.state.status = 'waiting';
    this.resetPlayersForRound(false);
    this.state.players.forEach((p) => {
      if (!p.isBot) {
        p.ready = false;
        p.score = 0;
      }
    });
    this.unlock();
    this.syncMetadata();
  }

  private clearBots() {
    const keys: string[] = [];
    this.state.players.forEach((p, key) => {
      if (p.isBot) keys.push(key);
    });
    keys.forEach((k) => this.state.players.delete(k));
    this.botSims.clear();
    this.state.botCount = 0;
  }

  private populateBots() {
    const currentHumans = this.getHumanCount(false);
    const targetTotal = Math.min(12, this.state.maxPlayers);
    const needed = Math.max(0, targetTotal - currentHumans);
    const hats = ACCESSORIES.filter((a) => a.type === 'hat');

    for (let i = 0; i < needed; i++) {
      const botKey = `bot_${i + 1}`;
      const bot = new PlayerSchema();
      bot.id = botKey;
      bot.sessionId = botKey;
      bot.name = `${BOT_NAMES[i % BOT_NAMES.length]}`;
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
      bot.characterId = posterChars[i % posterChars.length];
      bot.skinId = SKINS[(i + 2) % SKINS.length].id;
      bot.hatId = hats[i % hats.length].id;
      bot.costumeId = COSTUMES[i % COSTUMES.length].id;
      bot.faceId = FACE_DESIGNS[i % FACE_DESIGNS.length].id;
      bot.celebrationId = CELEBRATIONS[i % CELEBRATIONS.length].id;
      bot.victoryPoseId = VICTORY_POSES[i % VICTORY_POSES.length].id;
      bot.isBot = true;
      bot.authType = 'bot';
      bot.isHost = false;
      bot.ready = true;
      bot.connected = true;
      this.state.players.set(botKey, bot);
    }
    this.state.botCount = needed;
  }

  private initBotsSimulation() {
    this.botSims.clear();
    const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];
    let botIdx = 0;
    this.state.players.forEach((p, key) => {
      if (!p.isBot || p.eliminated) return;
      this.botSims.set(key, {
        waypointIdx: 0,
        speed: 8.6 + ((botIdx * 17) % 32) * 0.1,
        laneX: ((botIdx % 5) - 2) * 1.4,
        survivalAngle: (botIdx / Math.max(1, this.state.botCount)) * Math.PI * 2,
        survivalRadius: 4 + (botIdx % 3) * 3.5,
      });
      if (course.isSurvivalArena) {
        p.y = 4.0;
      }
      botIdx++;
    });
  }

  private stepServerBots(dt: number) {
    const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];
    const elapsedSec = (Date.now() - this.roundStartedAt) / 1000;

    this.state.players.forEach((bot, key) => {
      if (!bot.isBot || bot.eliminated || bot.qualified) return;
      const sim = this.botSims.get(key);
      if (!sim) return;

      if (course.isSurvivalArena) {
        sim.survivalAngle += dt * (0.45 + (sim.speed - 8.5) * 0.08);
        const targetX = Math.cos(sim.survivalAngle) * sim.survivalRadius;
        const targetZ = Math.sin(sim.survivalAngle) * sim.survivalRadius;
        const dx = targetX - bot.x;
        const dz = targetZ - bot.z;
        const dist = Math.hypot(dx, dz) || 1;
        bot.vx = (dx / dist) * sim.speed * 0.72;
        bot.vz = (dz / dist) * sim.speed * 0.72;
        bot.x += bot.vx * dt;
        bot.z += bot.vz * dt;
        bot.y = 3.0 + Math.abs(Math.sin(elapsedSec * 2.2 + sim.survivalAngle)) * 0.35;
        bot.rotationY = Math.atan2(bot.vx, bot.vz);
        bot.animState = Math.sin(elapsedSec * 2.2 + sim.survivalAngle) > 0.85 ? 'jump' : 'run';

        // Survival tiles crumble over time — progressive bot fall probability after 14s
        if (elapsedSec > 14 && Math.random() < dt * (0.04 + elapsedSec * 0.0025)) {
          bot.y = course.fallY - 2;
          bot.animState = 'fall';
          this.markPlayerEliminated(bot);
        }
        return;
      }

      const waypoints = course.waypoints;
      const wp = waypoints[Math.min(sim.waypointIdx, waypoints.length - 1)];
      const isLast = sim.waypointIdx >= waypoints.length - 1;
      const tx = isLast ? wp[0] + sim.laneX * 0.45 : wp[0] + sim.laneX * 0.65;
      const ty = wp[1];
      const tz = wp[2];

      const dx = tx - bot.x;
      const dy = ty - bot.y;
      const dz = tz - bot.z;
      const distHoriz = Math.hypot(dx, dz);

      if (distHoriz < 1.8 && !isLast) {
        sim.waypointIdx += 1;
      } else if (distHoriz > 0.05) {
        const moveStep = Math.min(distHoriz, sim.speed * dt);
        bot.vx = (dx / distHoriz) * sim.speed;
        bot.vz = (dz / distHoriz) * sim.speed;
        bot.vy = Math.max(-12, Math.min(12, dy * 3.5));
        bot.x += (dx / distHoriz) * moveStep;
        bot.z += (dz / distHoriz) * moveStep;
        bot.y += dy * Math.min(1, dt * 4.5);
        bot.rotationY = Math.atan2(bot.vx, bot.vz);
        bot.animState = dy > 0.45 ? 'jump' : 'run';
      }

      if (course.finishZ !== null && bot.z <= course.finishZ + 1.5) {
        bot.animState = 'celebrate';
        this.markPlayerQualified(bot);
      }
    });
  }

  private markPlayerQualified(player: PlayerSchemaType) {
    if (this.state.status !== 'playing' || player.qualified || player.eliminated) return;

    let qualifiedCount = 0;
    let activeCount = 0;
    this.state.players.forEach((p) => {
      if (p.qualified) qualifiedCount++;
      if (!p.eliminated) activeCount++;
    });

    player.qualified = true;
    player.animState = 'celebrate';
    player.finishRank = qualifiedCount + 1;
    player.finishTimeMs = Math.max(0, Date.now() - this.roundStartedAt);
    player.score += Math.max(10, 100 - qualifiedCount * 8);

    if (qualifiedCount + 1 >= Math.min(this.state.qualifyTarget, activeCount)) {
      this.finishRound();
    }
  }

  private markPlayerEliminated(player: PlayerSchemaType) {
    if (this.state.status !== 'playing' || player.eliminated || player.qualified) return;
    player.eliminated = true;
    player.animState = 'fall';

    let remaining = 0;
    this.state.players.forEach((p) => {
      if (!p.eliminated) remaining++;
    });

    if (remaining <= 1) {
      this.finishRound();
    }
  }

  private resetPlayersForRound(keepEliminated: boolean) {
    this.playerMeta.forEach((meta) => {
      meta.lastAbilityAt = 0;
    });
    let idx = 0;
    this.state.players.forEach((p) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      p.x = (col - 2) * 2.2;
      p.z = 4 + row * 2.2;
      p.y = 2;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.rotationY = Math.PI;
      p.animState = 'idle';
      if (!keepEliminated) {
        p.eliminated = false;
        p.score = 0;
      }
      p.qualified = false;
      p.finishRank = -1;
      p.finishTimeMs = -1;
      p.team = this.state.mode === 'team' ? (idx % 2 === 0 ? 'red' : 'blue') : '';
      idx++;
    });
  }

  private finishRound() {
    if (this.state.status !== 'playing') return;
    const course = COURSE_DATA[this.state.mapId as MapId] ?? COURSE_DATA['sky-rush'];
    const isFinal =
      this.state.roundNumber >= this.state.totalRounds ||
      this.state.mode === 'final' ||
      this.state.mode === 'survival';

    if (course.isSurvivalArena) {
      const alive: PlayerSchemaType[] = [];
      this.state.players.forEach((p) => {
        if (!p.eliminated) alive.push(p);
      });
      if (alive.length > 0) {
        // Prefer human survivor on tie-break timeout or sort by score
        alive.sort((a, b) => Number(a.isBot) - Number(b.isBot) || b.score - a.score);
        alive.forEach((p, idx) => {
          p.qualified = true;
          p.finishRank = idx + 1;
          p.score += 100;
        });
        this.state.winnerId = alive[0].id;
      }
    } else {
      const finishers: PlayerSchemaType[] = [];
      this.state.players.forEach((p) => {
        if (p.qualified) {
          finishers.push(p);
        } else {
          p.eliminated = true;
        }
      });
      finishers.sort((a, b) => a.finishRank - b.finishRank);
      if (finishers.length > 0) {
        this.state.winnerId = finishers[0].id;
      }
    }

    const winningTeam = this.state.mode === 'team' ? this.getWinningTeam() : '';
    if (this.state.mode === 'team') {
      if (winningTeam) {
        const teamPlayers: PlayerSchemaType[] = [];
        this.state.players.forEach((p) => {
          if (p.team === winningTeam && p.qualified) {
            teamPlayers.push(p);
          }
        });
        teamPlayers.sort((a, b) => a.finishRank - b.finishRank);
        this.state.winnerId = teamPlayers[0]?.id ?? '';
      } else {
        this.state.winnerId = '';
      }
    }

    this.state.status = isFinal ? 'finished' : 'results';
    if (isFinal) {
      this.unlock();
    }
    this.issueRoundRewards(isFinal, winningTeam);
    this.syncMetadata();
  }

  private getWinningTeam(): 'red' | 'blue' | '' {
    const redQualifiers: PlayerSchemaType[] = [];
    const blueQualifiers: PlayerSchemaType[] = [];
    this.state.players.forEach((p) => {
      if (!p.qualified) return;
      if (p.team === 'red') redQualifiers.push(p);
      else if (p.team === 'blue') blueQualifiers.push(p);
    });

    const redCount = redQualifiers.length;
    const blueCount = blueQualifiers.length;
    if (redCount === 0 && blueCount === 0) return '';
    if (redCount > blueCount) return 'red';
    if (blueCount > redCount) return 'blue';

    const bestRedRank = redQualifiers.reduce(
      (min, p) => (p.finishRank > 0 && p.finishRank < min ? p.finishRank : min),
      Infinity
    );
    const bestBlueRank = blueQualifiers.reduce(
      (min, p) => (p.finishRank > 0 && p.finishRank < min ? p.finishRank : min),
      Infinity
    );
    if (bestRedRank < bestBlueRank) return 'red';
    if (bestBlueRank < bestRedRank) return 'blue';
    return '';
  }

  private issueRoundRewards(isFinal: boolean, winningTeam: 'red' | 'blue' | '' = '') {
    const mode = (VALID_MODES.includes(this.state.mode as GameModeId)
      ? this.state.mode
      : 'race') as GameModeId;
    const mapId = (VALID_MAPS.includes(this.state.mapId as MapId)
      ? this.state.mapId
      : 'sky-rush') as MapId;

    this.state.players.forEach((p) => {
      if (p.isBot) return;
      const won =
        isFinal &&
        (mode === 'team'
          ? winningTeam !== '' && p.team === winningTeam
          : p.id === this.state.winnerId || (p.qualified && !p.eliminated));
      const rank = p.finishRank > 0 ? p.finishRank : null;
      const durationSec =
        p.finishTimeMs > 0 ? Number((p.finishTimeMs / 1000).toFixed(2)) : null;

      let coins = 0;
      let xp = 0;
      let crowns = 0;

      if (isFinal) {
        coins = won ? 210 : p.qualified ? 95 : 45;
        xp = won ? 220 : p.qualified ? 110 : 55;
        crowns = won ? 1 : 0;
      } else {
        coins = p.qualified ? 65 : 30;
        xp = p.qualified ? 85 : 40;
      }
      if (rank === 1) {
        coins += 25;
        xp += 30;
      } else if (rank !== null && rank <= 3) {
        coins += 15;
        xp += 15;
      }

      const grant = rewardRegistry.issueGrant({
        playerId: p.id,
        matchId: this.state.matchId,
        roundNumber: this.state.roundNumber,
        mode,
        mapId,
        coins,
        xp,
        crowns,
        qualified: p.qualified,
        won,
        rank,
        durationSec,
        isFinalRound: isFinal,
      });

      if (grant) {
        this.playerGrants.set(p.id, grant);
        const targetClient = this.clients.find((c) => c.sessionId === p.sessionId);
        if (targetClient) {
          targetClient.send('reward:grant', grant);
        }
      }
    });
  }

  private syncMetadata() {
    let hostName = 'Host';
    let humanCount = 0;
    this.state.players.forEach((p) => {
      if (!p.isBot) humanCount++;
      if (p.id === this.state.hostId) hostName = p.name;
    });

    this.setMetadata({
      roomCode: this.state.roomCode,
      hostName,
      mode: this.state.mode,
      mapId: this.state.mapId,
      status: this.state.status,
      fillBots: this.state.fillBots,
      minPlayers: this.state.minPlayers,
      humanCount,
      botCount: this.state.botCount,
    });
  }
}
