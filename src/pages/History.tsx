import { AudioLines, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CapsuleStudio, useStudioState } from '../components/capsule/CapsuleStudio'
import { Button, ButtonLink } from '../components/ui/Button'
import { runHistory, useHistory } from '../hooks/useHistory'
import { useSpotifyConnection } from '../hooks/useSpotify'
import { minutes, type Order, type Summary } from '../services/history'
import { coverArtists } from '../services/spotify/api'
import type { SpotifyItem } from '../types/spotify'
import { formatDate, formatNumber, monthName } from '../utils/format'

const page = 'mx-auto max-w-6xl space-y-6 px-5 py-10'
const box = 'rounded-2xl bg-surface p-5'
const select = 'mt-2 block w-full rounded-xl bg-card px-4 py-3 text-ink'
const monthKey = (m: Summary) => {
  const date = new Date(m.first)
  return date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0')
}
const label = (m: Summary) => new Date(m.first).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})
const link = (m: Summary) => '#/dashboard?mes=' + monthKey(m)
const duration = (ms: number) => ms < 60000 ? '< 1 min' : formatNumber(minutes(ms))+' min'
const coverage = (m: Summary) => [m.first,m.last].map(t => new Date(t).toLocaleDateString('pt-BR')).join(' a ')

function Status() {
  const {progress,error,message} = useHistory()
  if (progress !== undefined) return <div role="status">
    Processando histórico… {progress}%
    <progress className="block w-full accent-accent" value={progress} max={100}/>
  </div>
  return error ? <p role="alert" className="text-red-300">{error}</p> :
    message ? <p role="status" className="text-accent">{message}</p> : null
}

export function Import() {
  const input = useRef<HTMLInputElement>(null)
  const [files,setFiles] = useState<File[]>([])
  const [over,setOver] = useState(false)
  const {months,progress} = useHistory()
  const busy = progress !== undefined
  function choose(list: FileList | null) {
    if (list?.length) setFiles(Array.from(list))
  }
  return <section className="mx-auto max-w-2xl space-y-6 px-5 py-10">
    <h1 className="text-3xl font-bold">Importar histórico</h1>
    <p className="text-muted">Peça ao Spotify o histórico comum ou estendido. Importe o ZIP recebido ou selecione os arquivos JSON de reprodução. Tudo é processado neste navegador, sem login.</p>
    <ButtonLink variant="ghost" href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">Solicitar meus dados</ButtonLink>
    <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files) }}
      className={box+' space-y-4 border-2 border-dashed py-10 text-center '+(over?'border-accent':'border-white/20')}>
      <Upload className="mx-auto size-9 text-accent"/>
      <p>Arraste e solte arquivos JSON ou ZIP aqui</p>
      <input hidden multiple type="file" accept=".json,.zip" ref={input} onChange={e => { choose(e.target.files); e.target.value='' }}/>
      <Button onClick={() => input.current?.click()}>Selecionar arquivos</Button>
    </div>
    {!!files.length && <>
      <ul className="max-h-40 overflow-auto text-muted">{files.map((f,i) => <li className="break-all" key={i}>{f.name}</li>)}</ul>
      <Button disabled={busy} onClick={() => runHistory(files)}>Importar arquivos</Button>
    </>}
    <Status/>
    {!!months?.length && <div className="flex flex-wrap gap-3">
      <ButtonLink href="#/historico">Ver retrospectivas ({months.length})</ButtonLink>
      <ButtonLink variant="secondary" href={link(months[0])}>Abrir mês mais recente</ButtonLink>
      <Button disabled={busy} variant="ghost" onClick={() => {
        if (window.confirm('Excluir todo o histórico importado deste navegador? Esta ação não pode ser desfeita.')) {
          setFiles([])
          runHistory('clear')
        }
      }}>Excluir histórico</Button>
    </div>}
    <p className="text-sm text-muted">Até 100 arquivos e 512 MiB por lote, 128 MiB por JSON e 1 milhão de registros. Novas importações complementam as anteriores. Duplicatas, podcasts e outros conteúdos ficam fora das estatísticas. Guarde os originais, pois limpar os dados do site apaga o histórico.</p>
  </section>
}

function Empty() {
  const {progress} = useHistory()
  if (progress !== undefined) return <Status/>
  return <>
    <Status/>
    <p className="text-muted">Importe suas reproduções para criar retrospectivas mensais sem precisar conectar sua conta.</p>
    <div className="flex flex-wrap gap-3"><ButtonLink href="#/importar">Importar histórico</ButtonLink>
    <ButtonLink variant="secondary" href="#/conectar">Conectar com Spotify</ButtonLink></div>
  </>
}

