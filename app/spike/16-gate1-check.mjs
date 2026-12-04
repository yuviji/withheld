// Read-only check of gate 1: agent #1735's registered wallet is an unfunded account opened from its owner's own identity.
// Section 1 uses public data only. Section 2 needs the owner's seed, because the chain deliberately hides that link.
// Prints public data only.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { bls12_381 } from '@noble/curves/bls12-381';
import { AccountAddress } from '@concordium/web-sdk';
import { ConcordiumHdWallet, getAccountAddress } from '@concordium/web-sdk/wasm';
import { IDENTITY_INDEX, IP_IDENTITY, proxyOk, readSecret } from './lib.mjs';
import { checkBadge, mcp } from './mcp.mjs';
import { readRecord } from './registry.mjs';

const { tokenId, badge } = readRecord().registerA;
const { hash: setWalletTx } = readRecord()['setAgentWalletA-owner-wallet'];
const { deployTx, messageExpiry, contents } = JSON.parse(fs.readFileSync(new URL('./owner-wallet-credential.json', import.meta.url), 'utf8'));
const check = (label, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) process.exitCode = 1;
};

console.log('1. Public data');
const { agent_wallet: wallet } = await mcp('get_agent_wallet', { token_id: tokenId });
const agent = await mcp('agent_by_token_address', { token_address: badge });
console.log(JSON.stringify({ get_agent_wallet: wallet, agent_by_token_address: agent, checks: (await checkBadge(badge)).body.checks }, null, 1));
check('both registry reads return the same wallet, and the agent is Active', agent.agent_wallet === wallet && agent.status === 'Active');

const { finalizedBalance: b } = await proxyOk(`/v2/accBalance/${wallet}`);
console.log({ wallet, accountIndex: b.accountIndex, microCcd: b.accountAmount, nextNonce: b.accountNonce, tokens: b.accountTokens });
check('the wallet holds 0 CCD and has never sent a transaction', b.accountAmount === '0' && b.accountNonce === 1);

for (const tx of [deployTx, setWalletTx]) {
  const s = await proxyOk(`/v0/submissionStatus/${tx}`);
  check(`${tx} ${s.status}/${s.outcome}, ${Number(s.cost) / 1e6} CCD, block ${s.blockHashes[0]}`, s.status === 'finalized' && s.outcome === 'success');
}

// Serialise the credential deployment block item by hand and hash it, so a match ties the file to what is on chain.
const uint = (value, bytes) => {
  const buf = Buffer.alloc(bytes);
  buf.writeUIntBE(value, 0, bytes);
  return buf;
};
const hex = (value) => Buffer.from(value, 'hex');
const yearMonth = (value) => Buffer.concat([uint(Number(value.slice(0, 4)), 2), uint(Number(value.slice(4)), 1)]);
const keys = Object.entries(contents.credentialPublicKeys.keys);
const shares = Object.entries(contents.arData);
const proofs = hex(contents.proofs);
const blockItem = Buffer.concat([
  uint(1, 1), Buffer.alloc(2), uint(messageExpiry, 6), uint(1, 1), // credential deployment, u64 expiry, normal credential
  uint(keys.length, 1), ...keys.flatMap(([i, { verifyKey }]) => [uint(Number(i), 1), uint(0, 1), hex(verifyKey)]),
  uint(contents.credentialPublicKeys.threshold, 1),
  hex(contents.credId), uint(contents.ipIdentity, 4), uint(contents.revocationThreshold, 1),
  uint(shares.length, 2), ...shares.flatMap(([i, { encIdCredPubShare }]) => [uint(Number(i), 4), hex(encIdCredPubShare)]),
  yearMonth(contents.policy.validTo), yearMonth(contents.policy.createdAt), uint(0, 2), // no revealed attributes
  uint(proofs.length, 4), proofs,
]);
const rebuiltHash = createHash('sha256').update(blockItem).digest('hex');
check('owner-wallet-credential.json hashes to the finalized deployment transaction', rebuiltHash === deployTx);
check('the wallet address is derived from that credential', AccountAddress.toBase58(getAccountAddress(contents.credId)) === wallet);
console.log({ ipIdentity: contents.ipIdentity, policy: contents.policy, credId: contents.credId });

// The proxy returns each account's encryption key: the generator, then the account's credId (48 bytes each).
const onChainCredId = async (address) => (await proxyOk(`/v0/accEncryptionKey/${address}`)).accountEncryptionKey.slice(96);
const ownerCredId = await onChainCredId(agent.owner_account);
const walletCredId = await onChainCredId(wallet);
console.log({ ownerCredId, walletCredId });
check('on-chain credId of the wallet matches the credential', walletCredId === contents.credId);

console.log('\n2. Holder-side check, using the owner seed');
// credId = g^(1 / (prfKey + credNumber)). The PRF key belongs to one identity and is signed by the identity provider.
// So credId^(prfKey + credNumber) = g only for credentials of that identity. Done here with plain curve arithmetic.
const G1 = bls12_381.G1.ProjectivePoint;
const Fr = bls12_381.fields.Fr;
const g = G1.fromHex((await proxyOk('/v0/global')).value.onChainCommitmentKey.slice(0, 96));
const owner = ConcordiumHdWallet.fromHex(readSecret('owner.json').seedHex, 'Testnet');
const scalar = (bytes) => BigInt(`0x${bytes.toString('hex')}`);
const prfKey = scalar(owner.getPrfKey(IP_IDENTITY, IDENTITY_INDEX));
const belongs = (credId, credNumber) => G1.fromHex(credId).multiply(Fr.create(prfKey + BigInt(credNumber))).equals(g);

const { idCredPub } = readSecret('owner.identity.json').value.preIdentityObject;
check('the seed is the one behind the issued owner identity (idCredPub matches)',
  g.multiply(Fr.create(scalar(owner.getIdCredSec(IP_IDENTITY, IDENTITY_INDEX)))).toHex(true) === idCredPub);
check('owner account is credential 0 of that identity', belongs(ownerCredId, 0));
check('payment wallet is credential 1 of that identity', belongs(walletCredId, 1));
const otherCredId = await onChainCredId(readSecret('agent.json').address);
check('control: the old wallet (Testy Agent) is neither credential 0 nor 1', !belongs(otherCredId, 0) && !belongs(otherCredId, 1));
