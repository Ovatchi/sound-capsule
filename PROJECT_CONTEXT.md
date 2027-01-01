# Sound Capsule: contexto do projeto

## Como trabalhar
- Usuário usa plano gratuito (Claude e Spotify): economizar tokens, explicações curtas, não reescrever arquivos sem necessidade.
- Uma etapa por vez. **Aguardar autorização antes da próxima.** Atualizar este arquivo ao fim de cada etapa.
- Quer app funcional, executável localmente e publicável de graça (portfólio).

## Requisitos
- Só tecnologia gratuita/open source; nada pago nem com cartão de crédito. Funcionar sem a API do Spotify.
- Nunca inventar estatísticas. Dados fictícios só em demonstração claramente identificada.
- Identidade própria (não parecer produto oficial). Tema escuro padrão.
  Cores: #121212 fundo, #181818 secundário, #242424 cartões, #1ED760 destaque, #FFF texto, #B3B3B3 texto secundário.
- Páginas: landing; dashboard (mês/ano, top artistas e músicas, tempo total, nº de reproduções, nº de artistas, prévia, personalizar, exportar); histórico de cápsulas (cronológico, miniatura, mês, ano, abrir).
- Cartão (função principal): foto do artista no topo (ou imagem própria/fundo alternativo), marca, data, "Minha cápsula sonora de [mês]", top 5 artistas e músicas, minutos em destaque. PNG 1080×1920; textos longos se ajustam sem corte.
- Personalização com prévia ao vivo: cor de destaque, cor de fundo, capa, claro/escuro, mostrar/ocultar estatísticas, 9:16, 1:1, 4:5.
- Importação: JSON normal (endTime, artistName, trackName, msPlayed) e estendido (ts, ms_played, master_metadata_track_name, master_metadata_album_artist_name, master_metadata_album_album_name, spotify_track_uri). Vários arquivos, validar, normalizar, deduplicar, agrupar por mês/ano, importar mais depois. Tempo = tempo tocado. Ordenar por tempo ou nº de reproduções. Tudo local (IndexedDB). Instruções: https://www.spotify.com/account/privacy/
- Exportação: PNG em alta, só o cartão, fontes e cores preservadas, compartilhamento nativo se houver.
- Privacidade: sem segredos, sem senha do Spotify, sem enviar histórico, sem rastreadores, botão para apagar tudo, respeitar políticas (inclusive de armazenamento de tokens).
- Qualidade: componentes reutilizáveis, tipos, services, utils, hooks, erros, carregamento, vazios, acessibilidade, README.
- API (opcional): PKCE; GET /v1/me, /me/top/artists, /me/top/tracks, /me/player/recently-played; escopos user-top-read e user-read-recently-played. "4 semanas" não é mês de calendário. Não contornar restrições.

## Decisões técnicas
- React 19, Vite 7, TypeScript, Tailwind 4 (tema em `src/index.css`), lucide-react, html-to-image, @fontsource-variable/manrope. IndexedDB sem biblioteca.
- Roteamento por hash próprio (sem react-router). Exceção: `/callback` é caminho real (OAuth); `vercel.json` faz o rewrite.
- Dev server em 127.0.0.1 (exigência do redirect do Spotify).
- Fontes locais: DM Sans na interface; no cartão, Inter/Manrope/DM Sans/Montserrat registradas em `utils/fonts.ts`.
- Cartão: `CardSettings` (types/settings), salvo em localStorage `sc.card.v1`; `CapsuleStudio` reúne prévia, painel e exportação.
- PNG sai do mesmo nó da prévia; fontes e imagens em data URL; falha com mensagem se algo não carregar.
- Cartão desenhado em 1080×1920 reais e reduzido com `transform` na prévia; exportar o nó sem escala.
- Referência visual (em 1080 px): foto ≈ 600 px, faixa fina, margem 80 px, marca + data, título 80 px, duas colunas, minutos em destaque.
- Marca própria no topo do cartão. Com dados do Spotify, atribuição no rodapé (logo oficial em `public/spotify-logo.{svg,png}`, baixado pelo usuário).

## Integração Spotify (feita)
- PKCE sem secret; `.env.local` com VITE_SPOTIFY_CLIENT_ID e VITE_SPOTIFY_REDIRECT_URI.
- Tokens por aba em sessionStorage. Verifier e state de uso único expiram em 10 minutos. Dados da API só em memória.
- Top 5 por short/medium/long_term; recentes só listadas (sem contagens nem totais); sem minutos.
- Arte sem corte nem sobreposição, link "OPEN SPOTIFY". Na capa: altura total, laterais na cor das bordas, raio mínimo de 12 px.
- Só a foto enviada pelo usuário é recortada (`framing`: x, y, zoom), mantida em memória.

## Regras da política do Spotify (valem para as próximas etapas)
- Não analisar conteúdo da API nem derivar métricas; não armazenar dados de audição da API.
- Manter estatísticas do histórico importado separadas dos dados da API.
- PNG com arte/metadados do Spotify não leva link: o app envia o link no compartilhamento e avisa o usuário. Conformidade não confirmada; rever antes de publicar.
- Publicação: logo próprio atual (círculo verde com ondas) lembra o do Spotify, o que as regras de marca vetam; trocar.
- https://developer.spotify.com/personal/documentation/policy e /design

## Estrutura e convenções

