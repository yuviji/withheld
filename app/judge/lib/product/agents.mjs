// Agents: create (register in the CIS-8004 Agent Registry with its own new wallet, a pinned Agent Card and the owner's
// limit), read live from chain, and the owner's actions: change the limit, stop or restore lending a fact to a shop,
// fund, revoke. A demo owner's transactions are signed here; a wallet owner gets WalletTx payloads to sign in the
// browser, and the contract itself refuses anyone but the registry owner (gate 0: -7201 Unauthorized).
import { getSignature, AccountAddress } from '../../../spike/sdk.mjs';
import {
  ccdText, consentKeyOf, LIMIT_KEY, limitValue, metadataText, microCcdOf, parseLimit, WITHDRAWN,
} from '../../../../packages/withheld-shop/index.mjs';
import { claimIndex } from './accounts.mjs';
import { CARD_VERSIONS, cardBytes } from './card.mjs';
import { proxy } from '../../../spike/lib.mjs';
import { accountFromKey, balanceOf, CIS8004, deployAccount, globalOf, mintedTokenId, sendTransfer, sendUpdate, waitFinal } from './chain.mjs';
import { AuthError } from './owners.mjs';

export const WALLET_INDEX_KEY = 'withheld.walletIndex';
const TESTNET_GENESIS = '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';
const LEGACY_CONSENT = { 1799: { wine: 'sameHands.consent.wine' } }; // Agent 1799's consent key from before the rename
export const consentKeysFor = (shop, agentId) => [consentKeyOf(shop), ...(LEGACY_CONSENT[agentId]?.[shop] ? [LEGACY_CONSENT[agentId][shop]] : [])];

const hex = (text) => Buffer.from(text, 'utf8').toString('hex');
const u64 = (n) => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(n));
  return b;
};
const accountBytes = (address) => Buffer.from(AccountAddress.fromBase58(address).decodedAddress);

// What Concordium Wallet for Web's sendTransaction needs for a contract update. The parameter goes as a hex string with
// a ByteArray(n) type schema (tag 0x1e, u32 length), which the SDK's serializeTypeValue turns into exactly these bytes.
export function walletTx(built, label) {
  const bytes = built.parameter_hex.length / 2;
  const schema = Buffer.alloc(5);
  schema[0] = 0x1e;
  schema.writeUInt32LE(bytes, 1);
  return {
    type: 'update', label, sender: built.sender,
    contract: built.contract_address, receiveName: built.receive_name, maxEnergy: built.suggested_energy, amountMicroCcd: '0',
    parameter: { hex: built.parameter_hex, json: built.parameter_hex, schema: schema.toString('base64'), schemaType: 'TypeSchema' },
  };
}

// Limits a demo deploy accepts (test CCD, but the treasury and the sponsor are shared by every judge).
export const MAX_PER_PAYMENT_CCD = 100n;
export const MAX_PER_DAY_CCD = 1000n;
// What a new agent's wallet gets: from a demo owner's own CCD up to OWNER_FUND_MAX, from the treasury a fixed amount.
const OWNER_FUND_MAX = 200_000_000n;
export const TREASURY_FUND_CCD = '50';
export const TREASURY_FLOOR_CCD = '2000';
export const RESERVATION_TTL_MS = 3600_000;

function limitInput({ perPaymentCcd, perDayCcd }) {
  const bad = new AuthError(400, `Send perPaymentCcd and perDayCcd in CCD, with 0 < per payment ≤ per day, at most ${MAX_PER_PAYMENT_CCD} a payment and ${MAX_PER_DAY_CCD} a day.`);
  let value;
  try {
    value = limitValue({ perPaymentCcd, perDayCcd });
  } catch {
    throw bad;
  }
  const [perPayment, perDay] = value.split('/').map(microCcdOf);
  if (perPayment > MAX_PER_PAYMENT_CCD * 1_000_000n || perDay > MAX_PER_DAY_CCD * 1_000_000n) throw bad;
  return value;
}

