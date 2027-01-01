import { chromium } from 'playwright-core'
import { build } from 'vite'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const config = JSON.parse(await readFile('vercel.json','utf8'))
const headers = Object.fromEntries(config.headers[0].headers.map(({key,value})=>[key,value]))
const browser = await chromium.launch({channel:process.env.BROWSER || 'msedge'})
try {
  for (const origin of ['http://127.0.0.1:5173','https://sound-capsule-eight.vercel.app']) {
    const callback = origin + '/callback'
    const bundle = await build({logLevel:'error',build:{write:false},define:{
      'import.meta.env.VITE_SPOTIFY_CLIENT_ID':JSON.stringify('test-only'),
      'import.meta.env.VITE_SPOTIFY_REDIRECT_URI':JSON.stringify(callback)
    }})
    const assets = new Map(bundle.output.map(item=>['/'+item.fileName,item]))
    const p = await browser.newPage()
    p.setDefaultTimeout(12000)
    let valid = false, challenge, calls = 0, refresh = 0, requests = 0
    // Intercepta toda a rede, inclusive nas URLs de produção.
    await p.route('**/*',async route=>{
      const req = route.request()
      const url = new URL(req.url())
      if (url.origin === origin) {
        const asset = assets.get(['/','/callback'].includes(url.pathname)?'/index.html':url.pathname)
        if (!asset) return route.fulfill({status:404})
        const type = {html:'text/html',js:'text/javascript',css:'text/css'}[asset.fileName.split('.').pop()]
        return route.fulfill({headers,contentType:type||'application/octet-stream',body:Buffer.from(asset.code ?? asset.source)})
      }
      if (url.origin === 'https://accounts.spotify.com' && url.pathname === '/authorize') {
        const params = url.searchParams
        assert.equal(params.get('client_id'),'test-only')
        assert.equal(params.get('redirect_uri'),callback)
        assert.equal(params.get('code_challenge_method'),'S256')
        challenge = params.get('code_challenge')
        const state = valid ? params.get('state') : 'wrong'
        return route.fulfill({contentType:'text/html',body:`<a href="${callback}?code=test&amp;state=${encodeURIComponent(state)}">Voltar</a>`})
      }
      if (url.origin === 'https://accounts.spotify.com' && url.pathname === '/api/token') {
        const params = new URLSearchParams(req.postData())
        assert.ok(!params.has('client_secret'))
        if (params.get('grant_type')==='authorization_code') {
          calls++
          assert.equal(params.get('redirect_uri'),callback)
          assert.ok(createHash('sha256').update(params.get('code_verifier')).digest('base64url')===challenge)
        } else {
          assert.equal(params.get('refresh_token'),'refresh')
          refresh++
        }
        return route.fulfill({json:{access_token:refresh?'new':'first',refresh_token:'refresh',expires_in:3600}})
      }
      if (url.origin === 'https://api.spotify.com') {
        requests++
        if(req.headers().authorization==='Bearer first') return route.fulfill({status:401,json:{}})
        if (url.searchParams.get('time_range')==='medium_term') return route.fulfill({status:403,json:{}})
        if (url.searchParams.get('time_range')==='long_term') return route.fulfill({status:429,headers:{'Retry-After':'60','Access-Control-Expose-Headers':'Retry-After'},json:{}})
        return route.fulfill({json:{display_name:'Teste',items:[]}})
      }
      return route.abort()
    })
    const start = async () => {
      await p.goto(origin+'/#/conectar')
      await p.getByRole('button',{name:'Conectar',exact:true}).click()
      await p.getByText('Voltar').click()
    }
    const clean = () => p.evaluate(()=>!location.search && !sessionStorage.getItem('sc.spotify.pkce') && !localStorage.getItem('sc.spotify.session'))
    await start()
    await p.getByRole('alert').waitFor()
    assert.ok(await clean())
    assert.equal(calls,0)
    await p.goto(callback+'?code=replayed&state=wrong')
    await p.getByRole('alert').waitFor()
    assert.ok(await clean())
    assert.equal(calls,0)
    valid = true
    await start()
    await p.getByText('Olá, Teste').waitFor()
    assert.ok(await clean())
    assert.equal(calls,1)
    assert.equal(refresh,1)
    await p.getByText('Últimos 6 meses').click()
    await p.getByText(/Acesso negado/).waitFor()
    await p.getByText('Cerca de 1 ano').click()
    await p.getByText(/Limite de requisições/).waitFor()
    await p.waitForTimeout(200)
    const before = requests
    await p.getByText('Tentar novamente').click()
    await p.getByText(/Limite de requisições/).waitFor()
    assert.equal(requests,before)
    await p.getByText('Desconectar').click()
    assert.ok(await p.evaluate(()=>!sessionStorage.getItem('sc.spotify.session')))
    await p.close()
    console.log('OK OAuth simulado',origin)
  }
} finally {
  await browser.close()
}
