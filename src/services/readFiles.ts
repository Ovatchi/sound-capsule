import { unzipSync } from 'fflate'
import { normalize, type Play } from './history'

export async function readFiles(files: File[], send: (data: {progress:number}) => void) {
  const counts = { invalid: 0, podcasts: 0, others: 0, added: 0, duplicates: 0, ignored: 0 }
  const days = new Map<number, Play[]>()
  function parse(text: string) {
    let rows: unknown
    try { rows = JSON.parse(text.replace(/^\uFEFF/,'')) }
    catch { counts.ignored++; return }
    if (!Array.isArray(rows)) { counts.ignored++; return }
    let recognized = false
    for (const row of rows) {
      const p = normalize(row)
      if (typeof p === 'string') { counts[p]++; continue }
      recognized = true
      const day = Math.floor(p.time / 86400000)
      const list = days.get(day) ?? []
      list.push(p)
      days.set(day,list)
    }
    if (!recognized) counts.ignored++
  }
  for (const [i,file] of files.entries()) {
    send({progress: Math.round(80*i/files.length)})
    try {
      if (/\.zip$/i.test(file.name)) {
        let size = 0
        const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {filter: entry => {
          if (!/\.json$/i.test(entry.name)) return false
          if (entry.originalSize > 128*1024**2 || size + entry.originalSize > 512*1024**2) {
            counts.ignored++
            return false
          }
          size += entry.originalSize
          return true
        }})
        const keys = Object.keys(entries)
        for (const [index,key] of keys.entries()) {
          send({progress: Math.round(80*(i+0.5+0.5*index/keys.length)/files.length)})
          parse(new TextDecoder().decode(entries[key]))
          delete entries[key]
        }
      } else if (/\.json$/i.test(file.name)) parse(await file.text())
      else counts.ignored++
    } catch { counts.ignored++ }
  }
  return {days,counts}
}
