import { toBlob } from 'html-to-image';
import type { FontId } from '../types/settings';
import { fontEmbedCss, fonts } from './fonts';

export class ExportError extends Error {}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

/** Gera o PNG a partir do mesmo nó da prévia, em tamanho real. Falha em vez de entregar imagem incompleta. */
export async function renderCard(node: HTMLElement, font: FontId, width: number, height: number): Promise<Blob> {
  let fontEmbedCSS: string;
  try {
    fontEmbedCSS = await fontEmbedCss(font);
    await Promise.all(
      ['400', '700', '800'].map((w) => document.fonts.load(`${w} 40px "${fonts[font].family}"`, 'Cápsula')),
    );
  } catch {
    throw new ExportError('Não foi possível carregar a fonte. Tente novamente ou escolha outra.');
  }

  try {
    await Promise.all(Array.from(node.querySelectorAll('img'), (img) => img.decode()));
  } catch {
    throw new ExportError('Uma imagem do cartão não carregou. Use uma foto sua ou oculte a capa.');
  }

  // Dois quadros para o ajuste de textos assentar.
  await nextFrame();
  await nextFrame();
  if (node.dataset.fits === 'false') {
    throw new ExportError('O conteúdo não cabe neste formato. Reduza o texto ou oculte um elemento.');
  }

  const options = { width, height, canvasWidth: width, canvasHeight: height, pixelRatio: 1, fontEmbedCSS };
  try {
    // O Safari costuma omitir imagens na primeira passada.
    await toBlob(node, options);
    const blob = await toBlob(node, options);
    if (!blob) throw new Error('vazio');
    return blob;
  } catch {
    throw new ExportError('Este navegador não conseguiu gerar a imagem. Tente novamente ou use outro navegador.');
  }
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
