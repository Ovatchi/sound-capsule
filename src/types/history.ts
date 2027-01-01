import type { Summary } from '../services/statistics';

export type HistoryAction = File[] | 'load' | 'clear';
export type HistoryResult = { months?: Summary[]; progress?: number; message?: string; error?: string };