- `pages/` combina telas e hooks. `components/ui/` contém Button, ButtonLink, EmptyState e Range. Os componentes de cápsula, histórico e Spotify permanecem agrupados por domínio.
- `services/` concentra leitura, cálculos, armazenamento e Spotify. `types/` contém os contratos compartilhados. Tipos específicos de uma operação ficam perto da implementação. `utils/` concentra conversões, datas, imagens, fontes e exportação.
- Use componentes em PascalCase e hooks com prefixo use. Prefira exportações nomeadas. Valide dados externos antes de montar os tipos internos. Mantenha regras testáveis fora do JSX e evite acessos a rede ou IndexedDB em funções de cálculo.
- Para reutilizar estatísticas, consuma Summary e rankings em `services/statistics.ts`. Para renderizar cartões, consuma Capsule e CardSettings. Não duplique cálculos na apresentação. Nenhuma nova tela de estatísticas ou modelo foi adicionado.
- O callback é imediato. Editor e exportação são carregados por rota para evitar um download adicional no clique de compartilhar. O ZIP já fica isolado no worker. Não há novos pacotes no projeto.

## Histórico local (31/12/2026)
- Dashboard alterna entre #/dashboard?api e #/dashboard?mes=AAAA-MM. A janela curta da API fica identificada fora do cartão. Os outros períodos conservam suas legendas.
- pages/Import.tsx recebe os arquivos. History.tsx lista retrospectivas. Monthly.tsx usa CapsuleStudio. O seletor de minutos depende do campo minutes. O período do mês pode ser parcial.
- hooks/useHistory mantém o progresso ao mudar de tela. services/history.worker coordena storage/historyDB, que grava em uma transação no IndexedDB sound-capsule, agrupando por dia UTC. Recalcula resumos por mês local ao carregar. Só são persistidas reproduções musicais normalizadas.
- services/readFiles usa fflate e File.stream para ZIP. services/history normaliza, separa conteúdo e deduplica. services/statistics agrega. Ver README para critérios e limites.
- As fotos opcionais usam comparação local com favoritos da API. Nenhum histórico é enviado. Estatísticas da importação e rankings da API permanecem separados.
- Build, npm audit e testes history, cards, browser e oauth passaram. Edge validou IndexedDB, foto, PNG e alternativa de compartilhamento. Falta validar compartilhamento nativo em aparelho real.

## Revisão de segurança e produção
- A versão pública consultada respondeu 200 em /callback, com URI exata e mesmo Client ID público do ambiente local. O cadastro privado no Spotify não foi verificado. Ver README e SECURITY.md.
- auth.ts usa redirect.ts e PKCE S256. session.ts gerencia tokens por aba, renovação e logout. Callback limpa a URL antes da troca. api.ts reúne leituras simultâneas e errors.ts aplica Retry-After.
- vercel.json define cabeçalhos e rewrite. Configuração local ainda sem deploy. Dependabot semanal para npm. playwright-core é dependência de desenvolvimento.
- readFiles.ts limita lotes, entradas e bytes expandidos. CoverControls usa readCoverImage de utils/files para validar fotos. Privacy explica retenção e exclusão.
- O ZIP versionado antes da revisão não contém essas mudanças. A fonte de referência é a árvore do projeto.

## Refatoração de 01/01/2027

- O resumo mensal seleciona o top 5 com memória auxiliar limitada e preserva os desempates. A união só cria um mapa secundário para múltiplos instantes precisos no mesmo grupo. Datas usam formatadores compartilhados. Os resumos ainda são recalculados com um cursor após abrir ou importar. Um índice por mês exigiria considerar mudanças de fuso.
- O ajuste de texto depende dos dados e opções de layout. O download de imagem é cancelado ao mudar a capa. Uma troca de foto invalida o PNG de compartilhamento mesmo com tamanho idêntico.
- Referência local antes e depois, em bytes. JS inicial 293.989 → 255.410, gzip 94.598 → 82.293. Soma de JS incluindo worker 307.598 → 312.671, gzip 100.960 → 106.651. O custo adicional do conjunto inclui a divisão em módulos e validações. Não confundir o total com o carregamento da página inicial.
- TypeScript estrito, history, cards, browser e oauth passaram. npm audit retornou zero vulnerabilidades conhecidas. ESLint ausente. O microbenchmark local de sete execuções registrou medianas de 26 → 1 ms no resumo e 52 → 30 ms na união. Valores dependem do ambiente. Ver README para reprodução.

## Plano atual (pedido em 28/12/2026; aguardar aprovação entre etapas)
- [x] A. Visual do cartão: data "mês dia, ano"; título "Minha Cápsula sonora de [mês atual]" só em short_term, sem subtítulo; capa em 600 px; Inter; ajuste automático dos rankings; troca de foto.
- [x] B. Importação JSON, minutos ouvidos, retrospectivas mensais (título usa mês/ano escolhidos).
- [x] C. Painel de personalização (temas, cores, capa, fontes, elementos, 3 formatos, restaurar). Destaque automático pela foto não foi pedido na última especificação.
- [x] D. PNG nos 3 formatos, compartilhamento, tratamento de erros. Falta testar em celular real.
- [x] E. Publicação anterior na Vercel e repositório GitHub informados pelo usuário. Esta revisão permanece local.

## Progresso (plano original)
- [x] 1. Estrutura, identidade, landing, navegação (+ primeira versão do cartão)
- [ ] 2. Dashboard demo (`/demo` tem cápsula, painel e exportação; faltam estatísticas demo)
- [x] 3. Importação, processamento, IndexedDB
- [x] 4. Estatísticas reais, meses, histórico
- [x] 5. Personalização e exportação
- [x] 6. Spotify API (antecipada a pedido do usuário)
- [ ] 7. Testes, correções, documentação, publicação

## Pendências e avisos
- Usuário tem Premium (28/12/2026) e roda o projeto com `npm run dev`. Login real confirmado anteriormente pelo usuário.
- Personal tier: dono com Premium, até 5 usuários adicionais, uso não comercial. Termos novos a partir de 07/01/2027 (fonte secundária).
- "Sound Capsule" é o nome de um recurso do Spotify: avaliar outro nome antes de publicar.
