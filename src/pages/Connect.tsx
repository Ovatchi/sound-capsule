import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useSpotifyConnection } from '../hooks/useSpotify';
import { isConfigured, login, logout } from '../services/spotify/auth';
import { errorMessage } from '../services/spotify/errors';

export function Connect() {
  const connected = useSpotifyConnection();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (connected) {
    return (
      <EmptyState
        icon={Link2}
        title="Conta conectada"
        actions={
          <>
            <ButtonLink href="#/dashboard">Ver dashboard</ButtonLink>
            <Button variant="ghost" onClick={logout}>Desconectar</Button>
          </>
        }
      >
        Desconectar apaga os tokens deste navegador. Para revogar o acesso, visite{' '}
        <a className="underline" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">
          os apps da sua conta
        </a>.
      </EmptyState>
    );
  }

  const connect = async () => {
    setError('');
    setBusy(true);
    try {
      await login();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <EmptyState
      icon={Link2}
      title="Conectar com Spotify"
      actions={<Button onClick={connect} disabled={!isConfigured || busy}>{busy ? 'Redirecionando…' : 'Conectar'}</Button>}
    >
      <p>
        O login acontece no site do Spotify. O app lê seus artistas e músicas favoritos e as reproduções recentes, sem
        gravar esses dados. <a className="underline" href="#/privacidade">Privacidade</a>.
      </p>
      {!isConfigured && (
        <p className="mt-4 text-ink">
          Falta configurar: copie <code>.env.example</code> para <code>.env.local</code>, preencha o Client ID e reinicie o
          <code> npm run dev</code>.
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-ink">{error}</p>}
    </EmptyState>
  );
}
