import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { box, HistoryStatus } from '../components/history/HistoryState';
import { Button, ButtonLink } from '../components/ui/Button';
import { runHistory, useHistory } from '../hooks/useHistory';
import { monthLink } from '../utils/monthlyCapsule';

export function Import() {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const history = useHistory();
  const { months, progress } = history;
  const busy = progress !== undefined;
  function choose(list: FileList | null) {
    if (list?.length) setFiles(Array.from(list));
  }
  return (
    <section className="mx-auto max-w-2xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-bold">Importar histórico</h1>
      <p className="text-muted">
        Peça ao Spotify o histórico comum ou estendido. Importe o ZIP recebido ou selecione os arquivos JSON de
        reprodução. Tudo é processado neste navegador, sem login.
      </p>
      <ButtonLink variant="ghost" href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
        Solicitar meus dados
      </ButtonLink>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          choose(e.dataTransfer.files);
        }}
        className={
          box + ' space-y-4 border-2 border-dashed py-10 text-center ' + (over ? 'border-accent' : 'border-white/20')
        }
      >
        <Upload className="mx-auto size-9 text-accent" />
        <p>Arraste e solte arquivos JSON ou ZIP aqui</p>
        <input
          hidden
          multiple
          type="file"
          accept=".json,.zip"
          ref={input}
          onChange={(e) => {
            choose(e.target.files);
            e.target.value = '';
          }}
        />
        <Button onClick={() => input.current?.click()}>Selecionar arquivos</Button>
      </div>
      {!!files.length && (
        <>
          <ul className="max-h-40 overflow-auto text-muted">
            {files.map((f, i) => (
              <li className="break-all" key={i}>
                {f.name}
              </li>
            ))}
          </ul>
          <Button disabled={busy} onClick={() => runHistory(files)}>
            Importar arquivos
          </Button>
        </>
      )}
      <HistoryStatus {...history} />
      {!!months?.length && (
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#/historico">Ver retrospectivas ({months.length})</ButtonLink>
          <ButtonLink variant="secondary" href={monthLink(months[0])}>
            Abrir mês mais recente
          </ButtonLink>
          <Button
            disabled={busy}
            variant="ghost"
            onClick={() => {
              if (
                window.confirm('Excluir todo o histórico importado deste navegador? Esta ação não pode ser desfeita.')
              ) {
                setFiles([]);
                runHistory('clear');
              }
            }}
          >
            Excluir histórico
          </Button>
        </div>
      )}
      <p className="text-sm text-muted">
        Até 100 arquivos e 512 MiB por lote, 128 MiB por JSON e 1 milhão de registros. Novas importações complementam as
        anteriores. Duplicatas, podcasts e outros conteúdos ficam fora das estatísticas. Guarde os originais, pois
        limpar os dados do site apaga o histórico.
      </p>
    </section>
  );
}
