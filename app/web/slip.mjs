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

// `outcome` is what the server kept from one real send to our broker (public values only).
export function slipFor(outcome) {
  if (outcome.stage === 'terms') return { slip: null, reason: 'Our broker gave the agent no payment terms, so the agent signed nothing.' };
  const base = {
    status: 'LIVE',
    agentName: agentLabel(outcome.agentId),
    badgeShort: outcome.badge,
    currency: 'CCD',
    amount: amountText(outcome.amountMicroCcd),
    agentKeyHex: outcome.agentKeyHex,
    discloseDisplayName: false,
  };
  // Short Base58Check badge string; not every badge starts JyP9X (#1799's is JyP9U…). The slip is laid out for 21 characters.
  if (!/^[1-9A-HJ-NP-Za-km-z]{21}$/.test(outcome.badge ?? '') || !HEX64.test(outcome.agentKeyHex ?? '')) {
    return { slip: null, reason: 'The badge or the agent key could not be read live.' };
  }
  if (outcome.kind === 'accepted') {
    if (!HEX64.test(outcome.transaction ?? '') || !HEX128.test(outcome.brokerSignatureHex ?? '')
      || !HEX128.test(outcome.agentSignatureHex ?? '') || !HEX64.test(outcome.brokerKeyHex ?? '')) {
      return { slip: null, reason: 'The transaction hash or a signature is missing from the broker reply.' };
    }
    return {
      hash: '#accepted',
      slip: {
        ...base,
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
  // The refused slip says the owner revoked the agent, so it is drawn only for that refusal.
  if (!outcome.failed?.includes('status') || outcome.registryStatus !== 'Revoked') {
    return { slip: null, reason: 'Our broker refused for a reason other than a revoke, so the revoke slip does not apply.' };
  }
  const revokedAtLocal = outcome.revokedAt && zurichTime(outcome.revokedAt);
  if (!revokedAtLocal) return { slip: null, reason: 'The revoke time could not be read from the registry.' };
  if (!HEX128.test(outcome.agentSignatureHex ?? '')) return { slip: null, reason: 'The agent signature is missing.' };
  return {
    hash: '',
    slip: {
      ...base,
      revokedAtLocal,
      refusedPaymentSigHex: outcome.agentSignatureHex,
      refusedTransactionHash: null,
      acceptHash: null,
      acceptedPaymentSigHex: null,
      brokerSigHex: null,
      brokerKeyHex: outcome.brokerKeyHex ?? null,
    },
  };
}

// The broker's six checks, in the order it lists them. `registry` is the refusal when the registry could not be read at all.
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
    return {
      name, label: LABELS[name], state: c.ok === true ? 'pass' : 'fail', is: shown(name, c), mustBe: name === 'card' ? 'matches' : c.mustBe ?? null,
    };
  });
  for (const name of failed) {
    if (!CHECKS.includes(name)) rows.push({ name, label: LABELS[name] ?? 'Another check by our broker', state: 'fail', is: null, mustBe: null });
  }
  return rows;
}

// Why our broker refused, one plain sentence per failed check. `checks` is the broker's own check map.
export function refusalReasons({ failed = [], checks = {} }, agentId) {
  const agent = `Agent ${agentId}`;
  const reasons = failed.map((name) => {
    const c = checks[name];
    switch (name) {
      case 'status':
        if (c?.is === 'not registered') return `The Agent Registry has no ${agent}.`;
        return typeof c?.is === 'string' ? `The registry shows ${c.is}.` : `The registry doesn’t show ${agent} as Active.`;
      case 'payer': return `Paid from a wallet that isn’t ${agent}’s.`;
      case 'owner': return `${agent} doesn’t belong to our broker’s client.`;
      case 'card': return `${agent}’s Agent Card doesn’t match its on-chain pin.`;
      case 'walletAgents': {
        const others = Array.isArray(c?.is) ? c.is.filter((id) => String(id) !== String(agentId)) : [];
        if (others.length) return 'Another Active agent uses this wallet, so our broker refuses it.';
        // A revoked agent's wallet belongs to no Active agent: the status sentence already says why.
        if (failed.includes('status') || failed.includes('payer')) return null;
        return 'No Active agent is registered to this wallet.';
      }
      case 'memo': return 'The memo doesn’t name this agent and a fresh reference.';
      case 'registry': return 'Couldn’t read the Agent Registry.';
      default: return 'Our broker refused for a reason this page can’t name.';
    }
  });
  return [...new Set(reasons.filter(Boolean))];
}

// Shown under a refusal at the request for terms, where the agent never signed anything.
export function termsNote(registryStatus) {
  const nothing = 'Our broker sent no payment terms, so the agent had nothing to sign.';
  return registryStatus === 'Revoked'
    ? `${nothing} To see our broker refuse a signed deposit, use an Active agent: sign, revoke, then send.`
    : nothing;
}
