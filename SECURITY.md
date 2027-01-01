# Política de segurança

## Como reportar vulnerabilidades

Se a opção **Report a vulnerability** estiver disponível na aba **Security** do repositório, use-a para enviar um relato privado. Caso contrário, procure um canal privado indicado pelo mantenedor no GitHub. Evite publicar detalhes de exploração em issues ou discussões abertas.

Informe o comportamento observado, o impacto possível, os passos mínimos para reproduzir o problema, o navegador e o commit afetado, se conhecido. Use dados fictícios. Remova tokens, códigos de autorização, parâmetros do callback e informações pessoais de capturas de tela e registros. Não anexe arquivos de ambiente nem históricos reais.

Se suspeitar de acesso indevido à sua conta, revogue a autorização nos [aplicativos conectados ao Spotify](https://www.spotify.com/account/apps/) e desconecte a sessão no Sound Capsule.

## Medidas de segurança

O React renderiza os dados importados como texto. A aplicação restringe os destinos de links e imagens vindos da API e rejeita redirecionamentos em requisições autenticadas. As preferências recuperadas do navegador passam por validação de campos e formatos.

O [vercel.json](vercel.json) configura CSP com scripts da própria origem, bloqueio de incorporação por terceiros, HSTS, proteção contra detecção indevida de tipos de conteúdo e políticas de referência e permissões. Estilos inline são permitidos para a renderização dos cartões. A rota de retorno usa `Cache-Control: no-store`. A aplicação efetiva desses cabeçalhos depende da hospedagem.

O [Dependabot](.github/dependabot.yml) está configurado para verificar dependências npm semanalmente. A consulta com `npm audit` cobre vulnerabilidades conhecidas e deve ser complementada por revisão das mudanças.

## Autenticação e gerenciamento de sessão

A integração usa OAuth 2.0 com Authorization Code e PKCE S256. O navegador gera o verificador e o `state` com Web Crypto. A transação fica vinculada à URI de retorno, expira em dez minutos e é consumida na primeira tentativa de validação. O callback remove os parâmetros da barra de endereço antes da troca do código.

Os escopos `user-top-read` e `user-read-recently-played` permitem consultar favoritos e reproduções recentes. O aplicativo também consulta o nome de exibição. Nenhum Client Secret é necessário no navegador.

Os tokens ficam no `sessionStorage` da aba. Desconectar remove os tokens e o estado temporário, invalida respostas de autenticação pendentes e avisa as outras abas quando há suporte a `BroadcastChannel`. A revogação no Spotify é independente. Alguns navegadores restauram sessões após serem fechados.

## Privacidade e armazenamento de dados

- **Histórico importado.** O IndexedDB guarda data, precisão do horário, duração, artista, faixa e, quando disponíveis, álbum e URI. Os arquivos e registros importados permanecem no dispositivo. A comparação com artistas da API para sugerir capas ocorre localmente.
- **Preferências e fotos.** Cores e configurações do cartão ficam no `localStorage`. Fotos personalizadas ficam em memória. O usuário controla os arquivos baixados ou compartilhados.
- **Serviços externos.** A hospedagem recebe as requisições de acesso ao site, inclusive o endereço IP e a URL solicitada. Quando há conexão com o Spotify, a plataforma recebe as consultas da API e os pedidos de imagens.

A exclusão confirmada em **Importar → Excluir histórico** limpa as reproduções armazenadas naquela origem e perfil. Não remove os arquivos originais, as imagens exportadas ou cópias já compartilhadas.

## Segurança na importação de arquivos

O leitor aceita JSON e ZIP. Ele valida a estrutura dos registros, verifica caminhos internos e processa os JSON do ZIP sem gravar os arquivos em disco. O conteúdo é tratado como dados. O leitor limita tanto o tamanho declarado quanto os bytes efetivamente descompactados.

- Até 100 arquivos selecionados, 2.000 entradas ZIP e 1 milhão de registros por lote.
- Até 128 MiB por JSON e 512 MiB por lote, com verificações separadas para a entrada e o total de JSON lido.
- Fotos em JPEG, PNG ou WebP de até 20 MiB, 32 megapixels e 8.192 pixels por lado. O leitor verifica tipo, assinatura, decodificação e dimensões.

Registros inválidos e arquivos incompatíveis podem ser ignorados. Exceder um limite do lote interrompe a importação antes da gravação. Divida conjuntos grandes em lotes menores.

## Limitações e riscos conhecidos

- Quem tem acesso ao mesmo perfil do navegador pode consultar o histórico. Um script comprometido na origem também pode acessar dados locais e tokens da sessão.
- A requisição inicial do callback chega à hospedagem antes da limpeza da URL. Convém restringir o acesso aos registros do provedor e sua retenção.
- Cada JSON é analisado inteiro em memória. A decodificação de imagens também pode consumir recursos antes da verificação das dimensões. Os limites não garantem que o dispositivo tenha memória ou espaço suficientes.
- Testes com respostas simuladas não confirmam o cadastro privado do Spotify, os cabeçalhos publicados ou o comportamento de todos os navegadores. As medidas descritas não constituem certificação de segurança ou de conformidade legal.
