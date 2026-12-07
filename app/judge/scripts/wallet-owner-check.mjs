// Checks the wallet-owner server path on testnet without the browser extension. This script plays the browser: it signs
// in with a Concordium ID proof and signs exactly the WalletTx payloads the API returns, rebuilding each parameter from
// its `json` and type `schema` with the SDK's serializeTypeValue, as Concordium Wallet for Web does. The account it
// stands in for is an existing demo-owner account of the demo-adult identity (keys from the secrets folder), so it runs
// on our machine only. Pick an index that is already on chain (the e2e's demo owners are).
//   node app/judge/scripts/wallet-owner-check.mjs <demo-adult credential index> [--base <url>]
// Against a protected Vercel preview, set VERCEL_BYPASS to its protection-bypass token.
import {
  AccountAddress, AccountTransactionType, buildBasicAccountSigner, CcdAmount, ContractAddress, Energy, getAccountTransactionHash,
  Parameter, ReceiveName, SequenceNumber, serializeAccountTransaction, serializeTypeValue, signTransaction, TransactionExpiry,
} from '../../spike/sdk.mjs';
import { proxyOk } from '../../spike/lib.mjs';
import { globalOf, submitRaw, waitFinal } from '../lib/product/chain.mjs';
import { loadIdentities } from '../lib/product/identities.mjs';
import { demoProve } from '../lib/product/owners.mjs';

const argv = process.argv.slice(2);
const credIndex = Number(argv[0]);
const baseAt = argv.indexOf('--base');
const BASE = (baseAt >= 0 ? argv[baseAt + 1] : argv.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:4430').replace(/\/$/, '');
const BYPASS = process.env.VERCEL_BYPASS ? { 'x-vercel-protection-bypass': process.env.VERCEL_BYPASS } : {};
if (!Number.isInteger(credIndex)) throw new Error('usage: wallet-owner-check.mjs <demo-adult credential index> [--base <url>]');
const ids = loadIdentities();
const global = await globalOf();
const account = ids.owner.addressOf(credIndex, global);
const signer = buildBasicAccountSigner(ids.owner.signingKey(credIndex));
const stand = { identityRef: ids.owner, credIndex, credId: ids.owner.credIdOf(credIndex, global) };
const say = (label, data) => console.log(`${label} ${JSON.stringify(data)}`);

// JSON, or the `done` result of an NDJSON stream.
async function api(path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...BYPASS, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if ((res.headers.get('content-type') ?? '').includes('ndjson')) {
    const events = (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
    for (const e of events) if (e.event === 'step' && e.status === 'done') say(`  step ${e.label}`, e.tx?.hash ?? '');
    const done = events.at(-1)?.result;
    if (!done?.ok) throw new Error(`${path} -> ${JSON.stringify(done)}`);
    return done;
  }
  const out = await res.json();
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${JSON.stringify(out)}`);
  return out;
}

// What the wallet does with a WalletTx: the parameter from json + schema, then sign and submit from the owner account.
async function send(tx, { wait = true } = {}) {
  if (tx.sender !== account) throw new Error('payload is for another sender');
  const bytes = serializeTypeValue(tx.parameter.json, Buffer.from(tx.parameter.schema, 'base64'));
  const parameterHex = Buffer.from(bytes.buffer ?? bytes).toString('hex');
  if (parameterHex !== tx.parameter.hex) throw new Error('schema serialization differs from the parameter');
  const { nonce } = await proxyOk(`/v0/accNonce/${account}`);
  const transaction = {
    type: AccountTransactionType.Update,
    header: { sender: AccountAddress.fromBase58(account), nonce: SequenceNumber.create(nonce), expiry: TransactionExpiry.futureMinutes(10) },
    payload: {
      amount: CcdAmount.fromMicroCcd(BigInt(tx.amountMicroCcd)), address: ContractAddress.create(tx.contract.index, tx.contract.subindex),
      receiveName: ReceiveName.fromString(tx.receiveName), message: Parameter.fromHexString(parameterHex), maxContractExecutionEnergy: Energy.create(tx.maxEnergy),
    },
  };
  const signature = await signTransaction(transaction, signer);
  const hash = getAccountTransactionHash(transaction, signature);
  await submitRaw(serializeAccountTransaction(transaction, signature));
  if (wait) await waitFinal(hash);
  say(`sent ${tx.label}`, hash);
  return hash;
}

const { challenge, token: signInToken, credentialStatements } = await api('/api/v1/owners/wallet/challenge', { body: { account } });
const presentation = await demoProve(stand, { challenge, credentialStatements });
const { token, owner } = await api('/api/v1/owners/wallet/session', { body: { account, token: signInToken, presentation } });
say('signed in', owner);

const prepared = await api('/api/v1/agents', { token, body: { perPaymentCcd: '20', perDayCcd: '40' } });
say('prepared', { wallet: prepared.wallet, deployed: false });
const registerHash = await send(prepared.walletTx);
const attached = await api('/api/v1/agents/attach', { token, body: { reservation: prepared.reservation, txHash: registerHash } });
say('attached', { agentId: attached.agentId, card: attached.card, deployTx: attached.deployTx?.hash, fundTx: attached.fundTx?.hash, fundedBy: attached.fundedBy });
for (const tx of attached.walletTxs) await send(tx);
if (attached.fundTx) await waitFinal(attached.fundTx.hash);

const consent = await api(`/api/v1/agents/${attached.agentId}/consent`, { token, body: { shop: 'wine', lend: false } });
say('consent payload', { label: consent.walletTx.label, receiveName: consent.walletTx.receiveName });
const consentHash = await send(consent.walletTx, { wait: false });
const confirmed = await api('/api/v1/tx/confirm', { token, body: { txHash: consentHash } });
say('confirmed by the server', { outcome: confirmed.outcome, tx: confirmed.tx.hash });
const view = await api(`/api/v1/agents/${attached.agentId}`);
say('agent', { agentId: view.agentId, status: view.status, owner: view.owner, wallet: view.wallet, limit: view.limit, consent: view.consent, card: view.card, balance: view.walletBalanceCcd });
const ok = confirmed.outcome === 'success' && view.owner === account && view.status === 'Active' && view.wallet === prepared.wallet && view.limit?.perPaymentCcd === '20' && view.consent.wine === false && view.card?.sha256 === attached.card.sha256;
console.log(ok ? 'PASS wallet-owner path: sign-in, register, wallet deployed at attach, bind, card pin, consent confirmed by the server, all from walletTx payloads' : 'FAIL');
process.exitCode = ok ? 0 : 1;