// The wallet's own public key, read from its on-chain credential and kept (a key doesn't change); null when it can't be
// read. The agent's hand is drawn from it on every page.
const walletKeyOf = async (ctx, wallet) => (ctx.accountKey ? ctx.accountKey(wallet) : null);

// Live view of one agent, all from chain. Fields the registry can't answer are null.
export async function agentView(ctx, agentId, { shops = Object.keys(ctx.shops) } = {}) {
  const id = Number(agentId);
  const settle = (p) => p.then((v) => v, () => undefined);
  const [record, active, limitText, walletIndexText, badge, ...consents] = await Promise.all([
    settle(ctx.read('agent_of', { token_id: id })),
    settle(ctx.read('is_active', { token_id: id })),
    settle(metadataText(ctx.read, id, LIMIT_KEY)),
    settle(metadataText(ctx.read, id, WALLET_INDEX_KEY)),
    settle(ctx.read('token_address', { contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: id })),
    ...shops.map((s) => settle(Promise.all(consentKeysFor(s, id).map((k) => metadataText(ctx.read, id, k))))),
  ]);
  if (active && active.exists === false) return null;
  let limit = null;
  try {
    if (limitText) {
      const l = parseLimit(limitText);
      limit = { perPaymentCcd: ccdText(l.perPaymentMicroCcd), perDayCcd: ccdText(l.perDayMicroCcd), currency: 'CCD' };
    }
  } catch { /* an unreadable limit shows as none; the shop refuses then */ }
  const wallet = record?.agent_wallet ?? null;
  const [balance, publicKey] = wallet ? await Promise.all([settle(balanceOf(wallet)), settle(walletKeyOf(ctx, wallet))]) : [];
  // A revoke clears the registered wallet; the agent's hand still comes from its (derived, then proven) wallet's own key.
  const revokedWallet = !wallet && active?.status === 'Revoked' && walletIndexText
    ? await settle(agentWalletAccount(ctx, { agentId: id, walletIndex: Number(walletIndexText), wallet: null, status: 'Revoked' })) : null;
  const walletPublicKey = publicKey ?? (revokedWallet ? await settle(walletKeyOf(ctx, revokedWallet.address)) : null) ?? null;
  return {
    agentId: id,
    name: `Agent ${id}`,
    badge: badge?.token_address ?? null,
    status: active?.status ?? null,
    owner: record?.owner_account ?? null,
    wallet,
    walletIndex: walletIndexText ? Number(walletIndexText) : null,
    walletBalanceCcd: balance != null ? ccdText(balance) : null,
    walletPublicKey,
    limit,
    consent: Object.fromEntries(shops.map((s, i) => [s, consents[i] ? consents[i].every((v) => v === null || v === '') : null])),
    card: record?.agent_uri ? { url: record.agent_uri, sha256: record.metadata_hash ?? record.metadata_hash_hex ?? null } : null,
    readAt: new Date().toISOString(),
  };
}

async function requireOwner(ctx, owner, agentId) {
  const record = await ctx.read('agent_of', { token_id: Number(agentId) }).catch(() => null);
  if (!record) throw new AuthError(404, `The Agent Registry has no Agent ${agentId}.`);
  if (record.owner_account !== owner.account) throw new AuthError(403, `Agent ${agentId} belongs to another owner.`);
  return record;
}

