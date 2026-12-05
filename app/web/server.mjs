// Local one-page app: node server.mjs, then open http://127.0.0.1:4420. Concordium testnet only.
// Starts our broker (app/spike/20-broker.mjs) as its own process on port 4410, as the gate runs did.
import http from 'node:http';
import { createApp } from './app.mjs';
import { startBroker } from '../spike/deposit-harness.mjs';
import { liveDeps } from './live.mjs';

const PORT = Number(process.env.WEB_PORT ?? 4420);
const agentId = process.env.AGENT_ID ?? '1735';
const walletRole = process.env.WALLET_ROLE ?? 'owner-wallet'; // #1735's registered payment wallet
const amountMicroCcd = process.env.DEPOSIT_MICRO_CCD ?? '1000000';
const NEVER_REVOKE = ['1735'];

const deps = liveDeps({ agentId, walletRole, amountMicroCcd, runLog: new URL('./runs.jsonl', import.meta.url) });
const broker = await startBroker(amountMicroCcd);
const server = http.createServer(createApp({ ...deps, config: { ...deps.config, neverRevoke: NEVER_REVOKE } }));
server.listen(PORT, '127.0.0.1', () => console.log(`one-page app: http://127.0.0.1:${PORT} (agent ${agentId}, testnet)`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    broker.stop();
    server.close();
    process.exit(0);
  });
}
