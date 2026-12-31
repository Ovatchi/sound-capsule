import { request, SpotifyError } from './errors';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SCOPES = 'user-top-read user-read-recently-played';
const SESSION_KEY = 'sc.spotify.session';
const PKCE_KEY = 'sc.spotify.pkce';

const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim() ?? '';
const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim() ?? '';

export const isConfigured = Boolean(clientId && redirectUri);

/** Só credenciais ficam no navegador; dados de audição nunca são gravados. */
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
  window.addEventListener('storage', listener); // logout em outra aba
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function readSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
  } catch {
    return null;
  }
}

export const isConnected = () => readSession() !== null;

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(PKCE_KEY);
  notify();
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const randomString = (size: number) => base64Url(crypto.getRandomValues(new Uint8Array(size)));

export async function login() {
  if (!isConfigured) throw new SpotifyError('Configure o arquivo .env.local antes de conectar.');

  // O sessionStorage é por origem: o login precisa começar no mesmo endereço do redirect.
  const target = new URL(redirectUri);
  if (window.location.origin !== target.origin) {
    throw new SpotifyError(`Abra o app em ${target.origin} para conectar.`);
  }

  const verifier = randomString(64);
  const state = randomString(16);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state }));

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
  const response = await request(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...body }),
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { error?: string };
    if (error.error === 'invalid_grant') {
      logout();
      throw new SpotifyError('Sua autorização expirou ou foi revogada. Conecte novamente.', 401);
    }
    throw new SpotifyError(
      `O Spotify recusou a autenticação (${error.error ?? response.status}). Confira o Client ID e o Redirect URI.`,
      response.status,
    );
  }

  const data = (await response.json()) as TokenResponse;
  const session: Session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? previousRefresh,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  notify();
  return session;
}

let callback: Promise<void> | null = null;

async function exchangeCode(search: string) {
  const params = new URLSearchParams(search);
  const saved = JSON.parse(sessionStorage.getItem(PKCE_KEY) ?? 'null') as
    | { verifier: string; state: string }
    | null;
  sessionStorage.removeItem(PKCE_KEY);

  if (!saved || params.get('state') !== saved.state) {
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
    // Outra aba ou chamada pode já ter renovado.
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
