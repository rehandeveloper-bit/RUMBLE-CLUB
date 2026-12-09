# ULTIMATE FALL ARENA — Setup & Deployment Guide

3D obstacle-course battle royale built with React, TypeScript, Three.js, React Three Fiber, Rapier Physics, Firebase Auth/Firestore, and an optional server-authoritative Colyseus Node.js + WebSocket backend.

---

## Mode 1: Offline Practice & Solo Mode (No Backend Required)

The entire 3D game — all 5 arenas (*Sky Dash*, *Lava Run*, *Neon Tower*, *Rainbow Rush*, *Final Survival Arena*), all game modes vs 19 AI opponents, character customization, shop, settings, and Firebase Google cloud profile saving — runs 100% client-side with **no multiplayer backend or environment variables required**:

```bash
npm install
npm run dev:client
```

Or build static files (`dist/`) for any static host:

```bash
npm run build
npm run preview
```

When no multiplayer backend is detected, the app automatically operates cleanly in **Offline Mode** and lets you jump straight into Offline Practice matches.

---

## Mode 2: Combined Full-Stack Local Mode (Port `3000`)

Runs the Express API, Colyseus WebSocket server, and Vite frontend together on `http://localhost:3000` with no extra environment variables needed:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in two or more browser tabs to play real-time online multiplayer locally.

---

## Mode 3: Separate Frontend & Deployed Multiplayer Server

You can deploy the Colyseus server independently later and point any frontend build to it using optional `VITE_*` environment variables.

### 1. Start or Deploy the Standalone Multiplayer Server

```bash
export SERVER_ONLY=true
export PORT=3001
# Optional: restrict CORS to your deployed frontend origin
# export CLIENT_ORIGIN=<your-frontend-origin>
# Optional: persistent HMAC secret (auto-generates random secret in dev if unset)
# export SESSION_SECRET=<long-random-secret>

npm run dev:server
# Production:
# npm run start:server
```

### 2. Connect the Frontend (Optional Env Vars)

During local separate-port testing:

```bash
npm run dev:client:mp
```

Or for a static production build connected to your deployed Colyseus server, set `VITE_COLYSEUS_URL` and `VITE_API_URL` at build time:

```bash
VITE_COLYSEUS_URL=wss://<your-multiplayer-host> VITE_API_URL=https://<your-multiplayer-host> npm run build
```

---

## Environment Variables (`.env.example`)

All multiplayer variables are optional during local development:

| Variable | Side | Purpose |
| --- | --- | --- |
| `VITE_COLYSEUS_URL` | Client (Optional) | WebSocket endpoint for a separate/deployed Colyseus server |
| `VITE_API_URL` | Client (Optional) | HTTP API base URL if different from `VITE_COLYSEUS_URL` |
| `SERVER_ONLY` | Server (Optional) | Set `true` to run Express + Colyseus without Vite/static serving |
| `PORT` | Server (Optional) | Server port (`3000` combined, `3001` standalone) |
| `CLIENT_ORIGIN` | Server (Optional) | Allowed CORS origin when serving a separate frontend |
| `SESSION_SECRET` | Server (Optional) | HMAC key for session tokens (random runtime secret used if unset) |
