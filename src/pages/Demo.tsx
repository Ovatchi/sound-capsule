import { CapsuleStudio, useStudioState } from '../components/capsule/CapsuleStudio';
import { demoCapsule } from '../data/demoCapsule';

export function Demo() {
  const studio = useStudioState();

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-bold">Demonstração</h1>
      <p className="mt-2 mb-8 text-muted">Artistas, músicas e números fictícios. Personalize e baixe à vontade.</p>
      <CapsuleStudio capsule={demoCapsule} state={studio} />
    </div>
  );
}
