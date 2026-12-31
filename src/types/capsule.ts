export interface Capsule {
  title: string;
  /** Período, quando não é um mês do calendário. */
  subtitle?: string;
  dateLabel: string;
  /** Até 5 nomes, já ordenados. */
  artists: string[];
  tracks: string[];
  /** Ausente quando a fonte não informa tempo ouvido (ex.: API do Spotify). */
  minutes?: number;
  coverUrl?: string;
  /** Presente só para foto enviada pelo usuário, que pode ser recortada. */
  framing?: Framing;
  source: 'demo' | 'spotify' | 'history';
  /** Nome do PNG, sem extensão. */
  fileName: string;
  /** Título usado quando a indicação do período está oculta. */
  titleWithoutPeriod?: string;
  /** Link de atribuição enviado junto no compartilhamento. */
  shareUrl?: string;
}

/** Posição em %, zoom de 1 a 2. */
export interface Framing {
  x: number;
  y: number;
  zoom: number;
}
