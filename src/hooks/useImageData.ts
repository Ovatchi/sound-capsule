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
    let active = true;
    fetch(url, { mode: 'cors', cache: 'reload' })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const data = await toDataUrl(await r.blob());
        if (active) setResult({ url, data });
      })
      .catch(() => active && setResult({ url }));
    return () => {
      active = false;
    };
  }, [url]);

  if (!url || url.startsWith('data:')) return { src: url, loading: false, failed: false };
  const done = result?.url === url;
  return { src: (done && result.data) || url, loading: !done, failed: done && !result.data };
}
