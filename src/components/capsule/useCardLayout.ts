import { useLayoutEffect, useRef } from 'react';
import type { Capsule } from '../../types/capsule';
import type { CardSettings, FormatId } from '../../types/settings';
import { fonts } from '../../utils/fonts';

/** Medidas em px do cartão de 1080 de largura, por formato. */
const layouts: Record<FormatId, Record<'cover' | 'top' | 'title' | 'titleGap' | 'ranksGap' | 'rank' | 'bottom' | 'logo', number>> = {
  stories: { cover: 600, top: 64, title: 84, titleGap: 72, ranksGap: 64, rank: 44, bottom: 56, logo: 72 },
  feed: { cover: 420, top: 40, title: 66, titleGap: 36, ranksGap: 36, rank: 38, bottom: 36, logo: 56 },
  square: { cover: 300, top: 28, title: 52, titleGap: 22, ranksGap: 24, rank: 34, bottom: 28, logo: 48 },
};

/** [escala da fonte, espaço entre itens, máx. de linhas], do mais folgado ao mais compacto. */
const levels = [
  [1, 1, 'none'],
  [1, 0.5, 'none'],
  [0.95, 0.25, 'none'],
  [0.9, 0.15, 'none'],
  [0.82, 0.1, 'none'],
  [0.82, 0.1, 3],
  [0.82, 0, 2],
  [0.72, 0, 2],
  [0.72, 0, 1],
  [0.6, 0, 1],
] as const;

/** Reduz os textos só o necessário para o corpo caber acima do rodapé. */
export function useCardLayout(settings: CardSettings, capsule: Capsule) {
  const { format, font, titleScale, rankScale, show } = settings;
  const { title, subtitle, artists, tracks, minutes, dateLabel, source } = capsule;
  const layout = layouts[format];
  const card = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = body.current;
    const root = card.current;
    if (!el || !root) return;
    let active = true;
    const fit = () => {
      if (!active) return;
      let fits = false;
      for (const [factor, gap, clamp] of levels) {
        const size = layout.rank * rankScale * factor;
        const title = layout.title * titleScale * (factor < 0.95 ? Math.max(factor, 0.8) : 1);
        const vars = {
          '--title-size': `${title}px`,
          '--rank-size': `${size}px`,
          '--rank-line': `${Math.round(size * 1.34)}px`,
          '--rank-gap': `${Math.round(size * 0.55 * gap)}px`,
          '--rank-clamp': String(clamp),
          '--head-size': `${Math.min(layout.rank - 4, size)}px`,
        };
        for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, value);
        fits = el.scrollHeight <= el.clientHeight + 1;
        if (fits) break;
      }
      root.dataset.fits = String(fits);
    };
    fit();
    void document.fonts.load(`700 40px "${fonts[font].family}"`).then(fit, () => {});
    void document.fonts.ready.then(fit);
    return () => { active = false; };
  }, [layout, font, titleScale, rankScale, show, title, subtitle, artists, tracks, minutes, dateLabel, source]);

  return { card, body, layout };
}
