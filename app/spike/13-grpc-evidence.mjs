// Why the adapter exists: runs the unmodified @x402/concordium gRPC paths from this host and prints the raw errors.
// Also rebuilds the finalized spike payment offline (ed25519 signatures are deterministic) to compare transaction hashes.
import { createHash } from 'node:crypto';
import { AccountAddress, CcdAmount, SequenceNumber, TransactionExpiry } from '@concordium/web-sdk';
import { Transaction } from '@concordium/web-sdk/transactions';
import { getConcordiumGrpcUrl, parseGrpcUrl, toConcordiumFacilitatorSigner } from '@x402/concordium';
import { ExactConcordiumScheme } from '@x402/concordium/exact/client';
import { loadAccount, NETWORK } from './x402-https.mjs';

const [agent, owner, sponsor] = ['agent', 'owner', 'sponsor'].map(loadAccount);
const [host, port] = parseGrpcUrl(getConcordiumGrpcUrl(NETWORK));
const attempt = (label, promise) => promise.then(
  () => console.log(`${label}: worked over gRPC ${host}:${port}; the HTTPS adapter is not needed on this host`),
  (err) => console.log(`${label}: ${err.name}: ${err.message}`),
);

const client = new ExactConcordiumScheme({ accountAddress: AccountAddress.fromBase58(agent.address), signer: agent.signer });
await attempt('client createPaymentPayload', client.createPaymentPayload(2, {
  scheme: 'exact', network: NETWORK, asset: 'CCD', amount: '10000', payTo: owner.address,
  maxTimeoutSeconds: 300, extra: { feePayer: sponsor.address },
}));
const signer = toConcordiumFacilitatorSigner(sponsor.address, sponsor.signer, { host, port, network: NETWORK });
await attempt('facilitator getAccountInfo', signer.getAccountInfo(agent.address));

const onChain = '457fc9617545dff6d2c6059ceac95abd59dd30ccc537e0d5fba5d25a404346fb';
const unsigned = Transaction.transfer({
  toAddress: AccountAddress.fromBase58(owner.address), amount: CcdAmount.fromMicroCcd(10000n),
}).addMetadata({
  sender: AccountAddress.fromBase58(agent.address),
  nonce: SequenceNumber.create(1),
  expiry: TransactionExpiry.fromEpochSeconds(1796386403),
}).addSponsor(AccountAddress.fromBase58(sponsor.address)).build();
const signed = await Transaction.sponsor(await Transaction.sign(unsigned, agent.signer), sponsor.signer);
const finalized = Transaction.finalize(signed);
console.log({
  onChain,
  sha256OfBlockItem: createHash('sha256').update(Transaction.serializeBlockItem(finalized)).digest('hex'),
  sdkGetAccountTransactionHash: Buffer.from(Transaction.getAccountTransactionHash(finalized)).toString('hex'),
});
process.exit(0);
