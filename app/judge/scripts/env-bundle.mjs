// The deploy's env vars from the secrets folder, for the person setting them on Vercel. Testnet keys only.
//   node app/judge/scripts/env-bundle.mjs --sizes         names and byte sizes only, no values
//   node app/judge/scripts/env-bundle.mjs --out <file>    NAME=value lines into <file>, chmod 600, outside the repo
//   node app/judge/scripts/env-bundle.mjs                 NAME=value lines on stdout (paste into Vercel, then clear)
// It never prints a value when --sizes or --out is given.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { envFromFolder } from '../lib/keys.mjs';
import { identityFromFolder, IDENTITY_ENV, IDENTITY_FILE, packIdentity } from '../lib/product/identities.mjs';
import { DEFAULT_PUBLIC_URL } from '../lib/product/card.mjs';
import { SECRETS } from '../../spike/lib.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const env = {
  ...envFromFolder(SECRETS), // the judge page's five (SH_OWNER_PROOF … SH_SHOP_WINE_KEY)
  ...Object.fromEntries(Object.entries(IDENTITY_ENV).map(([name, variable]) => [variable, packIdentity(identityFromFolder(SECRETS, IDENTITY_FILE[name]))])),
  WITHHELD_PUBLIC_URL: DEFAULT_PUBLIC_URL,
};

const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
if (args.includes('--sizes')) {
  let total = 0;
  for (const [name, value] of Object.entries(env)) {
    const bytes = Buffer.byteLength(name) + Buffer.byteLength(value);
    total += bytes;
    console.log(`${name}\t${Buffer.byteLength(value)} bytes value (${bytes} with name)`);
  }
  console.log(`total\t${total} bytes of Vercel's 64 KB (plus BLOB_READ_WRITE_TOKEN, which Vercel sets when a Blob store is connected)`);
} else if (outAt >= 0) {
  const file = path.resolve(args[outAt + 1] ?? '');
  if (!args[outAt + 1] || file.startsWith(`${repo}${path.sep}`)) {
    console.error('--out needs a file outside the repo, e.g. ~/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets/withheld-env.txt');
    process.exit(2);
  }
  fs.writeFileSync(file, `${Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n')}\n`, { mode: 0o600 });
  fs.chmodSync(file, 0o600);
  console.log(`wrote ${Object.keys(env).length} variables to ${file} (chmod 600): ${Object.keys(env).join(', ')}`);
} else {
  for (const [name, value] of Object.entries(env)) console.log(`${name}=${value}`);
}
