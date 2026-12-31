import { ImageUp, RotateCcw, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent, type ReactNode } from 'react';
import { defaultSettings, lightColors, themes } from '../../data/themes';
import type { Capsule, Framing } from '../../types/capsule';
import type { SpotifyItem } from '../../types/spotify';
import { elements, fontIds, formats, type CardColors, type CardSettings, type ElementId, type FormatId } from '../../types/settings';
import { contrast, isHex, isLight } from '../../utils/color';
import { toDataUrl } from '../../utils/files';
import { fonts } from '../../utils/fonts';
import { Button } from '../ui/Button';

export interface Photo {
  src: string;
  framing: Framing;
}

const colorLabels: Record<keyof CardColors, string> = {
  background: 'Fundo',
  text: 'Texto',
  accent: 'Destaque',
  line: 'Linha divisória',
};

const sliders = [
  { key: 'x', label: 'Horizontal', min: 0, max: 100, step: 1 },
  { key: 'y', label: 'Vertical', min: 0, max: 100, step: 1 },
  { key: 'zoom', label: 'Zoom', min: 1, max: 2.5, step: 0.05 },
] as const;

const chip =
  'cursor-pointer rounded-xl border border-white/15 px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:bg-card';

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="rounded-2xl bg-surface">
      <summary className="cursor-pointer px-4 py-3 font-bold">{title}</summary>
      <div className="space-y-3 px-4 pb-4">{children}</div>
    </details>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="flex-1">{label}</span>
      <input type="color" aria-label={`${label}: seletor`} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-11 cursor-pointer rounded bg-transparent" />
      <input
        aria-label={`${label}: HEX`}
        value={draft ?? value}
        maxLength={7}
        spellCheck={false}
        className="w-24 rounded-lg bg-card px-2 py-2 font-mono uppercase"
        onChange={(e) => {
          const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
          setDraft(next);
          if (isHex(next)) onChange(next.toLowerCase());
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  );
}

function Range({ label, value, display, ...range }: { label: string; value: number; display: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="w-24">{label}</span>
      <input type="range" min={range.min} max={range.max} step={range.step} value={value} className="min-w-0 flex-1 accent-accent" onChange={(e) => range.onChange(Number(e.target.value))} />
      <span className="w-12 text-right text-muted">{display}</span>
    </label>
  );
}

interface Props {
  capsule: Capsule;
  settings: CardSettings;
  update: (patch: Partial<CardSettings>) => void;
  onReset: () => void;
  artists: SpotifyItem[];
  coverId?: string;
  onCoverId: (id: string) => void;
  photo: Photo | null;
  onPhoto: (p: Photo | null) => void;
}