// The 162-byte message the new wallet's key signs for setAgentWallet; rebuilt locally so the key never signs bytes it
// didn't check (same layout as app/spike/07-agent-wallet.mjs).
async function walletSignature(ctx, { agentId, owner, wallet, walletKey }) {
  const deadline = Date.now() + 10 * 60_000;
  const { wallet_set_nonce: nonce } = await ctx.read('get_agent_wallet_nonce', { token_id: agentId });
  const canonical = await ctx.read('set_agent_wallet_canonical_bytes', { token_id: agentId, new_wallet: wallet, deadline_unix_ms: deadline });
  const expected = Buffer.concat([
    Buffer.from('CIS-8004/v1/setAgentWallet'), u64(agentId), accountBytes(owner), accountBytes(wallet),
    u64(nonce), u64(deadline), u64(CIS8004.index), u64(CIS8004.subindex), Buffer.from(TESTNET_GENESIS, 'hex'),
  ]);
  if (canonical.bytes_hex !== expected.toString('hex')) throw new Error('the registry’s setAgentWallet bytes differ from the documented layout');
  return { deadline, signature: (await getSignature(expected, walletKey)).toString('hex') };
}

const agentWalletOf = (ctx, index, global) => accountFromKey(ctx.ids.agent.signingKey(index), ctx.ids.agent.addressOf(index, global));

// The three builds after the mint: wallet, card, both signed by the owner. -> { setWallet, setUri, card }.
async function afterMint(ctx, { agentId, owner, wallet }) {
  const { deadline, signature } = await walletSignature(ctx, { agentId, owner, wallet: wallet.address, walletKey: wallet.signingKey });
  const { token_address: badge } = await ctx.read('token_address', { contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: agentId });
  const card = cardBytes({ agentId, badge, owner, wallet: wallet.address, base: ctx.publicUrl });
  const [setWallet, setUri] = await Promise.all([
    ctx.read('build_set_agent_wallet', { token_id: agentId, new_wallet: wallet.address, deadline_unix_ms: deadline, signature_hex: signature, sender: owner }),
    ctx.read('build_set_agent_uri', { token_id: agentId, agent_uri: card.url, metadata_hash_hex: card.sha256, sender: owner }),
  ]);
  return { setWallet, setUri, card, badge };
}

const registerBuild = (ctx, owner, limit, walletIndex) => ctx.read('build_register', {
  sender: owner,
  initial_metadata: [{ key: LIMIT_KEY, value_hex: hex(limit) }, { key: WALLET_INDEX_KEY, value_hex: hex(String(walletIndex)) }],
});

// Demo owner: everything signed here. Streams steps through onStep. -> AgentView.
export async function createAgentDemo(ctx, owner, { perPaymentCcd, perDayCcd, fundCcd }, { onStep = () => {} } = {}) {
  const limit = limitInput({ perPaymentCcd, perDayCcd });
  let fund;
  try {
    fund = microCcdOf(fundCcd ?? limit.split('/')[1]);
  } catch {
    throw new AuthError(400, 'Send fundCcd in CCD.');
  }
  if (fund > OWNER_FUND_MAX) fund = OWNER_FUND_MAX;
  const global = await globalOf();
  const walletIndex = await claimIndex(ctx.ids.agent, ctx.store, `agent wallet for ${owner.account}`, ctx.caps.agents);
  const wallet = agentWalletOf(ctx, walletIndex, global);

  onStep({ id: 'wallet', status: 'started', label: `The agent’s own new wallet (agent identity, credential ${walletIndex})` });
  onStep({ id: 'register', status: 'started', label: 'Register in the Agent Registry, with your limit' });
  const [deployed, registered] = await Promise.all([
    deployAccount(ctx.ids.agent, walletIndex).then(async (d) => { await waitFinal(d.hash); return d; }),
    registerBuild(ctx, owner.account, limit, walletIndex).then((b) => sendUpdate(owner.signer, b)).then(async (h) => ({ hash: h, final: await waitFinal(h) })),
  ]);
  onStep({ id: 'wallet', status: 'done', label: `The agent’s wallet ${deployed.address}`, tx: deployed.hash });
  const agentId = mintedTokenId(registered.final);
  onStep({ id: 'register', status: 'done', label: `Registered as Agent ${agentId}`, tx: registered.hash, agentId });

  onStep({ id: 'bind', status: 'started', label: 'Bind the wallet, pin the Agent Card, fund the wallet' });
  const { setWallet, setUri, card } = await afterMint(ctx, { agentId, owner: owner.account, wallet });
  const walletTxHash = await sendUpdate(owner.signer, setWallet);
  const uriTxHash = await sendUpdate(owner.signer, setUri);
  const fundTxHash = await sendTransfer(owner.signer, wallet.address, fund);
  await Promise.all([waitFinal(walletTxHash), waitFinal(uriTxHash), waitFinal(fundTxHash)]);
  onStep({ id: 'bind', status: 'done', label: `Wallet bound, card pinned (${card.sha256.slice(0, 12)}…), ${ccdText(fund)} CCD sent`, txs: { setAgentWallet: walletTxHash, setAgentURI: uriTxHash, fund: fundTxHash } });

  return { agent: await agentView(ctx, agentId), txs: { deployWallet: deployed.hash, register: registered.hash, setAgentWallet: walletTxHash, setAgentURI: uriTxHash, fund: fundTxHash } };
}

