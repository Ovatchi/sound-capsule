import { isRecord } from '../../utils/record';
import { SpotifyError } from './errors';
import { validCallback } from './redirect';
import { clientId, PKCE_KEY, requestToken, sessionGeneration } from './session';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const SCOPES = 'user-top-read user-read-recently-played';
const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim() ?? '';

export const isConfigured = Boolean(clientId && validCallback(redirectUri, location.origin));

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const randomString = (size: number) => base64Url(crypto.getRandomValues(new Uint8Array(size)));

export async function login() {
  if (!isConfigured) throw new SpotifyError('Confira o Client ID e a URL de retorno deste ambiente.');

  const verifier = randomString(64);
  const state = randomString(16);
  const started = sessionGeneration();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  if (started !== sessionGeneration()) throw new SpotifyError('Login cancelado.');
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

let callback: Promise<void> | null = null;

async function exchangeCode(search: string) {
  const params = new URLSearchParams(search);
  const raw = sessionStorage.getItem(PKCE_KEY);
  sessionStorage.removeItem(PKCE_KEY);
  const saved: unknown = JSON.parse(raw ?? 'null');
  if (
    !isConfigured ||
    location.pathname !== '/callback' ||
    !isRecord(saved) ||
    saved.redirectUri !== redirectUri ||
    typeof saved.created !== 'number' ||
    !Number.isFinite(saved.created) ||
    saved.created > Date.now() ||
    Date.now() - saved.created > 600_000 ||
    typeof saved.verifier !== 'string' ||
    !/^[A-Za-z0-9_-]{86}$/.test(saved.verifier) ||
    typeof saved.state !== 'string' ||
    !/^[A-Za-z0-9_-]{22}$/.test(saved.state) ||
    params.getAll('state').length !== 1 ||
    params.get('state') !== saved.state ||
    params.getAll('code').length > 1 ||
    (params.has('code') && params.has('error'))
  ) {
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
