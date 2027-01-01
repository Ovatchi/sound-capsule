import type { Capsule } from '../types/capsule';
import { minutes, rankings, type Summary, type Order } from '../services/statistics';
import { formatDate, formatNumber, monthName } from './format';

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const dayFormatter = new Intl.DateTimeFormat('pt-BR');

export const monthKey = (m: Summary) => {
  const date = new Date(m.first);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
};
export const monthLabel = (m: Summary) => monthFormatter.format(m.first);
export const monthLink = (m: Summary) => '#/dashboard?mes=' + monthKey(m);
export const duration = (ms: number) => (ms < 60000 ? '< 1 min' : formatNumber(minutes(ms)) + ' min');
export const coverage = (m: Summary) => [m.first, m.last].map((t) => dayFormatter.format(t)).join(' a ');

export function monthlyCapsule(month: Summary, order: Order, now = new Date()): Capsule {
  const ranks = rankings(month, order);
  const first = new Date(month.first);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return {
    source: 'history',
    title: 'Minha Cápsula sonora de ' + monthName(first),
    dateLabel: formatDate(lastDay > now ? now : lastDay),
    artists: ranks.artists.map((a) => a.name),
    tracks: ranks.tracks.map((t) => t.name),
    minutes: minutes(month.ms),
    fileName: 'sound-capsule-' + monthKey(month),
    shareUrl: ranks.tracks[0]?.url,
  };
}
