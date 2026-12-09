// Concordium testnet identities the product deploys accounts from. The three required ones were issued for the
// deploy alone (Dec 6, 2026), so no seed it holds controls a judge agent (#1799, #1849), its wallet or its owner:
//   owner  (demo-adult, 21 or older)  demo owners who can prove "21 or older"
//   owner2 (demo-born2008)            demo owners who can't
//   agent  (demo-agents)              one new wallet per agent, and the treasury (its credential 0)
// Optional identities (a sponsor account, and credentials that hold document or company attributes) load when their
// env var or secrets file is present. A missing optional file does not take the product down. A file that is present
// but will not parse does. On a host each comes from one env var: base64 of gzipped JSON { seedHex, idObject }.
// On our machine, from the secrets folder (<file>.json and <file>.identity.json). Nothing here prints or logs a value.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { AccountAddress, ConcordiumHdWallet, getAccountAddress } from '../../../spike/sdk.mjs';

// The secrets folder on our machine (outside the repo); SPIKE_SECRETS points elsewhere.
export const DEFAULT_SECRETS = path.join(os.homedir(), 'Projects/hackathon-hq/secrets/trusted-agents-spike-secrets');

export const IDENTITY_ENV = { owner: 'SH_ID_DEMO_ADULT', owner2: 'SH_ID_DEMO_BORN2008', agent: 'SH_ID_DEMO_AGENTS' };
export const IDENTITY_FILE = { owner: 'demo-adult', owner2: 'demo-born2008', agent: 'demo-agents' };
// Slot key is the secrets file name, so claim records stay off the demo-agents index (accounts/<file>/).
export const OPTIONAL_IDENTITIES = {
  sponsor: { env: 'SH_ID_SPONSOR', file: 'sponsor' },
  'fields-passport': { env: 'SH_ID_FIELDS_PASSPORT', file: 'fields-passport' },
  'fields-licence': { env: 'SH_ID_FIELDS_LICENCE', file: 'fields-licence' },
  'fields-immig': { env: 'SH_ID_FIELDS_IMMIG', file: 'fields-immig' },
  'fields-eid': { env: 'SH_ID_FIELDS_EID', file: 'fields-eid' },
  'fields-issuer': { env: 'SH_ID_FIELDS_ISSUER', file: 'fields-issuer' },
  'fields-company': { env: 'SH_ID_FIELDS_COMPANY', file: 'fields-company' },
  'fields-mixed': { env: 'SH_ID_FIELDS_MIXED', file: 'fields-mixed' },
};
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
// `name` also names the identity's index claims in the store (accounts/<name>/).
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

// -> identities keyed by slot, or { missing: [env names] } when a required identity, or an optional one that is
// present, can't be loaded. Optional identities still load from the secrets folder when the three required env
// vars are set, so a host that injects those three can still see a local fields file.
export function loadIdentities(env = process.env, { folder = env.SPIKE_SECRETS ?? DEFAULT_SECRETS } = {}) {
  const out = {};
  const missing = [];
  const fromFolder = !Object.values(IDENTITY_ENV).some((v) => env[v]) && folder && fs.existsSync(`${folder}/${IDENTITY_FILE.agent}.identity.json`);
  for (const [slot, variable] of Object.entries(IDENTITY_ENV)) {
    const file = IDENTITY_FILE[slot];
    try {
      out[slot] = identityOf(file, fromFolder ? identityFromFolder(folder, file) : unpack(env[variable]));
    } catch {
      missing.push(variable);
    }
  }
  if (missing.length) return { missing };
  for (const [slot, spec] of Object.entries(OPTIONAL_IDENTITIES)) {
    const packed = env[spec.env];
    const onDisk = Boolean(folder && fs.existsSync(`${folder}/${spec.file}.json`) && fs.existsSync(`${folder}/${spec.file}.identity.json`));
    if (!packed && !onDisk) continue;
    try {
      out[slot] = identityOf(spec.file, packed ? unpack(packed) : identityFromFolder(folder, spec.file));
    } catch {
      missing.push(spec.env);
    }
  }
  return missing.length ? { missing } : out;
}
