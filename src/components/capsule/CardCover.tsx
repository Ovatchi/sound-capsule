import { AudioLines } from 'lucide-react';
import { useEdgeColor } from '../../hooks/useEdgeColor';
import type { Framing } from '../../types/capsule';

interface Props {
  height: number;
  url?: string;
  framing?: Framing;
}

export function CardCover({ height, url, framing }: Props) {
  const edgeColor = useEdgeColor(framing ? undefined : url);

  if (!url) {
    return (
      <div
        aria-hidden
        className="grid shrink-0 place-items-center bg-[radial-gradient(circle_at_30%_20%,#3b6b4c,transparent_60%),radial-gradient(circle_at_85%_80%,#8a4b35,transparent_55%),linear-gradient(#27302a,#171a18)]"
        style={{ height }}
      >
        <AudioLines className="text-white/25" size={height * 0.43} strokeWidth={1.25} />
      </div>
    );
  }

  // Foto do usuário: preenche a área e pode ser enquadrada.
  if (framing) {
    const position = `${framing.x}% ${framing.y}%`;
    return (
      <div className="shrink-0 overflow-hidden" style={{ height }}>
        <img
          src={url}
          alt=""
          className="size-full object-cover"
          style={{ objectPosition: position, transformOrigin: position, transform: `scale(${framing.zoom})` }}
        />
      </div>
    );
  }

  // Arte do Spotify: a política não permite recortar nem sobrepor. Vai inteira,
  // na altura total, sobre a cor das próprias bordas.
  return (
    <div className="flex shrink-0 justify-center bg-base" style={{ height, backgroundColor: edgeColor }}>
      <img src={url} alt="" className="h-full max-w-full rounded-[12px] object-contain" />
    </div>
  );
}
