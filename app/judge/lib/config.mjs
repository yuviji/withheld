// Public facts about the judge path: the shop, the two agents and their owners. No keys here.
// Every address and badge below is on Concordium testnet and was read back from the Agent Registry on Dec 6, 2026.

export const SHOP = {
  id: 'wine',
  name: 'Judge shop',
  asks: '21 or older',
  amount: '1.00',
  currency: 'CCD',
  amountMicroCcd: '1000000',
  // The shop's own sponsor account: it receives the payment and pays the fee. A further account on the sponsor
  // test identity (credential 1), deployed Dec 6, 2026 in 5ee50622…dd3bd6.
  sponsor: '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw',
};

export const AGENTS = {
  owner: {
    key: 'owner',
    agentId: 1799,
    name: 'Agent 1799',
    badge: 'JyP9U26JEmrW2MmEkefbm',
    wallet: '4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg', // hero-wallet-5
    owner: '462jsV8iKqiir4D4xs8FYjcErmu3bywVmJ3qZ3SfsVZcqcQ4AZ',
    ownerLabel: '21 or older',
  },
  owner2: {
    key: 'owner2',
    agentId: 1849,
    name: 'Agent 1849',
    badge: 'JyP9UxpNp4nuWbeM6VbBa',
    wallet: '3NQq1rF11BQWoAzfkyF6bpxwsmy9JQQaSVMZ94mRW4No5eckyM', // owner2-wallet
    owner: '3wL5zaFzHW3yMaWe33qqggktnJuaKuPYWPnfhynzUNU1tnY9Na',
    ownerLabel: 'born 2008',
  },
};

// Live runs switch off below these balances (lib/funds.mjs, DEPLOY.md "Funds"). An accepted run costs the shop about
// 6.4 CCD net (a 7.4 CCD fee, the 1.00 CCD price comes back) and Agent 1799's wallet the 1.00 CCD price.
export const FUNDS_FLOOR_CCD = { shop: 60, agent: 10 };

// The secret material each role needs, as env var names. Values never live in the repo (see DEPLOY.md).
export const KEY_ENV = {
  ownerProof: 'SH_OWNER_PROOF', // Agent 1799's owner: what a 21+ proof needs, and nothing that can sign a transaction
  owner2Proof: 'SH_OWNER2_PROOF',
  agent1799: 'SH_AGENT_1799_KEY', // Agent 1799's registered wallet (signs the x402 payment)
  agent1849: 'SH_AGENT_1849_KEY',
  shopWine: 'SH_SHOP_WINE_KEY', // the wine shop's sponsor account (co-signs and pays the fee)
};

// Where each env var comes from in the secrets folder (scripts/env-bundle.mjs and the local fallback).
export const KEY_ROLES = {
  ownerProof: 'owner',
  owner2Proof: 'owner2',
  agent1799: 'hero-wallet-5',
  agent1849: 'owner2-wallet',
  shopWine: 'shop-wine',
};

// Attributes a server-side proof may open. Document numbers, national IDs, tax IDs, names and sex stay closed.
export const PROOF_ATTRIBUTES = ['dob', 'countryOfResidence', 'idDocType', 'idDocIssuer', 'idDocIssuedAt', 'idDocExpiresAt', 'legalCountry'];

export const ccdscanTx = (hash) => `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`;
// Checked Dec 6, 2026: this page shows the transaction (ccdexplorer.io/testnet/tx/… is a 404).
export const ccdexplorerTx = (hash) => `https://ccdexplorer.io/testnet/transaction/${hash}`;
export const txLinks = (hash) => ({ hash, ccdscan: ccdscanTx(hash), ccdexplorer: ccdexplorerTx(hash) });
