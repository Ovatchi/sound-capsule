import { Music } from 'lucide-react';
import type { SpotifyItem } from '../../types/spotify';

export function ItemList({ title, items, numbered = true }: { title: string; items: SpotifyItem[]; numbered?: boolean }) {
  return (
    <section className="rounded-2xl bg-surface p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-muted">O Spotify não retornou dados para este período.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {items.map((item, i) => (
            <li key={`${item.id}-${i}`} className="flex items-center gap-3">
              {numbered && <span className="w-4 shrink-0 text-muted">{i + 1}</span>}
              {item.imageUrl ? (
                <img src={item.imageUrl} alt="" className="size-14 shrink-0 rounded object-contain" />
              ) : (
                <span className="grid size-14 shrink-0 place-items-center rounded bg-card">
                  <Music className="size-5 text-muted" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{item.name}</p>
                {item.subtitle && <p className="text-sm break-words text-muted">{item.subtitle}</p>}
                <a href={item.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-muted underline hover:text-ink">
                  OPEN SPOTIFY<span className="sr-only">: {item.name}</span>
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
