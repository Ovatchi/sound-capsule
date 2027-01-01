# Arquitetura do Sound Capsule

O Sound Capsule é uma aplicação React executada no navegador. A interface recebe dados de duas fontes independentes. A Spotify Web API fornece rankings prontos. Os arquivos importados permitem calcular retrospectivas por mês de calendário, inclusive sem autenticação.

As duas fontes produzem um objeto [Capsule](src/types/capsule.ts). O cartão recebe títulos, nomes já ordenados, data e campos opcionais, como minutos e imagem de capa. A apresentação independe da forma de obtenção desses dados.

## Estrutura de pastas

```text
src/
  assets/fonts/       Fontes locais e arquivos de licença
  components/
    capsule/          Cartão, prévia, editor e controles de capa
    history/          Estados de carregamento, erro e histórico vazio
    layout/           Navegação, marca e estrutura das páginas
    spotify/          Listas e atribuição de conteúdo
    ui/               Botões, estados vazios e controles de intervalo
  data/               Temas e dados da demonstração
  hooks/              Estado da interface e integração com o navegador
  pages/              Telas e composição dos fluxos
  services/
    spotify/          OAuth, sessão, cliente HTTP e erros
    storage/          Acesso ao IndexedDB
    history.ts        Normalização e deduplicação
    history.worker.ts Coordenação do processamento fora da interface
    readFiles.ts      Leitura e validação de JSON e ZIP
    statistics.ts     Agregação mensal e rankings
  types/              Contratos compartilhados
  utils/              Adaptadores, datas, cores, fontes e exportação
tests/                Testes e medições com dados sintéticos
```

## Navegação e fluxo de dados

[App.tsx](src/App.tsx) associa o hash da URL às páginas. O dashboard usa `#/dashboard?api` para os dados da conta e `#/dashboard?mes=AAAA-MM` para uma retrospectiva importada. A demonstração usa um conjunto fictício separado.

- **Conta conectada** → `useSpotifyOverview` → cliente da API → `spotifyCapsule.ts` → `CapsuleStudio`.
- **Arquivos locais** → `useHistory` → worker → IndexedDB → resumos mensais → `monthlyCapsule.ts` → `CapsuleStudio`.

O retorno OAuth é a exceção ao roteamento por hash. A Vercel reescreve `/callback` para `index.html`. A página de retorno integra o módulo inicial para que a limpeza dos parâmetros não dependa de outro download.

## Integração com o Spotify

Em [services/spotify](src/services/spotify), `redirect.ts` valida a origem e o endereço de retorno. `auth.ts` inicia o PKCE e valida o callback. `session.ts` gerencia os tokens, compartilha uma renovação em andamento entre chamadas concorrentes e encerra a sessão.

O cliente em `api.ts` consulta `/me`, `/me/top/artists`, `/me/top/tracks` e `/me/player/recently-played`. A lista recente é opcional. Ela não participa dos rankings nem serve para estimar minutos. Ao trocar de período, o hook descarta respostas que já não correspondem à seleção.

Requisições simultâneas para o mesmo caminho compartilham uma promessa. Após um 401, o cliente tenta renovar e repetir a consulta uma vez. Um segundo 401 encerra a sessão. O 403 gera uma mensagem de acesso negado. Em caso de 429, `errors.ts` suspende novas chamadas na página pelo prazo de `Retry-After` ou por 30 segundos quando o prazo não está disponível.

Nas retrospectivas importadas, a conta conectada permite consultar até 50 artistas favoritos. A aplicação compara os nomes localmente para sugerir fotos. Artistas homônimos podem gerar associações incorretas. A escolha da capa não altera as estatísticas.

## Processamento do histórico