// Wallet owner, step 1: claim the agent's wallet index and return the register transaction to sign. The wallet itself
// is deployed at attach, once the owner has registered. The reservation is a sealed token; nothing else is stored.
export async function prepareWalletAgent(ctx, owner, { perPaymentCcd, perDayCcd }) {
  const limit = limitInput({ perPaymentCcd, perDayCcd });
  const walletIndex = await claimIndex(ctx.ids.agent, ctx.store, `agent wallet for ${owner.account}`, ctx.caps.agents);
  const wallet = ctx.ids.agent.addressOf(walletIndex, await globalOf());
  const reservation = ctx.tokens.seal('reservation', { owner: owner.account, walletIndex, wallet, limit, at: new Date().toISOString() });
  return { reservation, wallet, walletTx: walletTx(await registerBuild(ctx, owner.account, limit, walletIndex), 'Register your agent') };
}

// Treasury funding for a wallet owner's agent: a fixed amount, once per wallet (the wallet's chain history must show no
// earlier transfer from the treasury), only while the treasury is above its floor, and at most `perHour` fundings an
// hour across the deploy (a store-backed counter). Once per wallet is also claimed in the store (a write-once key)
// before the send: the chain history only shows a transfer once it is final, and a fast repeat attach comes sooner.
// Submitted, not awaited. -> tx hash or null; onSkip says why it's null: 'funded' (the treasury funded or is funding
// this wallet) or 'unfunded' (anything else: no treasury, the floor, the cap, a failed read, claim or send).
export async function treasuryFund({ treasury, wallet, perHour }, { balanceOf: balance = balanceOf, receivedFrom, bump, send, store, onSkip = () => {} }) {
  const skip = (why) => {
    onSkip(why);
    return null;
  };
  if (!treasury) return skip('unfunded');
  const amount = microCcdOf(TREASURY_FUND_CCD);
  const [left, earlier] = await Promise.all([balance(treasury.address).catch(() => null), receivedFrom(wallet, treasury.address).catch(() => null)]);
  if (earlier === true) return skip('funded');
  if (left === null || left < microCcdOf(TREASURY_FLOOR_CCD) || earlier !== false) return skip('unfunded');
  try {
    if (!(await store.put(`treasury/funded/${wallet}`, { at: new Date().toISOString() }, { ttlSeconds: 7 * 86400 }))) return skip('funded');
    await bump('treasury fundings', perHour);
  } catch {
    return skip('unfunded');
  }
  return send(treasury, wallet, amount).catch(() => skip('unfunded'));
}

// Has `wallet` ever received a transfer from `from`? From the wallet proxy's list of its transactions.
async function receivedFrom(wallet, from) {
  const { status, body } = await proxy(`/v1/accTransactions/${wallet}?order=ascending&limit=100`);
  if (status !== 200) throw new Error(`wallet proxy ${status}`);
  return (body.transactions ?? []).some((t) => t.details?.transferSource === from && t.details?.outcome === 'success');
}

