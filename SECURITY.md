# Segurança do Sound Capsule

## Relato responsável

Use o canal privado de segurança do repositório, se habilitado, ou contate o mantenedor em privado. Informe versão, navegador e passos mínimos com dados fictícios. Não publique tokens, códigos, URLs de retorno com parâmetros, históricos pessoais ou arquivos de ambiente.

## Diagnóstico da autenticação

A consulta pública de /callback na Vercel retornou HTTP 200. O JavaScript publicado continha exatamente a URI de produção indicada no README e o mesmo Client ID público configurado localmente. O rewrite já existia. O erro informado indica divergência entre a URI solicitada e o cadastro do aplicativo no momento da tentativa. Não houve acesso ao cadastro privado para determinar qual configuração divergiu.

Confira as duas [URIs no painel do Spotify](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri) indicado no README. Confira também se a tentativa usa o domínio estável e o mesmo aplicativo. O build valida origem e caminho antes do login e da troca. Uma URL de preview ou uma configuração divergente bloqueia a conexão.

## Revisão defensiva

| Área | Constatação e tratamento |
| --- | --- |
| OAuth e CSRF | A geração por Web Crypto e SHA-256 já existia. A transação agora vincula URI, verifier, state e horário. É consumida antes da validação, expira em dez minutos e rejeita parâmetros ambíguos. A URL é limpa também em falhas. |
| Sessão | Tokens antigos persistiam em localStorage. A versão atual remove essa chave e usa sessionStorage. Desconectar limpa tokens e PKCE, invalida respostas de autenticação pendentes e avisa outras abas via BroadcastChannel quando disponível. Revogação no Spotify é separada. |
| Permissões | Somente user-top-read e user-read-recently-played. O cliente público não usa segredo. Nunca inclua segredos nas variáveis VITE_*. |
| API | Renovação compartilhada e uma repetição após 401. Um novo 401 encerra a sessão. O 403 informa a recusa. O 429 impede novas chamadas durante Retry-After ou 30 segundos se indisponível. O bloqueio vale na instância atual da página. Leituras idênticas em andamento são reunidas. |
| XSS e URLs | Textos permanecem em JSX com escape do React. Links da API e imagens têm destinos HTTPS restritos. Requisições autenticadas rejeitam redirecionamentos. Preferências usam chaves conhecidas e formatos próprios do objeto. A revisão não identificou uso de HTML bruto nos componentes. |
| Importação | JSON é analisado como dados. Somente campos selecionados são persistidos. ZIP é lido em blocos com contagem de bytes reais, caminhos validados e sem extração em disco. Map evita usar nomes externos como propriedades de objetos. Consulte os limites no README. Exceder o limite aborta o lote antes da gravação. |
| Fotos | Validação de tamanho, MIME, assinatura, decodificação e dimensões. SVG enviado pelo usuário é recusado. |
| Hospedagem | vercel.json restringe scripts à própria origem e permite estilos inline usados pelo cartão. CSP, DENY, nosniff, no-referrer, Permissions-Policy e HSTS protegem as respostas. O callback usa no-store. |
| Repositório | Corrigida a regra para .vercel/. Novos ZIP, exportações comuns e chaves são ignorados. A busca local por padrões de segredo e arquivos .env no histórico Git disponível não encontrou credenciais evidentes. O ZIP antigo já rastreado contém .env.example e permanece desatualizado. Dependabot semanal depende de a configuração chegar ao GitHub. |

Referências da revisão incluem [OAuth da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/OAuth2_Cheat_Sheet.html), [uploads da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) e [política do Spotify](https://developer.spotify.com/personal/documentation/policy).

## Validações executadas

- npm run build passou. npm audit informou zero vulnerabilidades conhecidas na consulta.
- tests/history.mjs e tests/cards.mjs passaram, incluindo formatos, caminhos e limites de importação, agrupamento local, duplicatas, rankings, minutos e controles.
- tests/browser.mjs passou no Edge com perfil temporário. Cobriu JSON, ZIP, IndexedDB após recarga, exclusão confirmada, retrospectivas, foto inválida e válida, personalização, três dimensões de PNG, alternativa ao compartilhamento e períodos simulados da API. Conferiu cabeçalhos aplicados no servidor local e largura sem rolagem horizontal a 375 px em telas selecionadas.
- tests/oauth.mjs passou no Edge com os dois builds em memória e respostas simuladas. Conferiu URI, PKCE, state incorreto, limpeza da URL, renovação, 401, 403, 429 e logout.

## Revalidação após refatoração

- O callback e a limpeza da URL permanecem no módulo inicial. A divisão entre `auth.ts` e `session.ts` preserva as chaves de armazenamento, a validação da transação e a proteção contra renovação após logout. Sessão, tokens e itens da API são validados em tempo de execução.
- O ZIP é consumido por fluxo com blocos de até 8192 bytes antes da descompactação. Os limites de entradas, caminhos, bytes expandidos e registros continuam no worker. Cada JSON ainda é analisado inteiro. A transação e o esquema do IndexedDB foram preservados.
- Os testes locais passaram novamente com as duas origens simuladas, retorno repetido sem transação, resposta da API com item inválido e URL externa, ZIP em blocos, cancelamento de exclusão e troca de foto entre tentativas de compartilhamento. O teste de compartilhamento compara pixels em PNGs gerados com fotos de mesmo tamanho. Não houve teste de login real ou nova publicação nesta revisão.

## Riscos residuais e validações externas

- Antes de considerar o incidente encerrado, validar login real com consentimento e cadastro no Spotify. Verificar cabeçalhos efetivamente servidos após um deploy autorizado. Não houve alteração remota.
- Um script comprometido na origem pode acessar sessionStorage e IndexedDB. Navegadores podem restaurar sessões. O provedor de hospedagem recebe o pedido inicial de callback antes da limpeza da URL. Restringir acesso e retenção de logs.
- O armazenamento local depende das cotas e do perfil. Arquivos grandes ainda podem consumir memória, inclusive durante JSON.parse e a decodificação de imagens. Os testes não esgotaram os limites físicos de dispositivos. Manter os originais protegidos.
- Esta revisão não certifica conformidade legal, com a LGPD ou com o Spotify. Revisar atribuição, marca e permissões de redistribuição de arte e metadados antes de divulgar PNGs. Os arquivos de logo oficiais não estão em public/. Estatísticas são calculadas sobre a importação local, sem métricas derivadas das respostas da API.
- Compartilhamento nativo e apresentação em celulares físicos permanecem sem validação. A busca por padrões de segredo e npm audit têm cobertura limitada.
