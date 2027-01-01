// Microbenchmark local. Os tempos são informativos e variam com o ambiente.
import { registerHooks } from 'node:module';
import { Month } from '../src/services/statistics.ts';

registerHooks({ resolve(id, ctx, next) {
  return next(id === '../utils/record' ? '../utils/record.ts' : id, ctx);
}});
const { merge } = await import('../src/services/history.ts');
const rows = Array.from({ length: 50000 }, (_, i) => ({
  artist: 'artist' + (i % 1500), track: 'track' + (i % 30000),
  ms: 1000 + (i * 31) % 7000, time: i * 60000, coarse: false,
}));
const month = new Month();
rows.forEach(play => month.add(play));

function measure(label, run) {
  const samples = [];
  for (let i = 0; i < 7; i++) {
    const start = performance.now();
    run();
    samples.push(Math.round(performance.now() - start));
  }
  samples.sort((a,b) => a - b);
  console.log(label, 'mediana em ms', samples[3], samples);
}
measure('Resumo', () => month.summary());
measure('União', () => merge(rows, rows));
