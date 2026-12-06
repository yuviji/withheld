// Prints the judge path's env vars from the secrets folder, for the person setting them on Vercel. Stdout only:
// it never writes a file. Testnet keys only.
//   node app/judge/scripts/env-bundle.mjs           NAME=value lines (secret: paste into Vercel, then clear the terminal)
//   node app/judge/scripts/env-bundle.mjs --sizes   names and byte sizes only, no values
import { envFromFolder } from '../lib/keys.mjs';
import { SECRETS } from '../../spike/lib.mjs';

const env = envFromFolder(SECRETS);
if (process.argv.includes('--sizes')) {
  let total = 0;
  for (const [name, value] of Object.entries(env)) {
    const bytes = Buffer.byteLength(name) + Buffer.byteLength(value);
    total += bytes;
    console.log(`${name}\t${Buffer.byteLength(value)} bytes value (${bytes} with name)`);
  }
  console.log(`total\t${total} bytes of Vercel's 64 KB`);
} else {
  for (const [name, value] of Object.entries(env)) console.log(`${name}=${value}`);
}
