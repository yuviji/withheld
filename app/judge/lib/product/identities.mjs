// The three Concordium testnet test identities the product deploys accounts from, all fictional:
//   owner  (21 or older)  demo owners who can prove "21 or older"
//   owner2 (born 2008)    demo owners who can't
//   agent                 one new wallet per agent, and the treasury (its credential 0)
// On a host each comes from one env var: base64 of gzipped JSON { seedHex, idObject }. On our machine, from the
// secrets folder. Nothing here prints or logs a value.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { AccountAddress, ConcordiumHdWallet, getAccountAddress } from '../../../spike/sdk.mjs';

export const IDENTITY_ENV = { owner: 'SH_ID_OWNER', owner2: 'SH_ID_OWNER2', agent: 'SH_ID_AGENT' };
const IP = 0;
const IDENTITY_INDEX = 0;

export const packIdentity = ({ seedHex, idObject }) => zlib.gzipSync(JSON.stringify({ seedHex, idObject })).toString('base64');
const unpack = (text) => JSON.parse(zlib.gunzipSync(Buffer.from(text, 'base64')).toString('utf8'));

export function identityFromFolder(dir, name) {
  const { seedHex } = JSON.parse(fs.readFileSync(`${dir}/${name}.json`, 'utf8'));
  const idObject = JSON.parse(fs.readFileSync(`${dir}/${name}.identity.json`, 'utf8')).value;
  return { seedHex, idObject };
}

// One identity's keys and accounts by credential index. credIdOf and addressOf need the chain's global context.
export function identityOf(name, { seedHex, idObject }) {
  if (!/^[0-9a-f]{128}$/.test(seedHex ?? '') || !idObject?.attributeList) throw new Error(`identity ${name} malformed`);
  const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
  return {
    name,
    seedHex,
    idObject,
    wallet,
    maxAccounts: Number(idObject.attributeList.maxAccounts),
    signingKey: (i) => wallet.getAccountSigningKey(IP, IDENTITY_INDEX, i).toString('hex'),
    credIdOf: (i, global) => wallet.getCredentialId(IP, IDENTITY_INDEX, i, global).toString('hex'),
    addressOf: (i, global) => AccountAddress.toBase58(getAccountAddress(wallet.getCredentialId(IP, IDENTITY_INDEX, i, global).toString('hex'))),
  };
}

// -> { owner, owner2, agent } identities, or { missing: [env names] } when some can't be loaded.
export function loadIdentities(env = process.env, { folder = env.SPIKE_SECRETS ?? '/workspace/trusted-agents-spike-secrets' } = {}) {
  const out = {};
  const missing = [];
  const fromFolder = !Object.values(IDENTITY_ENV).some((v) => env[v]) && folder && fs.existsSync(`${folder}/agent.identity.json`);
  for (const [name, variable] of Object.entries(IDENTITY_ENV)) {
    try {
      out[name] = identityOf(name, fromFolder ? identityFromFolder(folder, name) : unpack(env[variable]));
    } catch {
      missing.push(variable);
    }
  }
  return missing.length ? { missing } : out;
}
