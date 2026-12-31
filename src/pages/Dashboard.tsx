import { ChartNoAxesColumn, LoaderCircle, LogOut, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { CapsuleStudio, useStudioState } from '../components/capsule/CapsuleStudio';
import { ItemList } from '../components/spotify/ItemList';
import { SpotifyAttribution } from '../components/spotify/SpotifyAttribution';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useSpotifyConnection, useSpotifyOverview } from '../hooks/useSpotify';
import { logout } from '../services/spotify/auth';
import type { Capsule } from '../types/capsule';
import { timeRanges, type SpotifyOverview, type TimeRange } from '../types/spotify';
import { formatDate, monthName } from '../utils/format';

function toCapsule(data: SpotifyOverview, range: TimeRange, period: string): Capsule {
  const today = new Date();
  // Só o período curto leva o nome do mês; o subtítulo deixa claro que não é o mês do calendário.
  const recent = range === 'short_term';
  return {
    title: recent ? `Minha Cápsula sonora de ${monthName(today)}` : 'Minha cápsula sonora',
    subtitle: recent ? `Dados das ${period.toLowerCase()}` : period,
    dateLabel: formatDate(today),
    artists: data.artists.map((a) => a.name),
    tracks: data.tracks.map((t) => t.name),
    source: 'spotify',
    fileName: `sound-capsule-${
      recent ? `${monthName(today)}-${today.getFullYear()}` : range === 'medium_term' ? 'ultimos-6-meses' : 'longo-prazo'
    }`,
    titleWithoutPeriod: 'Minha cápsula sonora',
    shareUrl: data.artists[0]?.url,
  };
}

function SpotifyDashboard() {
  const [range, setRange] = useState<TimeRange>('short_term');
  const studio = useStudioState();
  const { data, error, loading, retry } = useSpotifyOverview(range);
  const period = timeRanges.find((r) => r.id === range)!.label;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">{data ? `Olá, ${data.displayName}` : 'Seu Spotify'}</h1>
        <Button variant="ghost" onClick={logout}><LogOut className="size-4" aria-hidden />Desconectar</Button>
      </div>

      <fieldset className="mt-6 flex flex-wrap gap-2">
        <legend className="sr-only">Período</legend>
        {timeRanges.map((r) => (
          <label key={r.id} className="cursor-pointer rounded-full bg-card px-4 py-2 text-sm font-medium has-checked:bg-accent has-checked:text-base has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <input type="radio" name="range" className="sr-only" checked={range === r.id} onChange={() => setRange(r.id)} />
            {r.label}
          </label>
        ))}
      </fieldset>
      <p className="mt-3 text-sm text-muted">
        Períodos aproximados, calculados pelo Spotify; não equivalem a um mês do calendário. A API não informa minutos
        ouvidos: para isso, use a <a href="#/importar" className="underline">importação do histórico</a>.
      </p>

      {loading && (
        <p role="status" className="flex items-center justify-center gap-2 py-24 text-muted">
          <LoaderCircle className="size-6 animate-spin" aria-hidden />Carregando…
        </p>
      )}

      {error && (
        <div role="alert" className="mt-8 rounded-2xl bg-surface p-6 text-center">
          <TriangleAlert className="mx-auto size-8 text-accent" aria-hidden />
          <p className="mt-3">{error}</p>
          <Button className="mt-5" onClick={retry}>Tentar novamente</Button>
        </div>
      )}

      {data && (
        <div className="mt-8 grid animate-rise items-start gap-8 lg:grid-cols-[1fr_340px] lg:has-[[data-studio-open]]:grid-cols-1">
          <div className="space-y-5">
            <SpotifyAttribution />
            <div className="grid gap-5 sm:grid-cols-2">
              <ItemList title="Artistas favoritos" items={data.artists} />
              <ItemList title="Músicas favoritas" items={data.tracks} />
            </div>
            {data.recent && <ItemList title="Tocadas recentemente" items={data.recent} numbered={false} />}
          </div>
          {data.artists.length || data.tracks.length ? (
            <CapsuleStudio capsule={toCapsule(data, range, period)} artists={data.artists} state={studio} />
          ) : (
            <p className="text-muted">Ainda não há dados suficientes para montar a cápsula.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function Dashboard() {
  const connected = useSpotifyConnection();
  if (connected) return <SpotifyDashboard />;

  return (
    <EmptyState
      icon={ChartNoAxesColumn}
      title="Nenhum dado ainda"
      actions={
        <>
          <ButtonLink href="#/conectar">Conectar com Spotify</ButtonLink>
          <ButtonLink href="#/importar" variant="secondary">Importar histórico</ButtonLink>
        </>
      }
    >
      Conecte sua conta ou importe um histórico para ver suas estatísticas.
    </EmptyState>
  );
}
