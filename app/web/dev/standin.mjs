// STAND-IN, INTERNAL ONLY. The real createApp with fake testnet calls, so every page state can be rendered without a key or a fee.
// Its output proves the page, never the chain: no stand-in screenshot goes in the README, the video or Devpost.
// Values come from the #1741 hero run (dev/fixtures.mjs); anything no run has is spelled PLACEHOLDER.
// Adapted from Simon's review harness (trusted-agents-review/harness/standin.mjs).
//
//   node dev/standin.mjs            # http://127.0.0.1:4431, scenario "active"
//   curl -X POST http://127.0.0.1:4431/__scenario/hero
import http from 'node:http';
import { once } from 'node:events';
import { createApp } from '../app.mjs';
import {
  ACCEPTED_TX, AGENT_ID, BROKER, HERO, LIVE_1741_TERMS_REFUSAL, OTHER_AGENT_PLACEHOLDER, OTHER_WALLET_PLACEHOLDER,
  PAYER, REVOKE, REVOKED_AT, RUN, brokerChecks, refusal,
} from './fixtures.mjs';

export const SCENARIOS = {
  active: 'Active agent; deposits are accepted, the revoke works',
  hero: 'Like active, but the agent signs the hero run’s refused payment: sign, revoke, send draws the hero slip',
  revoked: 'The registry shows Revoked from the start; Sign gets the terms refusal',
  'wrong-wallet': 'The registry lists another wallet for the agent; our broker refuses the payer',
  'shared-wallet': 'Another Active agent uses the wallet; our broker refuses',
  'bad-memo': 'The signed memo has the wrong reference; our broker refuses',
  'registry-down': 'Our broker can’t read the Agent Registry when the deposit arrives',
  'registry-down-terms': 'Our broker can’t read the Agent Registry when the agent asks for terms',
  'status-error': 'Every registry read from the page fails',
  'send-500': 'Our broker answers HTTP 500 to the signed deposit',
  'revoke-fails': 'The revoke is rejected',
  'expire-fast': 'The signed deposit expires 4 s after signing',
  'offline-refresh': 'The first registry read works, every later one fails',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const START = Date.parse(HERO.registry.before.readAt.utc); // the page's clock starts where the hero run did

function build(name) {
  const started = Date.now();
  let jump = 0;
  const now = () => START + (Date.now() - started) + jump;
  const at = () => new Date(now()).toISOString();
  const S = { revoked: name === 'revoked', reads: 0, microCcd: HERO.balances.beforeAccepted.payerWallet.microCcd };

  const deps = {
    config: { agentId: AGENT_ID, amountMicroCcd: HERO.amount.microCcd, neverRevoke: [], ...(name === 'expire-fast' && { holdMs: 4000 }) },
    now,
    agentKeyHex: RUN.agentKeyHex,
    brokerKeyHex: RUN.brokerKeyHex,
    brokerAddress: BROKER,

    async readStatus() {
      S.reads += 1;
      if (name === 'status-error' || (name === 'offline-refresh' && S.reads > 1)) throw new Error('stand-in: registry read failed');
      return {
        agentId: AGENT_ID, readAt: at(), registryStatus: S.revoked ? 'Revoked' : 'Active', active: !S.revoked,
        badge: RUN.badgeShort, badgeValid: !S.revoked, registeredAt: null, revokedAt: S.revoked ? REVOKED_AT : null,
        registeredWallet: name === 'wrong-wallet' ? OTHER_WALLET_PLACEHOLDER : PAYER, payingWallet: PAYER,
        payingWalletIsRegistered: name !== 'wrong-wallet', walletMicroCcd: S.microCcd, unavailable: [],
      };
    },

    async requestTerms() {
      await sleep(300);
      if (name === 'registry-down-terms') return { status: 403, body: { deposit: 'refused', agentId: AGENT_ID, stage: 'on-request', failed: ['registry'], brokerSignature: null, checks: {} } };
      return S.revoked ? { status: 403, body: LIVE_1741_TERMS_REFUSAL } : { status: 402, body: {} };
    },

    async signDeposit() {
      await sleep(300);
      return { headers: { 'PAYMENT-SIGNATURE': 'stand-in' }, agentSignatureHex: name === 'hero' ? RUN.refusedPaymentSigHex : RUN.acceptedPaymentSigHex };
    },

    async sendDeposit() {
      await sleep(600);
      if (name === 'send-500') return { status: 500, body: { error: 'stand-in broker error' } };
      if (name === 'registry-down') return { status: 403, body: { deposit: 'refused', agentId: AGENT_ID, stage: 'on-request', failed: ['registry'], brokerSignature: null, checks: {} } };
      if (S.revoked) {
        return { status: 403, body: refusal(brokerChecks({ status: { ok: false, is: 'Revoked', mustBe: 'Active' }, walletAgents: { ok: false, is: [], mustBe: [AGENT_ID] } })) };
      }
      const wrong = {
        'wrong-wallet': { payer: { ok: false, is: PAYER, mustBe: OTHER_WALLET_PLACEHOLDER }, walletAgents: { ok: false, is: [], mustBe: [AGENT_ID] } },
        'shared-wallet': { walletAgents: { ok: false, is: [AGENT_ID, OTHER_AGENT_PLACEHOLDER], mustBe: [AGENT_ID] } },
        'bad-memo': { memo: { ok: false, is: 'agent 1741 deposit PLACEHOLDER-wrong-reference', mustBe: 'agent 1741 deposit PLACEHOLDER-reference' } },
      }[name];
      if (wrong) return { status: 403, body: refusal(brokerChecks(wrong)) };
      S.microCcd = HERO.balances.afterAccepted.payerWallet.microCcd;
      return {
        status: 200,
        body: {
          ...HERO.accepted.http.body, checks: { ok: true, failed: [], checks: brokerChecks(), checkedAt: at() },
        },
      };
    },

    readTransaction: async () => ACCEPTED_TX,

    async revoke() {
      await sleep(1500);
      if (name === 'revoke-fails') throw new Error('stand-in rejection');
      S.revoked = true;
      jump = Math.max(jump, Date.parse(REVOKE.finalizedSeenAt) - (START + (Date.now() - started))); // the hero run's finalization
      return REVOKE;
    },
    log: () => {},
  };
  return createApp(deps);
}

export async function startStandin({ port = 0, scenario = 'active' } = {}) {
  let app = build(scenario);
  const server = http.createServer((req, res) => {
    const control = /^\/__scenario\/([\w-]+)$/.exec(req.url);
    if (req.method === 'POST' && control) {
      if (!SCENARIOS[control[1]]) return res.writeHead(404).end(`unknown scenario; one of: ${Object.keys(SCENARIOS).join(', ')}`);
      app = build(control[1]);
      return res.end('ok');
    }
    return app(req, res);
  }).listen(port, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    scenario: (name) => fetch(`${url}/__scenario/${name}`, { method: 'POST' }).then((r) => { if (!r.ok) throw new Error(`scenario ${name}: ${r.status}`); }),
    close: () => server.close(),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { url } = await startStandin({ port: Number(process.env.STANDIN_PORT ?? 4431), scenario: process.argv[2] ?? 'active' });
  console.log(`STAND-IN (internal only, never evidence): ${url}`);
  for (const [name, what] of Object.entries(SCENARIOS)) console.log(`  POST ${url}/__scenario/${name}  ${what}`);
}
