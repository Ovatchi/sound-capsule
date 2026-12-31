import { FileUp, Link2, Play } from 'lucide-react';
import { CapsulePreview } from '../components/capsule/CapsulePreview';
import { ButtonLink } from '../components/ui/Button';
import { demoCapsule } from '../data/demoCapsule';

const steps = [
  { title: 'Traga seus dados', text: 'Importe os arquivos JSON do seu histórico do Spotify ou conecte sua conta.' },
  { title: 'Veja o seu mês', text: 'Artistas, músicas e tempo ouvido, calculados no seu próprio navegador.' },
  { title: 'Gere o cartão', text: 'Personalize a cápsula e salve como imagem para compartilhar.' },
];

export function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid items-center gap-12 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
        <div className="animate-rise">
          <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-6xl">
            Sua história musical, <span className="text-accent">mês a mês.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Transforme seu histórico de reprodução em retrospectivas mensais. Seus arquivos não saem do seu dispositivo.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href="#/importar"><FileUp className="size-5" aria-hidden />Importar histórico</ButtonLink>
            <ButtonLink href="#/conectar" variant="secondary"><Link2 className="size-5" aria-hidden />Conectar com Spotify</ButtonLink>
            <ButtonLink href="#/demo" variant="ghost"><Play className="size-5" aria-hidden />Experimentar demonstração</ButtonLink>
          </div>
        </div>
        <div className="flex justify-center">
          <CapsulePreview capsule={demoCapsule} />
        </div>
      </section>

      <section aria-labelledby="como" className="pb-20">
        <h2 id="como" className="text-2xl font-bold">Como funciona</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-surface p-6">
              <span className="text-3xl font-bold text-accent">{i + 1}</span>
              <h3 className="mt-3 font-bold">{step.title}</h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