export function History() {
  const {months} = useHistory()
  return <section className={page}>
    <h1 className="text-3xl font-bold">Histórico de cápsulas</h1>
    {!months?.length ? <Empty/> : <>
      <p className="text-muted">Favoritos por tempo ouvido. Os meses podem estar incompletos. As datas indicam a primeira e a última reprodução importadas.</p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {months.map(m => <article key={m.first} className={box+' flex min-w-0 flex-col gap-3 break-words'}>
          <div className="flex items-center gap-3">
            <div aria-hidden className="w-14 shrink-0 overflow-hidden rounded-lg bg-card pb-2 text-accent">
              <AudioLines className="mb-2 h-8 w-full border-b-2 bg-base p-1"/>
              {m.msRanks.artists.map((a,i) => <div key={i} className="mx-2 mt-1 h-1 rounded bg-current"
                style={{width: Math.max(3,40*a.ms/m.msRanks.artists[0].ms)}}/>)}
            </div>
            <div><h2 className="text-xl font-bold first-letter:uppercase">{label(m)}</h2>
            <p className="text-sm text-muted">{coverage(m)}</p></div>
          </div>
          <p>Artista · {m.msRanks.artists[0].name}</p>
          <p>Música · {m.msRanks.tracks[0].name}</p>
          <strong className="mb-2 text-2xl text-accent">{duration(m.ms)}</strong>
          <ButtonLink className="mt-auto" variant="secondary" href={link(m)}>Visualizar e personalizar</ButtonLink>
        </article>)}
      </div>
    </>}
  </section>
}

function useCovers() {
  const connected = useSpotifyConnection()
  const [artists,setArtists] = useState<SpotifyItem[]>([])
  useEffect(() => {
    let active = true
    if (connected) coverArtists().then(items => { if (active) setArtists(items) }).catch(() => {})
    else setArtists([])
    return () => { active = false }
  },[connected])
  return artists
}

export function Monthly({selected}: {selected:string|null}) {
  const {months} = useHistory()
  const [order,setOrder] = useState<Order>('ms')
  const studio = useStudioState()
  const covers = useCovers()
  const m = selected ? months?.find(item => monthKey(item) === selected) : months?.[0]
  if (!m || !months) return <section className={page}><h1 className="text-3xl font-bold">Retrospectivas mensais</h1>
    {months?.length ? <ButtonLink href="#/historico">Mês indisponível. Ver outros meses</ButtonLink> : <Empty/>}</section>
  const ranks = order === 'ms' ? m.msRanks : m.countRanks
  const first = new Date(m.first)
  const end = new Date(Math.min(Date.now(),new Date(first.getFullYear(),first.getMonth()+1,0).getTime()))
  const artists = ranks.artists.map(a => a.name)
  const images = artists.flatMap(name => covers.filter(a => a.name === name && a.imageUrl))
  return <section className={page}>
    <h1 className="text-3xl font-bold first-letter:uppercase">{label(m)}</h1>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Mês e ano<select className={select} value={monthKey(m)} onChange={e => { location.hash = '#/dashboard?mes='+e.target.value }}>
        {months.map(item => <option key={item.first} value={monthKey(item)}>{label(item)}</option>)}
      </select></label>
      <label>Classificar por<select className={select} value={order} onChange={e => setOrder(e.target.value as Order)}>
        <option value="ms">Tempo total ouvido</option><option value="count">Quantidade de reproduções registradas</option>
      </select></label>
    </div>
    <p className="text-muted">Registros de {coverage(m)} no fuso local. O histórico pode ser parcial. A data no cartão marca o fim do mês ou o dia de hoje.</p>
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px] lg:has-[[data-studio-open]]:grid-cols-1">
      <div className="space-y-5">
        <dl className="grid grid-cols-2 gap-3">
          {Object.entries({'Tempo ouvido':duration(m.ms),'Reproduções':formatNumber(m.count),'Artistas diferentes':formatNumber(m.artists),'Músicas diferentes':formatNumber(m.tracks)}).map(([key,value]) =>
            <div className={box} key={key}><dt className="text-muted">{key}</dt><dd className="text-2xl font-bold text-accent">{value}</dd></div>)}
        </dl>
        <div className="grid gap-4 sm:grid-cols-2">
          {([['Artistas',ranks.artists],['Músicas',ranks.tracks]] as const).map(([title,items]) => <div key={title} className={box}>
            <h2 className="text-xl font-bold">{title}</h2>
            <ol>{items.map((item,i) => <li key={i} className="mt-4 break-words">
              {i+1}. {item.name}
              <p className="text-sm text-muted">{item.artist && item.artist+' · '}{duration(item.ms)} · {formatNumber(item.count)}×</p>
            </li>)}</ol>
          </div>)}
        </div>
        <a className="underline" href="#/historico">Ver todas as retrospectivas</a>
      </div>
      <CapsuleStudio key={monthKey(m)} state={studio} artists={images} capsule={{
        source:'history', title:'Minha Cápsula sonora de '+monthName(first), dateLabel:formatDate(end),
        artists, tracks:ranks.tracks.map(t => t.name), minutes:minutes(m.ms),
        fileName:'sound-capsule-'+monthKey(m), shareUrl:ranks.tracks[0].url
      }}/>
    </div>
  </section>
}
