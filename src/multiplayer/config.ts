export type ServerAvailability = 'checking' | 'online' | 'offline';

function cleanEnvUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().replace(/\/$/, '');
  return trimmed.length > 0 ? trimmed : null;
}

export function getMultiplayerHttpBase(): string {
  const customApi = cleanEnvUrl(import.meta.env.VITE_API_URL);
  if (customApi) return customApi;

  const customColyseus = cleanEnvUrl(import.meta.env.VITE_COLYSEUS_URL);
  if (customColyseus) {
    return customColyseus.replace(/^ws(s?):/i, 'http$1:');
  }

  // Empty string uses same-origin `/api/*` when full-stack server.ts is serving the app.
  return '';
}

export function getMultiplayerWsEndpoint(): string {
  const customColyseus = cleanEnvUrl(import.meta.env.VITE_COLYSEUS_URL);
  if (customColyseus) return customColyseus;

  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

export function hasCustomMultiplayerEnv(): boolean {
  return Boolean(
    cleanEnvUrl(import.meta.env.VITE_COLYSEUS_URL) ||
      cleanEnvUrl(import.meta.env.VITE_API_URL)
  );
}

export async function probeMultiplayerBackend(timeoutMs = 2500): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getMultiplayerHttpBase()}/api/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = await res.json();
    return Boolean(data?.ok === true && data?.engine === 'colyseus');
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}
