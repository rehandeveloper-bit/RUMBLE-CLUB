export type MapId =
  | 'sky-rush'
  | 'lava-land'
  | 'ice-kingdom'
  | 'cyber-city'
  | 'jungle-run'
  | 'candy-world';

export type GameModeId =
  | 'race'
  | 'survival'
  | 'team'
  | 'final'
  | 'practice';

export type QualityLevel = 'low' | 'medium' | 'high';

export type MatchPhase =
  | 'menu'
  | 'multiplayer-browser'
  | 'multiplayer-room'
  | 'loading'
  | 'countdown'
  | 'playing'
  | 'round-results'
  | 'victory'
  | 'eliminated';

export type CharacterAnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'dive'
  | 'fall'
  | 'celebrate'
  | 'victory';

export type TeamColor = 'red' | 'blue' | null;

export type CosmeticRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export type CosmeticCategory =
  | 'character'
  | 'skin'
  | 'costume'
  | 'hat'
  | 'face'
  | 'celebration'
  | 'victoryPose'
  | 'trail';

export type CharacterAbilityId =
  | 'none'
  | 'blindness'
  | 'quake'
  | 'balloon'
  | 'bounce'
  | 'teleport'
  | 'vanish'
  | 'turboDash'
  | 'dragonBurst'
  | 'bambooShield'
  | 'dinoStomp'
  | 'royalGuard'
  | 'partyDecoy'
  | 'bunnyBounce'
  | 'howlRadar'
  | 'zeroGravity'
  | 'swiftSlice'
  | 'snowGlobe'
  | 'mirrorDouble'
  | 'neonBeat';

export interface PlayableCharacterDef {
  id: string;
  name: string;
  title: string;
  price: number;
  rarity: CosmeticRarity;
  bodyType: 'standard' | 'heavy';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  abilityId: CharacterAbilityId;
  abilityName: string;
  abilityDescription: string;
  radiusMeters: number;
  maxTargets?: number;
  durationSec: number;
  cooldownSec: number;
  description: string;
}

export interface AbilityEventPayload {
  casterId: string;
  casterName: string;
  characterId: string;
  abilityId: CharacterAbilityId;
  origin: [number, number, number];
  targetPos?: [number, number, number];
  affectedIds: string[];
  radiusMeters: number;
  durationMs: number;
}

export interface SkinDef {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  visorColor: string;
  accentColor: string;
  price: number;
  rarity: CosmeticRarity;
  pattern: 'solid' | 'stripe' | 'visor' | 'crown' | 'neon' | 'duo';
  description?: string;
}

export interface AccessoryDef {
  id: string;
  name: string;
  type: 'hat' | 'trail';
  price: number;
  color: string;
  rarity: CosmeticRarity;
  description: string;
}

export interface CostumeDef {
  id: string;
  name: string;
  price: number;
  rarity: CosmeticRarity;
  primaryColor: string;
  accentColor: string;
  description: string;
}

export interface FaceDesignDef {
  id: string;
  name: string;
  price: number;
  rarity: CosmeticRarity;
  eyeColor: string;
  style: 'classic' | 'determined' | 'starry' | 'wink' | 'cyber' | 'cyclops' | 'fierce';
  description: string;
}

export interface CelebrationDef {
  id: string;
  name: string;
  price: number;
  rarity: CosmeticRarity;
  style: 'cheer' | 'spin' | 'backflip' | 'disco' | 'rocket';
  description: string;
}

export interface VictoryPoseDef {
  id: string;
  name: string;
  price: number;
  rarity: CosmeticRarity;
  style: 'champion' | 'hero' | 'flex' | 'zen' | 'salute';
  description: string;
}

export interface DailyOfferItem {
  itemId: string;
  category: CosmeticCategory;
  name: string;
  description: string;
  rarity: CosmeticRarity;
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  previewColor: string;
}

export interface DailyShopCatalog {
  dateKey: string;
  nextResetIso: string;
  offers: DailyOfferItem[];
}

export interface MatchHistoryEntry {
  id: string;
  mode: GameModeId;
  mapId: MapId;
  mapName: string;
  rank: number | null;
  qualified: boolean;
  won: boolean;
  coinsEarned: number;
  xpEarned: number;
  durationSec: number | null;
  playedAt: string;
}

export interface DailyRewardTier {
  day: number;
  coins: number;
  xp: number;
  label: string;
}

export interface GameSettings {
  quality: QualityLevel;
  musicVolume: number;
  sfxVolume: number;
  cameraSensitivity: number;
  invertY: boolean;
  showMobileControls: 'auto' | 'always' | 'off';
  showPlayerNames: boolean;
}

