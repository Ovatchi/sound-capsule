import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchOverview } from '../services/spotify/api';
import { isConnected, subscribe } from '../services/spotify/auth';
import { errorMessage } from '../services/spotify/errors';
import type { SpotifyOverview, TimeRange } from '../types/spotify';

export const useSpotifyConnection = () => useSyncExternalStore(subscribe, isConnected);

interface State {
  data?: SpotifyOverview;
  range?: TimeRange;
  error?: string;
  loading: boolean;
}

/** Os dados ficam só em memória, enquanto a tela está aberta. */
export function useSpotifyOverview(range: TimeRange) {
  const [state, setState] = useState<State>({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ loading: true });
    fetchOverview(range).then(
      (data) => active && setState({ data, range, loading: false }),
      (e: unknown) => active && setState({ error: errorMessage(e), loading: false }),
    );
    return () => {
      active = false;
    };
  }, [range, attempt]);

  return { ...state, data: state.range === range ? state.data : undefined, retry: () => setAttempt((n) => n + 1) };
}
