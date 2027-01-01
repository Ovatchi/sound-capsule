# Sound Capsule

O Sound Capsule transforma seu histórico de reprodução em cartões com os artistas e as músicas que você mais ouviu. Você pode importar os arquivos do Spotify para explorar meses específicos ou conectar sua conta para consultar os rankings da plataforma.

[Abrir o Sound Capsule](https://sound-capsule-eight.vercel.app/) · [Ver demonstração com dados fictícios](https://sound-capsule-eight.vercel.app/#/demo)

## Principais funcionalidades

- Retrospectivas mensais com tempo ouvido, número de reproduções e contagem de artistas e músicas diferentes.
- Rankings dos cinco artistas e das cinco músicas mais ouvidos por tempo ou por número de reproduções.
- Consulta aos favoritos e às reproduções recentes pela Spotify Web API.
- Personalização de temas, cores, fontes, capa e informações visíveis no cartão.
- Exportação em PNG nos formatos 9:16, 4:5 e 1:1, com compartilhamento nativo em navegadores compatíveis.

## Tecnologias

React, TypeScript, Vite e Tailwind CSS compõem a interface. A aplicação usa IndexedDB para o histórico, Web Workers e fflate para a importação, e html-to-image para gerar os cartões.

A [documentação de arquitetura](ARCHITECTURE.md) descreve os módulos e o fluxo de dados. As mudanças do projeto estão no [histórico de alterações](CHANGELOG.md).

## Instalação e execução local

Use Node.js 20.19 ou superior na série 20, ou Node.js 22.12 ou superior, com npm. Na raiz do projeto, execute:

```bash
npm ci
npm run dev
```

Abra [http://127.0.0.1:5173](http://127.0.0.1:5173). A importação e a demonstração funcionam sem configurar a API.

Para gerar a versão de produção em `dist/`, execute `npm run build`. Use `npm run preview` para servi-la localmente após encerrar o servidor de desenvolvimento.

## Integração com o Spotify

1. No [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), crie ou selecione um aplicativo com acesso à Web API.
2. Em **Redirect URIs**, salve o endereço do ambiente que vai usar, sem barra após `callback`.
   - Local — `http://127.0.0.1:5173/callback`
   - Produção — `https://sound-capsule-eight.vercel.app/callback`
3. Para desenvolvimento, copie `.env.example` para `.env.local` se o arquivo local ainda não existir. Preencha `VITE_SPOTIFY_CLIENT_ID` com o Client ID e defina `VITE_SPOTIFY_REDIRECT_URI` com o endereço local.
4. Reinicie o servidor e abra o site pelo IP indicado. Para produção, configure as mesmas variáveis na Vercel com o endereço de produção antes do build.

**Nunca coloque o Client Secret no frontend.** Os valores de `VITE_*` são incorporados ao JavaScript. O login aceita apenas as duas origens acima. Se o Spotify recusar o retorno, confira se a URI do build coincide com a cadastrada no aplicativo do mesmo Client ID. Em modo de desenvolvimento, confira também se a conta está autorizada no painel.

Os rankings da API usam janelas de quatro semanas, seis meses ou cerca de um ano. Mesmo quando o título do cartão mostra o mês atual, as últimas quatro semanas continuam sendo uma janela móvel. Para obter minutos ouvidos por mês de calendário, importe o histórico.

## Importação do histórico musical

1. Solicite o histórico comum ou estendido nas [configurações de privacidade do Spotify](https://www.spotify.com/account/privacy/).
2. Em **Importar**, arraste o ZIP recebido ou selecione um ou mais arquivos JSON. Clique em **Importar arquivos**.
3. Abra **Histórico** para rever as cápsulas ou escolha **Dashboard → Histórico importado** para selecionar o mês e o critério de classificação.

Novas importações complementam o histórico existente. Apenas músicas válidas entram nos cálculos. As datas indicam a primeira e a última reprodução disponíveis no fuso local. Um mês pode estar incompleto.

Para arquivos grandes, consulte os [limites de importação](SECURITY.md#segurança-na-importação-de-arquivos).

## Privacidade

O navegador processa e guarda o histórico importado localmente. Os dados ficam disponíveis no perfil e endereço em que foram importados. Para removê-los, acesse **Importar → Excluir histórico** e confirme. Desconectar a conta do Spotify é uma operação separada.

Guarde os arquivos originais. Limpar os dados do site pode apagar as retrospectivas. Consulte a [política de segurança](SECURITY.md) para saber quais informações a integração acessa e como relatar vulnerabilidades.

## Testes

Para executar a suíte completa, use Node.js 24 ou superior e Microsoft Edge instalado. Os testes de navegador usam dados fictícios e respostas simuladas do Spotify.

```bash
node tests/history.mjs
node tests/cards.mjs
npm run build
node tests/browser.mjs
node tests/oauth.mjs
```

## Créditos

A interface usa ícones Lucide e as fontes DM Sans, Inter, Montserrat e Manrope, esta última distribuída via Fontsource. Os dados de reprodução vêm dos arquivos fornecidos pelo usuário ou da Spotify Web API.

Projeto independente, sem afiliação, patrocínio ou endosso do Spotify.
