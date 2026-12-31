import { AudioLines } from 'lucide-react';

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-bold">
      <span className="grid size-8 place-items-center rounded-full bg-accent text-base">
        <AudioLines className="size-5" aria-hidden />
      </span>
      Sound Capsule
    </span>
  );
}
