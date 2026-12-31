export class SpotifyError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'SpotifyError';
    this.status = status;
  }
}

export const errorMessage = (e: unknown) =>
  e instanceof SpotifyError ? e.message : 'Algo deu errado. Tente novamente.';

/** fetch que transforma falha de rede em mensagem legível. */
export async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new SpotifyError('Sem conexão com o Spotify. Verifique a internet e tente novamente.');
  }
}
