// npm run admin:password: choose the shop admin password. Prints the two
// settings to add to the host (or to web/.env.local on your own computer). The
// password itself is not shown, saved or sent anywhere.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hashPassword, MIN_PASSWORD } from '../lib/shop/server/password.ts';

const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const rl = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const ask = async (label) => {
  process.stderr.write(label);
  const { value = '' } = await lines.next();
  process.stderr.write('\n');
  return value;
};

const first = await ask(`Choose an admin password (at least ${MIN_PASSWORD} characters, nothing shows as you type): `);
if (first.length < MIN_PASSWORD) {
  console.error('That is too short. Nothing was created.');
  process.exit(1);
}
if ((await ask('Type it again: ')) !== first) {
  console.error('Those did not match. Nothing was created.');
  process.exit(1);
}
rl.close();
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(first)}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString('base64url')}`);
