import { useState } from 'react';
import { CapsuleStudio, useStudioState } from '../components/capsule/CapsuleStudio';
import { box, EmptyHistory, page } from '../components/history/HistoryState';
import { ButtonLink } from '../components/ui/Button';
import { useHistory } from '../hooks/useHistory';
import { useCovers } from '../hooks/useSpotify';
import { rankings, type Entry, type Order } from '../services/statistics';
import { formatNumber } from '../utils/format';
import { coverage, duration, monthKey, monthLabel, monthlyCapsule } from '../utils/monthlyCapsule';

const select = 'mt-2 block w-full rounded-xl bg-card px-4 py-3 text-ink';

function MonthlyRanking({ title, items }: { title: string; items: Entry[] }) {
  return (
    <div className={box}>
      <h2 className="text-xl font-bold">{title}</h2>
      <ol>
        {items.map((item, i) => (
          <li key={i} className="mt-4 break-words">
            {i + 1}. {item.name}
            <p className="text-sm text-muted">
              {item.artist && item.artist + ' · '}
              {duration(item.ms)} · {formatNumber(item.count)}×
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Monthly({ selected }: { selected: string | null }) {
  const history = useHistory();
  const { months } = history;
  const [order, setOrder] = useState<Order>('ms');
  const studio = useStudioState();
  const m = selected ? months?.find((item) => monthKey(item) === selected) : months?.[0];
  const covers = useCovers(Boolean(m));
  if (!m || !months)
    return (
      <section className={page}>
        <h1 className="text-3xl font-bold">Retrospectivas mensais</h1>
        {months?.length ? (
          <ButtonLink href="#/historico">Mês indisponível. Ver outros meses</ButtonLink>
        ) : (
          <EmptyHistory {...history} />
        )}
      </section>
    );
  const ranks = rankings(m, order);
  const capsule = monthlyCapsule(m, order);
  const images = capsule.artists.flatMap((name) => covers.filter((a) => a.name === name && a.imageUrl));
  return (
    <section className={page}>
      <h1 className="text-3xl font-bold first-letter:uppercase">{monthLabel(m)}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Mês e ano
          <select
            className={select}
            value={monthKey(m)}
            onChange={(e) => {
              location.hash = '#/dashboard?mes=' + e.target.value;
            }}
          >
            {months.map((item) => (
              <option key={item.first} value={monthKey(item)}>
                {monthLabel(item)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Classificar por
          <select
            className={select}
            value={order}
            onChange={(e) => setOrder(e.target.value === 'count' ? 'count' : 'ms')}
          >
            <option value="ms">Tempo total ouvido</option>
            <option value="count">Quantidade de reproduções registradas</option>
          </select>
        </label>
      </div>
      <p className="text-muted">
        Registros de {coverage(m)} no fuso local. O histórico pode ser parcial. A data no cartão marca o fim do mês ou o
        dia de hoje.
      </p>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px] lg:has-[[data-studio-open]]:grid-cols-1">
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-3">
            {Object.entries({
              'Tempo ouvido': duration(m.ms),
              Reproduções: formatNumber(m.count),
              'Artistas diferentes': formatNumber(m.artists),
              'Músicas diferentes': formatNumber(m.tracks),
            }).map(([key, value]) => (
              <div className={box} key={key}>
                <dt className="text-muted">{key}</dt>
                <dd className="text-2xl font-bold text-accent">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 sm:grid-cols-2">
            <MonthlyRanking title="Artistas" items={ranks.artists} />
            <MonthlyRanking title="Músicas" items={ranks.tracks} />
          </div>
          <a className="underline" href="#/historico">
            Ver todas as retrospectivas
          </a>
        </div>
        <CapsuleStudio key={monthKey(m)} state={studio} artists={images} capsule={capsule} />
      </div>
    </section>
  );
}
