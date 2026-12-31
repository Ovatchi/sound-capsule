import { registerHooks } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import assert from 'node:assert/strict'

// Carrega os componentes sem servidor Vite. Fontes e layout visual ficam para o teste de navegador.
globalThis.document = {createElement:()=>({}),head:{append(){}}}
registerHooks({
  resolve(id,ctx,next) {
    if (id.endsWith('?url')) return {shortCircuit:true,url:'data:text/javascript,export default ""'}
    if (id.startsWith('.') && ctx.parentURL?.includes('/src/')) {
      for (const ext of ['.ts','.tsx']) if (existsSync(new URL(id+ext,ctx.parentURL))) return next(id+ext,ctx)
    }
    return next(id,ctx)
  },
  load(url,ctx,next) {
    if (!url.endsWith('.tsx')) return next(url,ctx)
    const source = ts.transpileModule(readFileSync(new URL(url),'utf8'),{
      compilerOptions:{jsx:ts.JsxEmit.ReactJSX, module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022}
    }).outputText
    return {shortCircuit:true,format:'module',source}
  }
})
const {CapsuleCard} = await import('../src/components/capsule/CapsuleCard.tsx')
const {CustomizePanel} = await import('../src/components/capsule/CustomizePanel.tsx')
const {defaultSettings} = await import('../src/data/themes.ts')
const {toCapsule} = await import('../src/utils/spotifyCapsule.ts')
const {timeRanges} = await import('../src/types/spotify.ts')
const data = {artists:[{name:'Lua'}],tracks:[{name:'Dia'}]}
const render = (component,capsule,settings=defaultSettings) =>
  renderToStaticMarkup(createElement(component,{capsule,settings,artists:[]}))
for (const {id,label} of timeRanges) {
  const capsule = toCapsule(data,id,label)
  const html = render(CapsuleCard,capsule)
  const panel = render(CustomizePanel,capsule)
  assert.equal(html.includes(label),id!=='short_term')
  assert.equal(panel.includes('Indicação do período'),id!=='short_term')
  assert.ok(panel.includes('indisponível'))
  if (id==='short_term') {
    const settings = {...defaultSettings,show:{...defaultSettings.show,period:false}}
    assert.match(render(CapsuleCard,capsule,settings),/Minha Cápsula sonora de /)
  }
}
const monthly = {source:'history',title:'Minha Cápsula sonora de novembro',dateLabel:'novembro 30, 2025',minutes:14597,artists:['Lua'],tracks:['Dia']}
for (const format of ['stories','feed','square']) {
  const settings = {...defaultSettings,format}
  assert.match(render(CapsuleCard,monthly,settings),/14.597 minutos/)
  assert.doesNotMatch(render(CustomizePanel,monthly,settings),/indisponível/)
  assert.doesNotMatch(render(CapsuleCard,monthly,{...settings,show:{...settings.show,minutes:false}}),/Tempo ouvindo/)
}
console.log('OK: legendas, título, controles e minutos nos três formatos')
