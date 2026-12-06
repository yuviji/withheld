// Public values from the #1741 hero run (app/gate5-hero-run.json, design/pitches/src/run.json), shaped as today's broker sends them.
// INTERNAL ONLY. Anything built from these is a stand-in, never evidence: keep it out of the README, the video and Devpost.
// Values no real run has are spelled PLACEHOLDER so nobody mistakes them for data.
import fs from 'node:fs';

const read = (rel) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));
export const RUN = read('../../../design/pitches/src/run.json');
export const HERO = read('../../gate5-hero-run.json');

export const AGENT_ID = '1741';
export const PAYER = HERO.payerWallet;
export const OWNER = HERO.owner;
export const BROKER = HERO.broker;
export const CARD_HASH = HERO.agent.cardSha256;
export const REVOKED_AT = '2026-12-04T13:03:42.605+00:00'; // revoked_at from the registry (app/web/README.md)
export const ACCEPTED_TX = HERO.accepted.chain; // the wallet proxy's record: sender cost 0, fee paid by the broker
export const REVOKE = {
  transaction: HERO.revoke.hash,
  explorer: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${HERO.revoke.hash}`,
  submittedAt: HERO.revoke.submitted.utc,
  finalizedSeenAt: HERO.revoke.finalizedSeen.utc,
  costCcd: HERO.revoke.costCcd,
};

// The #1741 run predates the memo, so its memo is a placeholder. These would pass in today's broker.
export const MEMO_PLACEHOLDER = 'agent 1741 deposit PLACEHOLDER-reference';
export const OTHER_WALLET_PLACEHOLDER = 'PLACEHOLDERxREGISTEREDxWALLETxNOTxTHExPAYERxxxxxx';
export const OTHER_AGENT_PLACEHOLDER = '0000';

// The six checks today's broker returns (app/spike/deposit-checks.mjs), all passing for #1741 while it was Active.
export const brokerChecks = (over = {}) => ({
  status: { ok: true, is: 'Active', mustBe: 'Active' },
  payer: { ok: true, is: PAYER, mustBe: PAYER },
  owner: { ok: true, is: OWNER, mustBe: OWNER },
  card: { ok: true, is: CARD_HASH, mustBe: CARD_HASH },
  walletAgents: { ok: true, is: [AGENT_ID], mustBe: [AGENT_ID] },
  memo: { ok: true, is: MEMO_PLACEHOLDER, mustBe: MEMO_PLACEHOLDER },
  ...over,
});

export const refusal = (checks) => ({
  deposit: 'refused', agentId: AGENT_ID, stage: 'on-request', brokerSignature: null, checks,
  failed: Object.keys(checks).filter((name) => !checks[name].ok),
});

// Rebuilt from the live #1741 terms refusal (Dec 5, Simon's live1741-revoked-02 capture) and deposit-checks.mjs:
// the first, unpaid request, so the broker filled the three payment checks with "no payment attached yet".
export const LIVE_1741_TERMS_REFUSAL = {
  deposit: 'refused', agentId: AGENT_ID, stage: 'on-request', failed: ['status'], brokerSignature: null,
  checks: {
    status: { ok: false, is: 'Revoked', mustBe: 'Active' },
    payer: { ok: true, is: 'no payment attached yet', mustBe: PAYER },
    owner: { ok: true, is: OWNER, mustBe: OWNER },
    card: { ok: true, is: CARD_HASH, mustBe: CARD_HASH },
    walletAgents: { ok: true, is: 'no payment attached yet', mustBe: [AGENT_ID] },
    memo: { ok: true, is: 'no payment attached yet', mustBe: `agent ${AGENT_ID} deposit <reference from the terms>` },
  },
};
