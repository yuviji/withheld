// Public values from real Concordium testnet runs (app/judge/recorded-runs.json), used to draw the hands.
const RUN = {
  // Agent 1799, run-20261206232027-4760e3: accepted, tx 39f0a0a4…1ff5
  a1799: '20e828d2577cd273fc7d5c4fbae689121722f1cd3c5e65ca1bade933e65b148c',
  pay39f0: '6d482079490ea1d383e5858063abb6688cfc250b5cf1d9cf5c60cea53903ec4cd7ebeda660822dac1914a08b3c49dfbee80ba935f9f97dd3625f5b2f158d3904',
  // Demo wine shop sponsor key and its co-signature on the same payment
  shop: '19765d9f846944944123492a91b1625022a7682f082f59dc7bdba723a5ed4446',
  shop39f0: 'b8966fe8b0d7188052fc62beca0b3cdd14dc23b3bcc3424678f50ae4d3d7f289dd9efc0a6869f60ba7d0e750eeff772dbd5ff617fac30c5207419ffb9d0a5606',
  // Agent 1849 (second fictional owner), run-20261206232017-f528b0: refused at the verifier
  a1849: 'a61ec2a35587061c88b6c7451ca7b109d85f55c2d60ec443f79dacafb4388eb8',
  pay1849: 'e49bce88e053031c6d21a186e7b15d6f0364415eefc762684a4681f14aa6c2bc0d4c8ad6088d99f46b7a3f14ed3eca5566c74538ecb2e2671dabfafa9d38530c',
};
