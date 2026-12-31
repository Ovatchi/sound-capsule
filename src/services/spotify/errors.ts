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

let retryAt = 0;
function checkLimit() {
  const seconds = Math.ceil((retryAt - Date.now()) / 1000);
  if (seconds > 0) throw new SpotifyError(`Limite de requisições atingido. Tente novamente em ${seconds}s.`, 429);
}
export async function request(url: string, init?: RequestInit): Promise<Response> {
  checkLimit();
  let response: Response;
  try {
    response = await fetch(url, { ...init, redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  } catch {
    throw new SpotifyError('Sem conexão com o Spotify. Verifique a internet e tente novamente.');
  }
  if (response.status === 429) {
    const value = response.headers.get('Retry-After') ?? '';
    const time = /^\d+$/.test(value) ? Date.now() + Number(value) * 1000 : Date.parse(value);
    retryAt = Math.max(retryAt, Date.now() + 1000, Number.isFinite(time) ? time : Date.now() + 30_000);
    checkLimit();
  }
  return response;
}
