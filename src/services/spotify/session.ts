import { isRecord } from '../../utils/record';
import { request, SpotifyError } from './errors';

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SESSION_KEY = 'sc.spotify.session';
export const PKCE_KEY = 'sc.spotify.pkce';

export const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim() ?? '';

// Remove sessões persistentes de versões anteriores, sem importar os tokens.
try {
  localStorage.removeItem(SESSION_KEY);
} catch {
  /* armazenamento bloqueado */
}
let generation = 0;
export const sessionGeneration = () => generation;
const logoutChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sc.logout') : null;
if (logoutChannel) logoutChannel.onmessage = () => clearSession();

interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readSession(): Session | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null');
    if (!isRecord(value)) return null;
    const { accessToken, refreshToken, expiresAt } = value;
    if (
      typeof accessToken !== 'string' ||
      !accessToken ||
      typeof refreshToken !== 'string' ||
      typeof expiresAt !== 'number' ||
      !Number.isFinite(expiresAt) ||
      (!refreshToken && expiresAt <= Date.now())
    )
      return null;
    return { accessToken, refreshToken, expiresAt };
  } catch {
    return null;
  }
}

export const isConnected = () => readSession() !== null;

export function logout() {
  logoutChannel?.postMessage('logout');
  clearSession();
}

function clearSession() {
  generation++;
  refreshing = null;
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(PKCE_KEY);
  notify();
}

export async function requestToken(body: Record<string, string>, previousRefresh = '') {
  const started = generation;
  const response = await request(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...body }),
  });

  if (!response.ok) {
    const error: unknown = await response.json().catch(() => null);
    if (started === generation && ((isRecord(error) && error.error === 'invalid_grant') || response.status === 401)) {
      logout();
      throw new SpotifyError('Sua autorização expirou ou foi revogada. Conecte novamente.', 401);
    }
    throw new SpotifyError(
      `O Spotify recusou a autenticação (${response.status}). Confira o Client ID e o Redirect URI.`,
      response.status,
    );
  }

  const data: unknown = await response.json();
  if (
    started !== generation ||
    !isRecord(data) ||
    typeof data.access_token !== 'string' ||
    !data.access_token ||
    typeof data.expires_in !== 'number' ||
    !Number.isFinite(data.expires_in) ||
    data.expires_in <= 0 ||
    (data.refresh_token !== undefined && typeof data.refresh_token !== 'string')
  ) {
    throw new SpotifyError('Sessão inválida ou encerrada. Conecte novamente.');
  }
  const session: Session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? previousRefresh,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  notify();
  return session;
}

let refreshing: Promise<string> | null = null;

async function refresh(staleToken?: string): Promise<string> {
  const run = async () => {
    const session = readSession();
    if (!session) throw new SpotifyError('Conecte sua conta do Spotify.', 401);
    if (!session.refreshToken) {
      logout();
      throw new SpotifyError('Sessão expirada. Conecte novamente.', 401);
    }
    // Outra chamada pode já ter renovado.
    if (session.accessToken !== staleToken && session.expiresAt > Date.now() + 60_000) {
      return session.accessToken;
    }
    const next = await requestToken(
      { grant_type: 'refresh_token', refresh_token: session.refreshToken },
      session.refreshToken,
    );
    return next.accessToken;
  };
  return navigator.locks ? navigator.locks.request(SESSION_KEY, run) : run();
}

/** Devolve um token válido. Passe o token rejeitado (401) para forçar a renovação. */
export async function getAccessToken(rejected?: string): Promise<string> {
  const session = readSession();
  if (!session) throw new SpotifyError('Conecte sua conta do Spotify.', 401);
  if (!rejected && session.expiresAt > Date.now() + 60_000) return session.accessToken;
  refreshing ??= refresh(rejected ?? session.accessToken).finally(() => (refreshing = null));
  return refreshing;
}
