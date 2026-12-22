// node secret_message/secret.test.mjs
import assert from 'node:assert/strict';
import { decodeSecret, isLocked, readMessage } from './secret.js';

const open = decodeSecret('AgECAwQFBgcIfGGg8YkuDEH91TI');
assert.equal(isLocked(open), false);
assert.equal(await readMessage(open), 'Oi!');

const link =
  'Afr7_P3-_wAB0TZbuj2ntQDPVZ6T7H3Nl_m76sW0Yc6jkGnML2E9XI3tO2Z5U0io4rUV1_WXAYq1KFKNIreVARPUr8C2198P0qCPmoMp2RndL7emSd46o-wn';
const locked = decodeSecret(link);
assert.equal(isLocked(locked), true);
assert.equal(
  await readMessage(locked, 'Lua cheia 7'),
  'Te espero às 20h na praça 🌙, atrás da fonte. Não conte a ninguém!',
);
assert.equal(await readMessage(locked, 'lua cheia 7'), null);
assert.equal(await readMessage(decodeSecret(link.slice(0, -4)), 'Lua cheia 7'), null);

for (const code of ['', 'oi', 'AgECAwQFBgcIfGGg8YkuDEH', 'x'.repeat(40), '<script>', 'AgECAwQFBgcIfGGg8YkuDEH91TI?a=1']) {
  assert.equal(decodeSecret(code), null, code);
}
console.log('OK');
