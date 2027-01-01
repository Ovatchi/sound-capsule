import { RotateCcw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { defaultSettings, lightColors, themes } from '../../data/themes';
import type { Capsule } from '../../types/capsule';
import { CoverControls, type CoverProps } from './CoverControls';
import { elements, fontIds, formats, type CardColors, type CardSettings, type ElementId, type FormatId } from '../../types/settings';
import { contrast, isHex, isLight } from '../../utils/color';
import { Range } from '../ui/Range';
import { fonts } from '../../utils/fonts';
import { Button } from '../ui/Button';

const colorLabels: Record<keyof CardColors, string> = {
  background: 'Fundo',
  text: 'Texto',
  accent: 'Destaque',
  line: 'Linha divisória',
};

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

interface Props extends CoverProps {
  capsule: Capsule;
  settings: CardSettings;
  update: (patch: Partial<CardSettings>) => void;
  onReset: () => void;
}

export function CustomizePanel({ capsule, settings, update, onReset, ...cover }: Props) {
  const { colors } = settings;
  const setColors = (next: CardColors) => update({ theme: 'custom', colors: next });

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
        <CoverControls {...cover} onPhoto={(photo) => {
          cover.onPhoto(photo);
          if (photo && photo.src !== cover.photo?.src && !settings.show.cover) update({ show: { ...settings.show, cover: true } });
        }} />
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
