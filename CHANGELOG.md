# Histórico de alterações

As mudanças estão agrupadas por tipo, seguindo as convenções do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). O histórico Git disponível não contém tags de versão.

## [Unreleased]

### Adicionado

- Integração com a Spotify Web API via OAuth 2.0 com PKCE, rankings por período e lista de reproduções recentes.
- Cartões personalizáveis com temas, fontes, cores, capa, prévia, exportação em PNG e compartilhamento.
- Importação de históricos comum e estendido em JSON ou ZIP, com processamento local, deduplicação, persistência em IndexedDB e exclusão mediante confirmação.
- Retrospectivas mensais com tempo ouvido, contagens e rankings por duração ou número de reproduções.
- Testes de histórico, cartões, navegação e OAuth simulado, além de medições de desempenho com dados sintéticos.

### Alterado

- O cartão das últimas quatro semanas passou a exibir o mês no título sem a legenda de período. O dashboard mantém a indicação da janela real.
- Separação das telas de importação, histórico e retrospectiva mensal e dos módulos de estatísticas, persistência, sessão e exportação.
- Carregamento sob demanda das páginas, leitura de ZIP em fluxo e seleção dos cinco primeiros colocados sem ordenar a lista inteira.

### Corrigido

- Seleção de arquivos durante o carregamento inicial do histórico.
- Reutilização de um PNG desatualizado após trocar a capa por outra foto de mesmo tamanho.

### Segurança

- Validação da origem e da URI de retorno, expiração da transação PKCE e limpeza dos parâmetros do callback em caso de erro.
- Transferência dos tokens para a sessão da aba e invalidação de respostas de autenticação pendentes ao desconectar.
- Validação de caminhos e limites de descompactação, registros importados e imagens personalizadas.
- Configuração de cabeçalhos de segurança para a Vercel e verificações semanais de dependências npm pelo Dependabot.

Base do registro: commits `8cd104c`, `b66c237`, `39b80a7` e `af8e653`.
