import { useState } from 'react';

// Logo oficial (versão branca), baixado pelo desenvolvedor. Ver README.
// Em fundo claro, a regra de marca pede o logo preto.
const variants = {
  white: ['/spotify-logo.svg', '/spotify-logo.png'],
  black: ['/spotify-logo-black.svg', '/spotify-logo-black.png'],
};

interface Props {
  className?: string;
  logo?: keyof typeof variants;
}

export function SpotifyAttribution({ className = 'h-7 text-sm', logo = 'white' }: Props) {
  const [index, setIndex] = useState(0);
  const sources = variants[logo];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      Conteúdo fornecido pelo
      {index < sources.length ? (
        <img src={sources[index]} alt="Spotify" className="h-full w-auto" onError={() => setIndex(index + 1)} />
      ) : (
        <strong>Spotify</strong>
      )}
    </span>
  );
}
