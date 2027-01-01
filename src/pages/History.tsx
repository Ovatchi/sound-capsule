import { AudioLines } from 'lucide-react';
import { box, EmptyHistory, page } from '../components/history/HistoryState';
import { ButtonLink } from '../components/ui/Button';
import { useHistory } from '../hooks/useHistory';
import { coverage, duration, monthLabel, monthLink } from '../utils/monthlyCapsule';

export function History() {
  const history = useHistory();
  const { months } = history;
  return (
    <section className={page}>
      <h1 className="text-3xl font-bold">Histórico de cápsulas</h1>
      {!months?.length ? (
        <EmptyHistory {...history} />
      ) : (
        <>
          <p className="text-muted">
            Favoritos por tempo ouvido. Os meses podem estar incompletos. As datas indicam a primeira e a última
            reprodução importadas.
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {months.map((m) => (
              <article key={m.first} className={box + ' flex min-w-0 flex-col gap-3 break-words'}>
                <div className="flex items-center gap-3">
                  <div aria-hidden className="w-14 shrink-0 overflow-hidden rounded-lg bg-card pb-2 text-accent">
                    <AudioLines className="mb-2 h-8 w-full border-b-2 bg-base p-1" />
                    {m.msRanks.artists.map((a, i) => (
                      <div
                        key={i}
                        className="mx-2 mt-1 h-1 rounded bg-current"
                        style={{ width: Math.max(3, (40 * a.ms) / m.msRanks.artists[0].ms) }}
                      />
                    ))}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold first-letter:uppercase">{monthLabel(m)}</h2>
                    <p className="text-sm text-muted">{coverage(m)}</p>
                  </div>
                </div>
                <p>Artista · {m.msRanks.artists[0].name}</p>
                <p>Música · {m.msRanks.tracks[0].name}</p>
                <strong className="mb-2 text-2xl text-accent">{duration(m.ms)}</strong>
                <ButtonLink className="mt-auto" variant="secondary" href={monthLink(m)}>
                  Visualizar e personalizar
                </ButtonLink>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
