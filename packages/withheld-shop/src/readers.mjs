// What the shop reads live on every payment besides the proof: the owner's consent and spending limit (owner-only
// Agent Registry metadata keys, which only the agent's registry owner can write) and what the agent's wallet already
// paid today (the chain's record of its transfers, read through the wallet proxy).
import { WALLET_PROXY } from './owner-lookup.mjs';
import { isAllowlistedToken } from './plt.mjs';
import { metadataText, readRegistry } from './registry.mjs';

export const LIMIT_KEY = 'withheld.limit';

// CCD stays on withheld.limit. A token limit is its own key, in that token's units, never the CCD figure relabelled.
export function limitKeyFor(asset) {
  if (!asset || asset === 'CCD') return LIMIT_KEY;
  if (!isAllowlistedToken(asset)) throw new TypeError(`token ${asset} is not allowlisted`);
  return `${LIMIT_KEY}.${asset}`;
}
export const consentKeyOf = (shopKey) => `withheld.consent.${shopKey}`;
export const WITHDRAWN = 'withdrawn';

// "12", "12.5", "0.000001" -> micro-CCD. Anything else throws.
export function microCcdOf(text) {
  const m = /^(\d{1,12})(?:\.(\d{1,6}))?$/.exec(String(text ?? '').trim());
  if (!m) throw new TypeError(`not a CCD amount: ${text}`);
  return BigInt(m[1]) * 1_000_000n + BigInt((m[2] ?? '').padEnd(6, '0'));
}
export function ccdText(micro) {
  const v = BigInt(micro);
  const whole = v / 1_000_000n;
  const frac = (v % 1_000_000n).toString().padStart(6, '0').replace(/0+$/, '');
  return frac ? `${whole}.${frac.length === 1 ? `${frac}0` : frac}` : `${whole}`;
}

// The limit's on-chain value, CCD per payment / CCD per day: "25/60". Short on purpose: the testnet registry refuses
// longer metadata values (a 49-byte value was rejected with InvalidMetadata, -7208, on Dec 6, 2026; 9 bytes pass).
const LIMIT_AMOUNT = /^\d{1,6}(\.\d{1,2})?$/;
export function limitValue({ perPaymentCcd, perDayCcd }) {
  if (!LIMIT_AMOUNT.test(String(perPaymentCcd ?? '')) || !LIMIT_AMOUNT.test(String(perDayCcd ?? ''))) throw new TypeError('limit amounts: up to 6 digits and 2 decimals');
  const perPayment = microCcdOf(perPaymentCcd);
  const perDay = microCcdOf(perDayCcd);
  if (perPayment <= 0n || perDay < perPayment) throw new RangeError('the limit needs 0 < per payment <= per day');
  return `${ccdText(perPayment)}/${ccdText(perDay)}`;
}
export function parseLimit(text) {
  const m = /^([0-9.]+)\/([0-9.]+)$/.exec(String(text));
  if (!m) throw new TypeError('limit unreadable');
  return { perPaymentMicroCcd: microCcdOf(m[1]), perDayMicroCcd: microCcdOf(m[2]) };
}

// -> ({ agentId, asset? }) => { perPaymentMicroCcd, perDayMicroCcd, asset? } | null (no limit set). Throws when unreadable.
// Without asset, the CCD key. With an allowlisted token, that token's key, and the result is marked with the asset.
export function registryLimits({ read = readRegistry, key = LIMIT_KEY } = {}) {
  return async ({ agentId, asset } = {}) => {
    const text = await metadataText(read, agentId, asset ? limitKeyFor(asset) : key);
    if (text === null || text === '') return null;
    const parsed = parseLimit(text);
    return asset && asset !== 'CCD' ? { ...parsed, asset } : parsed;
  };
}

// -> ({ shop, agentId }) => true (lent) or false (withdrawn). Absent or empty = lent; any other value = withdrawn.
// `keysFor(shopKey, agentId)` lists every key that can hold this consent (an older key name, for example).
export function registryConsent({ read = readRegistry, keysFor = (shopKey) => [consentKeyOf(shopKey)] } = {}) {
  return async ({ shop, agentId }) => {
    const values = await Promise.all(keysFor(shop, agentId).map((key) => metadataText(read, agentId, key)));
    return values.every((v) => v === null || v === '');
  };
}

// Start of the UTC day of `at`: a shop's day is the UTC day (policies.mjs).
export const utcDayStart = (at) => {
  const d = new Date(at);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

// -> ({ payer, asset? }) => atomic units the wallet sent today (UTC). Without `asset`, successful outgoing CCD
// transfers (v1). With an allowlisted token, successful outgoing transfers of that token only (v3).
// An agent's wallet only pays shops, so every outgoing transfer of that asset counts. Throws when the proxy can't answer.
export function walletSpentToday({ walletProxy = WALLET_PROXY, now = Date.now, fetchImpl = fetch } = {}) {
  return async ({ payer, asset } = {}) => {
    if (asset) return tokenSpentToday({ payer, asset, walletProxy, now, fetchImpl });
    const since = utcDayStart(now()) / 1000;
    let total = 0n;
    let from;
    for (let page = 0; page < 10; page += 1) {
      const url = `${walletProxy}/v1/accTransactions/${payer}?order=descending&limit=100${from ? `&from=${from}` : ''}`;
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(10_000) });
      if (res.status !== 200) throw new Error(`wallet proxy ${res.status}`);
      const { transactions = [] } = await res.json();
      for (const t of transactions) {
        if (t.blockTime < since) return total;
        const d = t.details ?? {};
        if (t.origin?.type === 'self' && d.outcome === 'success' && /^transfer(WithMemo)?$/.test(d.type) && d.transferSource === payer) {
          total += BigInt(d.transferAmount);
        }
      }
      if (transactions.length < 100) return total;
      from = transactions.at(-1).id;
    }
    throw new Error('too many transactions today to sum');
  };
}

async function tokenSpentToday({ payer, asset, walletProxy, now, fetchImpl }) {
  if (!isAllowlistedToken(asset)) throw new Error(`token ${asset} is not allowlisted`);
  const since = utcDayStart(now()) / 1000;
  let total = 0n;
  let from;
  for (let page = 0; page < 10; page += 1) {
    const url = `${walletProxy}/v3/accTransactions/${payer}?order=descending&limit=100${from ? `&from=${from}` : ''}`;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(10_000) });
    if (res.status !== 200) throw new Error(`wallet proxy ${res.status}`);
    const { transactions = [] } = await res.json();
    for (const t of transactions) {
      if (t.blockTime < since) return total;
      const d = t.details ?? {};
      if (t.origin?.type === 'self' && d.outcome === 'success' && d.type === 'tokenUpdate' && d.tokenId === asset && d.transferSource === payer) {
        const value = d.tokenTransferAmount?.value;
        if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error('token transfer amount unreadable');
        total += BigInt(value);
      }
    }
    if (transactions.length < 100) return total;
    from = transactions.at(-1).id;
  }
  throw new Error('too many transactions today to sum');
}
