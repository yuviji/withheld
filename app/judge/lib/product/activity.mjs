// An agent's activity, newest first, one plain line each. From the chain, public: the registry's history of the agent
// (its registration, wallet, card, limit and consent changes, revoke) and its wallet's transfers (funding in, payments
// out). From the store, to the agent's owner only: what never reaches the chain (refusals, the agent's own refusals,
// waits for the owner, the instructions typed). One store record per agent holds the newest 30 of those.
import { randomBytes } from 'node:crypto';
import { ccdText, txLinks } from '../../../../packages/withheld-shop/index.mjs';
import { proxy } from '../../../spike/lib.mjs';
import { shopperLine } from '../../public/withheld/shopper-line.mjs';
import { agentView, agentWalletAccount, WALLET_INDEX_KEY } from './agents.mjs';

// MetadataSet event: f3 | 08 + u64 token id | u32 key length | key | u32 value length | value | u64 block time (ms).
export function decodeMetadataSet(rawHex) {
  const b = Buffer.from(rawHex, 'hex');
  if (b[0] !== 0xf3 || b[1] !== 0x08) return null;
  let at = 10;
  const keyLen = b.readUInt32LE(at);
  const key = b.subarray(at + 4, at + 4 + keyLen).toString('utf8');
  at += 4 + keyLen;
  const valueLen = b.readUInt32LE(at);
  const value = b.subarray(at + 4, at + 4 + valueLen).toString('utf8');
  return { key, value };
}

function registryLine(ctx, event) {
  const name = event.event_name;
  if (name === 'Mint' || name === 'Registered') return name === 'Mint' ? null : 'Registered in the Agent Registry.';
  if (name === 'AgentWalletSet') return 'Its own wallet was bound in the registry.';
  if (name === 'URIUpdated') return 'Agent Card pinned (its SHA-256 on chain).';
  if (name === 'Revoked') return 'Owner revoked this agent.';
  if (name !== 'MetadataSet') return null;
  const m = decodeMetadataSet(event.payload?.raw_hex ?? '');
  if (!m) return 'Owner changed a setting.';
  if (m.key === 'withheld.limit') {
    const [perPayment, perDay] = m.value.split('/');
    return `Owner set the limit: ${perPayment} CCD a payment, ${perDay} CCD a day.`;
  }
  if (m.key === WALLET_INDEX_KEY) return null;
  const consent = /^(?:withheld|sameHands)\.consent\.([a-z][a-z-]*)$/.exec(m.key);
  if (consent) {
    const policy = ctx.shops[consent[1]]?.policy;
    const fact = policy?.fact ?? 'a fact';
    const shopName = policy?.name ?? `shop ${consent[1]}`;
    return m.value === '' ? `Owner lends ‘${fact}’ to the ${shopName} again.` : `Owner stopped lending ‘${fact}’ to the ${shopName}.`;
  }
  return `Owner set ${m.key}.`;
}

const KEEP = 30;
const iso = (t) => new Date(t).toISOString(); // every time in Z

// The stored record, read at most once per ACTIVITY_TTL_MS per agent per instance (the owner page polls).
export const ACTIVITY_TTL_MS = 30_000;
const cached = new Map(); // agentId -> { at, items }
async function storedItems(ctx, agentId, { fresh = false } = {}) {
  const hit = cached.get(String(agentId));
  if (!fresh && hit && Date.now() - hit.at < ACTIVITY_TTL_MS) return hit.items;
  const items = (await ctx.store.get(`activity/${agentId}`))?.items ?? [];
  if (cached.size > 5000) cached.clear();
  cached.set(String(agentId), { at: Date.now(), items });
  return items;
}

