const callbacks = new Set([
  'http://127.0.0.1:5173/callback',
  'https://sound-capsule-eight.vercel.app/callback',
]);

export function validCallback(uri: string, origin: string) {
  return callbacks.has(uri) && uri === origin + '/callback';
}
