// The judge path's secret material: from env vars on a host (Vercel), or derived from the secrets folder on our
// machine. Nothing here prints or logs a value.
import fs from 'node:fs';
import { CRED_NUMBER, IDENTITY_INDEX, IP_IDENTITY } from '../../spike/lib.mjs';
import { AttributesKeys, ConcordiumHdWallet } from '../../spike/sdk.mjs';
import { KEY_ENV, KEY_ROLES, PROOF_ATTRIBUTES } from './config.mjs';

const isHex = (v, bytes) => typeof v === 'string' && new RegExp(`^[0-9a-f]{${bytes * 2}}$`).test(v);

// What a proof about the owner's attributes needs: the credential ID, the attribute values and the commitment
// randomness for those attributes. It can't sign a transaction or prove anything about other attributes.
export function proofMaterialOf({ seedHex, credId, credNumber = CRED_NUMBER }, idObject) {
  const wallet = ConcordiumHdWallet.fromHex(seedHex, 'Testnet');
  const values = {};
  const randomness = {};
  for (const tag of PROOF_ATTRIBUTES) {
    const value = idObject.attributeList.chosenAttributes[tag];
    if (value === undefined) continue;
    values[tag] = value;
    randomness[tag] = wallet.getAttributeCommitmentRandomness(IP_IDENTITY, IDENTITY_INDEX, credNumber, AttributesKeys[tag]).toString('hex');
  }
  return { credId, issuer: IP_IDENTITY, values, randomness };
}

function signingKeyOf(file) {
  if (file.signingKey) return file.signingKey;
  return ConcordiumHdWallet.fromHex(file.seedHex, 'Testnet').getAccountSigningKey(IP_IDENTITY, IDENTITY_INDEX, CRED_NUMBER).toString('hex');
}

// The env values, derived from the secrets folder. { NAME: string }.
export function envFromFolder(dir) {
  const read = (file) => JSON.parse(fs.readFileSync(`${dir}/${file}`, 'utf8'));
  const out = {};
  for (const [slot, role] of Object.entries(KEY_ROLES)) {
    out[KEY_ENV[slot]] = slot.endsWith('Proof')
      ? JSON.stringify(proofMaterialOf(read(`${role}.json`), read(`${role}.identity.json`).value))
      : signingKeyOf(read(`${role}.json`));
  }
  return out;
}

function parseProof(text) {
  const m = JSON.parse(text);
  const ok = m && typeof m.credId === 'string' && /^[0-9a-f]{96}$/.test(m.credId) && Number.isInteger(m.issuer)
    && m.values && m.randomness && Object.keys(m.values).length > 0
    && Object.keys(m.values).every((tag) => isHex(m.randomness[tag], 32));
  if (!ok) throw new Error('malformed');
  return m;
}

// -> { ok: true, keys } or { ok: false, missing: [env names] }. Values are checked for shape only.
export function loadKeys(env = process.env, { folder = process.env.SPIKE_SECRETS ?? '/Users/yuvraj/Projects/hackathon-hq/secrets/trusted-agents-spike-secrets' } = {}) {
  let source = env;
  if (!Object.values(KEY_ENV).some((name) => env[name]) && folder && fs.existsSync(`${folder}/${KEY_ROLES.shopWine}.json`)) {
    source = envFromFolder(folder);
  }
  const bad = [];
  const take = (slot, parse) => {
    const name = KEY_ENV[slot];
    try {
      if (!source[name]) throw new Error('missing');
      return parse(source[name]);
    } catch {
      bad.push(name);
      return undefined;
    }
  };
  const key = (text) => {
    if (!isHex(text, 32)) throw new Error('malformed');
    return text;
  };
  const keys = {
    proofs: { owner: take('ownerProof', parseProof), owner2: take('owner2Proof', parseProof) },
    agentKeys: { 1799: take('agent1799', key), 1849: take('agent1849', key) },
    shopKeys: { wine: take('shopWine', key) },
  };
  return bad.length ? { ok: false, missing: bad } : { ok: true, keys };
}
