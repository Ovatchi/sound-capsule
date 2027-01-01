export const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Formato inválido'));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function readCoverImage(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('grande');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  const valid =
    (file.type === 'image/jpeg' && header.startsWith('\xff\xd8\xff')) ||
    (file.type === 'image/png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
    (file.type === 'image/webp' && header.startsWith('RIFF') && header.slice(8) === 'WEBP');
  if (!valid) throw new Error('formato');
  const src = await toDataUrl(file);
  const img = new Image();
  img.src = src;
  await img.decode();
  if (
    !img.naturalWidth ||
    !img.naturalHeight ||
    Math.max(img.naturalWidth, img.naturalHeight) > 8192 ||
    img.naturalWidth * img.naturalHeight > 32_000_000
  )
    throw new Error('dimensões');
  return src;
}
