import type { Ref } from 'react';
import { defaultSettings } from '../../data/themes';
import { useFitScale } from '../../hooks/useFitScale';
import type { Capsule } from '../../types/capsule';
import { formats, type CardSettings } from '../../types/settings';
import { CapsuleCard } from './CapsuleCard';

interface Props {
  capsule: Capsule;
  settings?: CardSettings;
  cardRef?: Ref<HTMLElement>;
}

export function CapsulePreview({ capsule, settings = defaultSettings, cardRef }: Props) {
  const { width, height } = formats[settings.format];
  const { ref, scale } = useFitScale(width);

  return (
    <figure className="w-full max-w-[340px]">
      <div
        ref={ref}
        className="relative overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
          <CapsuleCard capsule={capsule} settings={settings} ref={cardRef} />
        </div>
      </div>
      {capsule.source === 'demo' && (
        <figcaption className="mt-3 text-center text-sm text-muted">
          Demonstração: artistas, músicas e números fictícios.
        </figcaption>
      )}
    </figure>
  );
}
