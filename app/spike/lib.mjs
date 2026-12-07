// Shared helpers. All network access is HTTPS: gRPC port 20000 is unreachable from this box.
import fs from 'node:fs';

export const WALLET_PROXY = 'https://wallet-proxy.testnet.concordium.com';
export const explorerTx = (hash) => `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`;
// Seeds and keys live outside the repo. SPIKE_SECRETS points elsewhere on another machine.
export const SECRETS = process.env.SPIKE_SECRETS ?? '/Users/yuvraj/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets';

export const IP_IDENTITY = 0; // "Test IDP (Personal)"
export const IDENTITY_INDEX = 0;
export const CRED_NUMBER = 0;

export const secretPath = (file) => `${SECRETS}/${file}`;
export const readSecret = (file) => JSON.parse(fs.readFileSync(secretPath(file), 'utf8'));
export function writeSecret(file, value) {
  fs.writeFileSync(secretPath(file), JSON.stringify(value, null, 1), { mode: 0o600 });
  fs.chmodSync(secretPath(file), 0o600); // `mode` is ignored when the file already exists
}

export function roleArg() {
  const role = process.argv[2];
  if (!/^[a-z][a-z0-9-]*$/.test(role ?? '')) {
    console.error(`usage: node ${process.argv[1].split('/').pop()} <owner|agent|sponsor>`);
    process.exit(2);
  }
  return role;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns { status, body } without throwing on HTTP errors, so callers can report the raw response.
export async function proxy(path, init = {}) {
  const res = await fetch(`${WALLET_PROXY}${path}`, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

export async function proxyOk(path, init) {
  const { status, body } = await proxy(path, init);
  if (status !== 200) throw new Error(`${init?.method ?? 'GET'} ${path} -> ${status} ${JSON.stringify(body)}`);
  return body;
}

export async function waitFinalized(hash, timeoutMs = 180_000) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    const { status, body } = await proxy(`/v0/submissionStatus/${hash}`);
    const seen = `${status} ${body.status ?? JSON.stringify(body)}`;
    if (seen !== last) console.log(`  ${new Date().toISOString()} ${seen}`);
    last = seen;
    if (body.status === 'finalized') return body;
    await sleep(2000);
  }
  throw new Error(`${hash} not finalized after ${timeoutMs} ms (last: ${last})`);
}
