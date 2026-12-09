// The demo shops this deploy runs, each the same packages/withheld-shop template with its own config. All fictional.
// A shop is live when its sponsor account can sign: either a credential of the demo-agents identity (its key derives
// from SH_ID_DEMO_AGENTS, no further env var) or an account whose key is in an env var. Adding a shop is a config
// entry plus a funded sponsor account.
export const SHOP_CONFIGS = {
  wine: {
    key: 'wine',
    // The product's own sponsor: credential 3 of the demo-agents identity, deployed and funded by the testnet faucet on
    // Dec 6, 2026 (597e985f…, efec7e47…). The judge page's wine shop (2zJA3Lpa…, api/run.mjs) is a separate account.
    sponsorIndex: 3,
    sponsor: '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1',
    catalog: [
      { sku: 'red-hillside', name: 'Hillside Red 2021', kind: 'wine', colour: 'red', priceCcd: '12' },
      { sku: 'red-ridge', name: 'Ridge Line Red 2019', kind: 'wine', colour: 'red', priceCcd: '18' },
      { sku: 'red-reserve', name: 'Old Vine Reserve 2016', kind: 'wine', colour: 'red', priceCcd: '32' },
      { sku: 'white-lake', name: 'Lakeshore White 2022', kind: 'wine', colour: 'white', priceCcd: '9' },
      { sku: 'white-terrace', name: 'Stone Terrace White 2020', kind: 'wine', colour: 'white', priceCcd: '22' },
      { sku: 'rose-garden', name: 'Garden Rosé 2023', kind: 'wine', colour: 'rosé', priceCcd: '11' },
      { sku: 'sparkling-brut', name: 'Cellar Brut NV', kind: 'wine', colour: 'sparkling', priceCcd: '16' },
      { sku: 'sparkling-cuvee', name: 'Prestige Cuvée NV', kind: 'wine', colour: 'sparkling', priceCcd: '45' },
    ],
  },
  // Config only until it has a funded sponsor account: SH_SHOP_RAIL_KEY plus WITHHELD_SHOP_RAIL_SPONSOR. Until then
  // /shops/rail is 404 and /shop/rail says "Not open yet"; once both are set it is in GET /api/v1's shops, so the shop
  // directory, the owner app's last onboarding step and its storefront (engraved ticket art, bottle.mjs) appear with no
  // page change. Not a sponsorIndex of the demo-agents identity: agent wallets take those indexes in order.
  // The broker policy (packages/withheld-shop, "already a customer") isn't configured: it only accepts credentials in
  // its fixture client file, so no visitor could check out there.
  rail: {
    key: 'rail',
    sponsorEnv: 'WITHHELD_SHOP_RAIL_SPONSOR',
    keyEnv: 'SH_SHOP_RAIL_KEY',
    catalog: [
      { sku: 'pass-3day', name: '3-day EU/EEA rail pass', kind: 'pass', priceCcd: '15' },
      { sku: 'pass-7day', name: '7-day EU/EEA rail pass', kind: 'pass', priceCcd: '28' },
    ],
  },
};
