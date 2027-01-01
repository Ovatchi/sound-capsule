import { useSyncExternalStore } from 'react';

export const routes = ['/', '/dashboard', '/historico', '/importar', '/conectar', '/demo', '/privacidade', '/callback'] as const;
export type Route = (typeof routes)[number];

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const getRoute = (): Route => {
  // O retorno do OAuth é um caminho real: o Spotify não aceita "#" no Redirect URI.
  if (window.location.pathname === '/callback') return '/callback';
  const path = window.location.hash.slice(1).split('?')[0] || '/';
  return routes.find((r) => r === path) ?? '/';
};

/** Roteamento por hash: funciona em qualquer hospedagem estática, sem rewrites. */
export const useHashRoute = () => useSyncExternalStore(subscribe, getRoute);

export function useHashQuery() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return new URLSearchParams(hash.split('?')[1]);
}
