# Sound Capsule

Retrospectivas musicais mensais geradas a partir do seu histórico de reprodução.
Projeto independente, sem afiliação ou endosso do Spotify.

## Retrospectivas mensais

1. Em **Importar**, use **Solicitar meus dados** para pedir o histórico comum ou estendido ao [Spotify](https://www.spotify.com/account/privacy/).
2. Solte o ZIP ou selecione um ou vários JSON e clique em **Importar arquivos**. Não é preciso conectar a conta. Um Web Worker processa até 100 arquivos, 2.000 entradas ZIP e 1 milhão de registros por lote. O limite é 128 MiB por JSON e 512 MiB por lote, tanto na entrada quanto nos JSON expandidos. Para volumes maiores, divida em lotes.
3. Abra **Histórico** ou **Dashboard → Histórico importado**. Escolha mês e ano e classifique por tempo ou reproduções. O histórico lista os líderes por tempo. O cartão pode ser personalizado, baixado e compartilhado.
4. Para acrescentar períodos, repita a importação. Para apagar os registros, use **Importar → Excluir histórico** e confirme. O IndexedDB pertence ao perfil, domínio e porta atuais. Guarde os originais.

Só entram músicas com título, artista, data válida e tempo positivo. As datas comuns são lidas em UTC e agrupadas no fuso local, assim como as estendidas. O total soma os milissegundos antes de exibir minutos inteiros. Músicas são agrupadas por artista e título. Repetições idênticas são descartadas. Quando falta precisão de segundos, o mesmo minuto, artista, faixa e duração podem identificar uma única reprodução.

As datas de cobertura indicam o primeiro e o último registro, sem garantia de mês completo. No cartão aparece o último dia do mês, limitado a hoje. A API mantém rankings independentes e não fornece minutos. Em **Últimas 4 semanas**, o período fica apenas no dashboard.

Com a conta conectada, fotos podem vir dos 50 artistas favoritos retornados pela API, por correspondência local de nome. Nenhum arquivo ou termo do histórico é enviado. Também é possível usar uma foto própria.

## Executar
Requer Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # checa os tipos e gera dist/
npm run preview
```

## Conectar ao Spotify
Exige Premium na conta dona do app.

1. Em https://developer.spotify.com/dashboard, crie um app e marque **Web API**.
2. Em **Redirect URIs** do mesmo app, salve as duas URLs abaixo sem barra final. Cada ambiente usa seu próprio valor de `VITE_SPOTIFY_REDIRECT_URI`.
   - Desenvolvimento em `.env.local` → `http://127.0.0.1:5173/callback`
   - Vercel em Production → `https://sound-capsule-eight.vercel.app/callback`
3. Para outras pessoas usarem, adicione-as em **User Management** (até 5).
4. Crie a configuração local (no Windows, copie o arquivo pelo Explorer):
   ```bash
   cp .env.example .env.local
   ```
5. Preencha `VITE_SPOTIFY_CLIENT_ID` com o Client ID. **Não use o Client Secret.**
6. Reinicie o `npm run dev` e abra http://127.0.0.1:5173 (não `localhost`).

### Logo do Spotify (atribuição obrigatória)
Baixe o logo completo em https://developer.spotify.com/images/guidelines/design/2024-spotify-full-logo.zip
e salve a versão **branca** como `public/spotify-logo.png` (ou `.svg`). Sem o arquivo, o app mostra só o texto,
o que não basta para publicar.

### Problemas comuns
| Mensagem | O que conferir |
| --- | --- |
| `redirect_uri: Not matching configuration` | Confira o app do Client ID, a URI exata salva no Spotify e o valor incorporado no build do ambiente |
| Acesso negado (403) | Premium do dono e conta em User Management |
| Autorização expirada | Conecte de novo (o refresh token tem validade, em geral 6 meses) |

## Personalizar e baixar
No dashboard ou na demonstração (`#/demo`): **Personalizar cápsula** (temas, cores, capa, fontes, elementos,
formato), **Baixar cápsula** (PNG 1080×1920, 1080×1350 ou 1080×1080) e **Compartilhar cápsula**.

- Cores e layout ficam salvos no navegador. Fotos pessoais ficam em memória. Use JPG, PNG ou WebP de até 20 MiB, 32 megapixels e 8192 px por lado.
- A arte do Spotify aparece inteira, sem corte. Para preencher o topo, use uma foto sua.
- Compartilhar usa a Web Share API (exige HTTPS ou 127.0.0.1); sem suporte, baixe a imagem.
- Em fundo claro, a atribuição usa o logo preto: salve-o como `public/spotify-logo-black.png`.
- Uma imagem não carrega links: ao publicar, inclua o link do conteúdo no Spotify.

## Organização do código

- `App.tsx` resolve as rotas. Dashboard, demonstração, importação e histórico usam React.lazy. O callback OAuth permanece no carregamento inicial. A prévia da página inicial só precisa do cartão. O editor e a biblioteca de PNG são carregados com as telas que os utilizam.
- `pages/Import`, `History` e `Monthly` cuidam da entrada de arquivos, lista de retrospectivas e mês selecionado. `hooks/useHistory` mantém o progresso entre telas. `components/history` reúne os estados de carregamento, erro e ausência de dados.
- No worker, `services/readFiles` lê JSON e ZIP, `history` normaliza e deduplica, `storage/historyDB` persiste os dias e `statistics` agrupa por mês local e seleciona os cinco primeiros por critério. A versão 1 do IndexedDB e suas chaves permanecem iguais.
- `services/spotify` separa PKCE e retorno do login, sessão e renovação, consultas e tratamento de falhas. Os adaptadores `utils/spotifyCapsule` e `utils/monthlyCapsule` produzem o mesmo tipo `Capsule` com dados de origens independentes.
- `CapsuleStudio` coordena preferências, prévia e edição. `CoverControls` e o controle `Range` cuidam de foto e ajustes. `useCardLayout` mede o texto e `useCardExport` coordena download e compartilhamento do mesmo cartão.

## Testes

Após `npm ci`, use Node 24 ou superior e Edge instalado para a sequência completa.

```bash
node tests/history.mjs
node tests/cards.mjs
npm run build
node tests/browser.mjs
node tests/oauth.mjs
npm audit
```

Para comparar os cálculos isoladamente, execute `node tests/performance.mjs`. O script mostra a mediana de sete execuções com 50 mil registros sintéticos. O resumo mede a seleção dos rankings após a agregação. A união combina dois lotes idênticos. Os tempos excluem leitura de arquivos, IndexedDB e interface.

Os testes de navegador usam playwright-core, dados fictícios e API simulada. O teste OAuth compila em memória e intercepta as duas origens. O teste de interface usa dist/ e aplica os cabeçalhos de vercel.json localmente. Veja [SECURITY.md](SECURITY.md) para o escopo e os riscos residuais.

## Publicar
Na Vercel, use `npm run build` e saída `dist`. Configure o Client ID público e a URI de produção acima. O Vite incorpora os valores durante a compilação. Alterações nas variáveis exigem novo build e publicação autorizada. Uma correção apenas no cadastro do Spotify dispensa recompilação se o build já usa a URI certa.

O login só é habilitado nas duas origens cadastradas em `src/services/spotify/redirect.ts`. Domínios de preview ainda podem usar o histórico local. A rota real `/callback` é reescrita para index.html. A sessão do Spotify fica no sessionStorage da aba. A primeira abertura desta versão remove os tokens persistidos pela versão antiga e pode exigir reconexão.

## Créditos
Fontes DM Sans, Inter, Montserrat e Manrope (SIL Open Font License; Manrope via Fontsource).
