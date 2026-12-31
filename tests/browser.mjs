import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { zipSync } from 'fflate'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch({channel:process.env.BROWSER || 'msedge'})
const server = await preview({configFile:false, preview:{host:'127.0.0.1',port:0}})
const p = await browser.newPage({timezoneId:'America/Sao_Paulo'})
p.setDefaultTimeout(8000)
const click = name => p.getByText(name,{exact:true}).first().click()
const wait = text => p.getByText(text).first().waitFor()
const json = (rows,name='StreamingHistory0.json') => ({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rows))})
const normal = {artistName:'Lua',trackName:'Dia',msPlayed:180000,endTime:'2025-12-01 01:00'}
const extended = {master_metadata_track_name:'Noite',master_metadata_album_artist_name:'Sol',ts:'2025-11-20T12:30:20Z',ms_played:60000}
async function upload(files, text) {
  await p.locator('input[type=file]').setInputFiles(files)
  await click('Importar arquivos')
  await wait(text)
}
async function png(height) {
  const promise = p.waitForEvent('download')
  await click('Baixar cápsula')
  const buffer = await readFile(await (await promise).path())
  assert.equal(buffer.toString('ascii',1,4),'PNG')
  assert.equal(buffer.readUInt32BE(16),1080)
  assert.equal(buffer.readUInt32BE(20),height)
  console.log('PNG',height)
}
try {
  await p.goto(server.resolvedUrls.local[0]+'#/importar')
  await upload(json([normal,null,{episodeName:'X'}]),'Podcasts: 1')
  await upload([json([normal,{...normal,endTime:'2025-12-10 14:00'}]),json([extended,{...extended,ts:'2025-11-21T12:30:20Z'}],'extended.json')],'Adicionadas: 3')
  await upload({name:'spotify.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync({
    'folder/plays.json':json([normal,extended,{...normal,endTime:'2025-10-10 10:00'}]).buffer,
    'bad.json':Buffer.from('{')
  }))},'Duplicadas: 2')
  await p.reload()
  await click('Ver retrospectivas (3)')
  await p.locator('article a').nth(1).click()
  await wait('novembro 30, 2025')
  await wait('5 minutos')
  const first = () => p.locator('article li').first().innerText()
  assert.match(await first(),/Lua/)
  await p.locator('select').last().selectOption('count')
  assert.match(await first(),/Sol/)
  await p.locator('select').first().selectOption('2025-10')
  await wait('outubro 31, 2025')
  await click('Personalizar cápsula')
  await click('Elementos')
  await click('Tempo ouvido')
  assert.equal(await p.locator('article').getByText('Tempo ouvindo').count(),0)
  await click('Tempo ouvido')
  await png(1920)
  await click('Feed 4:5')
  await png(1350)
  await click('Quadrado 1:1')
  await png(1080)
  await p.evaluate(() => Object.defineProperty(navigator,'canShare',{value:()=>false}))
  await click('Compartilhar cápsula')
  await wait('Este navegador não compartilha')
  await click('Importar')
  p.once('dialog',d=>d.accept())
  await click('Excluir histórico')
  await wait('Histórico excluído.')
  await p.reload()
  await click('Histórico')
  await wait('Importe suas reproduções')
  assert.equal(await p.locator('article').count(),0)
  await p.route('https://api.spotify.com/**',r=>r.fulfill({json:{display_name:'Demo',items:r.request().url().includes('recently-played') ? [] : [{name:'Lua',id:'1',external_urls:{spotify:'https://open.spotify.com'}}]}}))
  await p.evaluate(()=>localStorage.setItem('sc.spotify.session',JSON.stringify({accessToken:'mock',refreshToken:'mock',expiresAt:Date.now()+3600000})))
  await click('Dashboard')
  await wait('Olá, Demo')
  await click('Personalizar cápsula')
  assert.doesNotMatch(await p.locator('article').innerText(),/4 semanas/)
  assert.equal(await p.getByText('Indicação do período').count(),0)
  await png(1080)
  for(const period of ['Últimos 6 meses','Cerca de 1 ano']) {
    await p.getByText(period,{exact:true}).first().click({force:true})
    await p.locator('article').getByText(period).waitFor()
  }
  console.log('OK')
} catch(e) {
  console.log((await p.locator('body').innerText()).slice(-1000))
  throw e
} finally {
  await browser.close()
  await server.close()
}
