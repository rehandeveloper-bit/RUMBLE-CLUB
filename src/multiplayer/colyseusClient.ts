import { Client, Room } from '@colyseus/sdk';
import type {
  AbilityEventPayload,
  CharacterAnimState,
  GameModeId,
  MapId,
  MultiplayerPlayerInfo,
  MultiplayerRoomState,
  MultiplayerRoomSummary,
  RewardGrantPayload,
  TeamColor,
} from '../game-state/types';
import { authClient } from './authClient';
import {
  getMultiplayerHttpBase,
  getMultiplayerWsEndpoint,
  probeMultiplayerBackend,
  type ServerAvailability,
} from './config';

type RoomListener = (room: MultiplayerRoomState | null) => void;
type RoomsListListener = (rooms: MultiplayerRoomSummary[]) => void;
type ErrorListener = (msg: string) => void;
type StatusListener = (connected: boolean) => void;
type AvailabilityListener = (availability: ServerAvailability) => void;
type RewardListener = (grant: RewardGrantPayload) => void;
type PoseCorrectionListener = (pos: [number, number, number]) => void;
type AbilityEffectListener = (payload: AbilityEventPayload) => void;

const RECONNECT_STORAGE_KEY = 'ufa_colyseus_reconnect_token';

class ColyseusMultiplayerClient {
  private sdk: Client | null = null;
  private activeRoom: Room | null = null;
  private availability: ServerAvailability = 'checking';
  private roomListeners = new Set<RoomListener>();
  private roomsListListeners = new Set<RoomsListListener>();
  private errorListeners = new Set<ErrorListener>();
  private statusListeners = new Set<StatusListener>();
  private availabilityListeners = new Set<AvailabilityListener>();
  private rewardListeners = new Set<RewardListener>();
  private poseCorrectionListeners = new Set<PoseCorrectionListener>();
  private abilityEffectListeners = new Set<AbilityEffectListener>();
  private reconnecting = false;
  private intentionalLeave = false;

  private getSdk(): Client {
    if (!this.sdk) {
      this.sdk = new Client(getMultiplayerWsEndpoint());
    }
    return this.sdk;
  }

  public getAvailability(): ServerAvailability {
    return this.availability;
  }

  private setAvailability(next: ServerAvailability): void {
    this.availability = next;
    this.availabilityListeners.forEach((cb) => cb(next));
    this.statusListeners.forEach((cb) => cb(next === 'online'));
  }

  public async checkAvailability(): Promise<ServerAvailability> {
    this.setAvailability('checking');
    const online = await probeMultiplayerBackend();
    const next: ServerAvailability = online ? 'online' : 'offline';
    this.setAvailability(next);
    if (online) {
      this.getSdk();
      await this.requestRoomsList();
    } else {
      this.roomsListListeners.forEach((cb) => cb([]));
    }
    return next;
  }

  public async connect(): Promise<void> {
    await this.checkAvailability();
  }

