// Reads the links of the app Texto Secreto. Mirrors lib/secret_codec.dart of
// texto_secreto_app, where the format is described; secret.test.mjs opens the
// same texts as the app's test/secret_codec_test.dart.
// Everything happens in the browser: what follows the # is never sent.
const LOCKED = 1;
const OPEN = 2;
const HEAD = 9; // kind and salt
const SEAL = 8;

/** The bytes of what follows the # of a link, or null when they are not a whole secret. */
export function decodeSecret(code) {
  if (!/^[\w-]+$/.test(code) || code.length % 4 === 1) return null;
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const secret = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const isWhole = secret.length > HEAD + SEAL;
  return isWhole && (secret[0] === LOCKED || secret[0] === OPEN) ? secret : null;
}

export const isLocked = (secret) => secret[0] === LOCKED;

/** The message, or null when the password is wrong or part of the text is missing. */
export async function readMessage(secret, password = '') {
  const locked = isLocked(secret);
  const head = secret.slice(0, HEAD);
  const body = secret.slice(HEAD, -SEAL);
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(locked ? password : 'texto_secreto'),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: head.slice(1), iterations: locked ? 20000 : 1 },
    material,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    false,
    ['sign'],
  );
  const hmac = async (bytes) =>
    new Uint8Array(await crypto.subtle.sign('HMAC', key, Uint8Array.from(bytes)));

  const seal = await hmac([1, ...head, ...body]);
  if (secret.slice(-SEAL).some((byte, i) => byte !== seal[i])) return null;
  for (let start = 0; start < body.length; start += 32) {
    const block = start / 32;
    const stream = await hmac([0, block >> 8, block & 255]);
    for (let i = start; i < Math.min(start + 32, body.length); i++) body[i] ^= stream[i - start];
  }
  return new TextDecoder().decode(body);
}