export interface PlayerProfile {
  playerId: string;
  nickname: string;
  coins: number;
  xp: number;
  level: number;
  crowns: number;
  wins: number;
  matchesPlayed: number;
  qualifications: number;
  bestRank: number | null;
  bestTimeSec: number | null;
  dailyLoginStreak: number;
  lastDailyClaimDate: string | null;
  unlockedCharacters: string[];
  unlockedSkins: string[];
  unlockedCostumes: string[];
  unlockedFaces: string[];
  unlockedCelebrations: string[];
  unlockedVictoryPoses: string[];
  unlockedAccessories: string[];
  equippedCharacterId: string;
  equippedSkinId: string;
  equippedCostumeId: string;
  equippedFaceId: string;
  equippedHatId: string;
  equippedCelebrationId: string;
  equippedVictoryPoseId: string;
  equippedTrailId: string;
  matchHistory: MatchHistoryEntry[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  crowns: number;
  wins: number;
  level?: number;
  bestTimeSec: number | null;
  skinId: string;
  isLocal?: boolean;
}

export interface ParticipantState {
  id: string;
  name: string;
  isBot: boolean;
  isLocal: boolean;
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId?: string;
  faceId?: string;
  celebrationId?: string;
  victoryPoseId?: string;
  team: TeamColor;
  position: [number, number, number];
  rotationY: number;
  velocity: [number, number, number];
  animState: CharacterAnimState;
  qualified: boolean;
  eliminated: boolean;
  finishTimeMs: number | null;
  finishRank: number | null;
  checkpointIndex: number;
  score: number;
}

export interface MapMeta {
  id: MapId;
  name: string;
  subtitle: string;
  modeSupport: GameModeId[];
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  accentColor: string;
  lengthZ: number;
  durationSec: number;
  description: string;
}

export interface GameModeMeta {
  id: GameModeId;
  name: string;
  shortDesc: string;
  playerCount: number;
  rounds: number;
  defaultMap: MapId;
}

export interface InputState {
  moveX: number;
  moveZ: number;
  jumpPressed: boolean;
  divePressed: boolean;
  abilityPressed: boolean;
  abilityQueued?: boolean;
  cameraYaw: number;
  cameraPitch: number;
}

export type AuthMode = 'google' | 'guest';

export interface AuthSession {
  playerId: string;
  nickname: string;
  authType: AuthMode;
  token: string;
  email?: string | null;
}

export interface RewardGrantPayload {
  grantId: string;
  playerId: string;
  matchId: string;
  roundNumber: number;
  mode: GameModeId;
  mapId: MapId;
  coins: number;
  xp: number;
  crowns: number;
  qualified: boolean;
  won: boolean;
  rank: number | null;
  durationSec: number | null;
}

export interface MultiplayerRoomSummary {
  roomId?: string;
  roomCode: string;
  hostName: string;
  mode: GameModeId;
  mapId: MapId;
  playerCount: number;
  maxPlayers: number;
  humanCount: number;
  botCount: number;
  fillBots: boolean;
  minPlayers: number;
  status: 'waiting' | 'countdown' | 'playing' | 'results' | 'finished';
}

export interface MultiplayerPlayerInfo {
  id: string;
  name: string;
  characterId: string;
  skinId: string;
  hatId: string;
  costumeId: string;
  faceId: string;
  celebrationId: string;
  victoryPoseId: string;
  isBot: boolean;
  authType: 'google' | 'guest' | 'bot';
  ready: boolean;
  isHost: boolean;
  connected: boolean;
  team: TeamColor;
  qualified: boolean;
  eliminated: boolean;
  finishRank: number | null;
  finishTimeMs: number | null;
  score: number;
  position: [number, number, number];
  rotationY: number;
  velocity: [number, number, number];
  animState: CharacterAnimState;
}

export interface MultiplayerRoomState {
  roomCode: string;
  matchId: string;
  hostId: string;
  mode: GameModeId;
  mapId: MapId;
  roundNumber: number;
  totalRounds: number;
  maxPlayers: number;
  minPlayers: number;
  fillBots: boolean;
  botCount: number;
  lobbyCountdown: number;
  status: 'waiting' | 'countdown' | 'playing' | 'results' | 'finished';
  countdownRemaining: number;
  timeRemaining: number;
  qualifyTarget: number;
  winnerId: string | null;
  players: MultiplayerPlayerInfo[];
}
