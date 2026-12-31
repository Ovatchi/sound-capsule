export type Play = {
  time: number
  coarse: boolean
  artist: string
  track: string
  ms: number
  album?: string
  uri?: string
}

const name = (value: unknown) => typeof value === 'string' ? value.trim() : ''

export function normalize(raw: unknown): Play | 'podcasts' | 'others' | 'invalid' {
  if (!raw || typeof raw !== 'object') return 'invalid'
  const r = raw as Record<string, unknown>
  if (r.episodeName || r.podcastName || r.episode_name || r.spotify_episode_uri || r.episode_show_name) return 'podcasts'
  if (r.audiobook_title || r.audiobook_uri || r.audiobook_chapter_uri || r.video_name) return 'others'
  const coarse = !('ts' in r)
  const stamp = name(coarse ? r.endTime : r.ts)
  const iso = coarse && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(stamp) ? stamp.replace(' ', 'T') + ':00Z' : stamp
  const time = Date.parse(iso)
  const ms = coarse ? r.msPlayed : r.ms_played
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(iso)
    || !Number.isFinite(time) || time > Date.now() || new Date(iso.slice(0,10)).getUTCDate() !== Number(iso.slice(8,10))
    || typeof ms !== 'number' || !Number.isSafeInteger(ms) || ms <= 0) return 'invalid'
  const artist = name(coarse ? r.artistName : r.master_metadata_album_artist_name)
  const track = name(coarse ? r.trackName : r.master_metadata_track_name)
  const uri = name(r.spotify_track_uri)
  if (uri && !uri.startsWith('spotify:track:')) return 'others'
  if (!artist && !track && !coarse && !uri) return 'others'
  if (!artist || !track || artist.length > 512 || track.length > 512 || uri.length > 128 ||
      name(r.master_metadata_album_album_name).length > 512 || ms > 86400000) return 'invalid'
  return { time, coarse, artist, track, ms, album: name(r.master_metadata_album_album_name), uri }
}

// A exportação comum perde os segundos. Prefira o registro preciso quando houver sobreposição.
export function merge(existing: Play[], incoming: Play[]) {
  const groups = new Map<string, Map<number, Play>>()
  for (const p of [...existing, ...incoming]) {
    const key = JSON.stringify([Math.floor(p.time / 60000), p.artist, p.track, p.ms])
    const group = groups.get(key) ?? new Map<number, Play>()
    if (!p.coarse) group.delete(-1)
    if (!p.coarse || !group.size) group.set(p.coarse ? -1 : p.time, p)
    groups.set(key, group)
  }
  return Array.from(groups.values()).flatMap(group => [...group.values()])
}

type Entry = { name: string, ms: number, count: number, artist?: string, url?: string }
export type Order = 'ms' | 'count'
function increment(map: Map<string, Entry>, key: string, title: string, play: Play, artist?: string) {
  const entry: Entry = map.get(key) ?? { name: title, ms: 0, count: 0, artist }
  entry.ms += play.ms
  entry.count++
  if (artist && play.uri && /^spotify:track:[a-zA-Z0-9]{22}$/.test(play.uri)) {
    entry.url = 'https://open.spotify.com/track/' + play.uri.slice(14)
  }
  map.set(key, entry)
}

export class Month {
  artists = new Map<string, Entry>()
  tracks = new Map<string, Entry>()
  count = 0
  ms = 0
  first = Infinity
  last = 0
  add(p: Play) {
    this.count++
    this.ms += p.ms
    this.first = Math.min(this.first, p.time)
    this.last = Math.max(this.last, p.time)
    increment(this.artists, p.artist, p.artist, p)
    increment(this.tracks, JSON.stringify([p.artist,p.track]), p.track, p, p.artist)
  }
  summary() {
    const top = (map: Map<string, Entry>, order: Order) => [...map.values()]
      .sort((a,b) => b[order]-a[order] || b.ms-a.ms || b.count-a.count || a.name.localeCompare(b.name,'pt-BR')).slice(0,5)
    const ranks = (order: Order) => ({ artists: top(this.artists, order), tracks: top(this.tracks, order) })
    return { first: this.first, last: this.last, count: this.count, artists: this.artists.size,
      tracks: this.tracks.size, ms: this.ms, msRanks: ranks('ms'), countRanks: ranks('count') }
  }
}
export type Summary = ReturnType<Month['summary']>
export function addDay(months: Map<number,Month>, plays: Play[]) {
  for (const play of plays) {
    const d = new Date(play.time)
    const key = d.getFullYear()*12 + d.getMonth()
    const month = months.get(key) ?? new Month()
    month.add(play)
    months.set(key, month)
  }
}
export const minutes = (ms: number) => Math.floor(ms / 60000)
export type Result = { months?: Summary[], progress?: number, message?: string, error?: string }
