import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server, WebSocketTransport, matchMaker } from 'colyseus';
import { createServer as createViteServer } from 'vite';
import { ArenaRoom } from './server/ArenaRoom.ts';
import {
  extractBearerToken,
  issueSessionToken,
  sanitizeDisplayName,
  verifyGoogleIdToken,
  verifySessionToken,
} from './server/auth.ts';
import { createHttpRateLimiter } from './server/rateLimiter.ts';
import { rewardRegistry } from './server/rewards.ts';
import { progressionStore } from './server/progressionStore.ts';
import {
  DAILY_REWARD_TIERS,
  getAllPurchasableCatalog,
  getDailyShopCatalog,
} from './src/game-state/gameData.ts';
import type { GameModeId, MapId } from './src/game-state/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ONLY = process.env.SERVER_ONLY === 'true';
const cliPortIdx = process.argv.indexOf('--port');
const cliPort =
  cliPortIdx >= 0 && process.argv[cliPortIdx + 1]
    ? Number(process.argv[cliPortIdx + 1])
    : NaN;
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : Number(process.env.PORT || (SERVER_ONLY ? 3001 : 3000));
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const VALID_SOLO_MODES: GameModeId[] = ['race', 'survival', 'team', 'final', 'practice'];
const VALID_SOLO_MAPS: MapId[] = [
  'sky-rush',
  'lava-land',
  'ice-kingdom',
  'cyber-city',
  'jungle-run',
  'candy-world',
];

