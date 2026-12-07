// FIXTURE SERVER, DESIGN ONLY. Serves app/judge/public and a stub of app/judge/CONTRACT.md so the page can be built and
// screenshotted before the real API exists. Nothing here touches testnet. Live runs below are fixtures (only the agents'
// names, badges and Agent 1799's public key are real); the recorded runs are the builder's real ones. Never deploy this folder (exclude public/dev/ from the build).
//
//   node app/judge/public/dev/fixture-server.mjs [port=4431] [mode=live|recorded|busy|down|error] [holdAfter=<event>]
//
// holdAfter stops the stream after that event and keeps the request open, so a screenshot can catch the run mid-way.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [port = '4431', mode = 'live', holdAfter = ''] = process.argv.slice(2);
const STEP_MS = Number(process.env.STEP_MS ?? 700);

const AGENT_KEY = '20e828d2577cd273fc7d5c4fbae689121722f1cd3c5e65ca1bade933e65b148c'; // Agent 1799's real public key
const FIX = (n) => (n.repeat(64)).slice(0, 64);
const SIG = { owner: '62f61e21b734ebf730c5ddc296d7013b36877d4d55dd2085ecf6789bdee77f9dd67d237338fda60601547f3d1cf0dee14d15cd42b417b450039f999295a22706',
  owner2: '5db5751e447ccd8a1880cad54f8d71ac489511332070091f51b17d05074dc1f184315cffca605e3abe1702460be46617990ffaa9faf77d9bf178d120e16dfb0d' };
const OWNER2_KEY = '80ac04e5d00ffe097ff3cb3e52fe855bb1cfc4cfacb977a621541766bf6b1e7b';
const SHOP_KEY = 'b7c1f0e2a4d6c8e0f2a4b6c8d0e2f4a6b8c0d2e4f6a8b0c2d4e6f8a0b2c4d6e8';
const SHOP_SIG = 'f12e983d26c926fa036570154d0b97e3646a824774a21e60cd4cc1ebd2278964e52fb9b80ea9a7eaf9131ad0738b794d68ee516af7dc1d0e4d7f650c556ffe0a';
const TX = '9d4c7e21b0a35f68c1e2d9a47b3f0c56e8a1d2b39c4f5e6a7b8c9d0e1f2a3b4c'; // fixture, not on chain

const agents = [
  { key: 'owner', agentId: 1799, name: 'Agent 1799', badge: 'JyP9U26JEmrW2MmEkefbm', wallet: '4RdnFixtureWallet', ownerLabel: 'Fictional test identity', status: 'Active', statusReadAt: new Date().toISOString() },
  { key: 'owner2', agentId: 1849, name: 'Agent 1849', badge: 'JyP9UxpNp4nuWbeM6VbBa', wallet: '3NQq1rF1…eckyM', ownerLabel: 'Fictional test identity, born 2008', status: 'Active', statusReadAt: new Date().toISOString() },
];
const shop = { id: 'wine', name: 'Demo wine shop', asks: '21 or older', amount: '1.00', currency: 'CCD', sponsor: '3ShopFixtureSponsor' };

// The checks as the API sends them (lib/run.mjs labels; plain reasons, the verifier's raw words only in `detail`).
const checks = (owner) => {
  const a = agents.find((x) => x.key === owner).name;
  const ok = owner === 'owner';
  return [
    { id: 'payment', label: 'x402 payment signed for this order', ok: true, reason: 'valid x402 payment, memo names this agent and this challenge' },
    { id: 'challenge', label: 'One-time challenge from this shop', ok: true, reason: `issued by demo-wine-shop for ${a}, used once` },
    ok ? { id: 'proof', label: 'Proof checked at Concordium’s verifier', ok: true, reason: 'valid at Concordium’s hosted verifier' }
      : { id: 'proof', label: 'Proof checked at Concordium’s verifier', ok: false, reason: 'Concordium’s verifier rejected the proof: it doesn’t show ‘21 or older’.', detail: 'verifier 400: "Invalid cryptographic proofs: The credential was not valid.."' },
    { id: 'binding', label: 'Proof made for this payment', ok: ok ? true : null, reason: ok ? `answers demo-wine-shop’s challenge for ${a} and this payment` : 'not checked: no valid proof' },
    { id: 'status', label: 'Agent Registry: Active', ok: true, reason: 'Active' },
    { id: 'payer', label: `Paid from ${a}’s registered wallet`, ok: true, reason: `the registered wallet ${agents.find((x) => x.key === owner).wallet}` },
    { id: 'owner', label: `Proof from ${a}’s registered owner`, ok: ok ? true : null, reason: ok ? 'credential held by the registry owner; read from the chain record of the credential' : 'not checked: no valid proof' },
    { id: 'consent', label: 'Owner still lends ‘21 or older’ to this shop', ok: true, reason: 'the owner lends it' },
  ];
};

