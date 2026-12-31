export function Privacy() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-5 py-14 text-muted">
      <h1 className="text-3xl font-bold text-ink">Privacidade</h1>
      <p>O Sound Capsule é independente, sem vínculo oficial com o Spotify. Não usamos rastreadores. A Vercel recebe as solicitações do site, incluindo IP e endereço acessado.</p>
      <h2 className="text-xl font-bold text-ink">Conexão opcional</h2>
      <p>O login ocorre no Spotify. Lemos seu nome de exibição, artistas e músicas favoritos (user-top-read) e reproduções recentes (user-read-recently-played) para montar o dashboard. O Spotify recebe as consultas e pedidos de imagens. As respostas ficam na memória da página.</p>
      <p>Os tokens ficam na sessão da aba, que o navegador pode restaurar. Para removê-los, use <a className="underline" href="#/conectar">Desconectar</a>. Isso não apaga os arquivos importados.</p>
      <h2 className="text-xl font-bold text-ink">Histórico e cartões</h2>
      <p>O processamento funciona sem login. Guardamos no IndexedDB deste navegador data, duração, artista, faixa e, quando disponíveis, álbum e URI para calcular suas retrospectivas. Os arquivos e registros não são enviados a servidores. A comparação com artistas favoritos para sugerir capas ocorre no dispositivo.</p>
      <p>Quem usa este perfil pode acessar o histórico até você confirmar “Excluir histórico” em <a className="underline" href="#/importar">Importar</a> ou limpar os dados do site. Preferências ficam no armazenamento local. Fotos pessoais ficam em memória. Ao baixar ou compartilhar, você escolhe o destino do cartão. Cópias exportadas devem ser apagadas separadamente.</p>
      <p>
        Para revogar a autorização, acesse{' '}
        <a className="underline" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">
          spotify.com/account/apps
        </a>.
      </p>
    </article>
  );
}
