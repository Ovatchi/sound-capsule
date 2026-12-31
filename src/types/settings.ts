export const fontIds = ['inter', 'manrope', 'dmsans', 'montserrat'] as const;
export type FontId = (typeof fontIds)[number];

export const formats = {
  stories: { label: 'Stories 9:16', width: 1080, height: 1920 },
  feed: { label: 'Feed 4:5', width: 1080, height: 1350 },
  square: { label: 'Quadrado 1:1', width: 1080, height: 1080 },
} as const;
export type FormatId = keyof typeof formats;

export interface CardColors {
  background: string;
  text: string;
  accent: string;
  line: string;
}

export const elements = {
  date: 'Data',
  cover: 'Fotografia de capa',
  period: 'Indicação do período',
  artists: 'Ranking de artistas',
  tracks: 'Ranking de músicas',
  minutes: 'Tempo ouvido',
} as const;
export type ElementId = keyof typeof elements;

export interface CardSettings {
  theme: string;
  colors: CardColors;
  font: FontId;
  titleScale: number;
  rankScale: number;
  format: FormatId;
  show: Record<ElementId, boolean>;
}