const result = (owner, recorded, at = new Date()) => {
  const a = agents.find((x) => x.key === owner);
  const accepted = owner === 'owner';
  return {
    id: `fixture-${owner}-${at.getTime()}`, recorded, at: at.toISOString(), shop: 'wine', owner, agentId: a.agentId, agentName: a.name, badge: a.badge,
    outcome: accepted ? 'accepted' : 'refused',
    slipLine: accepted ? '21 or older. Name withheld.' : 'Can’t prove 21 or older. The shop didn’t sign.',
    reason: accepted ? null : 'Can’t prove 21 or older. The shop didn’t sign.', checks: checks(owner), stubs: [], amount: '1.00', currency: 'CCD',
    agentPublicKey: owner === 'owner' ? AGENT_KEY : OWNER2_KEY, paymentSigHex: SIG[owner],
    shopPublicKey: accepted ? SHOP_KEY : null, shopSigHex: accepted ? SHOP_SIG : null,
    tx: accepted ? { hash: TX, ccdscan: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${TX}`, ccdexplorer: `https://ccdexplorer.io/testnet/transaction/${TX}`, sponsor: shop.sponsor, senderFeeCcd: '0' } : null,
    finalizedAt: accepted ? new Date(at.getTime() + 11000).toISOString() : null, // the block's own time
  };
};

// The real recorded runs the builder ships (app/judge/recorded-runs.json): real testnet values.
const recorded = JSON.parse(fs.readFileSync(path.join(PUBLIC, '..', 'recorded-runs.json'), 'utf8')).runs;
// Until the builder's file carries it: the consent run's real withdraw and restore transactions (CONTRACT.md `consent`).
const tx = (hash) => ({ hash, ccdscan: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`, ccdexplorer: `https://ccdexplorer.io/testnet/transaction/${hash}` });
for (const r of recorded) {
  if (r.id === 'run-20261206232255-1f0cad' && !r.consent) {
    r.consent = { withdrawnTx: tx('b5aa72365b2726fbb60d52282120d0d7871db24e0c82cbc7038210b0df11f082'), restoredTx: tx('98c2e69257446b14989d6314ebc5036447ee9cfa0f567fefa0fdbdb91e670228') };
  }
}

function state() {
  return {
    live: !['recorded', 'down'].includes(mode), liveReason: mode === 'recorded' ? 'The demo shop’s test CCD is running low; showing recorded runs until it’s topped up.' : null, // lib/funds.mjs
    busy: mode === 'busy', agents, shop, recorded,
  };
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/state') {
    if (mode === 'down') { res.writeHead(502); res.end('down'); return; }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(state())); return;
  }
  if (url.pathname === '/api/run' && req.method === 'POST') {
    let body = ''; for await (const c of req) body += c;
    const { owner } = JSON.parse(body || '{}');
    if (mode === 'busy') { res.writeHead(409, { 'content-type': 'application/json' }); res.end(JSON.stringify({ busy: true, message: 'Another run holds the lock.' })); return; }
    res.writeHead(200, { 'content-type': 'application/x-ndjson' });
    const accepted = owner === 'owner';
    const r = result(owner, false);
    const events = [
      { event: 'asked', statement: '21 or older', challenge: '3f9a1c…e04b' },
      { event: 'proved', ok: true, reason: null },
      { event: 'signed', agentPublicKey: r.agentPublicKey, paymentSigHex: r.paymentSigHex },
      ...(mode === 'error' ? [{ event: 'error', message: 'Testnet didn’t answer the shop in time. Nothing was sent.' }, { event: 'done', result: { ...r, outcome: 'error', slipLine: null, reason: 'Testnet didn’t answer the shop in time. Nothing was sent.', checks: [], tx: null, shopPublicKey: null, shopSigHex: null, finalizedAt: null } }] : [
        { event: 'checked', checks: r.checks, sign: accepted },
        ...(accepted ? [{ event: 'submitted', tx: { hash: TX, ccdscan: r.tx.ccdscan, ccdexplorer: r.tx.ccdexplorer }, shopPublicKey: SHOP_KEY, shopSigHex: SHOP_SIG }] : []),
        { event: 'done', result: r },
      ]),
    ];
    for (const e of events) {
      await new Promise((ok) => setTimeout(ok, STEP_MS));
      res.write(`${JSON.stringify(e)}\n`);
      if (e.event === holdAfter) return; // keep the request open
    }
    res.end(); return;
  }
  const file = path.join(PUBLIC, path.normalize(['/', '/judge'].includes(url.pathname) ? '/judge.html' : url.pathname));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(Number(port), '127.0.0.1', () => console.log(`fixture ${mode}${holdAfter ? ` hold after ${holdAfter}` : ''} on http://127.0.0.1:${port}`));
