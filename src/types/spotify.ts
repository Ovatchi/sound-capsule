export const timeRanges = [
  { id: 'short_term', label: 'Últimas 4 semanas' },
  { id: 'medium_term', label: 'Últimos 6 meses' },
  { id: 'long_term', label: 'Cerca de 1 ano' },
] as const;

export type TimeRange = (typeof timeRanges)[number]['id'];

export interface SpotifyItem {
  id: string;
  name: string;
  /** Artistas da faixa; vazio para artistas. */
  subtitle?: string;
  imageUrl?: string;
  url: string;
}

export interface SpotifyOverview {
  displayName: string;
  artists: SpotifyItem[];
  tracks: SpotifyItem[];
  /** null quando o histórico recente não está disponível. */
  recent: SpotifyItem[] | null;
}
