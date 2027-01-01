import { Download, LoaderCircle, Share2, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useCardExport } from '../../hooks/useCardExport';
import { useCardSettings } from '../../hooks/useCardSettings';
import { useImageData } from '../../hooks/useImageData';
import type { Capsule, Photo } from '../../types/capsule';
import type { SpotifyItem } from '../../types/spotify';
import { Button } from '../ui/Button';
import { CapsulePreview } from './CapsulePreview';
import { CustomizePanel } from './CustomizePanel';

/** Fica na página, para sobreviver à troca de período. */
export function useStudioState() {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [coverId, setCoverId] = useState<string>();
  return { open, setOpen, photo, setPhoto, coverId, setCoverId };
}

interface Props {
  capsule: Capsule;
  artists?: SpotifyItem[];
  state: ReturnType<typeof useStudioState>;
}

export function CapsuleStudio({ capsule, artists = [], state }: Props) {
  const { open, setOpen, photo, setPhoto, coverId, setCoverId } = state;
  const { settings, update, reset } = useCardSettings();
  const withImage = artists.filter((a) => a.imageUrl);
  const artist = withImage.find((a) => a.id === coverId) ?? withImage[0];
  const image = useImageData(settings.show.cover ? photo?.src ?? artist?.imageUrl : undefined);
  const view: Capsule = { ...capsule, coverUrl: image.src, framing: photo?.framing };
  const shareUrl = capsule.source === 'history' && settings.show.cover && !photo && artist
    ? artist.url : capsule.shareUrl;
  const { card, busy, message, download, share } = useCardExport({ ...view, shareUrl }, settings, image.failed);
  const disabled = busy || (settings.show.cover && image.loading);

  return (
    <div
      data-studio-open={open || undefined}
      className="flex w-full min-w-0 flex-col items-center gap-6 data-studio-open:lg:order-first data-studio-open:lg:flex-row data-studio-open:lg:items-start data-studio-open:lg:justify-center"
    >
      <div className="flex w-full max-w-[340px] shrink-0 flex-col gap-3">
        <CapsulePreview capsule={view} settings={settings} cardRef={card} />
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal className="size-5" aria-hidden />Personalizar cápsula
        </Button>
        <Button onClick={download} disabled={disabled}>
          <Download className="size-5" aria-hidden />Baixar cápsula
        </Button>
        <Button variant="ghost" onClick={share} disabled={disabled}>
          <Share2 className="size-5" aria-hidden />Compartilhar cápsula
        </Button>
        <p role="status" className="flex items-center justify-center gap-2 text-center text-sm">
          {busy && <><LoaderCircle className="size-4 animate-spin" aria-hidden />Gerando sua cápsula...</>}
          {!busy && message}
        </p>
        {settings.show.cover && image.failed && (
          <p role="alert" className="text-center text-sm">A imagem do artista não pode ser exportada. Envie uma foto sua ou oculte a capa.</p>
        )}
        {shareUrl && (
          <p className="text-center text-xs text-muted">
            Ao publicar, inclua o link do conteúdo:{' '}
            <a className="underline" href={shareUrl} target="_blank" rel="noreferrer">OPEN SPOTIFY</a>
          </p>
        )}
      </div>
      {open && (
        <div className="w-full max-w-[440px]">
          <CustomizePanel
            capsule={capsule}
            settings={settings}
            update={update}
            onReset={() => {
              reset();
              setPhoto(null);
              setCoverId(undefined);
            }}
            artists={withImage}
            coverId={artist?.id}
            onCoverId={setCoverId}
            photo={photo}
            onPhoto={setPhoto}
          />
        </div>
      )}
    </div>
  );
}