async function startServer() {
  let viteMiddleware: express.RequestHandler | null = null;
  if (!SERVER_ONLY && process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteMiddleware = vite.middlewares;
  }

  const authRateLimit = createHttpRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    keyPrefix: 'auth',
  });
  const roomsRateLimit = createHttpRateLimiter({
    windowMs: 60_000,
    maxRequests: 90,
    keyPrefix: 'rooms',
  });
  const rewardRateLimit = createHttpRateLimiter({
    windowMs: 60_000,
    maxRequests: 30,
    keyPrefix: 'reward',
  });
  const shopRateLimit = createHttpRateLimiter({
    windowMs: 60_000,
    maxRequests: 40,
    keyPrefix: 'shop',
  });

  const gameServer = new Server({
    transport: new WebSocketTransport(),
    greet: false,
    express: async (app) => {
      app.use(express.json({ limit: '32kb' }));

      // Enable CORS for standalone frontend <-> separate multiplayer server deployments
      app.use('/api', (req, res, next) => {
        res.setHeader('Access-Control-Allow-Origin', CLIENT_ORIGIN);
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (req.method === 'OPTIONS') {
          res.status(204).end();
          return;
        }
        next();
      });

      app.get('/api/health', (_req, res) => {
        res.json({ ok: true, engine: 'colyseus', standalone: SERVER_ONLY });
      });

      // Guest authentication — issues signed HMAC session token + unique player ID
      app.post('/api/auth/guest', authRateLimit, (req, res) => {
        const nickname = sanitizeDisplayName(req.body?.nickname, 'GuestRunner');
        const guestId = `guest_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        const token = issueSessionToken(guestId, nickname, 'guest');
        const profile = progressionStore.getOrCreateProfile(guestId, nickname);
        res.json({
          token,
          playerId: guestId,
          nickname,
          authType: 'guest',
          profile,
        });
      });

      // Google authentication — verifies Firebase ID token and binds verified UID
      app.post('/api/auth/google', authRateLimit, async (req, res) => {
        const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
        if (!idToken) {
          res.status(400).json({ error: 'Missing Firebase ID token.' });
          return;
        }
        const verified = await verifyGoogleIdToken(idToken);
        if (!verified) {
          res.status(401).json({ error: 'Invalid or unverified Google account token.' });
          return;
        }
        const customName = sanitizeDisplayName(req.body?.nickname, verified.name);
        const token = issueSessionToken(verified.uid, customName, 'google');
        const profile = progressionStore.getOrCreateProfile(verified.uid, customName);
        res.json({
          token,
          playerId: verified.uid,
          nickname: customName,
          authType: 'google',
          profile,
        });
      });

      // Authenticated nickname update — refreshes signed session token & persistent profile
      app.post('/api/auth/rename', authRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Valid session token required.' });
          return;
        }
        const nickname = sanitizeDisplayName(req.body?.nickname, claims.name);
        const token = issueSessionToken(claims.sub, nickname, claims.authType);
        const profile = progressionStore.updateNickname(claims.sub, nickname);
        res.json({
          token,
          playerId: claims.sub,
          nickname,
          authType: claims.authType,
          profile,
        });
      });

      // Canonical shop catalog & daily rotating discounted offers
      app.get('/api/shop/catalog', shopRateLimit, (_req, res) => {
        const daily = getDailyShopCatalog(new Date());
        res.json({
          items: getAllPurchasableCatalog(),
          daily,
          dailyRewardTiers: DAILY_REWARD_TIERS,
        });
      });

      // Authoritative player profile fetch
      app.get('/api/profile/me', shopRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const profile = progressionStore.getOrCreateProfile(claims.sub, claims.name);
        res.json({ profile });
      });

      // Server-validated cosmetic shop purchase (strict balance & ownership checks)
      app.post('/api/shop/purchase', shopRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Sign in required before making shop purchases.' });
          return;
        }
        const result = progressionStore.purchaseCosmetic(
          claims.sub,
          claims.name,
          req.body?.itemId
        );
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.json({
          ok: true,
          itemId: result.itemId,
          pricePaid: result.pricePaid,
          profile: result.profile,
        });
      });

      // Server-validated cosmetic equip & nickname update (verifies ownership of every cosmetic)
      app.post('/api/profile/equip', shopRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Authentication required to save loadout.' });
          return;
        }
        const result = progressionStore.equipCosmetics(claims.sub, claims.name, req.body ?? {});
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.json({ ok: true, profile: result.profile });
      });

      // Server-validated Daily Login Reward (strictly once per UTC day)
      app.post('/api/rewards/daily', rewardRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Authentication required to claim daily rewards.' });
          return;
        }
        const result = progressionStore.claimDailyLoginReward(claims.sub, claims.name);
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.json({
          ok: true,
          coins: result.coins,
          xp: result.xp,
          streak: result.streak,
          leveledUp: result.leveledUp,
          profile: result.profile,
        });
      });

      // Single-use server-verified multiplayer reward claim endpoint
      app.post('/api/rewards/claim', rewardRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Authentication required to claim rewards.' });
          return;
        }
        const grantId = typeof req.body?.grantId === 'string' ? req.body.grantId.trim() : '';
        const result = rewardRegistry.claimGrant(grantId, claims.sub);
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        const updated = progressionStore.recordMatchReward(claims.sub, claims.name, {
          matchId: result.grant.matchId,
          mode: result.grant.mode,
          mapId: result.grant.mapId,
          coins: result.grant.coins,
          xp: result.grant.xp,
          crowns: result.grant.crowns,
          qualified: result.grant.qualified,
          won: result.grant.won,
          rank: result.grant.rank,
          durationSec: result.grant.durationSec,
          isFinalRound: result.grant.isFinalRound,
        });
        res.json({
          ok: true,
          grantId: result.grant.grantId,
          coins: result.grant.coins,
          xp: result.grant.xp,
          crowns: result.grant.crowns,
          qualified: result.grant.qualified,
          won: result.grant.won,
          leveledUp: updated.leveledUp,
          profile: updated.profile,
        });
      });

      // Server-calculated rewards for solo/AI matches when connected to backend
      app.post('/api/rewards/solo', rewardRateLimit, (req, res) => {
        const rawToken = extractBearerToken(req.headers.authorization);
        const claims = verifySessionToken(rawToken);
        if (!claims) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const mode: GameModeId = VALID_SOLO_MODES.includes(req.body?.mode)
          ? req.body.mode
          : 'practice';
        const mapId: MapId = VALID_SOLO_MAPS.includes(req.body?.mapId)
          ? req.body.mapId
          : 'sky-rush';
        const qualified = Boolean(req.body?.qualified);
        const won = Boolean(req.body?.won) && qualified;
        const isFinalRound = Boolean(req.body?.isFinalRound);
        const rank =
          typeof req.body?.rank === 'number' &&
          Number.isFinite(req.body.rank) &&
          req.body.rank >= 1 &&
          req.body.rank <= 20
            ? Math.floor(req.body.rank)
            : null;
        const durationSec =
          typeof req.body?.durationSec === 'number' &&
          Number.isFinite(req.body.durationSec) &&
          req.body.durationSec >= 5 &&
          req.body.durationSec <= 600
            ? Number(req.body.durationSec.toFixed(2))
            : null;

        // Server strictly calculates coins, XP, and crowns — ignores any client values
        let coins = 0;
        let xp = 0;
        let crowns = 0;
        if (isFinalRound) {
          if (won) {
            coins = mode === 'practice' ? 95 : 200;
            xp = mode === 'practice' ? 110 : 210;
            crowns = mode === 'practice' ? 0 : 1;
          } else {
            coins = 40;
            xp = 50;
          }
        } else {
          coins = qualified ? 60 : 30;
          xp = qualified ? 80 : 35;
        }
        if (qualified && rank === 1) {
          coins += 20;
          xp += 25;
        }

        const matchId = `solo_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        const updated = progressionStore.recordMatchReward(claims.sub, claims.name, {
          matchId,
          mode,
          mapId,
          coins,
          xp,
          crowns,
          qualified,
          won,
          rank,
          durationSec,
          isFinalRound,
        });

        res.json({
          ok: true,
          coins,
          xp,
          crowns,
          leveledUp: updated.leveledUp,
          profile: updated.profile,
        });
      });

      app.get('/api/rooms', roomsRateLimit, async (_req, res) => {
        try {
          const listings = await matchMaker.query({ name: 'arena_room' });
          const rooms = listings.map((r) => ({
            roomId: r.roomId,
            roomCode: (r.metadata?.roomCode as string) ?? r.roomId.slice(0, 6).toUpperCase(),
            hostName: (r.metadata?.hostName as string) ?? 'Host',
            mode: (r.metadata?.mode as string) ?? 'race',
            mapId: (r.metadata?.mapId as string) ?? 'sky-rush',
            playerCount: r.clients,
            maxPlayers: r.maxClients,
            humanCount: Number(r.metadata?.humanCount ?? r.clients),
            botCount: Number(r.metadata?.botCount ?? 0),
            fillBots: Boolean(r.metadata?.fillBots ?? true),
            minPlayers: Number(r.metadata?.minPlayers ?? 2),
            status: (r.metadata?.status as string) ?? 'waiting',
          }));
          res.json({ rooms });
        } catch {
          res.json({ rooms: [] });
        }
      });

      app.get('/api/rooms/resolve/:code', roomsRateLimit, async (req, res) => {
        const code = String(req.params.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
          res.status(400).json({ error: 'Invalid room code format.' });
          return;
        }
        try {
          const listings = await matchMaker.query({ name: 'arena_room' });
          const match = listings.find(
            (r) =>
              String(r.metadata?.roomCode ?? '').toUpperCase() === code ||
              r.roomId.toUpperCase() === code
          );
          if (!match) {
            res.status(404).json({ error: `Room "${code}" not found.` });
            return;
          }
          res.json({ roomId: match.roomId, roomCode: match.metadata?.roomCode ?? code });
        } catch {
          res.status(500).json({ error: 'Unable to query rooms.' });
        }
      });

      if (SERVER_ONLY) {
        app.get('/', (_req, res) => {
          res.json({
            service: 'Ultimate Fall Arena Multiplayer Server',
            engine: 'Colyseus 0.18 + WebSocket',
            health: '/api/health',
          });
        });
      } else if (viteMiddleware) {
        app.use(viteMiddleware);
      } else {
        const distDir = path.resolve(__dirname, 'dist');
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
    },
  });

  gameServer.define('arena_room', ArenaRoom);

  await gameServer.listen(PORT, '0.0.0.0');
  console.log(
    `Ultimate Fall Arena Colyseus server (${SERVER_ONLY ? 'standalone' : 'full-stack'}) running on http://0.0.0.0:${PORT}`
  );
}

startServer();
