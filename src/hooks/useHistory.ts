import { useEffect, useSyncExternalStore } from 'react';
import type { HistoryAction, HistoryResult } from '../types/history';

let state: HistoryResult = {};
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function update(next: HistoryResult) {
  if (next.progress !== undefined && state.progress === next.progress) return;
  state = { months: state.months, ...next };
  listeners.forEach((fn) => fn());
}

// Uma operação por vez, mesmo se a página mudar durante a importação.
export function runHistory(action: HistoryAction) {
  if (state.progress !== undefined) return;
  update({ progress: 0 });
  const worker = new Worker(new URL('../services/history.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<HistoryResult>) => {
    if (data.progress === undefined) worker.terminate();
    update(data);
  };
  worker.onerror = () => {
    worker.terminate();
    update({ error: 'Não foi possível processar os dados. Tente novamente com menos arquivos.' });
  };
  worker.postMessage(action);
}

export function useHistory() {
  const result = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (!state.months && !state.error) runHistory('load');
  }, []);
  return result;
}
