export function Privacy() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-5 py-14 text-muted">
      <h1 className="text-3xl font-bold text-ink">Privacidade</h1>
      <p>O Sound Capsule não tem servidor próprio nem rastreadores.</p>
      <p>
        Se você conectar o Spotify, o navegador consulta o Spotify diretamente: nome de exibição, artistas e músicas
        favoritos e reproduções recentes. Esses dados ficam só na memória enquanto a tela está aberta e não são
        compartilhados. Imagens são carregadas dos servidores do Spotify.
      </p>
      <p>São guardados neste navegador apenas os tokens de acesso ("Desconectar" apaga) e suas preferências de cores e layout do cartão. Fotos que você envia ficam só na memória e não saem do dispositivo.</p>
      <p>
        Para revogar a autorização, acesse{' '}
        <a className="underline" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">
          spotify.com/account/apps
        </a>.
      </p>
    </article>
  );
}
