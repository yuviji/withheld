// Read-only: testnet VCHF token info, other testnet PLTs, and whether any of our accounts hold a PLT.
import { proxy, proxyOk, readSecret } from './lib.mjs';

const vchf = await proxy('/v0/plt/tokenInfo/VCHF');
console.log(`VCHF: ${vchf.status} ${JSON.stringify(vchf.body)}`);

for (const id of ['USDR', 'EURR']) {
  const { status, body } = await proxy(`/v0/plt/tokenInfo/${id}`);
  console.log(`${id}: ${status} ${JSON.stringify(body)}`);
}
const tokens = await proxyOk('/v0/plt/tokens');
console.log(`${tokens.length} PLTs on testnet: ${tokens.map((t) => t.tokenId).join(', ')}`);

for (const role of ['owner', 'agent', 'sponsor']) {
  const { address } = readSecret(`${role}.json`);
  const { finalizedBalance } = await proxyOk(`/v2/accBalance/${address}`);
  console.log(`${role} ${address} accountTokens: ${JSON.stringify(finalizedBalance.accountTokens)}`);
}
