import type { Play } from './history';

export type Entry = { name: string; ms: number; count: number; artist?: string; url?: string };
export type Order = 'ms' | 'count';
function increment(map: Map<string, Entry>, key: string, title: string, play: Play, artist?: string) {
  const entry: Entry = map.get(key) ?? { name: title, ms: 0, count: 0, artist };
  entry.ms += play.ms;
  entry.count++;
  if (artist && play.uri && /^spotify:track:[a-zA-Z0-9]{22}$/.test(play.uri)) {
    entry.url = 'https://open.spotify.com/track/' + play.uri.slice(14);
  }
  map.set(key, entry);
}

// Mantém só os cinco primeiros, com os mesmos desempates da ordenação estável.
function top(entries: Map<string, Entry>, order: Order) {
  const best: Entry[] = [];
  const compare = (a: Entry, b: Entry) =>
    b[order] - a[order] || b.ms - a.ms || b.count - a.count || a.name.localeCompare(b.name, 'pt-BR');

  for (const item of entries.values()) {
    let index = best.length;
    while (index > 0 && compare(item, best[index - 1]) < 0) index--;
    if (index < 5) {
      best.splice(index, 0, item);
      if (best.length > 5) best.pop();
    }
  }
  return best;
}

export class Month {
  artists = new Map<string, Entry>();
  tracks = new Map<string, Entry>();
  count = 0;
  ms = 0;
  first = Infinity;
  last = 0;
  add(p: Play) {
    this.count++;
    this.ms += p.ms;
    this.first = Math.min(this.first, p.time);
    this.last = Math.max(this.last, p.time);
    increment(this.artists, p.artist, p.artist, p);
    increment(this.tracks, JSON.stringify([p.artist, p.track]), p.track, p, p.artist);
  }
  summary() {
    const ranks = (order: Order) => ({ artists: top(this.artists, order), tracks: top(this.tracks, order) });
    return {
      first: this.first,
      last: this.last,
      count: this.count,
      artists: this.artists.size,
      tracks: this.tracks.size,
      ms: this.ms,
      msRanks: ranks('ms'),
      countRanks: ranks('count'),
    };
  }
}
export type Summary = ReturnType<Month['summary']>;
export function addDay(months: Map<number, Month>, plays: Play[]) {
  for (const play of plays) {
    const d = new Date(play.time);
    const key = d.getFullYear() * 12 + d.getMonth();
    let month = months.get(key);
    if (!month) {
      month = new Month();
      months.set(key, month);
    }
    month.add(play);
  }
}
export function rankings(month: Summary, order: Order) {
  return order === 'ms' ? month.msRanks : month.countRanks;
}

export const minutes = (ms: number) => Math.floor(ms / 60000);
