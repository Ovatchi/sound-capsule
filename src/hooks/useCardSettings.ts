import { useEffect, useState } from 'react';
import { defaultSettings } from '../data/themes';
import { fontIds, formats, type CardSettings } from '../types/settings';
import { isHex } from '../utils/color';

const KEY = 'sc.card.v1';

const scale = (v: unknown) => (typeof v === 'number' && v >= 0.8 && v <= 1.2 ? v : 1);

/** Valida o que veio do armazenamento; valores estranhos voltam ao padrão. */
function load(): CardSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<CardSettings>;
    const d = defaultSettings;
    const colors = { ...d.colors };
    for (const key of Object.keys(colors) as (keyof typeof colors)[]) {
      const value = saved.colors?.[key];
      if (isHex(value)) colors[key] = value;
    }
    const show = { ...d.show };
    for (const key of Object.keys(show) as (keyof typeof show)[]) {
      const value = saved.show?.[key];
      if (typeof value === 'boolean') show[key] = value;
    }
    if (!show.artists && !show.tracks) show.artists = true;
    return {
      theme: typeof saved.theme === 'string' ? saved.theme : d.theme,
      colors,
      font: fontIds.find((f) => f === saved.font) ?? d.font,
      titleScale: scale(saved.titleScale),
      rankScale: scale(saved.rankScale),
      format: typeof saved.format === 'string' && Object.hasOwn(formats, saved.format) ? saved.format : d.format,
      show,
    };
  } catch {
    return defaultSettings;
  }
}

export function useCardSettings() {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Sem armazenamento (ex.: modo privado): vale só nesta visita.
    }
  }, [settings]);

  const update = (patch: Partial<CardSettings>) => setSettings((s) => ({ ...s, ...patch }));
  return { settings, update, reset: () => setSettings(defaultSettings) };
}
