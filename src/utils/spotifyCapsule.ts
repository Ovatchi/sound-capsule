import type { Capsule } from '../types/capsule';
import type { SpotifyOverview, TimeRange } from '../types/spotify';
import { formatDate, monthName } from './format';

export function toCapsule(data: SpotifyOverview, range: TimeRange, period: string): Capsule {
  const today = new Date();
  const recent = range === 'short_term';
  return {
    title: recent ? `Minha Cápsula sonora de ${monthName(today)}` : 'Minha cápsula sonora',
    subtitle: recent ? undefined : period,
    dateLabel: formatDate(today),
    artists: data.artists.map((a) => a.name),
    tracks: data.tracks.map((t) => t.name),
    source: 'spotify',
    fileName: `sound-capsule-${
      recent ? `${monthName(today)}-${today.getFullYear()}` : range === 'medium_term' ? 'ultimos-6-meses' : 'longo-prazo'
    }`,
    shareUrl: data.artists[0]?.url,
  };
}
