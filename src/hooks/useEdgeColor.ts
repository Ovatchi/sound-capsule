import { useEffect, useState } from 'react';

/**
 * Cor média das bordas laterais da imagem. Sem permissão CORS do servidor,
 * devolve undefined e o chamador usa uma cor neutra.
 */
export function useEdgeColor(url?: string) {
  const [color, setColor] = useState<string>();

  useEffect(() => {
    setColor(undefined);
    if (!url) return;
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 16;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx || !active) return;
      ctx.drawImage(img, 0, 0, size, size);
      const { data } = ctx.getImageData(0, 0, size, size);
      const total = [0, 0, 0];
      for (let y = 0; y < size; y++) {
        for (const x of [0, size - 1]) {
          for (let c = 0; c < 3; c++) total[c] += data[(y * size + x) * 4 + c];
        }
      }
      setColor(`rgb(${total.map((v) => Math.round(v / (size * 2))).join(' ')})`);
    };
    img.src = url;
    return () => {
      active = false;
    };
  }, [url]);

  return color;
}
