// Turns one live deposit outcome into the run.json that Jony's slip (design/pitches/src/deposit-slip-hero.html) draws.
// Returns null when a value the slip needs is not available live: the page then shows no slip, never a made-up one.

// The slip's name field. The token id, not the Agent Card name (cards may not be shown until they are re-pinned).
export const agentLabel = (agentId) => `Agent ${agentId}`;

export const amountText = (microCcd) => (Number(microCcd) / 1e6).toFixed(2);

// "14:03 CET": the time in Zurich, as on the approved hero. CEST in summer.
export function zurichTime(iso) {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset',
  }).formatToParts(when).map((p) => [p.type, p.value]));
  const zone = { 'GMT+1': 'CET', 'GMT+2': 'CEST' }[parts.timeZoneName];
  return zone ? `${parts.hour}:${parts.minute} ${zone}` : null;
}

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

const LABELS = {
  status: 'Registry status',
  payer: 'Paid from the agent’s registered wallet',
  owner: 'Agent belongs to the broker’s client',
  card: 'Agent Card matches its on-chain pin',
  walletAgents: 'Wallet belongs to this agent only',
  memo: 'Signed memo names this agent and reference',
  registry: 'Registry could be read',
};

// The broker's check list, for the page. Card hashes are left out: no card hash is shown until #1741 is re-pinned.
export function publicChecks(result) {
  const checks = result?.checks ?? {};
  const rows = Object.entries(checks).map(([name, c]) => ({
    name,
    label: LABELS[name] ?? name,
    ok: c.ok === true,
    is: name === 'card' ? (c.ok ? 'matches' : 'does not match') : c.is ?? null,
    mustBe: name === 'card' ? 'matches' : c.mustBe ?? null,
  }));
  for (const name of result?.failed ?? []) {
    if (!checks[name]) rows.push({ name, label: LABELS[name] ?? name, ok: false, is: result.error ?? null, mustBe: null });
  }
  return rows;
}
