// Agents: create (register in the CIS-8004 Agent Registry with its own new wallet, a pinned Agent Card and the owner's
// limit), read live from chain, and the owner's actions: change the limit, stop or restore lending a fact to a shop,
// fund, revoke. A demo owner's transactions are signed here; a wallet owner gets WalletTx payloads to sign in the
// browser, and the contract itself refuses anyone but the registry owner (gate 0: -7201 Unauthorized).
import { randomBytes } from 'node:crypto';
import { getSignature, AccountAddress } from '../../../spike/sdk.mjs';
import {
  ccdText, consentKeyOf, LIMIT_KEY, limitValue, metadataText, microCcdOf, parseLimit, WITHDRAWN,
} from '../../../../packages/withheld-shop/index.mjs';
import { claimIndex } from './accounts.mjs';
import { cardBytes } from './card.mjs';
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

function limitInput({ perPaymentCcd, perDayCcd }) {
  try {
    return limitValue({ perPaymentCcd, perDayCcd });
  } catch {
    throw new AuthError(400, 'Send perPaymentCcd and perDayCcd as CCD amounts, with 0 < per payment ≤ per day.');
  }
}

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
  const balance = wallet ? await settle(balanceOf(wallet)) : undefined;
  return {
    agentId: id,
    name: `Agent ${id}`,
    badge: badge?.token_address ?? null,
    status: active?.status ?? null,
    owner: record?.owner_account ?? null,
    wallet,
    walletIndex: walletIndexText ? Number(walletIndexText) : null,
    walletBalanceCcd: balance != null ? ccdText(balance) : null,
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
  const fund = microCcdOf(fundCcd ?? limit.split('/')[1]);
  const global = await globalOf();
  const walletIndex = await claimIndex(ctx.ids.agent, ctx.store, `agent wallet for ${owner.account}`);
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

  await ctx.store.put(`owners/${owner.account}/agents/${agentId}`, {
    agentId, walletIndex, createdAt: new Date().toISOString(),
    txs: { deployWallet: deployed.hash, register: registered.hash, setAgentWallet: walletTxHash, setAgentURI: uriTxHash, fund: fundTxHash },
  });
  return { agent: await agentView(ctx, agentId), txs: { deployWallet: deployed.hash, register: registered.hash, setAgentWallet: walletTxHash, setAgentURI: uriTxHash, fund: fundTxHash } };
}

// Wallet owner, step 1: the server deploys the agent's wallet and returns the register transaction to sign.
export async function prepareWalletAgent(ctx, owner, { perPaymentCcd, perDayCcd }) {
  const limit = limitInput({ perPaymentCcd, perDayCcd });
  const global = await globalOf();
  const walletIndex = await claimIndex(ctx.ids.agent, ctx.store, `agent wallet for ${owner.account}`);
  const wallet = agentWalletOf(ctx, walletIndex, global);
  const deployed = await deployAccount(ctx.ids.agent, walletIndex);
  await waitFinal(deployed.hash);
  const reservation = randomBytes(12).toString('hex');
  await ctx.store.put(`reservations/${reservation}`, { owner: owner.account, walletIndex, wallet: wallet.address, limit, deployTx: deployed.hash, at: new Date().toISOString() });
  return { reservation, wallet: wallet.address, deployTx: deployed.hash, tx: walletTx(await registerBuild(ctx, owner.account, limit, walletIndex), 'Register your agent') };
}

