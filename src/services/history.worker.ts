import type { HistoryAction, HistoryResult } from '../types/history';
import { clearHistory, openDB, saveDays, summaries } from './storage/historyDB';
import { ImportLimit, readFiles } from './readFiles';
import { formatNumber } from '../utils/format';

const send = (result: HistoryResult) => self.postMessage(result);

async function importFiles(db: IDBDatabase, files: File[]) {
  const { days, counts } = await readFiles(files, send);
  send({ progress: 80 });
  const { added, duplicates } = await saveDays(db, days);
  const message =
    [
      'Adicionadas: ' + formatNumber(added),
      'Duplicadas: ' + formatNumber(duplicates),
      'Podcasts: ' + formatNumber(counts.podcasts),
      'Outros conteúdos: ' + formatNumber(counts.others),
      'Inválidos: ' + formatNumber(counts.invalid),
      'Arquivos ignorados: ' + formatNumber(counts.ignored),
    ].join(' · ') + '.';
  return days.size
    ? { message: 'Importação concluída. ' + message }
    : { error: 'Nenhuma música válida encontrada. ' + message };
}

self.onmessage = async ({ data }: MessageEvent<HistoryAction>) => {
  let db: IDBDatabase | undefined;
  try {
    db = await openDB();
    let result: HistoryResult = {};
    if (data === 'clear') {
      await clearHistory(db);
      result.message = 'Histórico excluído.';
    } else if (Array.isArray(data)) result = await importFiles(db, data);
    send({ progress: 95 });
    send({ ...result, months: await summaries(db) });
  } catch (error) {
    send({
      error:
        error instanceof ImportLimit
          ? error.message
          : 'Falha ao acessar o histórico. Verifique as permissões e o espaço disponível no navegador.',
    });
  } finally {
    db?.close();
  }
};
