import { ImportLimit, readFiles } from './readFiles'
import { addDay, merge, Month, type Play, type Result } from './history'
import { formatNumber } from '../utils/format'

const send = (result: Result) => self.postMessage(result)
const store = 'days'
function openDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('sound-capsule', 1)
    req.onupgradeneeded = () => req.result.createObjectStore(store)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function transaction(db: IDBDatabase, mode: IDBTransactionMode, run: (table: IDBObjectStore) => void) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, mode)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    run(tx.objectStore(store))
  })
}

async function summaries(db: IDBDatabase) {
  const months = new Map<number, Month>()
  await transaction(db, 'readonly', table => {
    const req = table.openCursor()
    req.onsuccess = () => {
      const cursor = req.result
      if (!cursor) return
      addDay(months, cursor.value)
      cursor.continue()
    }
  })
  return [...months.values()].map(m => m.summary()).sort((a,b) => b.first-a.first)
}

async function importFiles(db: IDBDatabase, files: File[]) {
  const {days,counts} = await readFiles(files,send)
  send({progress: 80})
  if (days.size) await transaction(db,'readwrite', table => {
    for (const [key, plays] of days) {
      const req = table.get(key)
      req.onsuccess = () => {
        const old: Play[] = req.result ?? []
        const next = merge(old, plays)
        counts.added += next.length-old.length
        counts.duplicates += old.length+plays.length-next.length
        table.put(next,key)
      }
    }
  })
  const {added, duplicates, podcasts, others, invalid, ignored} = counts
  const detail = [added,duplicates,podcasts,others,invalid,ignored].map(formatNumber)
  const message = `Adicionadas: ${detail[0]} · Duplicadas: ${detail[1]} · Podcasts: ${detail[2]} · Outros conteúdos: ${detail[3]} · Inválidos: ${detail[4]} · Arquivos ignorados: ${detail[5]}.`
  return days.size ? {message: 'Importação concluída. '+message} : {error:'Nenhuma música válida encontrada. '+message}
}

self.onmessage = async ({data}: MessageEvent<File[] | 'load' | 'clear'>) => {
  let db: IDBDatabase | undefined
  try {
    db = await openDB()
    let result: Result = {}
    if (data === 'clear') {
      await transaction(db,'readwrite', table => table.clear())
      result.message = 'Histórico excluído.'
    } else if (Array.isArray(data)) result = await importFiles(db,data)
    send({progress: 95})
    send({...result, months: await summaries(db)})
  } catch (error) {
    send({error: error instanceof ImportLimit ? error.message : 'Falha ao acessar o histórico. Verifique as permissões e o espaço disponível no navegador.'})
  } finally { db?.close() }
}
