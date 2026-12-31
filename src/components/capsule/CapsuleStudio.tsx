import { Download, LoaderCircle, Share2, SlidersHorizontal } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCardSettings } from '../../hooks/useCardSettings';
import { useImageData } from '../../hooks/useImageData';
import type { Capsule } from '../../types/capsule';
import type { SpotifyItem } from '../../types/spotify';
import { formats } from '../../types/settings';
import { downloadBlob, ExportError, renderCard } from '../../utils/exportCard';
import { Button } from '../ui/Button';
import { CapsulePreview } from './CapsulePreview';
import { CustomizePanel, type Photo } from './CustomizePanel';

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
  const card = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState<{ key: string; file: File } | null>(null);

  const withImage = artists.filter((a) => a.imageUrl);
  const artist = withImage.find((a) => a.id === coverId) ?? withImage[0];
  const image = useImageData(photo ? photo.src : artist?.imageUrl);
  const view: Capsule = { ...capsule, coverUrl: image.src, framing: photo?.framing };
  const shareUrl = capsule.source === 'history' && settings.show.cover && !photo && artist
    ? artist.url : capsule.shareUrl;
  // Identifica o cartão atual, para não compartilhar um PNG desatualizado.
  const key = JSON.stringify([settings, capsule, photo?.framing, photo?.src.length, artist?.id]);

  const generate = async () => {
    if (!card.current) throw new ExportError('A prévia ainda não está pronta.');
    if (settings.show.cover && image.failed) {
      throw new ExportError('A imagem do Spotify não pode ser exportada. Use "Usar minha foto" ou oculte a capa.');
    }
    const { width, height } = formats[settings.format];
    const blob = await renderCard(card.current, settings.font, width, height);
    return new File([blob], `${capsule.fileName}.png`, { type: 'image/png' });
  };

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try {
      setMessage(await action());
    } catch (e) {
      setMessage(e instanceof ExportError ? e.message : 'Não foi possível concluir. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const download = () =>
    run(async () => {
      const file = await generate();
      downloadBlob(file, file.name);
      return `Imagem gerada: ${file.name}`;
    });

  const share = () =>
    run(async () => {
      const file = ready?.key === key ? ready.file : await generate();
      if (!navigator.canShare?.({ files: [file] })) {
        return 'Este navegador não compartilha imagens. Use "Baixar cápsula".';
      }
      try {
        await navigator.share({
          files: [file],
          text: shareUrl ? `Conteúdo do Spotify: ${shareUrl}` : undefined,
        });
      } catch (e) {
        const name = (e as DOMException).name;
        if (name === 'AbortError') return '';
        // Alguns celulares exigem um toque novo depois que a imagem é gerada.
        if (name === 'NotAllowedError') {
          setReady({ key, file });
          return 'Imagem pronta. Toque em "Compartilhar cápsula" novamente.';
        }
        return 'O compartilhamento falhou. Use "Baixar cápsula".';
      }
      return '';
    });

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
            artists={artists}
            coverId={coverId}
            onCoverId={setCoverId}
            photo={photo}
            onPhoto={setPhoto}
          />
        </div>
      )}
    </div>
  );
}
