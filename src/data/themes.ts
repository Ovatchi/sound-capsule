import type { CardColors, CardSettings } from '../types/settings';

const theme = (id: string, label: string, background: string, text: string, accent: string, line: string) => ({
  id,
  label,
  colors: { background, text, accent, line } as CardColors,
});

export const themes = [
  theme('original', 'Original', '#242424', '#ffffff', '#1ed760', '#226339'),
  theme('midnight', 'Midnight', '#000000', '#ffffff', '#ffffff', '#3a3a3a'),
  theme('cream', 'Cream', '#f3e9d5', '#2b2118', '#9a4a1f', '#c99a6b'),
  theme('lavender', 'Lavender', '#2e2640', '#f3edff', '#c4a8ff', '#7d66b3'),
  theme('ocean', 'Ocean', '#0d2b45', '#e8f6ff', '#4fd1e8', '#1f6f9c'),
  theme('rose', 'Rose', '#fbe4ea', '#47182a', '#b02455', '#e79bb2'),
  theme('forest', 'Forest', '#14291e', '#eef6e9', '#8fd694', '#3f7a52'),
  theme('mono', 'Monochrome', '#1c1c1c', '#f2f2f2', '#bdbdbd', '#6e6e6e'),
];

/** Usado pelo seletor claro/escuro. */
export const lightColors: CardColors = { background: '#f5f5f5', text: '#121212', accent: '#117a37', line: '#1ed760' };

export const defaultSettings: CardSettings = {
  theme: 'original',
  colors: themes[0].colors,
  font: 'inter',
  titleScale: 1,
  rankScale: 1,
  format: 'stories',
  show: { date: true, cover: true, period: true, artists: true, tracks: true, minutes: true },
};
