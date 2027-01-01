import { isRecord } from '../utils/record';

export type Play = {
  time: number;
  coarse: boolean;
  artist: string;
  track: string;
  ms: number;
  album?: string;
  uri?: string;
};

const name = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export function normalize(r: unknown): Play | 'podcasts' | 'others' | 'invalid' {
  if (!isRecord(r)) return 'invalid';
  if (r.episodeName || r.podcastName || r.episode_name || r.spotify_episode_uri || r.episode_show_name)
    return 'podcasts';
  if (r.audiobook_title || r.audiobook_uri || r.audiobook_chapter_uri || r.video_name) return 'others';
  const coarse = !('ts' in r);
  const stamp = name(coarse ? r.endTime : r.ts);
  const iso = coarse && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(stamp) ? stamp.replace(' ', 'T') + ':00Z' : stamp;
  const time = Date.parse(iso);
  const ms = coarse ? r.msPlayed : r.ms_played;
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(iso) ||
    !Number.isFinite(time) ||
    time > Date.now() ||
    new Date(iso.slice(0, 10)).getUTCDate() !== Number(iso.slice(8, 10)) ||
    typeof ms !== 'number' ||
    !Number.isSafeInteger(ms) ||
    ms <= 0
  )
    return 'invalid';
  const artist = name(coarse ? r.artistName : r.master_metadata_album_artist_name);
  const track = name(coarse ? r.trackName : r.master_metadata_track_name);
  const uri = name(r.spotify_track_uri);
  if (uri && !uri.startsWith('spotify:track:')) return 'others';
  if (!artist && !track && !coarse && !uri) return 'others';
  if (
    !artist ||
    !track ||
    artist.length > 512 ||
    track.length > 512 ||
    uri.length > 128 ||
    name(r.master_metadata_album_album_name).length > 512 ||
    ms > 86400000
  )
    return 'invalid';
  return { time, coarse, artist, track, ms, album: name(r.master_metadata_album_album_name), uri };
}

// A exportação comum perde os segundos. Prefira o registro preciso quando houver sobreposição.
export function merge(existing: Play[], incoming: Play[]) {
  // Só aloca um mapa de instantes quando há mais de um horário preciso no minuto.
  const groups = new Map<string, Play | Map<number, Play>>();
  for (const batch of [existing, incoming]) {
    for (const p of batch) {
      const key = JSON.stringify([Math.floor(p.time / 60000), p.artist, p.track, p.ms]);
      const previous = groups.get(key);
      if (!previous) groups.set(key, p);
      else if (!p.coarse) {
        if (previous instanceof Map) previous.set(p.time, p);
        else if (previous.coarse || previous.time === p.time) groups.set(key, p);
        else
          groups.set(
            key,
            new Map([
              [previous.time, previous],
              [p.time, p],
            ]),
          );
      }
    }
  }
  const result: Play[] = [];
  for (const group of groups.values()) {
    if (group instanceof Map) {
      for (const play of group.values()) result.push(play);
    } else result.push(group);
  }
  return result;
}
