// Public values from real Concordium testnet runs, used to draw the hands and fill the mocks.
//   Agent 1799 and the shop on tx 39f0a0a4…: app/judge/recorded-runs.json (run-20261206232027-4760e3), keys AND signatures.
//   Agent 1865 on tx 5dc4c825…: the product store's receipt rcpt-20261207030255734-84d358 (E2E-RESULTS.md). It records the
//   shop's co-signature (sponsorSigHex) but not the agent's public key or payment signature, and the node's gRPC is
//   unreachable from here. So the shop's hand on that receipt is real (shop key + that payment's co-signature), and the
//   agents' hands for 1865/1866 are drawn from their wallet addresses' 32 bytes as a stand-in: no other payment's
//   signature is borrowed. The builder draws them from the run's `signed` event (agentPublicKey, paymentSigHex).
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function addressHex(addr) {
  let n = 0n;
  for (const ch of addr) n = n * 58n + BigInt(B58.indexOf(ch));
  const hex = n.toString(16).padStart(74, '0'); // version byte + 32 bytes + 4-byte checksum
  return hex.slice(2, 66);
}
const RUN = {
  a1799: '20e828d2577cd273fc7d5c4fbae689121722f1cd3c5e65ca1bade933e65b148c',
  pay39f0: '6d482079490ea1d383e5858063abb6688cfc250b5cf1d9cf5c60cea53903ec4cd7ebeda660822dac1914a08b3c49dfbee80ba935f9f97dd3625f5b2f158d3904',
  shop: '19765d9f846944944123492a91b1625022a7682f082f59dc7bdba723a5ed4446',
  shop39f0: 'b8966fe8b0d7188052fc62beca0b3cdd14dc23b3bcc3424678f50ae4d3d7f289dd9efc0a6869f60ba7d0e750eeff772dbd5ff617fac30c5207419ffb9d0a5606',
  shop5dc4: '5b866a567da166801e0534fec7e741fb01ce07072bfcabc6ec8e6b1722ce2b5a80325f7c8daa55bed114bebf6e8d7d6b86f7a4b9d6011ef575601a178c386e02',
  a1865: addressHex('3vprYkcT6Fwht7JBBSmsvD8SQjm8h37sx3paEtXowLuMhr625V'),
  a1866: addressHex('3tSXdFXeXqvpufU6ae6DXrGEQkqog2yWvjsxiveVWcxunWwZ9Z'),
};