// Wallet owner, step 2: after the browser's register finalized. Checks the mint, then returns the wallet and card
// transactions to sign, and funds the agent's wallet from the demo treasury.
export async function attachWalletAgent(ctx, owner, { reservation, txHash }) {
  const r = /^[0-9a-f]{24}$/.test(reservation ?? '') ? await ctx.store.get(`reservations/${reservation}`) : null;
  if (!r || r.owner !== owner.account) throw new AuthError(400, 'Unknown reservation.');
  if (!/^[0-9a-f]{64}$/.test(txHash ?? '')) throw new AuthError(400, 'Send the register transaction hash.');
  const final = await waitFinal(txHash, { timeoutMs: 60_000 }).catch((err) => { throw new AuthError(400, `The register transaction didn’t finalize: ${err.message}`); });
  if (final.sender !== owner.account || final.trace?.[0]?.receiveName !== 'CIS-8004.register') throw new AuthError(403, 'That isn’t your register transaction.');
  const agentId = mintedTokenId(final);
  if ((await metadataText(ctx.read, agentId, WALLET_INDEX_KEY)) !== String(r.walletIndex)) throw new AuthError(403, 'The registered agent doesn’t carry this reservation’s wallet.');
  if (!(await ctx.store.put(`reservations-used/${reservation}`, { agentId }))) throw new AuthError(409, 'This reservation was already used.');
  const wallet = agentWalletOf(ctx, r.walletIndex, await globalOf());
  const { setWallet, setUri, card } = await afterMint(ctx, { agentId, owner: owner.account, wallet });
  let fundTx = null;
  if (ctx.treasury) {
    fundTx = await sendTransfer(ctx.treasury, wallet.address, microCcdOf(r.limit.split('/')[1]));
  }
  await ctx.store.put(`owners/${owner.account}/agents/${agentId}`, { agentId, walletIndex: r.walletIndex, createdAt: new Date().toISOString(), txs: { register: txHash, fund: fundTx } });
  return {
    agentId, wallet: wallet.address, card: { url: card.url, sha256: card.sha256 }, fundTx, fundedBy: fundTx ? 'Withheld demo treasury (testnet)' : null,
    txs: [walletTx(setWallet, 'Bind the agent’s wallet'), walletTx(setUri, 'Pin the Agent Card')],
  };
}

// One owner-signed registry write: demo -> signed and finalized here; wallet -> the payload.
async function ownerWrite(ctx, owner, built, label, onStep) {
  if (owner.kind !== 'demo') return { tx: walletTx(built, label) };
  onStep({ id: 'write', status: 'started', label });
  const hash = await sendUpdate(owner.signer, built);
  const final = await waitFinal(hash);
  onStep({ id: 'write', status: 'done', label, tx: hash });
  return { hash, costCcd: ccdText(final.cost) };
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

export async function revokeAgent(ctx, owner, agentId, { onStep = () => {} } = {}) {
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
  if (owner.kind !== 'demo') return { tx: { type: 'transfer', label: `Send ${ccdText(micro)} CCD to Agent ${agentId}’s wallet`, to: record.agent_wallet, microCcd: String(micro) } };
  onStep({ id: 'fund', status: 'started', label: `Send ${ccdText(micro)} CCD to Agent ${agentId}’s wallet` });
  const hash = await sendTransfer(owner.signer, record.agent_wallet, micro);
  await waitFinal(hash);
  onStep({ id: 'fund', status: 'done', label: `Sent ${ccdText(micro)} CCD`, tx: hash });
  return { hash };
}

// The agents this owner created here (newest first), each read live.
export async function agentsOf(ctx, owner) {
  const keys = await ctx.store.list(`owners/${owner.account}/agents/`);
  const ids = keys.map((k) => Number(k.split('/').pop())).filter(Number.isInteger).sort((a, b) => b - a);
  return Promise.all(ids.map((id) => agentView(ctx, id)));
}

// The agent wallet's signing account, from the agent identity and the index on chain. Refuses an agent whose
// registered wallet isn't the one the index derives (so only our agents' wallets are ever signed for). A revoke clears
// the registered wallet; the agent can still try to pay from the derived one, and the shop refuses it.
export async function agentWalletAccount(ctx, view) {
  if (!Number.isInteger(view?.walletIndex) || !ctx.ids) return null;
  if (!view.wallet && view.status !== 'Revoked') return null;
  const account = agentWalletOf(ctx, view.walletIndex, await globalOf());
  return !view.wallet || account.address === view.wallet ? account : null;
}
