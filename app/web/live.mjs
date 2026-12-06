// The real Concordium testnet side of the app. Everything comes from app/spike; nothing here re-implements it.
// Keys are read from the spike secrets directory inside the spike modules and never leave this process.
import fs from 'node:fs';
import { account, post, signDeposit as harnessSign } from '../spike/deposit-harness.mjs';
import { explorerTx, proxyOk, waitFinalized } from '../spike/lib.mjs';
import { checkBadge, mcp } from '../spike/mcp.mjs';
import { addressOf, badgeOf, CIS8004, signUpdate, submitRaw } from '../spike/registry.mjs';
import { loadAccount } from '../spike/x402-https.mjs';

const settled = async (work) => {
  try {
    return { ok: true, value: await work() };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

export function liveDeps({ agentId, walletRole, amountMicroCcd, runLog }) {
  const wallet = loadAccount(walletRole); // only the address and public key are kept below
  const agentKeyHex = wallet.publicKey;
  const walletAddress = wallet.address;
  const broker = loadAccount('sponsor'); // our broker is also the x402 fee sponsor
  const brokerKeyHex = broker.publicKey;
  const id = { token_id: agentId };

  // Each read stands alone: one that fails shows as unavailable, the others still show.
  async function readStatus() {
    const [state, registered, badge] = await Promise.all([
      settled(() => mcp('is_active', id)), settled(() => mcp('get_agent_wallet', id)), settled(() => badgeOf(agentId)),
    ]);
    const [record, badgeCheck, balance] = await Promise.all([
      badge.ok ? settled(() => mcp('agent_by_token_address', { token_address: badge.value })) : badge,
      badge.ok ? settled(() => checkBadge(badge.value)) : badge,
      settled(() => account(walletAddress)),
    ]);
    const unavailable = Object.entries({ is_active: state, get_agent_wallet: registered, token_address: badge, agent_by_token_address: record, 'check-badge': badgeCheck, wallet_balance: balance })
      .filter(([, r]) => !r.ok).map(([name, r]) => ({ read: name, error: r.error.slice(0, 200) }));
    const registeredWallet = registered.ok ? registered.value.agent_wallet ?? null : null;
    return {
      agentId,
      readAt: new Date().toISOString(),
      // is_active is the status. check-badge answers HTTP 200 for a revoked agent too, so its code is never used.
      registryStatus: state.ok ? (state.value.exists ? state.value.status : 'not registered') : null,
      active: state.ok ? state.value.active === true : null,
      badge: badge.ok ? badge.value : null,
      badgeValid: badgeCheck.ok ? badgeCheck.value.body?.badge_valid ?? null : null,
      registeredAt: record.ok ? record.value.registered_at ?? null : null,
      revokedAt: record.ok ? record.value.revoked_at ?? null : null,
      registeredWallet,
      payingWallet: walletAddress,
      payingWalletIsRegistered: registeredWallet === null ? null : registeredWallet === walletAddress,
      walletMicroCcd: balance.ok ? balance.value.microCcd : null,
      unavailable,
    };
  }

  // The agent's side: the same x402 client, memo and spend cap as the gate runs.
  async function signDeposit() {
    const signed = await harnessSign(agentId, walletRole, amountMicroCcd);
    return { headers: signed.headers, agentSignatureHex: signed.signatures.sender[0][0] };
  }

  // The owner's revoke, as in 09-revoke.mjs: built by the hosted registry, signed by the owner, sent through the wallet proxy.
  async function revoke() {
    const owner = addressOf('owner');
    const [record, state] = await Promise.all([mcp('agent_of', id), mcp('is_active', id)]);
    if (record?.owner_account !== owner) throw new Error(`agent ${agentId} is not owned by the owner account on file`);
    if (state.active !== true) throw new Error(`the registry already shows ${state.status}`);
    const built = await mcp('build_revoke', { token_id: agentId, reason: 'owner revoked in the one-page app', sender: owner });
    const { hash, raw } = await signUpdate('owner', built, CIS8004);
    const submittedAt = new Date().toISOString();
    await submitRaw(raw);
    const final = await waitFinalized(hash);
    if (final.outcome !== 'success') throw new Error(`revoke ${hash} finalized but was rejected: ${JSON.stringify(final.rejectReason)}`);
    return { transaction: hash, explorer: explorerTx(hash), submittedAt, finalizedSeenAt: new Date().toISOString(), costCcd: Number(final.cost) / 1e6 };
  }

  return {
    config: { agentId, amountMicroCcd },
    agentKeyHex,
    brokerKeyHex,
    brokerAddress: broker.address,
    readStatus,
    requestTerms: () => post(agentId),
    signDeposit,
    sendDeposit: (_, headers) => post(agentId, headers),
    revoke,
    // The wallet proxy's record of a finalized transaction: sender cost and the sponsor who paid the fee.
    readTransaction: (hash) => proxyOk(`/v0/submissionStatus/${hash}`),
    // Public values only: hashes, signatures, check results.
    log: (record) => fs.appendFileSync(runLog, `${JSON.stringify({ at: new Date().toISOString(), ...record })}\n`),
  };
}
