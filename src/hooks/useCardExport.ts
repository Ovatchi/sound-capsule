import { useEffect, useRef, useState } from 'react';
import type { Capsule } from '../types/capsule';
import { formats, type CardSettings } from '../types/settings';
import { downloadBlob, ExportError, renderCard } from '../utils/exportCard';

export function useCardExport(capsule: Capsule, settings: CardSettings, imageFailed: boolean) {
  const card = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const ready = useRef<{ key: string; cover?: string; file: File } | null>(null);

  const { coverUrl, shareUrl, ...content } = capsule;
  // Compare a imagem separadamente para não serializar megabytes de dados.
  const key = JSON.stringify([settings, content, shareUrl]);

  useEffect(() => {
    ready.current = null;
  }, [key, coverUrl]);

  const generate = async () => {
    if (!card.current) throw new ExportError('A prévia ainda não está pronta.');
    if (settings.show.cover && imageFailed) {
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
      const cached = ready.current;
      ready.current = null;
      const file = cached?.key === key && cached.cover === coverUrl ? cached.file : await generate();
      if (!navigator.canShare?.({ files: [file] })) {
        return 'Este navegador não compartilha imagens. Use "Baixar cápsula".';
      }
      try {
        await navigator.share({
          files: [file],
          text: shareUrl ? `Conteúdo do Spotify: ${shareUrl}` : undefined,
        });
      } catch (e) {
        const name = e instanceof Error ? e.name : '';
        if (name === 'AbortError') return '';
        // Alguns celulares exigem um toque novo depois que a imagem é gerada.
        if (name === 'NotAllowedError') {
          ready.current = { key, cover: coverUrl, file };
          return 'Imagem pronta. Toque em "Compartilhar cápsula" novamente.';
        }
        return 'O compartilhamento falhou. Use "Baixar cápsula".';
      }
      return '';
    });

  return { card, busy, message, download, share };
}
