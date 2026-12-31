import manropeExt from '@fontsource-variable/manrope/files/manrope-latin-ext-wght-normal.woff2?url';
import manrope from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url';
import dmsans from '../assets/fonts/DMSans.ttf?url';
import interBold from '../assets/fonts/Inter-Bold.otf?url';
import interExtra from '../assets/fonts/Inter-ExtraBold.otf?url';
import interRegular from '../assets/fonts/Inter-Regular.otf?url';
import montserrat from '../assets/fonts/Montserrat.ttf?url';
import type { FontId } from '../types/settings';
import { toDataUrl } from './files';

interface Face {
  url: string;
  weight: string;
  range?: string;
}

export const fonts: Record<FontId, { label: string; family: string; faces: Face[] }> = {
  inter: {
    label: 'Inter',
    family: 'SC Inter',
    faces: [
      { url: interRegular, weight: '400' },
      { url: interBold, weight: '700' },
      { url: interExtra, weight: '800' },
    ],
  },
  manrope: {
    label: 'Manrope',
    family: 'SC Manrope',
    faces: [
      { url: manropeExt, weight: '200 800', range: 'U+0100-02BA, U+1E00-1EFF' },
      { url: manrope, weight: '200 800', range: 'U+0000-00FF, U+2000-206F' },
    ],
  },
  dmsans: { label: 'DM Sans', family: 'SC DM Sans', faces: [{ url: dmsans, weight: '100 1000' }] },
  montserrat: { label: 'Montserrat', family: 'SC Montserrat', faces: [{ url: montserrat, weight: '100 900' }] },
};

const fontFace = (family: string, face: Face, src: string) =>
  `@font-face{font-family:"${family}";src:url("${src}");font-weight:${face.weight};font-display:swap;${
    face.range ? `unicode-range:${face.range};` : ''
  }}`;

const style = document.createElement('style');
style.textContent = Object.values(fonts)
  .flatMap((f) => f.faces.map((face) => fontFace(f.family, face, face.url)))
  .join('');
document.head.append(style);

const embedded = new Map<FontId, Promise<string>>();

/** CSS com a fonte em data URL, para o PNG não depender de carregamento externo. */
export function fontEmbedCss(id: FontId): Promise<string> {
  let css = embedded.get(id);
  if (!css) {
    const { family, faces } = fonts[id];
    css = Promise.all(
      faces.map(async (face) => {
        const response = await fetch(face.url);
        if (!response.ok) throw new Error(String(response.status));
        return fontFace(family, face, await toDataUrl(await response.blob()));
      }),
    ).then((list) => list.join(''));
    css.catch(() => embedded.delete(id));
    embedded.set(id, css);
  }
  return css;
}
