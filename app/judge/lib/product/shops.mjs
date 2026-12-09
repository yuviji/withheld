// The shops this deploy runs, each the same packages/withheld-shop template with its own policy (one fact from FACTS),
// catalog and sponsor account. A shop is live when its sponsor account can sign: a credential of the demo-agents
// identity (its key derives from SH_ID_DEMO_AGENTS, no further env var) or an account whose key is in an env var.
// Adding a shop is a config entry plus a funded sponsor account (scripts/open-shops.mjs deploys and funds them).
//
// Sponsor indexes. Agent wallets take the demo-agents identity's credentials from the bottom up (1, 2, 4, 5 …, 59 and
// counting on Dec 9, 2026; 3 is the wine shop). Every shop's sponsor sits in 171-199, the top of the identity, past
// the 160 where new agents stop for judges' reserve (WITHHELD_ACCOUNT_RESERVE, default 40). Even with the reserve
// released, context.mjs puts every sponsor index in the allocator's skip list and an account already on chain is
// skipped anyway, so an agent wallet can never land on a sponsor.
import { registerShop } from '../../../../packages/withheld-shop/index.mjs';

// [key, name, fact, art, [sku, name, kind, priceCcd]…]. `kind` is what the item is called in the order line.
const MARKET = [
  ['wine', 'Wine shop', 'age21', 'wine', []],
  ['distillery', 'Distillery', 'age21', 'decanter', [
    ['rye-pour', 'Single Barrel Rye', 'spirit', '34'], ['gin-botanical', 'Botanical Gin', 'spirit', '26'], ['rum-dark', 'Dark Cane Rum', 'spirit', '29'], ['amaro-bitter', 'Bitter Amaro', 'spirit', '19']]],
  ['brewery', 'Brewery', 'age21', 'pint', [
    ['ipa-sixpack', 'Harbour IPA, six-pack', 'beer', '9'], ['stout-sixpack', 'Midnight Stout, six-pack', 'beer', '10'], ['saison-bottle', 'Farmhouse Saison, 750 ml', 'beer', '12'], ['lager-case', 'Pilsner, case of 24', 'beer', '28']]],
  ['tobacconist', 'Tobacconist', 'age21', 'cigars', [
    ['robusto-box', 'Robusto, box of 5', 'cigars', '24'], ['corona-single', 'Corona, single', 'cigars', '7'], ['humidor-small', 'Cedar travel humidor', 'accessory', '38'], ['cutter-steel', 'Steel cigar cutter', 'accessory', '11']]],
  ['cider', 'Cider house', 'age21', 'apple', [
    ['cider-dry', 'Dry Orchard Cider', 'cider', '8'], ['cider-perry', 'Perry, 750 ml', 'cider', '11'], ['cider-ice', 'Ice Cider, 200 ml', 'cider', '22']]],
  ['knives', 'Knife shop', 'age18', 'knife', [
    ['chef-20', 'Chef’s knife, 20 cm', 'knife', '36'], ['paring-9', 'Paring knife, 9 cm', 'knife', '14'], ['bread-24', 'Bread knife, 24 cm', 'knife', '24'], ['whetstone', 'Whetstone, 1000/3000', 'accessory', '17']]],
  ['fireworks', 'Firework shop', 'age18', 'burst', [
    ['sparklers-20', 'Sparklers, twenty', 'firework', '6'], ['fountain-trio', 'Gold fountains, three', 'firework', '14'], ['rocket-set', 'Rocket set, twelve', 'firework', '21'], ['night-sky', 'Night-sky barrage', 'firework', '40']]],
  ['tattoo', 'Tattoo studio', 'age18', 'dagger', [
    ['flash-small', 'Flash piece, small', 'session', '30'], ['flash-medium', 'Flash piece, medium', 'session', '55'], ['consult', 'Design consultation', 'session', '8'], ['aftercare', 'Aftercare kit', 'kit', '12']]],
  ['games', 'Game shop', 'age18', 'pad', [
    ['game-night-drive', 'Night Drive, mature cut', 'game', '24'], ['game-ironwood', 'Ironwood Saga', 'game', '32'], ['game-zero', 'Zero Hour', 'game', '18'], ['pad-pro', 'Pro controller', 'accessory', '36']]],
  ['mobile', 'Mobile shop', 'age18', 'sim', [
    ['sim-10', 'Monthly plan, 10 GB', 'plan', '9'], ['sim-50', 'Monthly plan, 50 GB', 'plan', '16'], ['sim-unlimited', 'Monthly plan, unlimited', 'plan', '24'], ['sim-card', 'Spare SIM card', 'plan', '3']]],
  ['car-hire', 'Car hire', 'age25', 'car', [
    ['compact-day', 'Compact, a day', 'rental', '14'], ['estate-day', 'Estate, a day', 'rental', '22'], ['suv-day', 'SUV, a day', 'rental', '30'], ['coupe-day', 'Coupé, a day', 'rental', '44']]],
  ['camper', 'Camper hire', 'age25', 'van', [
    ['van-weekend', 'Camper van, a night', 'rental', '26'], ['van-roof', 'Roof-tent van, a night', 'rental', '34'], ['van-gear', 'Camp kitchen set', 'kit', '9']]],
  ['motorbike', 'Motorbike hire', 'age25', 'moto', [
    ['scooter-day', 'Scooter, a day', 'rental', '12'], ['roadster-day', 'Roadster, a day', 'rental', '24'], ['tourer-day', 'Tourer, a day', 'rental', '38']]],
  ['boats', 'Boat hire', 'age25', 'sail', [
    ['dinghy-half', 'Dinghy, half a day', 'rental', '16'], ['sloop-day', 'Sloop, a day', 'rental', '42'], ['skipper-half', 'Skipper, half a day', 'rental', '28']]],
  ['track', 'Track days', 'age25', 'flag', [
    ['track-session', 'Track session, twenty minutes', 'session', '31'], ['track-day', 'Full track day', 'session', '48'], ['track-coach', 'Coaching lap', 'session', '19']]],
  ['youth-rail', 'Youth rail', 'under26', 'engine', [
    ['youth-3day', 'Youth pass, 3 days', 'pass', '9'], ['youth-7day', 'Youth pass, 7 days', 'pass', '17'], ['youth-month', 'Youth pass, a month', 'pass', '38']]],
  ['hostel', 'Hostel', 'under26', 'bunk', [
    ['dorm-night', 'Dorm bed, a night', 'stay', '8'], ['dorm-three', 'Dorm bed, three nights', 'stay', '21'], ['private-night', 'Private room, a night', 'stay', '19']]],
  ['museums', 'Museum pass', 'under26', 'temple', [
    ['museum-day', 'City museums, a day', 'pass', '6'], ['museum-week', 'City museums, a week', 'pass', '14'], ['gallery-late', 'Gallery late entry', 'pass', '4']]],
  ['bus', 'Bus pass', 'age65', 'bus', [
    ['bus-week', 'Bus pass, a week', 'pass', '7'], ['bus-month', 'Bus pass, a month', 'pass', '22'], ['bus-year', 'Bus pass, a year', 'pass', '45']]],
  ['spa', 'Thermal spa', 'age65', 'stones', [
    ['spa-morning', 'Morning bath', 'visit', '9'], ['spa-day', 'Full-day bath', 'visit', '17'], ['spa-massage', 'Bath and massage', 'visit', '34']]],
  ['rail', 'Rail pass', 'eea', 'ticket', [
    ['pass-3day', '3-day EU/EEA rail pass', 'pass', '15'], ['pass-7day', '7-day EU/EEA rail pass', 'pass', '28']]],
  ['roaming', 'Roaming SIM', 'eea', 'tower', [
    ['roam-week', 'EU roaming SIM, a week', 'plan', '8'], ['roam-month', 'EU roaming SIM, a month', 'plan', '19'], ['roam-data', 'Extra 20 GB', 'plan', '6']]],
  ['ferries', 'Ferries', 'eea', 'ferry', [
    ['ferry-island', 'Island hop, single', 'ticket', '11'], ['ferry-return', 'Island hop, return', 'ticket', '19'], ['ferry-car', 'Ferry with a car', 'ticket', '46']]],
  ['railcard', 'Railcard', 'uk', 'clock', [
    ['railcard-year', 'Railcard, a year', 'card', '30'], ['railcard-three', 'Railcard, three years', 'card', '70'], ['railcard-day', 'Day return, off-peak', 'ticket', '14']]],
  ['walks', 'Country walks', 'uk', 'hills', [
    ['walk-half', 'Guided walk, half a day', 'walk', '12'], ['walk-day', 'Guided walk, a day', 'walk', '22'], ['walk-weekend', 'Walking weekend', 'walk', '58']]],
  ['parks', 'Parks pass', 'us', 'pine', [
    ['parks-year', 'Annual parks pass', 'pass', '26'], ['parks-senior', 'Day-use pass', 'pass', '7'], ['parks-map', 'Trail map set', 'kit', '10']]],
  ['fishing', 'Fishing licence', 'us', 'fish', [
    ['fish-day', 'Fishing licence, a day', 'licence', '5'], ['fish-season', 'Fishing licence, a season', 'licence', '24'], ['fish-trout', 'Trout stamp', 'licence', '8']]],
  ['campsites', 'Campsites', 'us', 'tent', [
    ['camp-night', 'Campsite, a night', 'stay', '14'], ['camp-three', 'Campsite, three nights', 'stay', '36'], ['camp-wood', 'Firewood bundle', 'kit', '6']]],
  ['passport-photos', 'Passport photos', 'euCitizen', 'passport', [
    ['photo-two', 'Passport photos, two', 'photo', '6'], ['photo-four', 'Passport photos, four', 'photo', '10'], ['photo-digital', 'Digital photo for renewal', 'photo', '5']]],
  ['consular', 'Consular post', 'euCitizen', 'stamp', [
    ['post-letter', 'Registered letter', 'post', '7'], ['post-parcel', 'Document parcel', 'post', '13'], ['post-courier', 'Courier to an embassy', 'post', '24']]],
];

