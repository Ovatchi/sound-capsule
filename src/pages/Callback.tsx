import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { handleCallback } from '../services/spotify/auth';
import { errorMessage } from '../services/spotify/errors';

/** Sai de /callback, removendo o código da barra de endereço e do histórico. */
function leaveTo(path: string) {
  window.history.replaceState(null, '', `/#${path}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function Callback() {
  const [error, setError] = useState('');

  useEffect(() => {
    const search = window.location.search;
    window.history.replaceState(null, '', '/callback');
    handleCallback(search).then(
      () => leaveTo('/dashboard'),
      (e: unknown) => setError(errorMessage(e)),
    );
  }, []);

  if (!error) {
    return (
      <EmptyState icon={LoaderCircle} title="Conectando…">
        <p role="status">Concluindo o login com o Spotify.</p>
      </EmptyState>
    );
  }

  return (
    <EmptyState
      icon={TriangleAlert}
      title="Não foi possível conectar"
      actions={
        <ButtonLink
          href="/#/conectar"
          onClick={(e) => {
            e.preventDefault();
            // Recarrega para permitir uma nova tentativa de login.
            window.location.replace('/#/conectar');
          }}
        >
          Tentar novamente
        </ButtonLink>
      }
    >
      <p role="alert">{error}</p>
    </EmptyState>
  );
}
