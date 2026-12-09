import { schema, t, type SchemaType } from '@colyseus/schema';

export const PlayerSchema = schema({
  id: t.string().default(''),
  sessionId: t.string().default(''),
  name: t.string().default('Player'),
  characterId: t.string().default('char-classic'),
  skinId: t.string().default('bumble-bean'),
  hatId: t.string().default('hat-none'),
  costumeId: t.string().default('costume-none'),
  faceId: t.string().default('face-classic'),
  celebrationId: t.string().default('celeb-cheer'),
  victoryPoseId: t.string().default('pose-champion'),
  isBot: t.boolean().default(false),
  authType: t.string().default('guest'),
  ready: t.boolean().default(false),
  isHost: t.boolean().default(false),
  connected: t.boolean().default(true),
  team: t.string().default(''),
  qualified: t.boolean().default(false),
  eliminated: t.boolean().default(false),
  finishRank: t.int16().default(-1),
  finishTimeMs: t.int32().default(-1),
  score: t.int32().default(0),
  x: t.float32().default(0),
  y: t.float32().default(2),
  z: t.float32().default(4),
  rotationY: t.float32().default(Math.PI),
  vx: t.float32().default(0),
  vy: t.float32().default(0),
  vz: t.float32().default(0),
  animState: t.string().default('idle'),
});

export type PlayerSchemaType = SchemaType<typeof PlayerSchema>;

export const ArenaState = schema({
  roomCode: t.string().default(''),
  matchId: t.string().default(''),
  hostId: t.string().default(''),
  mode: t.string().default('race'),
  mapId: t.string().default('sky-rush'),
  roundNumber: t.uint8().default(1),
  totalRounds: t.uint8().default(3),
  maxPlayers: t.uint8().default(20),
  minPlayers: t.uint8().default(2),
  fillBots: t.boolean().default(true),
  botCount: t.uint8().default(0),
  lobbyCountdown: t.int16().default(-1),
  status: t.string().default('waiting'),
  countdownRemaining: t.uint8().default(3),
  timeRemaining: t.uint16().default(90),
  qualifyTarget: t.uint8().default(1),
  winnerId: t.string().default(''),
  players: t.map(PlayerSchema),
});

export type ArenaStateType = SchemaType<typeof ArenaState>;
