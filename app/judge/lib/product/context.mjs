// Everything the product's routes need, built once per function instance: identities, the store, the registry reader,
// the shops (packages/withheld-shop) and the treasury.
import fs from 'node:fs';
import {
  createShop, ownerLookup, readRegistry, registryConsent, storeFromEnv, walletSpentToday,
} from '../../../../packages/withheld-shop/index.mjs';
import { consentKeysFor } from './agents.mjs';
import { publicUrl } from './card.mjs';
import { accountFromKey, globalOf } from './chain.mjs';
import { loadIdentities } from './identities.mjs';
import { SHOP_CONFIGS } from './shops.mjs';

const isKey = (v) => /^[0-9a-f]{64}$/.test(v ?? '');

function sponsorKey(config, env, folder) {
  if (isKey(env[config.keyEnv])) return env[config.keyEnv];
  if (config.keyRole && folder && fs.existsSync(`${folder}/${config.keyRole}.json`)) {
    const k = JSON.parse(fs.readFileSync(`${folder}/${config.keyRole}.json`, 'utf8')).signingKey;
    if (isKey(k)) return k;
  }
  return null;
}

export async function productContext(env = process.env) {
  const folder = env.SPIKE_SECRETS ?? '/workspace/trusted-agents-spike-secrets';
  const ids = loadIdentities(env, { folder });
  const store = await storeFromEnv(env);
  const read = readRegistry;
  const lookup = ownerLookup();
  const consent = registryConsent({ read, keysFor: consentKeysFor });
  const shops = {};
  const missing = ids.missing ? [...ids.missing] : [];
  for (const config of Object.values(SHOP_CONFIGS)) {
    const address = config.sponsor ?? env[config.sponsorEnv];
    const signingKey = address ? sponsorKey(config, env, folder) : null;
    if (!address || !signingKey) {
      if (config.sponsor) missing.push(config.keyEnv);
      continue;
    }
    shops[config.key] = createShop({
      key: config.key, catalog: config.catalog, sponsor: { address, signingKey }, store, read, lookup, consent,
      spentToday: walletSpentToday(),
    });
  }
  const ctx = {
    ids: ids.missing ? null : ids, store, read, lookup, shops, publicUrl: publicUrl(env), missing, treasury: null,
    ready: missing.length === 0,
  };
  if (!ids.missing) {
    // The treasury: credential 0 of the agent test identity (testnet CCD from the faucet).
    const global = await globalOf().catch(() => null);
    if (global) ctx.treasury = accountFromKey(ids.agent.signingKey(0), ids.agent.addressOf(0, global));
  }
  return ctx;
}
