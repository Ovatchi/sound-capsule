import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { Layout } from './components/layout/Layout';
import { useHashRoute, type Route } from './hooks/useHashRoute';
import { Callback } from './pages/Callback';
import { Connect } from './pages/Connect';
import { Home } from './pages/Home';
import { Privacy } from './pages/Privacy';

// Mantenha o callback no módulo inicial para limpar a URL sem esperar outro download.
const pages: Record<Route, ComponentType> = {
  '/': Home,
  '/dashboard': lazy(() => import('./pages/Dashboard').then(module => ({ default: module.Dashboard }))),
  '/historico': lazy(() => import('./pages/History').then(module => ({ default: module.History }))),
  '/importar': lazy(() => import('./pages/Import').then(module => ({ default: module.Import }))),
  '/conectar': Connect,
  '/demo': lazy(() => import('./pages/Demo').then(module => ({ default: module.Demo }))),
  '/privacidade': Privacy,
  '/callback': Callback,
};

export default function App() {
  const route = useHashRoute();
  const Page = pages[route];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <Layout route={route}>
      <Suspense fallback={<p role="status" className="py-24 text-center text-muted">Carregando…</p>}>
        <Page />
      </Suspense>
    </Layout>
  );
}
