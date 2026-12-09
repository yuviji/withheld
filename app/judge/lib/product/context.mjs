// Everything the product's routes need, built once per function instance: identities, the store, the registry reader,
// the token signer, the shops (packages/withheld-shop), the treasury and the creation caps.
import { createHash } from 'node:crypto';
import {
  accountKey, createShop, ownerLookup, readRegistry, registryConsent, storeFromEnv, tokenSigner, walletSpentToday,
} from '../../../../packages/withheld-shop/index.mjs';
import { consentKeysFor } from './agents.mjs';
import { publicUrl } from './card.mjs';
import { budgetFor, writeBudget } from './budget.mjs';
import { accountFromKey, globalOf } from './chain.mjs';
import { orderLines } from './order-lines.mjs';
import { plannerFromEnv } from './grok-planner.mjs';
import { DEFAULT_SECRETS, loadIdentities } from './identities.mjs';
import { projectIdOf } from '../../public/withheld/wallet-connect.mjs';
import { agentSponsorIndexes, SHOP_CONFIGS } from './shops.mjs';

const isKey = (v) => /^[0-9a-f]{64}$/.test(v ?? '');

// Store-backed caps on new accounts, per identity, across every server (accounts.mjs claimIndex), and the reserve of
// indexes kept for judges: public creation stops when fewer than `reserve` of the 200 remain. The daily cap keeps one
// day's traffic from spending the accounts judging needs.
export function capsFrom(env = process.env, { agentSkip = [] } = {}) {
  const reserve = Number(env.WITHHELD_ACCOUNT_RESERVE ?? 40);
  const dailyCap = Number(env.WITHHELD_ACCOUNTS_PER_DAY ?? 30);
  return {
    demoOwners: { hourlyCap: Number(env.WITHHELD_DEMO_OWNERS_PER_HOUR ?? 30), dailyCap, reserve },
    agents: { hourlyCap: Number(env.WITHHELD_AGENTS_PER_HOUR ?? 40), dailyCap, reserve, skip: agentSkip },
    treasuryFundingsPerHour: Number(env.WITHHELD_TREASURY_FUNDINGS_PER_HOUR ?? 10),
  };
}

// The store the routes use: every write spends from the store-backed write budget first (budget.mjs).
export function budgetedStore(store, budget) {
  return { ...store, kind: store.kind, put: async (key, value, opts) => { await budget.spend(1); return store.put(key, value, opts); } };
}

export async function productContext(env = process.env) {
  const folder = env.SPIKE_SECRETS ?? DEFAULT_SECRETS;
  const loaded = loadIdentities(env, { folder });
  const ids = loaded.missing ? null : loaded;
  const rawStore = await storeFromEnv(env);
  const budget = writeBudget(rawStore, budgetFor(rawStore, env));
  const store = budgetedStore(rawStore, budget);
  const read = readRegistry;
  const lookup = ownerLookup();
  const consent = registryConsent({ read, keysFor: consentKeysFor });
  const missing = [...(loaded.missing ?? []), ...(rawStore.kind === 'unavailable' ? [rawStore.missing] : [])];
  const global = ids ? await globalOf() : null; // throws on a cold start without the wallet proxy: instance.mjs retries
  const shops = {};
  for (const config of Object.values(SHOP_CONFIGS)) {
    let sponsor = null;
    const sponsorSlot = config.sponsorIdentity ?? 'agent';
    const sponsorIds = ids?.[sponsorSlot];
    if (Number.isInteger(config.sponsorIndex) && sponsorIds) {
      sponsor = { address: sponsorIds.addressOf(config.sponsorIndex, global), signingKey: sponsorIds.signingKey(config.sponsorIndex) };
      if (config.sponsor && sponsor.address !== config.sponsor) {
        const why = sponsorSlot === 'agent'
          ? 'SH_ID_DEMO_AGENTS isn’t the identity its sponsor was deployed from'
          : `address doesn't match the ${sponsorSlot} identity's credential ${config.sponsorIndex}`;
        throw new Error(`shop ${config.key}: ${why}`);
      }
    } else if (config.sponsorEnv && env[config.sponsorEnv] && isKey(env[config.keyEnv])) {
      sponsor = { address: env[config.sponsorEnv], signingKey: env[config.keyEnv] };
    }
    if (!sponsor) continue;
    const lines = orderLines(store, config.key);
    shops[config.key] = lines.wrap(createShop({
      key: config.key, catalog: config.catalog, sponsor, read, lookup, consent, spentToday: walletSpentToday(), accountKeyOf: accountKey, meta: { art: config.art },
      ...(config.tokenPayTo ? { tokenPayTo: config.tokenPayTo } : {}),
    }));
  }
  if (!shops.wine && !missing.length) missing.push('SH_ID_DEMO_AGENTS');
  let treasury = null;
  return {
    ids, store, budget, read, lookup, accountKey, shops, publicUrl: publicUrl(env), missing, ready: missing.length === 0,
    walletConnectProjectId: projectIdOf(env.WALLETCONNECT_PROJECT_ID),
    // The agent's planner: Grok through api/planner.py on Vercel, else (and on any failure) rule-based.
    plan: plannerFromEnv(env),
    // Agent wallets never use the treasury's index (0) or a demo-agents shop sponsor. Sponsors on another
    // identity keep their own index numbers and stay out of this skip list.
    reservedAgentIndexes: [0, ...agentSponsorIndexes()],
    caps: capsFrom(env, { agentSkip: [0, ...agentSponsorIndexes()] }),
    // Sessions, proof requests, answers and reservations are sealed with a key derived from the demo-agents seed.
    tokens: tokenSigner(createHash('sha256').update(`withheld-deploy-tokens:${ids?.agent.seedHex ?? 'no-identities'}`).digest('hex')),
    // The treasury: credential 0 of the demo-agents identity. Resolved when first needed, retried after a failure.
    treasury: async () => {
      if (!ids) return null;
      treasury ??= accountFromKey(ids.agent.signingKey(0), ids.agent.addressOf(0, await globalOf()));
      return treasury;
    },
  };
}