export function CustomizePanel({ capsule, settings, update, onReset, artists, coverId, onCoverId, photo, onPhoto }: Props) {
  const [error, setError] = useState('');
  const { colors } = settings;
  const setColors = (next: CardColors) => update({ theme: 'custom', colors: next });
  const withImage = artists.filter((a) => a.imageUrl);
  const selected = withImage.find((a) => a.id === coverId) ?? withImage[0];

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('grande');
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const header = String.fromCharCode(...bytes);
      const valid = (file.type === 'image/jpeg' && header.startsWith('\xff\xd8\xff')) ||
        (file.type === 'image/png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
        (file.type === 'image/webp' && header.startsWith('RIFF') && header.slice(8) === 'WEBP');
      if (!valid) throw new Error('formato');
      const src = await toDataUrl(file);
      const img = new Image();
      img.src = src;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight || Math.max(img.naturalWidth, img.naturalHeight) > 8192 ||
          img.naturalWidth * img.naturalHeight > 32_000_000) throw new Error('dimensões');
      setError('');
      onPhoto({ src, framing: { x: 50, y: 50, zoom: 1 } });
      update({ show: { ...settings.show, cover: true } });
    } catch {
      setError('Use JPG, PNG ou WebP de até 20 MiB, 32 megapixels e 8192 px por lado.');
    }
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      <Section title="Temas" open>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {themes.map((t) => (
            <button key={t.id} type="button" className={chip} aria-pressed={settings.theme === t.id} onClick={() => update({ theme: t.id, colors: t.colors })}>
              <span className="mb-1 flex justify-center gap-1" aria-hidden>
                {Object.values(t.colors).map((c, i) => (
                  <span key={i} className="size-4 rounded-full ring-1 ring-white/25" style={{ backgroundColor: c }} />
                ))}
              </span>
              {t.label}
            </button>
          ))}
          <span className={`${chip} grid cursor-default place-items-center ${settings.theme === 'custom' ? '!border-accent bg-card' : 'text-muted'}`}>
            Personalizado
          </span>
        </div>
      </Section>

      <Section title="Aparência">
        <div className="flex gap-2">
          <button type="button" className={chip} aria-pressed={!isLight(colors.background)} onClick={() => update({ theme: 'original', colors: themes[0].colors })}>
            Escuro
          </button>
          <button type="button" className={chip} aria-pressed={isLight(colors.background)} onClick={() => setColors(lightColors)}>
            Claro
          </button>
        </div>
        {(Object.keys(colorLabels) as (keyof CardColors)[]).map((key) => (
          <ColorField key={key} label={colorLabels[key]} value={colors[key]} onChange={(v) => setColors({ ...colors, [key]: v })} />
        ))}
        {(contrast(colors.text, colors.background) < 4.5 || contrast(colors.accent, colors.background) < 3) && (
          <p role="status" className="text-sm">Atenção: o contraste com o fundo está baixo e o texto pode ficar ilegível.</p>
        )}
      </Section>

      <Section title="Fotografia de capa">
        {!photo && withImage.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Imagem de artista favorito">
            {withImage.map((a) => (
              <button key={a.id} type="button" title={a.name} aria-label={a.name} aria-pressed={selected?.id === a.id} onClick={() => onCoverId(a.id)} className="cursor-pointer rounded p-1 ring-accent aria-pressed:ring-2">
                <img src={a.imageUrl} alt="" className="size-14 rounded object-contain" />
              </button>
            ))}
          </div>
        )}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-sm font-bold hover:bg-white/15 has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <ImageUp className="size-4" aria-hidden />
          {photo ? 'Trocar foto' : 'Usar minha foto'}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} />
        </label>
        {error && <p role="alert" className="text-sm">{error}</p>}
        {photo ? (
          <>
            {sliders.map(({ key, ...s }) => (
              <Range
                key={key}
                {...s}
                value={photo.framing[key]}
                display={key === 'zoom' ? `${photo.framing.zoom.toFixed(2)}×` : `${photo.framing[key]}%`}
                onChange={(v) => onPhoto({ ...photo, framing: { ...photo.framing, [key]: v } })}
              />
            ))}
            <Button variant="ghost" className="w-full !py-2 text-sm" onClick={() => onPhoto(null)}>
              <Trash2 className="size-4" aria-hidden />Remover foto e restaurar original
            </Button>
          </>
        ) : (
          artists.length > 0 && <p className="text-sm text-muted">Imagens do Spotify aparecem inteiras. O enquadramento vale para fotos suas.</p>
        )}
      </Section>

      <Section title="Tipografia">
        <label className="flex items-center gap-3 text-sm">
          <span className="w-24">Fonte</span>
          <select value={settings.font} className="flex-1 rounded-lg bg-card px-3 py-2" onChange={(e) => update({ font: fontIds.find((f) => f === e.target.value) ?? defaultSettings.font })}>
            {fontIds.map((id) => (
              <option key={id} value={id}>{fonts[id].label}</option>
            ))}
          </select>
        </label>
        {([['titleScale', 'Título'], ['rankScale', 'Rankings']] as const).map(([key, label]) => (
          <Range key={key} label={label} min={0.8} max={1.2} step={0.05} value={settings[key]} display={`${Math.round(settings[key] * 100)}%`} onChange={(v) => update({ [key]: v })} />
        ))}
        <p className="text-sm text-muted">Se não couber, o texto é reduzido automaticamente.</p>
      </Section>

      <Section title="Elementos">
        {(Object.keys(elements) as ElementId[]).map((id) => {
          if (id === 'period' && !capsule.subtitle && capsule.source !== 'demo') return null;
          const unavailable = id === 'minutes' && capsule.minutes === undefined;
          // Pelo menos um ranking precisa continuar visível.
          const locked = (id === 'artists' && !settings.show.tracks) || (id === 'tracks' && !settings.show.artists);
          return (
            <label key={id} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-accent"
                checked={!unavailable && settings.show[id]}
                disabled={unavailable || locked}
                onChange={(e) => update({ show: { ...settings.show, [id]: e.target.checked } })}
              />
              {elements[id]}
              {unavailable && <span className="text-muted">(indisponível)</span>}
            </label>
          );
        })}
      </Section>

      <Section title="Formato" open>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(formats) as FormatId[]).map((id) => (
            <button key={id} type="button" className={chip} aria-pressed={settings.format === id} onClick={() => update({ format: id })}>
              {formats[id].label}
            </button>
          ))}
        </div>
      </Section>

      <Button variant="ghost" className="w-full" onClick={onReset}>
        <RotateCcw className="size-4" aria-hidden />Restaurar original
      </Button>
    </div>
  );
}
