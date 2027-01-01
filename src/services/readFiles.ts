import { Unzip, UnzipInflate } from 'fflate';
import { normalize, type Play } from './history';

const MiB = 1024 ** 2;
export class ImportLimit extends Error {}
function limit() {
  throw new ImportLimit(
    'Limite do lote excedido. Divida a importação em lotes menores (100 arquivos, 512 MiB, 1 milhão de registros e 128 MiB por JSON).',
  );
}

export async function readFiles(files: File[], send: (data: { progress: number }) => void) {
  if (files.length > 100 || files.reduce((n, f) => n + f.size, 0) > 512 * MiB) limit();
  let bytes = 0;
  let records = 0;
  let entries = 0;
  const counts = { invalid: 0, podcasts: 0, others: 0, ignored: 0 };
  const days = new Map<number, Play[]>();
  function parse(text: string) {
    let rows: unknown;
    try {
      rows = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      counts.ignored++;
      return;
    }
    if (!Array.isArray(rows)) {
      counts.ignored++;
      return;
    }
    records += rows.length;
    if (records > 1_000_000) limit();
    let recognized = false;
    for (const row of rows) {
      const p = normalize(row);
      if (typeof p === 'string') {
        counts[p]++;
        continue;
      }
      recognized = true;
      const day = Math.floor(p.time / 86400000);
      const list = days.get(day);
      if (list) list.push(p);
      else days.set(day, [p]);
    }
    if (!recognized) counts.ignored++;
  }
  async function readZip(file: File, progress: (fraction: number) => void) {
    const header = new DataView(await file.slice(0, 4).arrayBuffer());
    if (header.byteLength < 4 || header.getUint32(0, true) !== 0x04034b50) throw new Error('ZIP inválido');
    const zip = new Unzip((entry) => {
      if (++entries > 2000) limit();
      if (!/\.json$/i.test(entry.name)) return;
      if (
        entry.name.length > 512 ||
        /[\\:\x00-\x1f]/.test(entry.name) ||
        entry.name
          .split('/')
          .some((part) => !part || ['.', '..', '__proto__', 'constructor', 'prototype'].includes(part))
      ) {
        counts.ignored++;
        return;
      }
      if ((entry.originalSize ?? 0) > 128 * MiB) limit();
      let size = 0;
      const decoder = new TextDecoder('utf-8', { fatal: true });
      const parts: string[] = [];
      entry.ondata = (error, chunk, final) => {
        if (error) throw error;
        size += chunk.length;
        bytes += chunk.length;
        if (size > 128 * MiB || bytes > 512 * MiB) limit();
        parts.push(decoder.decode(chunk, { stream: !final }));
        if (final) {
          if (entry.originalSize !== undefined && size !== entry.originalSize) throw new Error();
          parse(parts.join(''));
        }
      };
      entry.start();
    });
    zip.register(UnzipInflate);

    // Limite de trabalho por push, mesmo se o navegador entregar blocos maiores.
    const reader = file.stream().getReader();
    let consumed = 0;
    let reported = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (let offset = 0; offset < value.length; offset += 8192) {
          const chunk = value.subarray(offset, offset + 8192);
          consumed += chunk.length;
          zip.push(chunk, consumed === file.size);
        }
        if (consumed - reported >= MiB) {
          progress(consumed / file.size);
          reported = consumed;
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }

  for (const [i, file] of files.entries()) {
    send({ progress: Math.round((80 * i) / files.length) });
    try {
      if (/\.zip$/i.test(file.name)) {
        await readZip(file, (fraction) => send({ progress: Math.round((80 * (i + fraction)) / files.length) }));
      } else if (/\.json$/i.test(file.name)) {
        bytes += file.size;
        if (file.size > 128 * MiB || bytes > 512 * MiB) limit();
        parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()));
      } else counts.ignored++;
    } catch (error) {
      if (error instanceof ImportLimit) throw error;
      counts.ignored++;
    }
  }
  return { days, counts };
}