// Wallet owner, step 2: after the browser's register finalized. Checks the mint, deploys the agent's wallet if it isn't
// on chain yet, returns the wallet and card transactions to sign, and funds the wallet from the demo treasury.
// Repeating it for the same register is harmless: the deploy and the funding happen once. A reservation lasts 1 hour.
export async function attachWalletAgent(ctx, owner, { reservation, txHash }, { onStep = () => {} } = {}) {
  const r = ctx.tokens.open('reservation', reservation);
  // Codes the owner page acts on: each means this register can't be finished, so it offers Create agent again.
  if (!r || r.owner !== owner.account) throw new AuthError(400, 'Unknown reservation.', 'mismatch');
  if (!(Date.now() - Date.parse(r.at) <= RESERVATION_TTL_MS)) throw new AuthError(400, 'This reservation expired. Start the agent again.', 'expired');
  if (!/^[0-9a-f]{64}$/.test(txHash ?? '')) throw new AuthError(400, 'Send the register transaction hash.', 'mismatch');
  onStep({ id: 'register', status: 'started', label: 'Waiting for your registration to finalize', tx: txHash });
  const final = await waitFinal(txHash, { timeoutMs: 60_000 }).catch((err) => {
    throw err.final
      ? new AuthError(400, 'The chain rejected the register transaction.', 'rejected')
      : new AuthError(400, 'The register transaction didn’t finalize in time.', 'unfinalized');
  });
  if (final.sender !== owner.account || final.trace?.[0]?.receiveName !== 'CIS-8004.register') throw new AuthError(403, 'That isn’t your register transaction.', 'mismatch');
  const agentId = mintedTokenId(final);
  if ((await metadataText(ctx.read, agentId, WALLET_INDEX_KEY)) !== String(r.walletIndex)) throw new AuthError(403, 'The registered agent doesn’t carry this reservation’s wallet.', 'mismatch');
  onStep({ id: 'register', status: 'done', label: `Registered as Agent ${agentId}`, tx: txHash, agentId });
  const wallet = agentWalletOf(ctx, r.walletIndex, await globalOf());
  let deployTx = null;
  if ((await balanceOf(wallet.address)) === null) {
    onStep({ id: 'wallet', status: 'started', label: `The agent’s own new wallet (credential ${r.walletIndex})` });
    deployTx = (await deployAccount(ctx.ids.agent, r.walletIndex)).hash;
    await waitFinal(deployTx);
    onStep({ id: 'wallet', status: 'done', label: `The agent’s wallet ${wallet.address}`, tx: deployTx });
  }
  const { setWallet, setUri, card } = await afterMint(ctx, { agentId, owner: owner.account, wallet });
  let skipped = null;
  const fundTx = await treasuryFund(
    { treasury: await ctx.treasury().catch(() => null), wallet: wallet.address, perHour: ctx.caps.treasuryFundingsPerHour },
    { receivedFrom, bump: (kind, cap) => ctx.budget.bump(kind, cap), send: sendTransfer, store: ctx.store, onSkip: (why) => { skipped = why; } },
  );
  if (fundTx) onStep({ id: 'fund', status: 'done', label: `${TREASURY_FUND_CCD} CCD from the demo treasury, sent`, tx: fundTx });
  else if (skipped === 'unfunded') onStep({ id: 'fund', status: 'done', label: 'The demo treasury couldn’t fund it just now. Send it test CCD under Fund.' });
  return {
    agentId, wallet: wallet.address, deployTx, card: { url: card.url, sha256: card.sha256 },
    fundTx, fundedBy: fundTx ? `Withheld demo treasury (testnet), ${TREASURY_FUND_CCD} CCD` : null,
    walletTxs: await walletTxsLeft(ctx, agentId, { wallet: wallet.address, card, setWallet, setUri }),
  };
}

