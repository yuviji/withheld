// Turns one live deposit outcome into the run.json that Jony's slip (design/pitches/src/deposit-slip-hero.html) draws.
// Returns null when a value the slip needs is not available live: the page then shows no slip, never a made-up one.
import { zurichClock } from './public/clock.js';

// The slip's name field. The token id, not the Agent Card name (cards may not be shown until they are re-pinned).
export const agentLabel = (agentId) => `Agent ${agentId}`;

export const amountText = (microCcd) => (Number(microCcd) / 1e6).toFixed(2);

// "14:03 CET": the time in Zurich, as on the approved hero. CEST in summer. The page uses the same clock (public/clock.js).
export const zurichTime = (iso) => zurichClock(iso);

const HEX64 = /^[0-9a-f]{64}$/;
const HEX128 = /^[0-9a-f]{128}$/;

const BADGE = /^[1-9A-HJ-NP-Za-km-z]{21}$/; // short Base58Check badge; not every badge starts JyP9X (#1799's is JyP9U…)

function base(o) {
  return {
    status: 'LIVE',
    agentName: agentLabel(o.agentId),
    badgeShort: o.badge,
    currency: 'CCD',
    amount: amountText(o.amountMicroCcd),
    agentKeyHex: o.agentKeyHex ?? null,
    discloseDisplayName: false,
  };
}

// `outcome` is what the server kept from one real answer by our broker (public values only).
// The slip frame: '#accepted' (approved twin), '' (approved hero: refused after a revoke), '#refused' (refused for
// another reason) or '#unsigned' (refused at the terms step, so the agent signed nothing).
export function slipFor(outcome) {
  if (outcome.stage === 'terms' && outcome.failed?.includes('registry')) {
    return { slip: null, reason: 'Our broker couldn’t read the Agent Registry, so it gave no payment terms and nothing was signed.' };
  }
  if (!BADGE.test(outcome.badge ?? '')) return { slip: null, reason: 'The badge could not be read live.' };
  if (outcome.stage === 'terms') {
    const [reason] = outcome.reasons ?? []; // from refusalReasons, on the broker's own check map
    if (!reason) return { slip: null, reason: 'Our broker gave no reason this page can name.' };
    return { hash: '#unsigned', slip: { ...base(outcome), reason, verified: false } };
  }
  if (!HEX64.test(outcome.agentKeyHex ?? '')) return { slip: null, reason: 'The agent key could not be read live.' };
  if (outcome.kind === 'accepted') {
    if (!HEX64.test(outcome.transaction ?? '') || !HEX128.test(outcome.brokerSignatureHex ?? '')
      || !HEX128.test(outcome.agentSignatureHex ?? '') || !HEX64.test(outcome.brokerKeyHex ?? '')) {
      return { slip: null, reason: 'The transaction hash or a signature is missing from the broker reply.' };
    }
    return {
      hash: '#accepted',
      slip: {
        ...base(outcome),
        acceptHash: outcome.transaction,
        acceptedPaymentSigHex: outcome.agentSignatureHex,
        brokerSigHex: outcome.brokerSignatureHex,
        brokerKeyHex: outcome.brokerKeyHex,
        refusedPaymentSigHex: null,
        refusedTransactionHash: null,
        revokedAtLocal: null,
      },
    };
  }
  if (!HEX128.test(outcome.agentSignatureHex ?? '')) return { slip: null, reason: 'The agent signature is missing.' };
  const refused = {
    ...base(outcome),
    refusedPaymentSigHex: outcome.agentSignatureHex,
    refusedTransactionHash: null,
    acceptHash: null,
    acceptedPaymentSigHex: null,
    brokerSigHex: null,
    brokerKeyHex: outcome.brokerKeyHex ?? null,
  };
  // The approved hero says the owner revoked the agent, so it is drawn only for that refusal, with the registry's time.
  if (outcome.failed?.includes('status') && outcome.registryStatus === 'Revoked') {
    const revokedAtLocal = outcome.revokedAt && zurichTime(outcome.revokedAt);
    if (!revokedAtLocal) return { slip: null, reason: 'The revoke time could not be read from the registry.' };
    return { hash: '', slip: { ...refused, revokedAtLocal } };
  }
  const [reason] = outcome.reasons ?? []; // from refusalReasons, on the broker's own check map
  if (!reason) return { slip: null, reason: 'Our broker gave no reason this page can name.' };
  // Our broker never ran its checks when it couldn't read the registry, so that slip must not say it checked.
  const tail = (outcome.failed ?? []).includes('registry') ? 'The broker did not sign.' : 'The broker checked and did not sign.';
  return { hash: '#refused', slip: { ...refused, revokedAtLocal: null, reason, reasonTail: tail } };
}

