// The demo shops this deploy runs, each the same packages/withheld-shop template with its own config. All fictional.
// A shop is live when its sponsor account and signing key are set; adding one is a config entry plus a funded
// sponsor account (a further account on the sponsor test identity, app/spike/03-deploy-account.mjs).
export const SHOP_CONFIGS = {
  wine: {
    key: 'wine',
    sponsor: '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw', // credential 1 of the sponsor test identity
    keyEnv: 'SH_SHOP_WINE_KEY',
    keyRole: 'shop-wine',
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
  // Config only until it has a funded sponsor account: SH_SHOP_RAIL_KEY plus WITHHELD_SHOP_RAIL_SPONSOR.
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
