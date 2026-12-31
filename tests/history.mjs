import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import { zipSync } from 'fflate'
import { addDay, merge, minutes, normalize } from '../src/services/history.ts'
import { formatNumber } from '../src/utils/format.ts'

process.env.TZ = 'America/Sao_Paulo'
registerHooks({resolve(id,ctx,next) {
  return next(id === './history' ? './history.ts' : id,ctx)
}})
const {readFiles} = await import('../src/services/readFiles.ts')
const a = {artistName:'Lua',trackName:'Dia',endTime:'2025-12-01 01:00',msPlayed:180000}
const b = {master_metadata_album_artist_name:'Sol', master_metadata_track_name:'Noite', ts:'2025-11-10T12:31:23Z',ms_played:60000}
const json = rows => new File([JSON.stringify(rows)],'StreamingHistory_music_0.json')
const read = async files => readFiles(files,()=>{})
const one = await read([json([a])])
assert.equal(one.days.size,1)
const multi = await read([json([a,null,{episodeName:'Podcast'},{audiobook_uri:'book'}]),json([b,{...b,ts:'2025-11-10T12:31:25Z'}])])
assert.equal(multi.counts.podcasts,1)
assert.equal(multi.counts.others,1)
assert.equal(multi.counts.invalid,1)
const zip = new File([zipSync({
  'folder/Streaming_History_Audio_2025-2026_0.json':Buffer.from(JSON.stringify([b,{...a,endTime:'2025-12-10 10:00'}])),
  'bad.json':Buffer.from('{'),
  'ignore.pdf':Buffer.from('abc')
})],'spotify.zip')
const zipped = await read([zip])
assert.equal(zipped.counts.ignored,1)
const store = new Map()
for (const data of [one,multi,zipped,zipped]) {
  for (const [day,plays] of data.days) store.set(day,merge(store.get(day) ?? [],plays))
}
const months = new Map()
for (const day of store.values()) addDay(months,day)
assert.equal(months.size,2)
const nov = months.get(2025*12+10).summary()
assert.equal(nov.count,3)
assert.equal(nov.artists,2)
assert.equal(nov.tracks,2)
assert.equal(nov.msRanks.artists[0].name,'Lua')
assert.equal(nov.countRanks.tracks[0].name,'Noite')
assert.equal(minutes(nov.ms),5)
assert.equal(formatNumber(minutes(14597*60000)),'14.597')
assert.equal(normalize({...a,endTime:'2025-02-30 01:00'}),'invalid')
assert.equal(normalize({...b,ms_played:-1}),'invalid')
const precise = normalize({...b,ts:'2025-12-01T01:00:33Z',master_metadata_album_artist_name:'Lua',master_metadata_track_name:'Dia',ms_played:a.msPlayed})
assert.deepEqual(merge([normalize(a)],[precise]),[precise])
assert.deepEqual(merge([precise],[normalize(a)]),[precise])
const unsafe = new File([zipSync({'../folder/plays.json':Buffer.from(JSON.stringify([a]))})],'unsafe.zip')
assert.equal((await read([unsafe])).days.size,0)
await assert.rejects(read(Array(101).fill(json([a]))),/Limite/)
await assert.rejects(read([{name:'large.json',size:129*1024**2}]),/Limite/)
const batch = await read([json(Array(10000).fill(a))])
assert.equal([...batch.days.values()][0].length,10000)
assert.ok(!Object.hasOwn(normalize({...b,username:'omit',ip_addr:'omit'}),'ip_addr'))
console.log('OK: formatos, limites, caminhos ZIP, filtros, duplicatas, meses locais, rankings e minutos')
