import { ImageUp, RotateCcw } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import type { Framing } from '../../types/capsule';
import { Button } from '../ui/Button';

export interface Cover {
  url: string;
  framing: Framing;
}

const sliders = [
  { key: 'x', label: 'Horizontal', min: 0, max: 100, step: 1 },
  { key: 'y', label: 'Vertical', min: 0, max: 100, step: 1 },
  { key: 'zoom', label: 'Zoom', min: 1, max: 2, step: 0.05 },
] as const;

/** A foto fica só na memória do navegador: não é enviada nem gravada. */
export function CoverControls({ cover, onChange }: { cover: Cover | null; onChange: (c: Cover | null) => void }) {
  const [error, setError] = useState('');

  const upload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setError('');
      if (cover) URL.revokeObjectURL(cover.url);
      onChange({ url, framing: { x: 50, y: 50, zoom: 1 } });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Não foi possível abrir essa imagem. Use JPG, PNG ou WebP.');
    };
    img.src = url;
  };

  const reset = () => {
    if (cover) URL.revokeObjectURL(cover.url);
    onChange(null);
  };

  return (
    <div className="w-full space-y-3 rounded-2xl bg-surface p-4">
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-sm font-bold hover:bg-white/15 has-focus-visible:outline-2 has-focus-visible:outline-accent">
        <ImageUp className="size-4" aria-hidden />
        {cover ? 'Trocar foto' : 'Usar minha foto na capa'}
        <input type="file" accept="image/*" className="sr-only" onChange={upload} />
      </label>
      {error && <p role="alert" className="text-sm">{error}</p>}
      {cover && (
        <>
          {sliders.map(({ key, label, ...range }) => (
            <label key={key} className="flex items-center gap-3 text-sm text-muted">
              <span className="w-20">{label}</span>
              <input
                type="range"
                {...range}
                value={cover.framing[key]}
                className="flex-1 accent-accent"
                onChange={(e) =>
                  onChange({ ...cover, framing: { ...cover.framing, [key]: Number(e.target.value) } })
                }
              />
            </label>
          ))}
          <Button variant="ghost" className="w-full !py-2 text-sm" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden />Voltar à foto do artista
          </Button>
        </>
      )}
    </div>
  );
}
