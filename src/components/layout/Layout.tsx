import type { ReactNode } from 'react';
import type { Route } from '../../hooks/useHashRoute';
import { Logo } from './Logo';

const links: { to: Route; label: string }[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/historico', label: 'Histórico' },
  { to: '/importar', label: 'Importar' },
];

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-white/10">
        <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <a href="#/"><Logo /></a>
          <ul className="flex gap-1 text-sm font-medium">
            {links.map(({ to, label }) => (
              <li key={to}>
                <a
                  href={`#${to}`}
                  aria-current={route === to ? 'page' : undefined}
                  className="rounded-full px-3 py-2 text-muted transition hover:text-ink aria-[current=page]:bg-card aria-[current=page]:text-ink"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/10 px-5 py-6 text-center text-sm text-muted">
        Projeto independente, sem afiliação, patrocínio ou endosso do Spotify.{' '}
        <a href="#/privacidade" className="underline">Privacidade</a>
      </footer>
    </div>
  );
}