1. [Import.tsx](src/pages/Import.tsx) reúne os arquivos. O hook `useHistory` mantém o progresso entre telas e permite uma operação por vez.
2. O worker recebe os arquivos. `readFiles.ts` lê o ZIP por fluxo com fflate e entrega cada JSON ao analisador. Os [limites de importação](SECURITY.md#segurança-na-importação-de-arquivos) valem para o lote inteiro.
3. `history.ts` reconhece o formato pelos campos. O histórico comum usa `endTime`, `artistName`, `trackName` e `msPlayed`. O estendido usa `ts`, `ms_played` e os campos de metadados. Podcasts, outros conteúdos e registros inválidos ficam fora das estatísticas musicais.
4. O armazenamento combina os registros novos e existentes por dia UTC. A deduplicação agrupa minuto, artista, título e duração. Se houver sobreposição, a versão com segundos prevalece. Instantes precisos diferentes são preservados. Duas reproduções indistinguíveis no formato comum podem ser contadas como uma só.
5. [statistics.ts](src/services/statistics.ts) agrupa as reproduções pelo mês e ano locais. O resumo contém contagens, tempo acumulado, primeiro e último registros e rankings pelos dois critérios. O worker devolve os resumos em ordem cronológica decrescente.

A duração é somada em milissegundos antes da conversão para minutos inteiros. A identidade de uma música combina artista e título. Versões diferentes com esses mesmos campos podem ser agrupadas. Os rankings priorizam o critério escolhido, depois o outro critério e, em caso de empate, o nome em português brasileiro.

A lista de meses reflete os registros disponíveis. A primeira e a última reprodução delimitam a cobertura observada. A data no cartão representa o último dia do mês, limitada ao dia atual.

## Armazenamento local

[historyDB.ts](src/services/storage/historyDB.ts) usa o banco `sound-capsule`, versão 1, com a coleção `days`. Cada chave representa um dia UTC. O lote é gravado em uma transação de leitura e escrita. Um cursor percorre os dias para recalcular os resumos ao carregar ou importar dados.

Armazenar os instantes originais permite recalcular os meses no fuso do navegador. O custo dessa escolha é reler o histórico para reconstruir os resumos. Trocar o mês ou o critério na interface reutiliza os resumos em memória.

As preferências do cartão ficam em `sc.card.v1` no `localStorage`. A sessão e a transação OAuth usam `sessionStorage`. Fotos personalizadas permanecem em memória. Consulte a [política de segurança](SECURITY.md) para detalhes de retenção e exclusão.

## Geração e exportação de cápsulas

`CapsuleStudio` coordena `CapsulePreview`, `CustomizePanel` e `CoverControls`. O estado de edição fica na página para preservar as escolhas durante a troca de período. O hook `useCardSettings` valida as preferências salvas.

`CapsuleCard` desenha o cartão com 1.080 pixels de largura. A altura é 1.920, 1.350 ou 1.080 pixels. A prévia aplica uma escala visual ao mesmo elemento usado na exportação. `useCardLayout` ajusta a tipografia e o espaçamento ao espaço disponível.

O hook `useCardExport` coordena download e compartilhamento. O utilitário `exportCard.ts` aguarda fontes e imagens e gera o PNG com html-to-image. Se uma imagem remota não permitir a exportação por CORS, o usuário pode enviar uma foto própria ou ocultar a capa. O compartilhamento depende da Web Share API. Um PNG não preserva links clicáveis.

## Estratégias de desempenho

- Dashboard, demonstração, importação e histórico são carregados sob demanda. O editor inclui a exportação para evitar um download adicional ao clicar em compartilhar.
- O worker processa os arquivos fora da interface. O ZIP entra em blocos de até 8 KiB, mas cada JSON ainda precisa caber em memória.
- O cálculo dos rankings mantém até cinco candidatos por lista. A deduplicação cria um mapa de instantes apenas quando o grupo contém horários precisos distintos.
- O carregamento de imagem é cancelado quando a capa muda. Uma nova foto invalida o PNG preparado para uma segunda tentativa de compartilhamento.

## Organização dos testes

Os [comandos de execução](README.md#testes) usam Node.js e Playwright com Edge.

- `history.mjs` cobre leitura, limites, deduplicação, fuso local, meses parciais, contagens e desempates.
- `cards.mjs` verifica a marcação dos cartões e controles sem depender do layout de um navegador.
- `browser.mjs` usa o build local com os cabeçalhos configurados para a Vercel. Exercita navegação, IndexedDB, edição, PNG e compartilhamento simulado.
- `oauth.mjs` compila em memória para as duas origens e intercepta as chamadas de autenticação e API.
- `node tests/performance.mjs` mede separadamente a seleção dos rankings e a união de lotes sintéticos. A mediana de sete execuções exclui a leitura dos arquivos, o IndexedDB e a interface.
