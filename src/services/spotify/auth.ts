import { request, SpotifyError } from './errors';
import { validCallback } from './redirect';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SCOPES = 'user-top-read user-read-recently-played';
const SESSION_KEY = 'sc.spotify.session';
const PKCE_KEY = 'sc.spotify.pkce';

const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim() ?? '';
const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim() ?? '';

export const isConfigured = Boolean(clientId && validCallback(redirectUri, location.origin));

// Remove sessões persistentes de versões anteriores, sem importar os tokens.
try { localStorage.removeItem(SESSION_KEY); } catch { /* armazenamento bloqueado */ }
let generation = 0;
const logoutChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sc.logout') : null;
if (logoutChannel) logoutChannel.onmessage = () => clearSession();

interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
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
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
    return s && typeof s.accessToken === 'string' && s.accessToken && Number.isFinite(s.expiresAt)
      && typeof s.refreshToken === 'string' && (s.refreshToken || s.expiresAt > Date.now()) ? s : null;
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

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const randomString = (size: number) => base64Url(crypto.getRandomValues(new Uint8Array(size)));

export async function login() {
  if (!isConfigured) throw new SpotifyError('Confira o Client ID e a URL de retorno deste ambiente.');

  const verifier = randomString(64);
  const state = randomString(16);
  const started = generation;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  if (started !== generation) throw new SpotifyError('Login cancelado.');
  sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state, created: Date.now(), redirectUri }));

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: SCOPES,
    state,
    code_challenge_method: 'S256',
    code_challenge: base64Url(new Uint8Array(digest)),
  });
  window.location.assign(`${AUTHORIZE_URL}?${params}`);
}

async function requestToken(body: Record<string, string>, previousRefresh = '') {
  const started = generation;
  const response = await request(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...body }),
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { error?: string };
    if (started === generation && (error.error === 'invalid_grant' || response.status === 401)) {
      logout();
      throw new SpotifyError('Sua autorização expirou ou foi revogada. Conecte novamente.', 401);
    }
    throw new SpotifyError(
      `O Spotify recusou a autenticação (${response.status}). Confira o Client ID e o Redirect URI.`,
      response.status,
    );
  }

  const data = (await response.json()) as TokenResponse;
  if (started !== generation || typeof data.access_token !== 'string' || !data.access_token ||
      !Number.isFinite(data.expires_in) || data.expires_in <= 0 ||
      (data.refresh_token !== undefined && typeof data.refresh_token !== 'string')) {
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

let callback: Promise<void> | null = null;

async function exchangeCode(search: string) {
  const params = new URLSearchParams(search);
  const raw = sessionStorage.getItem(PKCE_KEY);
  sessionStorage.removeItem(PKCE_KEY);
  const saved = JSON.parse(raw ?? 'null');
  if (!isConfigured || location.pathname !== '/callback' || !saved || saved.redirectUri !== redirectUri ||
      !Number.isFinite(saved.created) || saved.created > Date.now() || Date.now() - saved.created > 600_000 ||
      typeof saved.verifier !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(saved.verifier) ||
      typeof saved.state !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(saved.state) ||
      params.getAll('state').length !== 1 || params.get('state') !== saved.state ||
      params.getAll('code').length > 1 || (params.has('code') && params.has('error'))) {
    throw new SpotifyError('Não foi possível validar o retorno do login. Tente conectar novamente.');
  }
  const code = params.get('code');
  if (!code) {
    throw new SpotifyError(
      params.get('error') === 'access_denied'
        ? 'Você cancelou a autorização.'
        : 'O Spotify não retornou um código de autorização.',
    );
  }
  await requestToken({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: saved.verifier,
  });
}

/** Idempotente: o código só pode ser trocado uma vez (o StrictMode executa efeitos duas vezes). */
export const handleCallback = (search: string) => (callback ??= exchangeCode(search));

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