// The bind and the pin the registry doesn't show yet: a repeat attach (the owner's Finish) never asks for one twice.
export async function walletTxsLeft(ctx, agentId, { wallet, card, setWallet, setUri }) {
  const record = await ctx.read('agent_of', { token_id: agentId }).catch(() => null);
  const pinned = record?.agent_uri === card.url && (record.metadata_hash_hex ?? record.metadata_hash) === card.sha256;
  return [
    record?.agent_wallet === wallet ? null : walletTx(setWallet, 'Bind the agent’s wallet'),
    pinned ? null : walletTx(setUri, 'Pin the Agent Card'),
  ].filter(Boolean);
}

// One owner-signed registry write: demo -> signed and finalized here; wallet -> the payload.
async function ownerWrite(ctx, owner, built, label, onStep) {
  if (owner.kind !== 'demo') return { walletTx: walletTx(built, label) };
  onStep({ id: 'write', status: 'started', label });
  const hash = await sendUpdate(owner.signer, built);
  const final = await waitFinal(hash);
  onStep({ id: 'write', status: 'done', label, tx: hash });
  return { tx: hash, costCcd: ccdText(final.cost) };
}

export async function setLimit(ctx, owner, agentId, input, { onStep = () => {} } = {}) {
  const limit = limitInput(input);
  await requireOwner(ctx, owner, agentId);
  const built = await ctx.read('build_set_metadata', { token_id: Number(agentId), key: LIMIT_KEY, value_hex: hex(limit), sender: owner.account });
  const [perPaymentCcd, perDayCcd] = limit.split('/');
  return { limit: { perPaymentCcd, perDayCcd, currency: 'CCD' }, ...(await ownerWrite(ctx, owner, built, `Set the limit to ${perPaymentCcd} CCD a payment, ${perDayCcd} CCD a day`, onStep)) };
}

export async function setConsent(ctx, owner, agentId, { shop, lend }, { onStep = () => {} } = {}) {
  const policy = ctx.shops[shop]?.policy;
  if (!policy || typeof lend !== 'boolean') throw new AuthError(400, `Send { shop: ${Object.keys(ctx.shops).map((s) => `"${s}"`).join(' | ')}, lend: true | false }.`);
  await requireOwner(ctx, owner, agentId);
  const built = await ctx.read('build_set_metadata', { token_id: Number(agentId), key: consentKeyOf(shop), value_hex: lend ? '' : hex(WITHDRAWN), sender: owner.account });
  const label = lend ? `Lend ‘${policy.fact}’ to the ${policy.name} again` : `Stop lending ‘${policy.fact}’ to the ${policy.name}`;
  return { shop, lend, ...(await ownerWrite(ctx, owner, built, label, onStep)) };
}

export async function revokeAgent(ctx, owner, agentId, _input = {}, { onStep = () => {} } = {}) {
  await requireOwner(ctx, owner, agentId);
  const built = await ctx.read('build_revoke', { token_id: Number(agentId), reason: 'Owner revoked this agent', sender: owner.account });
  return { revoked: true, ...(await ownerWrite(ctx, owner, built, `Revoke Agent ${agentId} (permanent)`, onStep)) };
}

export async function fundAgent(ctx, owner, agentId, { amountCcd }, { onStep = () => {} } = {}) {
  const record = await requireOwner(ctx, owner, agentId);
  let micro;
  try {
    micro = microCcdOf(amountCcd);
  } catch {
    throw new AuthError(400, 'Send amountCcd.');
  }
  if (micro <= 0n || micro > 1_000_000_000n) throw new AuthError(400, 'Send between 0 and 1000 CCD.');
  if (!record.agent_wallet) throw new AuthError(409, `Agent ${agentId} has no wallet.`);
  if (owner.kind !== 'demo') return { walletTx: { type: 'transfer', label: `Send ${ccdText(micro)} CCD to Agent ${agentId}’s wallet`, sender: owner.account, to: record.agent_wallet, microCcd: String(micro) } };
  onStep({ id: 'fund', status: 'started', label: `Send ${ccdText(micro)} CCD to Agent ${agentId}’s wallet` });
  const hash = await sendTransfer(owner.signer, record.agent_wallet, micro);
  await waitFinal(hash);
  onStep({ id: 'fund', status: 'done', label: `Sent ${ccdText(micro)} CCD`, tx: hash });
  return { tx: hash };
}

