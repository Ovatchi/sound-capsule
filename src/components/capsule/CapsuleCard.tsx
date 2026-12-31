import { AudioLines } from 'lucide-react';
import { useLayoutEffect, useRef, type CSSProperties, type Ref } from 'react';
import { defaultSettings } from '../../data/themes';
import type { Capsule } from '../../types/capsule';
import { formats, type CardSettings, type FormatId } from '../../types/settings';
import { isLight } from '../../utils/color';
import { fonts } from '../../utils/fonts';
import { formatNumber } from '../../utils/format';
import { SpotifyAttribution } from '../spotify/SpotifyAttribution';
import { CardCover } from './CardCover';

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

function Ranking({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="min-w-0">
      <h3 className="text-(length:--head-size) leading-[1.3] font-bold">{title}</h3>
      <ol className="mt-[0.4em] flex flex-col gap-(--rank-gap) text-(length:--rank-size) leading-(--rank-line) tracking-[-0.015em]">
        {items.map((item, i) => (
          <li key={i} className="grid grid-cols-[1em_minmax(0,1fr)]">
            <span className="tabular-nums">{i + 1}</span>
            <span className="overflow-hidden [display:-webkit-box] [overflow-wrap:anywhere] [-webkit-box-orient:vertical] [-webkit-line-clamp:var(--rank-clamp)]">
              {item}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Reduz os textos só o necessário para o corpo caber acima do rodapé. */
function useFitText(settings: CardSettings) {
  const card = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = body.current;
    const root = card.current;
    if (!el || !root) return;
    const layout = layouts[settings.format];
    const fit = () => {
      let fits = false;
      for (const [factor, gap, clamp] of levels) {
        const size = layout.rank * settings.rankScale * factor;
        const title = layout.title * settings.titleScale * (factor < 0.95 ? Math.max(factor, 0.8) : 1);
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
    void document.fonts.load(`700 40px "${fonts[settings.font].family}"`).then(fit, () => {});
    void document.fonts.ready.then(fit);
  });

  return { card, body };
}

interface Props {
  capsule: Capsule;
  settings?: CardSettings;
  ref?: Ref<HTMLElement>;
}

/** Desenhado em tamanho real; a prévia é uma redução deste nó e o PNG sai dele. */
export function CapsuleCard({ capsule, settings = defaultSettings, ref }: Props) {
  const { card, body } = useFitText(settings);
  const { colors, show, format } = settings;
  const layout = layouts[format];
  const { width, height } = formats[format];
  const compact = format !== 'stories';
  const fromSpotify = capsule.source !== 'demo';
  const light = isLight(colors.background);
  const title = show.period ? capsule.title : (capsule.titleWithoutPeriod ?? capsule.title);
  const minutes = show.minutes ? capsule.minutes : undefined;
  const both = show.artists && show.tracks;

  const setRefs = (node: HTMLElement | null) => {
    card.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const listening = minutes !== undefined && (
    <div className={compact ? 'text-right' : 'mt-[72px]'}>
      <h3 className={`font-bold ${compact ? 'text-[28px]' : 'text-[40px] leading-[52px]'}`}>Tempo ouvindo</h3>
      <p
        className={`font-extrabold tracking-[-0.02em] whitespace-nowrap text-accent ${
          compact ? 'text-[46px] leading-[56px]' : 'mt-[4px] text-[76px] leading-[92px]'
        }`}
      >
        {minutes === 0 ? '< 1 minuto' : minutes === 1 ? '1 minuto' : formatNumber(minutes) + ' minutos'}
      </p>
    </div>
  );

  return (
    <article
      ref={setRefs}
      className="flex flex-col overflow-hidden bg-card text-left text-ink"
      style={
        {
          width,
          height,
          fontFamily: `"${fonts[settings.font].family}", sans-serif`,
          '--color-card': colors.background,
          '--color-ink': colors.text,
          '--color-accent': colors.accent,
          '--color-muted': `color-mix(in srgb, ${colors.text} 68%, ${colors.background})`,
        } as CSSProperties
      }
    >
      {show.cover && <CardCover height={layout.cover} url={capsule.coverUrl} framing={capsule.framing} />}
      <div className="h-[20px] shrink-0" style={{ backgroundColor: colors.line }} />

      <div ref={body} className="min-h-0 flex-1 overflow-hidden px-[81px] pb-[12px]" style={{ paddingTop: layout.top }}>
        <div className="flex items-center justify-between gap-[24px]">
          <span className="flex items-center gap-[16px] text-[40px] font-bold">
            <AudioLines className="size-[56px] text-accent" aria-hidden />
            Sound Capsule
          </span>
          {show.date && <span className="text-[32px]">{capsule.dateLabel}</span>}
        </div>
        <h2
          className="text-(length:--title-size) leading-[1.19] font-extrabold tracking-[-0.025em] text-balance [overflow-wrap:anywhere]"
          style={{ marginTop: layout.titleGap }}
        >
          {title}
        </h2>
        {show.period && capsule.subtitle && (
          <p className="mt-[12px] text-[32px] leading-[42px] text-muted">{capsule.subtitle}</p>
        )}
        <div
          className={`grid items-start gap-[24px] ${both ? 'grid-cols-2' : 'grid-cols-1'}`}
          style={{ marginTop: layout.ranksGap }}
        >
          {show.artists && <Ranking title="Artistas favoritos" items={capsule.artists} />}
          {show.tracks && <Ranking title="Músicas favoritas" items={capsule.tracks} />}
        </div>
        {!compact && listening}
      </div>

      <div className="flex shrink-0 items-end justify-between gap-[24px] px-[81px]" style={{ paddingBottom: layout.bottom }}>
        {/* A atribuição usa preto ou branco conforme o fundo, para nunca sumir com cores personalizadas. */}
        <div style={{ color: light ? '#000000' : '#ffffff' }}>
          {fromSpotify ? (
            <div className="flex items-center" style={{ height: layout.logo }}>
              <SpotifyAttribution
                key={light ? 'black' : 'white'}
                logo={light ? 'black' : 'white'}
                className={compact ? 'h-[56px] text-[28px]' : 'h-[72px] text-[32px]'}
              />
            </div>
          ) : (
            <span className="text-[28px]">Demonstração · dados fictícios</span>
          )}
        </div>
        {compact && listening}
      </div>
    </article>
  );
}