// Adds one off-chain item to the agent's record (one read and one write). With `resolves`, it answers that request's
// waiting line, and writes nothing when there is no unanswered waiting line for it (a replayed approve or decline).
// Never throws: a missing store, a spent budget or a failed write loses the line, not the run.
export async function recordActivity(ctx, agentId, item, { resolves } = {}) {
  try {
    let kept = await storedItems(ctx, agentId, { fresh: true });
    if (resolves) {
      if (!kept.some((k) => k.requestId === resolves && !k.resolved)) return;
      kept = kept.map((k) => (k.requestId === resolves && !k.resolved ? { ...k, resolved: { status: item?.kind ?? 'approved', at: iso(Date.now()) } } : k));
    }
    const entry = item ? [{ id: `act-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, at: iso(Date.now()), source: 'agent', tx: null, ...item }] : [];
    const items = [...entry, ...kept].slice(0, KEEP);
    await ctx.store.put(`activity/${agentId}`, { items }, { once: false });
    cached.set(String(agentId), { at: Date.now(), items });
  } catch { /* see above */ }
}

// A shop's refusal reads as the shop's act, distinct from the registry event behind it:
// "Owner revoked this agent." (registry) vs "The Demo wine shop refused: owner revoked this agent." (shop).
function refusalLine(ctx, item) {
  const name = ctx.shops[item.shop]?.policy.name ?? 'The shop';
  const reason = String(item.line ?? '').replace(/ The (shop|broker) didn’t sign\.$/, '');
  return `${name.startsWith('The') ? name : `The ${name}`} refused: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`;
}

// The wallet's transfers to this deploy's shops: one receipt link each (the receipt is read back from the chain).
function paymentsOf(ctx, transfers, wallet) {
  const sponsors = Object.fromEntries(Object.values(ctx.shops).map((s) => [s.sponsor, s]));
  return (transfers?.status === 200 ? transfers.body.transactions ?? [] : [])
    .filter((t) => t.details?.transferSource === wallet && /^transfer(WithMemo)?$/.test(t.details.type) && t.details.outcome === 'success' && sponsors[t.details.transferDestination])
    .map((t) => {
      const shop = sponsors[t.details.transferDestination];
      return {
        id: t.transactionHash, at: iso(t.blockTime * 1000), shop: shop.key, shopName: shop.policy.name, amountCcd: ccdText(t.details.transferAmount),
        tx: txLinks(t.transactionHash), receiptId: t.transactionHash, receiptUrl: `/shops/${shop.key}/receipts/${t.transactionHash}`, slipLine: shop.policy.slipLine,
      };
    });
}

const walletTransfers = (wallet) => (wallet ? proxy(`/v1/accTransactions/${wallet}?order=descending&limit=100`).catch(() => undefined) : undefined);

// The agent's receipts: payments read from chain, with both public keys (the agent wallet's from its on-chain credential,
// the shop's sponsor key). Signatures aren't readable over HTTPS (see the shop's receiptOf), so they are null here.
export async function receiptsOf(ctx, view) {
  const wallet = view.wallet ?? (await agentWalletAccount(ctx, view))?.address;
  const agentPublicKey = view.walletPublicKey ?? (wallet ? await ctx.accountKey?.(wallet).catch(() => null) : null) ?? null;
  return paymentsOf(ctx, await walletTransfers(wallet), wallet).map((p) => ({
    ...p, agentPublicKey, sponsorPublicKey: ctx.shops[p.shop]?.sponsorPublicKey ?? null,
    paymentSigHex: null, sponsorSigHex: null, signaturesRecovered: false,
  }));
}

// Who sent a transfer into an agent's wallet: named when known, else its full address (the page shortens it).
export const fundingSender = (from, { owner, treasury } = {}) => (
  from && from === owner ? 'its owner' : from && from === treasury ? 'the treasury' : from || 'an unknown account');

// owner: the caller's session, or null. Stored items only when it is the agent's registry owner. since: ISO time.
// Same-block items share a timestamp, so newest first falls back to send order: the registry's history is listed oldest
// first, its transfers newest first, and in a block the registry's writes come before the transfers, those before the
// off-chain lines. Returns each item's send position (higher is later).
const TRANSFERS = 10_000;
const STORED = 20_000;
export function sendOrder(items, { history = [], transfers = [], stored = [] } = {}) {
  const position = new Map();
  history.forEach((e, i) => position.set(`${e.tx_hash}:${e.event_index}`, i));
  transfers.forEach((t, i) => position.set(t.transactionHash, TRANSFERS + transfers.length - 1 - i));
  stored.forEach((a, i) => position.set(a.id, STORED + stored.length - 1 - i));
  return items.map((item) => ({ ...item, order: position.get(item.id) ?? 0 }));
}

// Newest first; equal times (the same block) by send order, latest first.
export const newestFirst = (a, b) => Date.parse(b.at) - Date.parse(a.at) || (b.order ?? 0) - (a.order ?? 0);

export async function activityOf(ctx, agentId, { owner = null, since = null, limit = 50 } = {}) {
  const view = await agentView(ctx, agentId);
  if (!view) return null;
  const wallet = (await agentWalletAccount(ctx, view))?.address ?? view.wallet;
  const settle = (p) => Promise.resolve(p).then((v) => v, () => undefined);
  const mine = Boolean(owner?.account && owner.account === view.owner);
  const [history, transfers, stored] = await Promise.all([
    settle(ctx.read('agent_history', { token_id: Number(agentId), limit: 200 })),
    settle(walletTransfers(wallet)),
    mine ? settle(storedItems(ctx, agentId)) : undefined,
  ]);
  const items = [];
  const events = history?.events ?? [];
  // register also emits AgentWalletSet (the owner, until the agent's own wallet is bound): only the later one counts.
  const registerTx = new Set(events.filter((e) => e.event_name === 'Registered' || e.event_name === 'Mint').map((e) => e.tx_hash));
  for (const e of events) {
    if (e.event_name === 'AgentWalletSet' && registerTx.has(e.tx_hash)) continue;
    const line = registryLine(ctx, e);
    if (line) items.push({ id: `${e.tx_hash}:${e.event_index}`, at: iso(e.timestamp), kind: e.event_name === 'Revoked' ? 'revoked' : 'registry', line, tx: txLinks(e.tx_hash), source: 'chain' });
  }
  for (const p of paymentsOf(ctx, transfers, wallet)) {
    items.push({ ...p, kind: 'payment', source: 'chain', line: `Paid ${p.amountCcd} CCD to the ${p.shopName}. ${p.slipLine}` });
  }
  const received = (transfers?.status === 200 ? transfers.body.transactions ?? [] : [])
    .filter((t) => t.details?.transferDestination === wallet && /^transfer(WithMemo)?$/.test(t.details.type) && t.details.outcome === 'success');
  const treasury = received.some((t) => t.details.transferSource !== view.owner) ? (await settle(ctx.treasury?.()))?.address : undefined;
  for (const t of received) {
    const d = t.details;
    items.push({ id: t.transactionHash, at: iso(t.blockTime * 1000), kind: 'funding', source: 'chain', tx: txLinks(t.transactionHash), amountCcd: ccdText(d.transferAmount), line: `Received ${ccdText(d.transferAmount)} CCD from ${fundingSender(d.transferSource, { owner: view.owner, treasury })}.` });
  }
  for (const a of stored ?? []) items.push({ ...a, at: iso(a.at), line: a.kind === 'refused' ? refusalLine(ctx, a) : a.line, shopLine: a.kind === 'refused' ? a.line : undefined });
  const after = since && !Number.isNaN(Date.parse(since)) ? Date.parse(since) : null;
  const ordered = sendOrder(items, { history: events, transfers: transfers?.status === 200 ? transfers.body.transactions ?? [] : [], stored });
  const shown = ordered.filter((i) => after === null || Date.parse(i.at) > after).sort(newestFirst);
  return {
    agent: view,
    items: shown.slice(0, limit).map((item) => ({ ...item, line: shopperLine(item.line) })),
    private: mine,
    readAt: iso(Date.now()),
  };
}
