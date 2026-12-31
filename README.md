# Sound Capsule

Retrospectivas musicais mensais geradas a partir do seu histórico de reprodução.
Projeto independente, sem afiliação ou endosso do Spotify.

**Status:** Etapa 1 e integração com o Spotify (Etapa 6) concluídas. Ver `PROJECT_CONTEXT.md`.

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
2. Em **Redirect URIs**, adicione exatamente `http://127.0.0.1:5173/callback` e salve.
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
| `INVALID_CLIENT` / redirect | URI idêntica no Dashboard e no `.env.local` |
| Acesso negado (403) | Premium do dono e conta em User Management |
| Autorização expirada | Conecte de novo (o refresh token tem validade, em geral 6 meses) |

## Personalizar e baixar
No dashboard ou na demonstração (`#/demo`): **Personalizar cápsula** (temas, cores, capa, fontes, elementos,
formato), **Baixar cápsula** (PNG 1080×1920, 1080×1350 ou 1080×1080) e **Compartilhar cápsula**.

- Cores e layout ficam salvos no navegador; fotos enviadas não são gravadas nem saem do dispositivo.
- A arte do Spotify aparece inteira, sem corte. Para preencher o topo, use uma foto sua.
- Compartilhar usa a Web Share API (exige HTTPS ou 127.0.0.1); sem suporte, baixe a imagem.
- Em fundo claro, a atribuição usa o logo preto: salve-o como `public/spotify-logo-black.png`.
- Uma imagem não carrega links: ao publicar, inclua o link do conteúdo no Spotify.

## Publicar
Importe o repositório na Vercel ou no Cloudflare Pages:
comando de build `npm run build`, diretório de saída `dist`.
Defina as duas variáveis `VITE_*` no painel, use `https://SEU-DOMINIO/callback` e cadastre essa URI no Dashboard.
`vercel.json` já trata a rota `/callback`; o Cloudflare Pages faz isso sozinho.

## Créditos
Fontes DM Sans, Inter, Montserrat e Manrope (SIL Open Font License; Manrope via Fontsource).
