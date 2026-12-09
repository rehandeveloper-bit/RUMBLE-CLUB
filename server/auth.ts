import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export type AuthType = 'google' | 'guest';

export interface SessionClaims {
  sub: string;
  name: string;
  authType: AuthType;
  iat: number;
  exp: number;
}

interface FirebaseAppletConfig {
  projectId?: string;
}

let firebaseAdminReady = false;

function ensureFirebaseAdmin(): boolean {
  if (firebaseAdminReady) return true;
  try {
    const configPath = path.resolve(__dirname, '../firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return false;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
    if (
      !raw.projectId ||
      raw.projectId === 'remixed-project-id' ||
      raw.projectId.startsWith('remixed-')
    ) {
      return false;
    }
    if (!getApps().length) {
      initializeApp({ projectId: raw.projectId });
    } else {
      getApp();
    }
    firebaseAdminReady = true;
    return true;
  } catch (err) {
    console.warn('[auth] Firebase Admin ID token verifier unavailable:', err);
    return false;
  }
}

export function sanitizeDisplayName(val: unknown, fallback = 'Challenger'): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return cleaned || fallback;
}

export function sanitizeId(val: unknown, fallback: string, maxLen = 64): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
  return cleaned || fallback;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function issueSessionToken(sub: string, name: string, authType: AuthType): string {
  const now = Date.now();
  const claims: SessionClaims = {
    sub: sanitizeId(sub, `guest_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`),
    name: sanitizeDisplayName(name),
    authType,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(claims), 'utf-8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: unknown): SessionClaims | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const a = Buffer.from(providedSig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionClaims;
    if (
      !parsed ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.name !== 'string' ||
      (parsed.authType !== 'google' && parsed.authType !== 'guest') ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

export async function verifyGoogleIdToken(
  idToken: string
): Promise<{ uid: string; name: string; emailVerified: boolean } | null> {
  if (!ensureFirebaseAdmin()) return null;
  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    if (!decoded.uid || decoded.email_verified !== true) {
      return null;
    }
    const name = sanitizeDisplayName(
      decoded.name || (typeof decoded.email === 'string' ? decoded.email.split('@')[0] : ''),
      'Challenger'
    );
    return {
      uid: decoded.uid,
      name,
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    return null;
  }
}