// Wine keeps its catalog and its own sponsor (credential 3, deployed and funded by the testnet faucet on Dec 6, 2026).
const WINE = [
  { sku: 'red-hillside', name: 'Hillside Red 2021', kind: 'wine', colour: 'red', priceCcd: '12' },
  { sku: 'red-ridge', name: 'Ridge Line Red 2019', kind: 'wine', colour: 'red', priceCcd: '18' },
  { sku: 'red-reserve', name: 'Old Vine Reserve 2016', kind: 'wine', colour: 'red', priceCcd: '32' },
  { sku: 'white-lake', name: 'Lakeshore White 2022', kind: 'wine', colour: 'white', priceCcd: '9' },
  { sku: 'white-terrace', name: 'Stone Terrace White 2020', kind: 'wine', colour: 'white', priceCcd: '22' },
  { sku: 'rose-garden', name: 'Garden Rosé 2023', kind: 'wine', colour: 'rosé', priceCcd: '11' },
  { sku: 'sparkling-brut', name: 'Cellar Brut NV', kind: 'wine', colour: 'sparkling', priceCcd: '16' },
  { sku: 'sparkling-cuvee', name: 'Prestige Cuvée NV', kind: 'wine', colour: 'sparkling', priceCcd: '45' },
];

// The first sponsor index handed to a market shop (wine has 3); the rest follow in MARKET order.
export const FIRST_SPONSOR_INDEX = 171;
// The sponsor addresses (public): deployed and funded with 20,000 test CCD each from the testnet faucet on Dec 9, 2026
// (scripts/open-shops.mjs; wine's on Dec 6). context.mjs refuses to start a
// shop whose derived address differs, so a different identity can never sign for these accounts.
export const SPONSORS = {
  wine: '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1',
  distillery: '3FzuBzcdR1F1HJ2uAu82VXRjzp93Dpxj91n9fBA8S2cFn1actP',
  brewery: '34ViD3tpHWV9DaLMiQ3MBsgtSWjiyn2SGVkWGs88FXT74SknvW',
  tobacconist: '39oKfbUpGSFVnVGMpBCKNvrgdTSKrzHzP6caFtH2FsY35RpW7z',
  cider: '3Krz2uFncpNeoppGKupLaQTRTdJc9JwkDzSdBjnSCPTjaejftX',
  knives: '4f1ReuKwHeJzaTqQhkjbMrDnSX3DWzUywC4vdjC3KR7Kyugra9',
  fireworks: '3m7qGhJVftFfa4FZFrBQnNnJ7B98mRwiYBhDzXbM1LdL2dTVT4',
  tattoo: '4tSs4E63YYYQ5s4fBYyPn5F3VmLLzLvPAqv991bGvcMZrbKG6a',
  games: '47K8F1HoLB7U4cehq5VowDvhwAYxawjh6VGWyMTb1PsYLiqYmj',
  mobile: '4phJKzaiGi6kVMe8mAoVpsCi1Kf9QNpEv3LQhJwyAoQukTkDyd',
  'car-hire': '4RhCT7qUtxfiWpCku1Ba8rxPkLcabtJUHCr5HqchX3iVMwk3r1',
  camper: '4Hrax3CCLdSsUcHYTA2vtQ6Gs4DDUGiywNmbECSgvF2B3tJZjj',
  motorbike: '3RBsp3tpRa2VposF4hpwnjZi2fK8nneBLBMncwmDXP863SXdkY',
  boats: '4PigxUzdCErWmXFqApeftS2KeyiLzHyNou8g5izaitxGszdahg',
  track: '3vLaVZxaHVK4Zqre3JdhV9PRepLKxH9kPCXaMsCxxJ4CXzCJs8',
  'youth-rail': '3gKNsdKfzKGtDpC79vLoSA3fPbjGc87XTkEPbtAUe8UPBTSPPj',
  hostel: '3jRSyVdit9KadDUZ1bxPMCYKrs4bMUuWkH5QTP7R7CTDCw4QMX',
  museums: '42X7KRQJyiC2rg2WCJ2FZe1xUYCXBvSt79YanFWFpToGLbhDes',
  bus: '33B5VawoYFfSHMKRyaXM7zXNx3C1Rc1gi5A8Lk5mFQKW5To5FA',
  spa: '4UJUgdnFrTkPY7uWfxq75ae9GEPiUqatE1cEfFVuPtGFcF8pSX',
  rail: '3hxzdu43gg1wsdKwxTRWYoqCZmuTsSaNr7G45MZoiHxpzWEtSv',
  roaming: '4JiLHLztjxbE3xn2PuguurUivCpmCnvStPMVNrwLEd6ubj6TF2',
  ferries: '4Wes4eZzecxAyAUR78cH6V6ctTXa4GrL8Mq2STycnGbbDY8wAg',
  railcard: '4aTioRn7ZSWwGfB3G9H9VHnU7mbn9ZY7f73HjU3t3Gzhw8Cbyv',
  walks: '3d2VAfKMnKvHEwSg8CNJF5Z4yKfx1MyYeXm1eRLFoDWVb3gnGj',
  parks: '4rp57tnPAUQemj9V14My9FPpwYzYM7k9UBDsvsCKLxBFntzTEi',
  fishing: '37xKvn8xaGDbF9RNjNfD63D1zVj2GGyLpjmkgnAGn3jivo36Xo',
  campsites: '3DDnZ9u8oQup7kemo55DwWiKJbNTMzu2oaU3zBRmmJq6z6TQKr',
  'passport-photos': '2yoP5GJLd1Bdsixbhb66MPBDFyRwtiCXKrVxnz3NCTwp621nZz',
  consular: '4jdcGXvVMdQj5zmXYJ8fmj1z5zBwYcqicZAia6TuiMxPr9zUiK',
};

export const SHOP_CONFIGS = Object.fromEntries(MARKET.map(([key, name, fact, art, items], n) => {
  registerShop({ key, name, fact });
  const sponsorIndex = key === 'wine' ? 3 : FIRST_SPONSOR_INDEX + n - 1;
  return [key, {
    key, name, fact, art, sponsorIndex, sponsor: SPONSORS[key],
    catalog: key === 'wine' ? WINE : items.map(([sku, itemName, kind, priceCcd]) => ({ sku, name: itemName, kind, priceCcd })),
  }];
}));
