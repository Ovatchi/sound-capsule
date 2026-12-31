import type { SpotifyItem, SpotifyOverview, TimeRange } from '../../types/spotify';
import { getAccessToken, logout } from './auth';
import { request, SpotifyError } from './errors';

interface Image { url: string }
interface ApiArtist { id: string; name: string; images?: Image[]; external_urls: { spotify: string } }
interface ApiTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { images?: Image[] };
  external_urls: { spotify: string };
}
interface Page<T> { items: T[] }

const pending = new Map<string, Promise<unknown>>();
function get<T>(path: string): Promise<T> {
  const active = pending.get(path);
  if (active) return active as Promise<T>;
  const task = fetchItem<T>(path).finally(() => pending.delete(path));
  pending.set(path, task);
  return task;
}

async function fetchItem<T>(path: string): Promise<T> {
  const call = (token: string) =>
    request(`https://api.spotify.com/v1${path}`, { headers: { Authorization: `Bearer ${token}` } });

  const token = await getAccessToken();
  let response = await call(token);
  if (response.status === 401) response = await call(await getAccessToken(token));

  if (response.ok) return (await response.json()) as T;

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

const toArtist = (a: ApiArtist): SpotifyItem => ({
  id: a.id,
  name: a.name,
  imageUrl: imageUrl(a.images?.[0]?.url),
  url: spotifyLink(a.external_urls?.spotify),
});

const toTrack = (t: ApiTrack): SpotifyItem => ({
  id: t.id,
  name: t.name,
  subtitle: t.artists.map((a) => a.name).join(', '),
  imageUrl: imageUrl(t.album?.images?.[0]?.url),
  url: spotifyLink(t.external_urls?.spotify),
});

// Consulta independente dos arquivos. A correspondência com os nomes é feita no navegador.
export async function coverArtists() {
  const page = await get<Page<ApiArtist>>('/me/top/artists?limit=50');
  return page.items.map(toArtist);
}

export async function fetchOverview(range: TimeRange): Promise<SpotifyOverview> {
  const query = `time_range=${range}&limit=5`;
  const [me, artists, tracks, recent] = await Promise.all([
    get<{ display_name: string | null }>('/me'),
    get<Page<ApiArtist>>(`/me/top/artists?${query}`),
    get<Page<ApiTrack>>(`/me/top/tracks?${query}`),
    // Secundário: se falhar, o restante do dashboard continua funcionando.
    get<Page<{ track: ApiTrack }>>('/me/player/recently-played?limit=5').catch(() => null),
  ]);

  return {
    displayName: me.display_name ?? 'ouvinte',
    artists: artists.items.map(toArtist),
    tracks: tracks.items.map(toTrack),
    recent: recent && recent.items.map((i) => toTrack(i.track)),
  };
}
