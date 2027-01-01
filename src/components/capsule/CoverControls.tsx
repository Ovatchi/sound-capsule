import { ImageUp, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import type { Photo } from '../../types/capsule';
import type { SpotifyItem } from '../../types/spotify';
import { readCoverImage } from '../../utils/files';
import { Button } from '../ui/Button';
import { Range } from '../ui/Range';

const sliders = [
  { key: 'x', label: 'Horizontal', min: 0, max: 100, step: 1 },
  { key: 'y', label: 'Vertical', min: 0, max: 100, step: 1 },
  { key: 'zoom', label: 'Zoom', min: 1, max: 2.5, step: 0.05 },
] as const;

export interface CoverProps {
  artists: SpotifyItem[];
  coverId?: string;
  onCoverId: (id: string) => void;
  photo: Photo | null;
  onPhoto: (p: Photo | null) => void;
}

export function CoverControls({ artists, coverId, onCoverId, photo, onPhoto }: CoverProps) {
  const [error, setError] = useState('');
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const src = await readCoverImage(file);
      setError('');
      onPhoto({ src, framing: { x: 50, y: 50, zoom: 1 } });
    } catch {
      setError('Use JPG, PNG ou WebP de até 20 MiB, 32 megapixels e 8192 px por lado.');
    }
  };

  return (
    <>
      {!photo && artists.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Imagem de artista favorito">
          {artists.map((a) => (
            <button
              key={a.id}
              type="button"
              title={a.name}
              aria-label={a.name}
              aria-pressed={coverId === a.id}
              onClick={() => onCoverId(a.id)}
              className="cursor-pointer rounded p-1 ring-accent aria-pressed:ring-2"
            >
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
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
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
            <Trash2 className="size-4" aria-hidden />
            Remover foto e restaurar original
          </Button>
        </>
      ) : (
        artists.length > 0 && (
          <p className="text-sm text-muted">
            Imagens do Spotify aparecem inteiras. O enquadramento vale para fotos suas.
          </p>
        )
      )}
    </>
  );
}
