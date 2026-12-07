// An agent's activity, newest first, one plain line each. From the chain: the registry's history of the agent (its
// registration, wallet, card, limit and consent changes, revoke) and its wallet's transfers (funding in, payments
// out). From the store: what never reaches the chain (refusals, the agent's own refusals, waits for the owner).
import { ccdText, txLinks } from '../../../../packages/withheld-shop/index.mjs';
import { proxy } from '../../../spike/lib.mjs';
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
  const consent = /^(?:withheld|sameHands)\.consent\.([a-z]+)$/.exec(m.key);
  if (consent) {
    const policy = ctx.shops[consent[1]]?.policy;
    const fact = policy?.fact ?? 'a fact';
    const shopName = policy?.name ?? `shop ${consent[1]}`;
    return m.value === '' ? `Owner lends ‘${fact}’ to the ${shopName} again.` : `Owner stopped lending ‘${fact}’ to the ${shopName}.`;
  }
  return `Owner set ${m.key}.`;
}

export async function activityOf(ctx, agentId, { limit = 50 } = {}) {
  const view = await agentView(ctx, agentId);
  if (!view) return null;
  const wallet = (await agentWalletAccount(ctx, view))?.address ?? view.wallet;
  const sponsors = Object.fromEntries(Object.values(ctx.shops).map((s) => [s.sponsor, s]));
  const settle = (p) => p.then((v) => v, () => undefined);
  const [history, transfers, stored, ...shopRecords] = await Promise.all([
    settle(ctx.read('agent_history', { token_id: Number(agentId), limit: 200 })),
    wallet ? settle(proxy(`/v1/accTransactions/${wallet}?order=descending&limit=100`)) : undefined,
    settle(ctx.store.list(`activity/${agentId}/`).then((keys) => Promise.all(keys.map((k) => ctx.store.get(k))))),
    ...Object.values(ctx.shops).map((s) => settle(s.recordsFor(agentId))),
  ]);
  const items = [];
  const receiptsByTx = new Map(shopRecords.flat().filter((r) => r?.type === 'receipt').map((r) => [r.tx?.hash, r]));

  const events = history?.events ?? [];
  // register also emits AgentWalletSet (the owner, until the agent's own wallet is bound): only the later one counts.
  const registerTx = new Set(events.filter((e) => e.event_name === 'Registered' || e.event_name === 'Mint').map((e) => e.tx_hash));
  for (const e of events) {
    if (e.event_name === 'AgentWalletSet' && registerTx.has(e.tx_hash)) continue;
    const line = registryLine(ctx, e);
    if (line) items.push({ at: e.timestamp, kind: e.event_name === 'Revoked' ? 'revoked' : 'registry', line, tx: txLinks(e.tx_hash), source: 'chain' });
  }
  for (const t of transfers?.status === 200 ? transfers.body.transactions ?? [] : []) {
    const d = t.details ?? {};
    if (!/^transfer(WithMemo)?$/.test(d.type) || d.outcome !== 'success') continue;
    const at = new Date(Math.round(t.blockTime * 1000)).toISOString();
    if (d.transferSource === wallet) {
      const shop = sponsors[d.transferDestination];
      const receipt = receiptsByTx.get(t.transactionHash);
      const what = receipt?.lines?.map((l) => `${l.qty > 1 ? `${l.qty} × ` : ''}${l.name}`).join(', ');
      items.push({
        at, kind: 'payment', source: 'chain', tx: txLinks(t.transactionHash), amountCcd: ccdText(d.transferAmount), shop: shop?.key ?? null,
        sponsoredBy: t.sponsor?.sponsor ?? null,
        line: shop
          ? `Paid ${ccdText(d.transferAmount)} CCD to the ${shop.policy.name}${what ? ` for ${what}` : ''}. ${shop.policy.slipLine}`
          : `Sent ${ccdText(d.transferAmount)} CCD to ${d.transferDestination}.`,
      });
    } else {
      items.push({ at, kind: 'funding', source: 'chain', tx: txLinks(t.transactionHash), amountCcd: ccdText(d.transferAmount), line: `Received ${ccdText(d.transferAmount)} CCD from ${d.transferSource === view.owner ? 'its owner' : d.transferSource}.` });
    }
  }
  for (const r of shopRecords.flat().filter((x) => x?.type === 'refusal')) {
    items.push({ at: r.at, kind: 'refused', source: 'shop', shop: r.shop, line: r.line, amountCcd: r.amountCcd !== '0' ? r.amountCcd : null, checks: r.checks, tx: null });
  }
  for (const a of stored ?? []) {
    if (!a) continue;
    const kind = { 'planner-refused': 'agent-refused', waiting: 'waiting', declined: 'declined', 'proof-refused': 'refused' }[a.type] ?? a.type;
    if (a.type === 'proof-refused') continue; // the shop's own refusal record says it
    items.push({ at: a.at, kind, source: 'agent', shop: a.shop ?? null, line: a.line, instruction: a.instruction ?? null, tx: null });
  }
  items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { agent: view, items: items.slice(0, limit), readAt: new Date().toISOString() };
}