  public async requestRoomsList(): Promise<void> {
    if (this.availability === 'offline') return;
    try {
      const res = await fetch(`${getMultiplayerHttpBase()}/api/rooms`, {
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        this.setAvailability('offline');
        return;
      }
      const data = await res.json();
      this.setAvailability('online');
      this.roomsListListeners.forEach((cb) => cb(data.rooms ?? []));
    } catch {
      this.setAvailability('offline');
    }
  }

  public async tryReconnectSavedSession(): Promise<boolean> {
    let savedToken: string | null = null;
    try {
      savedToken = sessionStorage.getItem(RECONNECT_STORAGE_KEY);
    } catch {
      savedToken = null;
    }
    if (!savedToken || this.activeRoom || this.reconnecting) return false;

    const online = await probeMultiplayerBackend();
    if (!online) {
      this.setAvailability('offline');
      return false;
    }

    this.reconnecting = true;
    try {
      const room = await this.getSdk().reconnect(savedToken);
      this.bindRoom(room);
      return true;
    } catch {
      this.clearReconnectToken();
      return false;
    } finally {
      this.reconnecting = false;
    }
  }

  private clearReconnectToken() {
    try {
      sessionStorage.removeItem(RECONNECT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  private bindRoom(room: Room): void {
    this.activeRoom = room;
    this.intentionalLeave = false;
    this.setAvailability('online');

    try {
      if (room.reconnectionToken) {
        sessionStorage.setItem(RECONNECT_STORAGE_KEY, room.reconnectionToken);
      }
    } catch {
      // ignore
    }

    const emitSnapshot = () => {
      const st = room.state as Record<string, any> | undefined;
      if (!st) return;

      const players: MultiplayerPlayerInfo[] = [];
      if (st.players && typeof st.players.forEach === 'function') {
        st.players.forEach((p: any) => {
          players.push({
            id: p.id ?? '',
            name: p.name ?? 'Player',
            characterId: p.characterId ?? 'char-classic',
            skinId: p.skinId ?? 'bumble-bean',
            hatId: p.hatId ?? 'hat-none',
            costumeId: p.costumeId ?? 'costume-none',
            faceId: p.faceId ?? 'face-classic',
            celebrationId: p.celebrationId ?? 'celeb-cheer',
            victoryPoseId: p.victoryPoseId ?? 'pose-champion',
            isBot: Boolean(p.isBot),
            authType: p.authType === 'google' || p.authType === 'bot' ? p.authType : 'guest',
            ready: Boolean(p.ready),
            isHost: Boolean(p.isHost),
            connected: Boolean(p.connected),
            team: p.team === 'red' || p.team === 'blue' ? (p.team as TeamColor) : null,
            qualified: Boolean(p.qualified),
            eliminated: Boolean(p.eliminated),
            finishRank: p.finishRank >= 0 ? p.finishRank : null,
            finishTimeMs: p.finishTimeMs >= 0 ? p.finishTimeMs : null,
            score: Number(p.score ?? 0),
            position: [Number(p.x ?? 0), Number(p.y ?? 2), Number(p.z ?? 4)],
            rotationY: Number(p.rotationY ?? Math.PI),
            velocity: [Number(p.vx ?? 0), Number(p.vy ?? 0), Number(p.vz ?? 0)],
            animState: (p.animState as CharacterAnimState) ?? 'idle',
          });
        });
      }

      const snapshot: MultiplayerRoomState = {
        roomCode: st.roomCode || room.roomId.slice(0, 6).toUpperCase(),
        matchId: st.matchId ?? '',
        hostId: st.hostId ?? '',
        mode: (st.mode as GameModeId) ?? 'race',
        mapId: (st.mapId as MapId) ?? 'sky-rush',
        roundNumber: Number(st.roundNumber ?? 1),
        totalRounds: Number(st.totalRounds ?? 3),
        maxPlayers: Number(st.maxPlayers ?? 20),
        minPlayers: Number(st.minPlayers ?? 2),
        fillBots: Boolean(st.fillBots ?? true),
        botCount: Number(st.botCount ?? 0),
        lobbyCountdown: Number(st.lobbyCountdown ?? -1),
        status: (st.status as MultiplayerRoomState['status']) ?? 'waiting',
        countdownRemaining: Number(st.countdownRemaining ?? 3),
        timeRemaining: Number(st.timeRemaining ?? 90),
        qualifyTarget: Number(st.qualifyTarget ?? 1),
        winnerId: st.winnerId || null,
        players,
      };

      this.roomListeners.forEach((cb) => cb(snapshot));
    };

    room.onStateChange(() => {
      emitSnapshot();
    });

    room.onMessage('reward:grant', (grant: RewardGrantPayload) => {
      this.rewardListeners.forEach((cb) => cb(grant));
    });

    room.onMessage('action:rejected', (payload: { reason?: string }) => {
      this.errorListeners.forEach((cb) =>
        cb(payload?.reason || 'Server rejected invalid action.')
      );
    });

    room.onMessage('pose:correction', (payload: { position?: [number, number, number] }) => {
      if (Array.isArray(payload?.position) && payload.position.length === 3) {
        this.poseCorrectionListeners.forEach((cb) => cb(payload.position!));
      }
    });

    room.onMessage('ability:effect', (payload: AbilityEventPayload) => {
      this.abilityEffectListeners.forEach((cb) => cb(payload));
    });

    room.onError((_code, message) => {
      this.errorListeners.forEach((cb) => cb(message || 'Room connection error occurred.'));
    });

    room.onLeave(async (code) => {
      if (this.activeRoom !== room) return;
      if (!this.intentionalLeave && code !== 1000 && code !== 4000) {
        this.statusListeners.forEach((cb) => cb(false));
        this.errorListeners.forEach((cb) => cb('Connection lost. Attempting to reconnect...'));
        const ok = await this.tryReconnectSavedSession();
        if (ok) {
          this.errorListeners.forEach((cb) => cb(''));
          return;
        }
        this.errorListeners.forEach((cb) =>
          cb('Disconnected from multiplayer server. Use Offline Practice Mode or retry later.')
        );
      }

      this.activeRoom = null;
      this.clearReconnectToken();
      this.roomListeners.forEach((cb) => cb(null));
    });
  }

  private async getRequiredToken(): Promise<string> {
    if (this.availability !== 'online') {
      const checked = await this.checkAvailability();
      if (checked !== 'online') {
        throw new Error(
          'Multiplayer backend is offline. Play Offline Practice Mode or deploy/start the Colyseus server.'
        );
      }
    }

    const token = await authClient.ensureMultiplayerToken();
    if (!token) {
      throw new Error('Please sign in with Google or Guest while connected to enter online rooms.');
    }
    return token;
  }

  public async createRoom(
    cosmetics: {
      characterId?: string;
      skinId: string;
      hatId: string;
      costumeId?: string;
      faceId?: string;
      celebrationId?: string;
      victoryPoseId?: string;
    },
    mode: GameModeId,
    mapId: MapId,
    fillBots: boolean
  ): Promise<void> {
    await this.leaveRoom();
    try {
      const sessionToken = await this.getRequiredToken();
      const room = await this.getSdk().create('arena_room', {
        sessionToken,
        characterId: cosmetics.characterId ?? 'char-classic',
        skinId: cosmetics.skinId,
        hatId: cosmetics.hatId,
        costumeId: cosmetics.costumeId ?? 'costume-none',
        faceId: cosmetics.faceId ?? 'face-classic',
        celebrationId: cosmetics.celebrationId ?? 'celeb-cheer',
        victoryPoseId: cosmetics.victoryPoseId ?? 'pose-champion',
        mode,
        mapId,
        randomMap: false,
        fillBots,
      });
      this.bindRoom(room);
    } catch (err: any) {
      this.errorListeners.forEach((cb) => cb(err?.message || 'Failed to create room.'));
    }
  }

  public async joinRoom(
    roomCodeOrId: string,
    cosmetics: {
      characterId?: string;
      skinId: string;
      hatId: string;
      costumeId?: string;
      faceId?: string;
      celebrationId?: string;
      victoryPoseId?: string;
    }
  ): Promise<void> {
    await this.leaveRoom();
    try {
      const sessionToken = await this.getRequiredToken();
      let targetRoomId = roomCodeOrId;
      const res = await fetch(
        `${getMultiplayerHttpBase()}/api/rooms/resolve/${encodeURIComponent(roomCodeOrId)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const data = await res.json();
        targetRoomId = data.roomId;
      } else if (res.status === 404) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Room "${roomCodeOrId}" not found.`);
      }
      const room = await this.getSdk().joinById(targetRoomId, {
        sessionToken,
        characterId: cosmetics.characterId ?? 'char-classic',
        skinId: cosmetics.skinId,
        hatId: cosmetics.hatId,
        costumeId: cosmetics.costumeId ?? 'costume-none',
        faceId: cosmetics.faceId ?? 'face-classic',
        celebrationId: cosmetics.celebrationId ?? 'celeb-cheer',
        victoryPoseId: cosmetics.victoryPoseId ?? 'pose-champion',
      });
      this.bindRoom(room);
    } catch (err: any) {
      this.errorListeners.forEach((cb) =>
        cb(err?.message || `Could not join room "${roomCodeOrId}".`)
      );
    }
  }

  public async quickJoin(
    cosmetics: {
      characterId?: string;
      skinId: string;
      hatId: string;
      costumeId?: string;
      faceId?: string;
      celebrationId?: string;
      victoryPoseId?: string;
    },
    fillBots = true
  ): Promise<void> {
    await this.leaveRoom();
    try {
      const sessionToken = await this.getRequiredToken();
      const room = await this.getSdk().joinOrCreate('arena_room', {
        sessionToken,
        characterId: cosmetics.characterId ?? 'char-classic',
        skinId: cosmetics.skinId,
        hatId: cosmetics.hatId,
        costumeId: cosmetics.costumeId ?? 'costume-none',
        faceId: cosmetics.faceId ?? 'face-classic',
        celebrationId: cosmetics.celebrationId ?? 'celeb-cheer',
        victoryPoseId: cosmetics.victoryPoseId ?? 'pose-champion',
        mode: 'race',
        mapId: 'sky-rush',
        randomMap: true,
        fillBots,
      });
      this.bindRoom(room);
    } catch (err: any) {
      this.errorListeners.forEach((cb) => cb(err?.message || 'Matchmaking failed.'));
    }
  }

  public async leaveRoom(): Promise<void> {
    if (this.activeRoom) {
      const old = this.activeRoom;
      this.intentionalLeave = true;
      this.activeRoom = null;
      this.clearReconnectToken();
      try {
        await old.leave();
      } catch {
        // ignore
      }
      this.roomListeners.forEach((cb) => cb(null));
    }
  }

  public setReady(ready: boolean): void {
    this.activeRoom?.send('room:ready', { ready });
  }

  public configureRoom(mode: GameModeId, mapId: MapId, fillBots?: boolean): void {
    this.activeRoom?.send('room:config', { mode, mapId, fillBots, randomMap: false });
  }

  public startMatch(): void {
    this.activeRoom?.send('match:start');
  }

  public nextRound(): void {
    this.activeRoom?.send('match:nextRound');
  }

  public returnToLobby(): void {
    this.activeRoom?.send('room:returnToLobby');
  }

  public sendPose(
    position: [number, number, number],
    rotationY: number,
    velocity: [number, number, number],
    animState: CharacterAnimState
  ): void {
    this.activeRoom?.send('player:pose', { position, rotationY, velocity, animState });
  }

  public sendQualify(): void {
    this.activeRoom?.send('player:qualify');
  }

  public sendEliminate(): void {
    this.activeRoom?.send('player:eliminate');
  }

  public sendAbility(
    origin: [number, number, number],
    targetPos?: [number, number, number]
  ): void {
    this.activeRoom?.send('player:ability', { origin, targetPos });
  }

  public onRoomUpdate(cb: RoomListener): () => void {
    this.roomListeners.add(cb);
    return () => this.roomListeners.delete(cb);
  }

  public onRoomsList(cb: RoomsListListener): () => void {
    this.roomsListListeners.add(cb);
    return () => this.roomsListListeners.delete(cb);
  }

  public onError(cb: ErrorListener): () => void {
    this.errorListeners.add(cb);
    return () => this.errorListeners.delete(cb);
  }

  public onStatus(cb: StatusListener): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  public onAvailability(cb: AvailabilityListener): () => void {
    this.availabilityListeners.add(cb);
    return () => this.availabilityListeners.delete(cb);
  }

  public onRewardGrant(cb: RewardListener): () => void {
    this.rewardListeners.add(cb);
    return () => this.rewardListeners.delete(cb);
  }

  public onPoseCorrection(cb: PoseCorrectionListener): () => void {
    this.poseCorrectionListeners.add(cb);
    return () => this.poseCorrectionListeners.delete(cb);
  }

  public onAbilityEffect(cb: AbilityEffectListener): () => void {
    this.abilityEffectListeners.add(cb);
    return () => this.abilityEffectListeners.delete(cb);
  }
}

export const colyseusClient = new ColyseusMultiplayerClient();
