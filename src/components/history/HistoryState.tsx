import { ButtonLink } from '../ui/Button';
import type { HistoryResult } from '../../types/history';

export const page = 'mx-auto max-w-6xl space-y-6 px-5 py-10';
export const box = 'rounded-2xl bg-surface p-5';

export function HistoryStatus({ progress, error, message }: HistoryResult) {
  if (progress !== undefined)
    return (
      <div role="status">
        Processando histórico… {progress}%
        <progress className="block w-full accent-accent" value={progress} max={100} />
      </div>
    );
  return error ? (
    <p role="alert" className="text-red-300">
      {error}
    </p>
  ) : message ? (
    <p role="status" className="text-accent">
      {message}
    </p>
  ) : null;
}

export function EmptyHistory(state: HistoryResult) {
  if (state.progress !== undefined) return <HistoryStatus {...state} />;
  return (
    <>
      <HistoryStatus {...state} />
      <p className="text-muted">
        Importe suas reproduções para criar retrospectivas mensais sem precisar conectar sua conta.
      </p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="#/importar">Importar histórico</ButtonLink>
        <ButtonLink variant="secondary" href="#/conectar">
          Conectar com Spotify
        </ButtonLink>
      </div>
    </>
  );
}
