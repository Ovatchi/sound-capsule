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
      <p>O navegador guarda os tokens de acesso até você desconectar e as preferências do cartão. Fotos pessoais ficam só na memória.</p>
      <p>As reproduções musicais importadas ficam no IndexedDB deste navegador. Quem usa este perfil pode vê-las. Para apagá-las, acesse <a className="underline" href="#/importar">Importar histórico</a>. Nenhum registro é enviado ao Spotify, mesmo quando procuramos capas entre seus artistas favoritos da API.</p>
      <p>
        Para revogar a autorização, acesse{' '}
        <a className="underline" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">
          spotify.com/account/apps
        </a>.
      </p>
    </article>
  );
}