// The slip before our broker has answered: '#blank' (nothing signed yet) or '#held' (the agent signed, not sent).
// `verified` is true only when the latest registry read answered Active; it puts the official badge in the stub.
export function liveSlip({ agentId, amountMicroCcd, badge, verified, agentKeyHex, held }) {
  if (!BADGE.test(badge ?? '')) return { slip: null, reason: 'Couldn’t read the agent’s badge from the Agent Registry, so there is no slip to draw.' };
  const slip = { ...base({ agentId, amountMicroCcd, badge, agentKeyHex }), verified: verified === true };
  if (!held) return { hash: '#blank', slip };
  const signedAtLocal = zurichTime(held.signedAt);
  if (!HEX64.test(agentKeyHex ?? '') || !HEX128.test(held.agentSignatureHex ?? '') || !signedAtLocal) {
    return { slip: null, reason: 'The agent signature could not be read.' };
  }
  return { hash: '#held', slip: { ...slip, heldPaymentSigHex: held.agentSignatureHex, signedAtLocal } };
}

// The broker's six checks, in the order it lists them. `registry` is a seventh row, the refusal when the registry could not be read at all.
const CHECKS = ['status', 'payer', 'owner', 'card', 'walletAgents', 'memo'];
const NEED_A_PAYMENT = new Set(['payer', 'walletAgents', 'memo']);
const LABELS = {
  status: 'Agent Registry status',
  payer: 'Paid from the agent’s registered wallet',
  owner: 'Agent belongs to our broker’s client',
  card: 'Agent Card matches its on-chain pin',
  // The broker's rule: the wallet's Active agents are exactly this one. True as worded for a shared wallet (another agent),
  // a revoked agent (none Active) and a wrong wallet (none), so the row never reads as a contradiction.
  walletAgents: 'Agent is the only Active agent on this wallet',
  memo: 'Signed memo names this agent and a fresh reference',
  registry: 'Agent Registry could be read',
};

const agentList = (ids) => (ids.length ? `${ids.length === 1 ? 'Agent' : 'Agents'} ${ids.join(', ')}` : 'none');

function shown(name, c) {
  if (name === 'card') return c.ok ? 'matches' : 'does not match'; // no card hash is shown until #1741 is re-pinned
  if (name === 'walletAgents') return Array.isArray(c.is) ? agentList(c.is) : null;
  return c.is ?? null;
}

// The broker's check list, for the page. Each row passes, fails, or was not checked, with the reason it was not.
// `paid` is false for the request for terms: the broker had no payment, so the wallet and memo checks never ran.
export function publicChecks(result, { paid = true } = {}) {
  const checks = result?.checks ?? {};
  const failed = result?.failed ?? [];
  const notChecked = (name, reason) => ({ name, label: LABELS[name], state: 'not_checked', reason, is: null, mustBe: null });
  const rows = CHECKS.map((name) => {
    const c = checks[name];
    if (!paid && NEED_A_PAYMENT.has(name)) return notChecked(name, 'no payment yet');
    if (!c) return notChecked(name, failed.includes('registry') ? 'couldn’t read the Agent Registry' : 'our broker didn’t report it');
    if (c.ok === null) return notChecked(name, 'no payment yet'); // the broker's own mark for a check that couldn't run
    return {
      name, label: LABELS[name], state: c.ok === true ? 'pass' : 'fail', is: shown(name, c), mustBe: name === 'card' ? 'matches' : c.mustBe ?? null,
    };
  });
  for (const name of failed) {
    if (!CHECKS.includes(name)) rows.push({ name, label: LABELS[name] ?? 'Another check by our broker', state: 'fail', is: null, mustBe: null });
  }
  return rows;
}

// Why our broker refused, one plain sentence per failed check, most important first. `checks` is the broker's own check map.
// The first sentence is also the slip's reason line, so each one fits the slip's 570 px column at 28 px.
export function refusalReasons({ failed = [], checks = {} }, agentId) {
  const agent = `Agent ${agentId}`;
  const reasons = failed.map((name) => {
    const c = checks[name];
    switch (name) {
      case 'status':
        if (c?.is === 'not registered') return `The Agent Registry has no ${agent}.`;
        return typeof c?.is === 'string' ? `The registry shows ${c.is}.` : `The registry doesn’t show ${agent} Active.`;
      case 'payer': return `Paid from a wallet that isn’t ${agent}’s.`;
      case 'owner': return `${agent} isn’t our client’s agent.`;
      case 'card': return 'Its Agent Card doesn’t match its pin.';
      case 'walletAgents': {
        const others = Array.isArray(c?.is) ? c.is.filter((id) => String(id) !== String(agentId)) : [];
        if (others.length) return 'Another Active agent uses this wallet.';
        // A revoked agent's wallet belongs to no Active agent: the status sentence already says why.
        if (failed.includes('status') || failed.includes('payer')) return null;
        return 'No Active agent uses this wallet.';
      }
      case 'memo': return 'The memo doesn’t match this deposit.';
      case 'registry': return 'The broker couldn’t read the registry.';
      default: return 'Refused for a reason this page can’t name.';
    }
  });
  return [...new Set(reasons.filter(Boolean))];
}

// Shown under a refusal at the request for terms, where the agent never signed anything.
export const TERMS_NOTE = 'Our broker gave no payment terms, so the agent had nothing to sign.';
