import { useEffect, type JSX } from 'react';
import { Layout } from './components/layout/Layout';
import { useHashRoute, type Route } from './hooks/useHashRoute';
import { Callback } from './pages/Callback';
import { Connect } from './pages/Connect';
import { Dashboard } from './pages/Dashboard';
import { Demo } from './pages/Demo';
import { Home } from './pages/Home';
import { Privacy } from './pages/Privacy';
import { History, Import } from './pages/placeholders';

const pages: Record<Route, () => JSX.Element> = {
  '/': Home,
  '/dashboard': Dashboard,
  '/historico': History,
  '/importar': Import,
  '/conectar': Connect,
  '/demo': Demo,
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
      <Page />
    </Layout>
  );
}
