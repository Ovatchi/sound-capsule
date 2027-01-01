import { isRecord } from '../../utils/record';
import type { SpotifyItem, SpotifyOverview, TimeRange } from '../../types/spotify';
import { getAccessToken, logout } from './session';
import { request, SpotifyError } from './errors';

const pending = new Map<string, Promise<unknown>>();
function get(path: string): Promise<unknown> {
  const active = pending.get(path);
  if (active) return active;
  const task = fetchItem(path).finally(() => pending.delete(path));
  pending.set(path, task);
  return task;
}

async function fetchItem(path: string): Promise<unknown> {
  const call = (token: string) =>
    request(`https://api.spotify.com/v1${path}`, { headers: { Authorization: `Bearer ${token}` } });

  const token = await getAccessToken();
  let response = await call(token);
  if (response.status === 401) response = await call(await getAccessToken(token));

  if (response.ok) return response.json();

  if (response.status === 401) {
    logout();
    throw new SpotifyError('Sessão expirada. Conecte novamente.', 401);
  }
  if (response.status === 403) {
    throw new SpotifyError(
      'Acesso negado. Confira se o dono do app tem Premium, se sua conta está em "User Management" e se as permissões foram aceitas.',
      403,
    );
  }
  throw new SpotifyError(`O Spotify está indisponível no momento (erro ${response.status}).`, response.status);
}

function imageUrl(url?: string) {
  return url && /^https:\/\/[a-z0-9-]+\.scdn\.co\//i.test(url) ? url : undefined;
}
function spotifyLink(url?: string) {
  return url && /^https:\/\/open\.spotify\.com\//i.test(url) ? url : 'https://open.spotify.com/';
}

function parseItems(page: unknown, kind: 'artist' | 'track' | 'recent'): SpotifyItem[] {
  if (!isRecord(page) || !Array.isArray(page.items)) {
    throw new SpotifyError('Resposta inesperada do Spotify. Tente novamente.');
  }
  const items: SpotifyItem[] = [];
  const rows: unknown[] = page.items;
  for (const row of rows) {
    const item = kind === 'recent' && isRecord(row) ? row.track : row;
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    const artwork = kind === 'artist' ? item : item.album;
    const image: unknown = isRecord(artwork) && Array.isArray(artwork.images) ? artwork.images[0] : null;
    const link = isRecord(item.external_urls) ? item.external_urls.spotify : undefined;
    const artists: unknown[] = Array.isArray(item.artists) ? item.artists : [];
    items.push({
      id: item.id,
      name: item.name,
      subtitle:
        kind === 'artist'
          ? undefined
          : artists.flatMap((a) => (isRecord(a) && typeof a.name === 'string' ? [a.name] : [])).join(', '),
      imageUrl: isRecord(image) && typeof image.url === 'string' ? imageUrl(image.url) : undefined,
      url: spotifyLink(typeof link === 'string' ? link : undefined),
    });
  }
  return items;
}

// Consulta independente dos arquivos. A correspondência com os nomes é feita no navegador.
export async function coverArtists() {
  const page = await get('/me/top/artists?limit=50');
  return parseItems(page, 'artist');
}

export async function fetchOverview(range: TimeRange): Promise<SpotifyOverview> {
  const query = `time_range=${range}&limit=5`;
  const [me, artists, tracks, recent] = await Promise.all([
    get('/me'),
    get(`/me/top/artists?${query}`),
    get(`/me/top/tracks?${query}`),
    // Secundário: se falhar, o restante do dashboard continua funcionando.
    get('/me/player/recently-played?limit=5')
      .then((page) => parseItems(page, 'recent'))
      .catch(() => null),
  ]);

  return {
    displayName: isRecord(me) && typeof me.display_name === 'string' ? me.display_name : 'ouvinte',
    artists: parseItems(artists, 'artist'),
    tracks: parseItems(tracks, 'track'),
    recent,
  };
}
