// Which account holds a proof's credential? The co-signer's owner check compares it with the registry owner.
// First the gRPC node (gate 0c: getAccountInfo(credId)); where gRPC can't connect, as from our development machine,
// the chain's own record of the credential over HTTPS. Either way a failed read is "not checked", never a pass.
import { createHash } from 'node:crypto';
import { proxy } from '../../spike/lib.mjs';
import { grpcHolderLookup } from '../../spike/owner-lookup.mjs';
import { AccountAddress } from '../../spike/sdk.mjs';

export const CCDSCAN_API = 'https://api-ccdscan.testnet.concordium.com/api/graphql';

// An account's address is the SHA-256 of the credential that created it, so a credential names one candidate account.
export const accountCreatedBy = (credId) => AccountAddress.toBase58(
  AccountAddress.fromBuffer(createHash('sha256').update(Buffer.from(credId, 'hex')).digest()),
);

// `last: 1` asks for the account's first transaction because CCDScan lists an account's transactions newest first.
// That order is CCDScan's behaviour, not documented API (checked Dec 6, 2026 for 462js…: `first: 1` was that day's
// newest transfer, `last: 1` its Dec 4 credential deployment). If it ever flips, `last: 1` is the newest transaction,
// which holds no CredentialDeployed event for this credential, so chainHolderOf answers undefined and the shop refuses.
const FIRST_TX = `query($a: String!) { accountByAddress(accountAddress: $a) { transactions(last: 1) { nodes { transaction {
  transactionHash result { __typename ... on Success { events { nodes { __typename
  ... on CredentialDeployed { regId accountAddress { asString } } } } } } } } } } }`;

async function ccdscan(query, variables, fetchImpl) {
  const res = await fetchImpl(CCDSCAN_API, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`CCDScan ${res.status}`);
  const body = await res.json();
  if (body.errors?.length) throw new Error(`CCDScan: ${body.errors[0].message}`);
  return body.data;
}

// The account this credential created, if the chain shows it: the wallet proxy knows the account, and CCDScan shows
// that its first transaction deployed exactly this credential and created this account. Returns the address or
// undefined. Covers an account's first credential only; a credential added to an existing account comes back undefined.
export async function chainHolderOf(credId, { fetchImpl = fetch, walletProxy = proxy } = {}) {
  if (!/^[0-9a-f]{96}$/.test(credId)) return undefined;
  const address = accountCreatedBy(credId);
  const [balance, data] = await Promise.all([
    walletProxy(`/v2/accBalance/${address}`),
    ccdscan(FIRST_TX, { a: address }, fetchImpl),
  ]);
  if (balance.status !== 200) throw new Error(`wallet proxy ${balance.status}`);
  if (!balance.body?.finalizedBalance) return undefined;
  const events = data?.accountByAddress?.transactions?.nodes?.[0]?.transaction?.result?.events?.nodes ?? [];
  const deployed = events.find((e) => e.__typename === 'CredentialDeployed');
  return deployed?.regId === credId && deployed.accountAddress?.asString === address ? address : undefined;
}

// -> { holderOf(credId), close(), lastSource } where lastSource names what answered the last lookup.
export function ownerLookup({ grpc = grpcHolderLookup({ timeoutMs: 5000 }), chain = chainHolderOf } = {}) {
  const lookup = {
    lastSource: null,
    async holderOf(credId) {
      try {
        const holder = await grpc.holderOf(credId);
        lookup.lastSource = 'the gRPC node';
        return holder;
      } catch {
        grpc.close();
        const holder = await chain(credId);
        lookup.lastSource = 'the chain record of the credential (wallet proxy and CCDScan)';
        return holder;
      }
    },
    close: () => grpc.close(),
  };
  return lookup;
}
