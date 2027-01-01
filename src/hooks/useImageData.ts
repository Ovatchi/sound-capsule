import { useEffect, useState } from 'react';
import { toDataUrl } from '../utils/files';

/**
 * Baixa a imagem por CORS (sem contornar restrições) para que prévia e PNG usem os mesmos bytes.
 * Se o servidor negar, `failed` fica true e a prévia continua usando o endereço original.
 */
export function useImageData(url?: string) {
  const [result, setResult] = useState<{ url: string; data?: string }>();

  useEffect(() => {
    if (!url || url.startsWith('data:')) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch(url, { mode: 'cors', signal, cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const data = await toDataUrl(await r.blob());
        if (!signal.aborted) setResult({ url, data });
      })
      .catch(() => !signal.aborted && setResult({ url }));
    return () => controller.abort();
  }, [url]);

  if (!url || url.startsWith('data:')) return { src: url, loading: false, failed: false };
  const done = result?.url === url;
  return { src: done ? result.data ?? url : undefined, loading: !done, failed: done && !result.data };
}