// The owner's agents, newest first, read live: the registry's indexer lists them (agents_by_owner), at most `limit`.
export async function agentsOf(ctx, owner, { limit = 10 } = {}) {
  const listed = await ctx.read('agents_by_owner', { owner_account: owner.account, limit: 50 }).catch(() => null);
  const ids = (listed?.agents ?? []).map((a) => Number(a.token_id)).filter(Number.isInteger).sort((a, b) => b - a).slice(0, limit);
  return (await Promise.all(ids.map((id) => agentView(ctx, id)))).filter(Boolean);
}

// The Agent Card bytes for an agent, if this deploy can serve the ones pinned on chain: the bytes are rebuilt from public
// facts (each card description version, and the wallet derived from withheld.walletIndex or the registry's wallet) and
// served only when their SHA-256 is the pinned one. -> { bytes } | null. Throws when the registry can't be read.
export async function cardFor(ctx, agentId) {
  const id = Number(agentId);
  const [record, badge, walletIndex] = await Promise.all([
    ctx.read('agent_of', { token_id: id }),
    ctx.read('token_address', { contract_index: CIS8004.index, contract_subindex: CIS8004.subindex, token_id: id }),
    ctx.read('get_metadata', { token_id: id, key: WALLET_INDEX_KEY }),
  ]);
  const pinned = record?.metadata_hash_hex;
  if (!record?.owner_account || !badge?.token_address || !pinned) return null;
  const index = walletIndex?.value_hex ? Number(Buffer.from(walletIndex.value_hex, 'hex').toString('utf8')) : NaN;
  const wallets = new Set([record.agent_wallet, Number.isInteger(index) && ctx.ids ? ctx.ids.agent.addressOf(index, await globalOf()) : null].filter(Boolean));
  for (const wallet of wallets) {
    for (const version of CARD_VERSIONS) {
      const card = cardBytes({ agentId: id, badge: badge.token_address, owner: record.owner_account, wallet, base: ctx.publicUrl, version });
      if (card.sha256 === pinned) return card;
    }
  }
  return null;
}

// The agent wallet's signing account, from the agents identity and the index on chain. Never the treasury's or a
// sponsor's index. With a registered wallet, the index must derive exactly it. A revoke clears the registered wallet:
// then the derived wallet must appear in the agent's own AgentWalletSet history (the agent can still try to pay from
// it, and the shop refuses it).
export async function agentWalletAccount(ctx, view) {
  if (!Number.isInteger(view?.walletIndex) || !ctx.ids) return null;
  if ((ctx.reservedAgentIndexes ?? [0]).includes(view.walletIndex)) return null;
  const account = agentWalletOf(ctx, view.walletIndex, await globalOf());
  if (view.wallet) return account.address === view.wallet ? account : null;
  if (view.status !== 'Revoked') return null;
  const history = await ctx.read('agent_history', { token_id: view.agentId, limit: 200 }).catch(() => null);
  return walletsSetIn(history).includes(account.address) ? account : null;
}

// AgentWalletSet events: f5 | 08 + u64 token id | 01 | 32-byte account | u64 block time. -> base58 addresses.
export function walletsSetIn(history) {
  return (history?.events ?? []).filter((e) => e.event_name === 'AgentWalletSet').map((e) => {
    const b = Buffer.from(e.payload?.raw_hex ?? '', 'hex');
    return b[0] === 0xf5 && b[1] === 0x08 && b[10] === 1 && b.length >= 43 ? AccountAddress.toBase58(AccountAddress.fromBuffer(b.subarray(11, 43))) : null;
  }).filter(Boolean);
}
