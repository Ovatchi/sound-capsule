import { useEffect, useState, useSyncExternalStore } from 'react';
import { coverArtists, fetchOverview } from '../services/spotify/api';
import { isConnected, subscribe } from '../services/spotify/session';
import { errorMessage } from '../services/spotify/errors';
import type { SpotifyItem, SpotifyOverview, TimeRange } from '../types/spotify';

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

export function useCovers(enabled: boolean) {
  const connected = useSpotifyConnection();
  const [artists, setArtists] = useState<SpotifyItem[]>([]);
  useEffect(() => {
    let active = true;
    if (!connected || !enabled) {
      setArtists((current) => (current.length ? [] : current));
      return;
    }
    // Falhas na capa opcional não impedem o uso da retrospectiva local.
    coverArtists()
      .then((items) => {
        if (active) setArtists(items);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [connected, enabled]);
  return connected && enabled ? artists : [];
}
