// Concordium ID app over WalletConnect: the tutorial's request shape, a missing project id, and the browser wallet
// left as it was. No relay, and the vendor bundle is not imported.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  CHAIN_ID, ID_APP_LINES, METHOD, SESSION_KEY, accountOf, connectPlatform, createIdApp, idAppLink, IdAppError, isPhone, jsonStringify,
  presentationOf, presentationRequest, projectIdOf, requiredNamespaces,
} from './public/withheld/wallet-connect.mjs';
import { PHONE_FORBIDDEN, paintPhoneConnect, proofChrome, showBrowserWallet, showPhoneApp } from './public/withheld/connect-surface.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const updateTx = (label, receiveName = 'CIS-8004.register') => ({
  type: 'update', label, sender: 'ACCOUNT', contract: { index: 12802, subindex: 0 }, receiveName, maxEnergy: 5000, amountMicroCcd: '0',
  parameter: { hex: '00', json: '00', schema: 'HgEAAAA=', schemaType: 'TypeSchema' },
});

function fakeClient({ uri = 'wc:abc@2?relay-protocol=irn&symKey=ff', session, sessions, presentation = '{"proof":1}', request } = {}) {
  const requests = [];
  const connects = [];
  const disconnects = [];
  let list = sessions ?? [];
  const client = {
    requests, connects, disconnects,
    async connect(args) {
      connects.push(args);
      return {
        uri,
        approval: async () => {
          const next = session ?? { topic: 'topic-1', namespaces: { ccd: { accounts: ['ccd:testnet:3k9ACCOUNT'] } } };
          list = [next];
          return next;
        },
      };
    },
    async request(args) {
      requests.push(args);
      return request ? request(args) : { verifiablePresentationJson: presentation };
    },
    async disconnect(args) {
      disconnects.push(args);
    },
    session: { getAll: () => list },
  };
  return client;
}

test('request shape is the wallet connectors tutorial: ccd:testnet, request_verifiable_presentation, paramsJson', () => {
  assert.equal(CHAIN_ID, 'ccd:testnet');
  assert.equal(METHOD, 'request_verifiable_presentation');
  assert.deepEqual(requiredNamespaces(), {
    ccd: { methods: ['request_verifiable_presentation'], chains: ['ccd:testnet'], events: ['accounts_changed'] },
  });
  const statements = [{ type: 'AttributeInRange', attributeTag: 'dob' }];
  const req = presentationRequest('ab', statements);
  assert.deepEqual(req, {
    method: 'request_verifiable_presentation',
    params: { paramsJson: JSON.stringify({ challenge: 'ab', credentialStatements: statements }) },
  });
  const wide = { challenge: 'ab', credentialStatements: [{ min: 9007199254740993n, max: -2n, zero: 0n }] };
  assert.equal(jsonStringify(wide), '{"challenge":"ab","credentialStatements":[{"min":9007199254740993,"max":-2,"zero":0}]}');
  assert.equal(jsonStringify({ challenge: 'ab', credentialStatements: statements }), JSON.stringify({ challenge: 'ab', credentialStatements: statements }));
  assert.equal(accountOf({ ccd: { accounts: ['ccd:testnet:3XSLuJcXg6xEua6iBPnWacc3iWh93yEDMCqX8FbE3RDSbEnT9P'] } }), '3XSLuJcXg6xEua6iBPnWacc3iWh93yEDMCqX8FbE3RDSbEnT9P');
  assert.equal(accountOf({}), null);
  assert.equal(accountOf({ ccd: { accounts: ['ccd:testnet:'] } }), null);
  assert.equal(presentationOf({ verifiablePresentationJson: '{"a":1}' }), '{"a":1}');
  assert.equal(presentationOf({ verifiablePresentationJson: '' }), null);
  assert.equal(presentationOf({}), null);
});

test('the ID app link percent-encodes the pairing URI, and a phone is decided from the user agent', () => {
  const uri = 'wc:abc@2?relay-protocol=irn&symKey=ff';
  const link = idAppLink(uri);
  assert.equal(link, `concordiumidapp://wallet-connect?encodedUri=${encodeURIComponent(uri)}`);
  assert.equal(link.includes('&'), false);
  assert.equal(link.includes('?relay'), false);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), true);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), true);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)' }), true);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), true);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', coarse: true, hoverNone: true }), true);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }), false);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }), false);
  assert.equal(isPhone({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', coarse: true, hoverNone: true }), true);
});

test('a blank project id is not an id', () => {
  assert.equal(projectIdOf('  test-project  '), 'test-project');
  assert.equal(projectIdOf(''), null);
  assert.equal(projectIdOf('   '), null);
  assert.equal(projectIdOf(null), null);
  assert.equal(projectIdOf(undefined), null);
  assert.equal(projectIdOf(1), null);
  for (const line of Object.values(ID_APP_LINES)) {
    assert.doesNotMatch(line, /error|reject|undefined|extension/i);
    assert.equal(line.includes('\u2019'), false);
    assert.equal(line.includes('\u2014'), false);
  }
});

test('a missing project id never connects or loads the client', async () => {
  let connects = 0;
  let loads = 0;
  const app = createIdApp({
    storage: () => memory(),
    loadClient: async () => { loads += 1; throw new Error('loaded'); },
    projectId: async () => null,
  });
  const err = await app.connect({ projectId: '  ', client: { connect: async () => { connects += 1; } } }).catch((e) => e);
  assert.equal(err.name, 'IdAppError');
  assert.equal(err.line, ID_APP_LINES.off);
  assert.equal(connects, 0);
  assert.equal(loads, 0);
  const bare = await app.connect({ projectId: null }).catch((e) => e);
  assert.equal(bare.line, ID_APP_LINES.off);
  assert.equal(loads, 0);
});

test('connect shows the raw pairing URI, then a proof request uses the tutorial method', async () => {
  const mem = memory();
  const seen = [];
  const client = fakeClient();
  const app = createIdApp({
    storage: () => mem,
    loadClient: async () => { throw new Error('bundle loaded'); },
    phone: () => false,
    assign: (link) => seen.push(['assign', link]),
    projectId: async () => null,
  });
  const account = await app.connect({
    projectId: 'test-project',
    client,
    phone: false,
    handoff: (info) => seen.push(['handoff', info]),
  });
  assert.equal(account, '3k9ACCOUNT');
  assert.deepEqual(client.connects, [{ requiredNamespaces: requiredNamespaces() }]);
  assert.equal(seen.length, 1);
  assert.equal(seen[0][1].uri, 'wc:abc@2?relay-protocol=irn&symKey=ff');
  assert.equal(seen[0][1].link, idAppLink(seen[0][1].uri));
  assert.equal(seen[0][1].phone, false);
  assert.deepEqual(JSON.parse(mem.getItem(SESSION_KEY)), { topic: 'topic-1' });
  const statements = [{ min: 1n }];
  const proof = await app.presentation(ID_APP_LINES.prove, 'chal', statements);
  assert.equal(proof, '{"proof":1}');
  assert.deepEqual(client.requests[0], {
    topic: 'topic-1',
    chainId: 'ccd:testnet',
    request: presentationRequest('chal', statements),
  });
  assert.match(client.requests[0].request.params.paramsJson, /"min":1(?!")/);
  await app.disconnect();
  assert.deepEqual(client.disconnects, [{ topic: 'topic-1', reason: { code: 1, message: 'user disconnecting' } }]);
  assert.equal(mem.getItem(SESSION_KEY), null);
});

test('a phone handoff is the deep link, and a later proof uses wc:<topic>@2', async () => {
  const order = [];
  const client = fakeClient();
  const app = createIdApp({
    storage: () => memory(),
    loadClient: async () => { throw new Error('bundle loaded'); },
    phone: () => true,
    assign: (link) => order.push(['assign', link]),
  });
  app.setHandoff((info) => order.push(['later', info]));
  await app.connect({
    projectId: 'test-project',
    client,
    handoff: (info) => order.push(['handoff', info]),
  });
  assert.equal(order[0][0], 'handoff');
  assert.equal(order[1][0], 'assign');
  assert.equal(order[1][1], order[0][1].link);
  assert.equal(order[0][1].phone, true);
  await app.presentation(ID_APP_LINES.signIn, 'ab', []);
  const later = order.find((e) => e[0] === 'later');
  assert.equal(later[1].uri, 'wc:topic-1@2');
  assert.equal(later[1].link, idAppLink('wc:topic-1@2'));
  assert.equal(order.filter((e) => e[0] === 'assign').at(-1)[1], idAppLink('wc:topic-1@2'));
});

test('an existing pairing has no URI, and a stored topic is restored without a new QR', async () => {
  const mem = memory();
  mem.setItem(SESSION_KEY, JSON.stringify({ topic: 'topic-9', extra: 'nope' }));
  let loads = 0;
  const client = fakeClient({ sessions: [{ topic: 'topic-9' }], presentation: '{"ok":true}', uri: undefined });
  const app = createIdApp({
    storage: () => mem,
    loadClient: async (id) => { loads += 1; assert.equal(id, 'test-project'); return client; },
    phone: () => false,
    projectId: async () => ' test-project ',
  });
  let handed = false;
  const proof = await app.presentation(ID_APP_LINES.prove, 'ab', []);
  assert.equal(proof, '{"ok":true}');
  assert.equal(loads, 1);
  assert.equal(client.connects.length, 0);
  assert.equal(handed, false);
  const quiet = fakeClient({ uri: null, session: { topic: 'topic-2', namespaces: { ccd: { accounts: ['ccd:testnet:ADDR'] } } } });
  const again = createIdApp({ storage: () => memory(), loadClient: async () => { throw new Error('bundle'); }, phone: () => false });
  const account = await again.connect({ projectId: 'test-project', client: quiet, handoff: () => { handed = true; } });
  assert.equal(account, 'ADDR');
  assert.equal(handed, false);
});

test('restore without a project id or a session does not load a client for the first, and says to connect again for the second', async () => {
  const mem = memory();
  mem.setItem(SESSION_KEY, JSON.stringify({ topic: 'topic-9' }));
  let loads = 0;
  const off = createIdApp({
    storage: () => mem,
    loadClient: async () => { loads += 1; throw new Error('loaded'); },
    projectId: async () => '',
  });
  const missing = await off.presentation(ID_APP_LINES.prove, 'ab', []).catch((e) => e);
  assert.equal(missing.line, ID_APP_LINES.off);
  assert.equal(loads, 0);
  assert.equal(mem.getItem(SESSION_KEY), JSON.stringify({ topic: 'topic-9' }));
  const gone = createIdApp({
    storage: () => mem,
    loadClient: async () => fakeClient({ sessions: [] }),
    projectId: async () => 'test-project',
  });
  const again = await gone.presentation(ID_APP_LINES.prove, 'ab', []).catch((e) => e);
  assert.equal(again.line, ID_APP_LINES.again);
  assert.equal(mem.getItem(SESSION_KEY), null);
});

test('the product context is what publishes the project id', () => {
  const src = fs.readFileSync(new URL('./lib/product/context.mjs', import.meta.url), 'utf8');
  assert.match(src, /walletConnectProjectId: projectIdOf\(env\.WALLETCONNECT_PROJECT_ID\)/);
  const banned = '76324905a70fe5c388bab46d3e0564dc';
  for (const file of ['public/withheld/wallet-connect.mjs', 'public/withheld/wallet-owner.mjs', 'public/withheld/pages/owner.mjs', 'public/owner.html', 'lib/product/context.mjs', 'lib/product/router.mjs']) {
    assert.equal(fs.readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').includes(banned), false, file);
  }
});

// The browser wallet, with the ID app beside it. sessionStorage is installed before wallet-owner (and api.mjs) load.
globalThis.sessionStorage = memory();

async function ownerWallet() {
  return import('./public/withheld/wallet-owner.mjs');
}

test('browser wallet sign-in and proof are unchanged when no ID app topic is stored', async () => {
  const seen = [];
  const posts = [];
  const presentation = { toString: () => '{"from":"extension"}' };
  globalThis.window = {
    concordium: {
      requestVerifiablePresentation: async (challenge, credentialStatements) => {
        seen.push({ challenge, credentialStatements });
        return presentation;
      },
    },
  };
  globalThis.fetch = async (url, init) => {
    const path = String(url);
    posts.push({ path, body: init?.body ? JSON.parse(init.body) : null });
    if (path.endsWith('/api/v1/owners/wallet/challenge')) return json({ challenge: 'ab', token: 'tok', credentialStatements: [{ type: 'age' }] });
    if (path.endsWith('/api/v1/owners/wallet/session')) return json({ token: 'tok2', owner: { kind: 'wallet', account: 'ACCOUNT' } });
    return json({ line: 'unexpected' }, 500);
  };
  try {
    const w = await ownerWallet();
    await w.disconnectIdApp();
    const session = await w.signIn('ACCOUNT');
    assert.equal(session.token, 'tok2');
    assert.deepEqual(seen, [{ challenge: 'ab', credentialStatements: [{ type: 'age' }] }]);
    assert.deepEqual(posts.map((p) => p.path), ['/api/v1/owners/wallet/challenge', '/api/v1/owners/wallet/session']);
    assert.deepEqual(posts[1].body, { account: 'ACCOUNT', token: 'tok', presentation: '{"from":"extension"}' });
    seen.length = 0;
    const proof = await w.prove({ challenge: 'cd', credentialStatements: [{ type: 'age' }] });
    assert.equal(proof, '{"from":"extension"}');
    assert.deepEqual(seen, [{ challenge: 'cd', credentialStatements: [{ type: 'age' }] }]);
  } finally {
    delete globalThis.window;
    delete globalThis.fetch;
  }
});

test('an ID app presentation is posted as the returned string, and send stays on the browser wallet', async () => {
  const ext = [];
  const posts = [];
  const client = fakeClient({ presentation: '{"from":"id-app"}' });
  globalThis.window = {
    concordium: {
      connect: async () => 'ACCOUNT',
      requestVerifiablePresentation: async () => { ext.push('prove'); return { toString: () => '{"from":"extension"}' }; },
      sendTransaction: async () => { ext.push('send'); return 'ab'.repeat(32); },
    },
  };
  globalThis.fetch = async (url, init) => {
    const path = String(url);
    posts.push({ path, body: init?.body ? JSON.parse(init.body) : null });
    if (path.endsWith('/challenge')) return json({ challenge: 'ab', token: 'tok', credentialStatements: [{ type: 'age' }] });
    if (path.endsWith('/session')) return json({ token: 'tok2', owner: { kind: 'wallet', account: '3k9ACCOUNT' } });
    return json({ walletConnectProjectId: null });
  };
  const w = await ownerWallet();
  try {
    const missed = await w.connectIdApp({ projectId: '', client }).catch((e) => e);
    assert.equal(missed.name, 'WalletError');
    assert.equal(missed.line, ID_APP_LINES.off);
    assert.equal(client.connects.length, 0);
    const account = await w.connectIdApp({ projectId: 'test-project', client, phone: false });
    assert.equal(account, '3k9ACCOUNT');
    await w.signIn(account);
    assert.deepEqual(posts.at(-1).body, { account: '3k9ACCOUNT', token: 'tok', presentation: '{"from":"id-app"}' });
    assert.equal(client.requests[0].request.method, METHOD);
    assert.equal(client.requests[0].chainId, CHAIN_ID);
    const proof = await w.prove({ challenge: 'cd', credentialStatements: [] });
    assert.equal(proof, '{"from":"id-app"}');
    assert.equal(ext.length, 0);
    const hash = await w.send('ACCOUNT', updateTx('Pin the Agent Card'));
    assert.equal(hash, 'ab'.repeat(32));
    assert.deepEqual(ext, ['send']);
    await w.connect();
    assert.equal(globalThis.sessionStorage.getItem(SESSION_KEY), null);
    ext.length = 0;
    const after = await w.prove({ challenge: 'ee', credentialStatements: [] });
    assert.equal(after, '{"from":"extension"}');
    assert.deepEqual(ext, ['prove']);
    assert.equal(client.requests.length, 2, 'the browser wallet proof did not go over WalletConnect');
  } finally {
    await (await ownerWallet()).disconnectIdApp();
    delete globalThis.window;
    delete globalThis.fetch;
  }
});

function element() {
  const node = {
    id: '', className: '', type: '', textContent: '', hidden: false, disabled: false, children: [], parent: null, listeners: {},
    setAttribute(name, value) { if (name === 'id') node.id = value; },
    append(...kids) { for (const kid of kids) { kid.remove(); kid.parent = node; node.children.push(kid); } },
    insertBefore(kid, before) {
      kid.remove();
      kid.parent = node;
      const at = before ? node.children.indexOf(before) : node.children.length;
      node.children.splice(at < 0 ? node.children.length : at, 0, kid);
    },
    remove() {
      if (!node.parent) return;
      node.parent.children = node.parent.children.filter((child) => child !== node);
      node.parent = null;
    },
    addEventListener(type, fn) { (node.listeners[type] ??= []).push(fn); },
    click() { for (const fn of node.listeners.click ?? []) fn(); },
    querySelector(sel) {
      const walk = (current) => {
        if (sel.startsWith('#') && current.id === sel.slice(1)) return current;
        if (sel.startsWith('.') && current.className.split(/\s+/).includes(sel.slice(1))) return current;
        for (const child of current.children) {
          const found = walk(child);
          if (found) return found;
        }
        return null;
      };
      for (const child of node.children) {
        const found = walk(child);
        if (found) return found;
      }
      return null;
    },
  };
  return node;
}

function textOf(node) {
  return `${node.textContent ?? ''}${(node.children ?? []).map(textOf).join('')}`;
}

function connectFixture() {
  const doc = { createElement: () => element() };
  const panel = element();
  panel.ownerDocument = doc;
  const add = (tag, props, text) => {
    const node = element();
    Object.assign(node, props);
    node.textContent = text ?? '';
    panel.append(node);
    return node;
  };
  add('h2', { id: 'ob-connect-h' }, 'Connect your wallet.');
  add('p', { className: 'ob-sub muted' }, 'Your Concordium ID stays in it. Shops get one fact.');
  add('button', { id: 'wallet-connect' }, 'Connect Concordium Wallet');
  add('p', { id: 'wallet-status' }, '');
  add('button', { id: 'id-app-choice' }, 'Use the phone app');
  add('p', { id: 'id-app-status' }, '');
  const install = add('div', { id: 'ob-install' }, '');
  const step = element();
  step.textContent = 'Desktop Chrome';
  install.append(step);
  const wallet = element();
  wallet.textContent = 'Add Concordium Wallet';
  install.append(wallet);
  return panel;
}

test('the platform follows the device, and each connect screen leaves the other flow out', () => {
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', innerWidth: 320 }), 'desktop');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', coarse: true, hoverNone: false }), 'desktop');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', coarse: true, hoverNone: true }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)', userAgentDataMobile: true }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', connect: 'desktop' }), 'desktop');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', connect: 'phone' }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Mobile)' }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel Tablet)' }), 'phone');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', extension: true }), 'desktop');
  assert.equal(connectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', extension: true, connect: 'phone' }), 'phone');
  const src = fs.readFileSync(new URL('./public/withheld/wallet-connect.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /innerWidth|max-width/);

  const phoneProof = proofChrome('phone');
  assert.equal(phoneProof.choice, null);
  assert.doesNotMatch(`${phoneProof.label} ${phoneProof.note}`, PHONE_FORBIDDEN);
  const deskProof = proofChrome('desktop');
  assert.equal(deskProof.choice, 'Use the phone app');
  assert.doesNotMatch(`${deskProof.label} ${deskProof.choice} ${deskProof.note}`, /Open Concordium ID/);

  const panel = connectFixture();
  assert.equal(panel.querySelector('#id-app-qr'), null);
  assert.equal(textOf(panel).includes('Open Concordium ID'), false);
  showPhoneApp(panel, { onBack: () => showBrowserWallet(panel) });
  assert.equal(panel.querySelector('#wallet-connect'), null);
  assert.equal(panel.querySelector('#ob-install'), null);
  assert.notEqual(panel.querySelector('#id-app-qr'), null);
  assert.equal(textOf(panel).includes('Connect Concordium Wallet'), false);
  assert.equal(textOf(panel).includes('Desktop Chrome'), false);
  assert.match(textOf(panel), /Use the browser wallet/);
  panel.querySelector('#id-app-back').click();
  assert.notEqual(panel.querySelector('#wallet-connect'), null);
  assert.equal(panel.querySelector('#id-app-qr'), null);
  assert.equal(textOf(panel).includes('Scan to connect.'), false);
  assert.equal(textOf(panel).includes('Use the browser wallet'), false);

  const phonePanel = connectFixture();
  paintPhoneConnect(phonePanel);
  assert.equal(phonePanel.querySelector('#wallet-connect'), null);
  assert.equal(phonePanel.querySelector('#ob-install'), null);
  assert.equal(phonePanel.querySelector('#id-app-qr'), null);
  assert.equal(phonePanel.querySelector('#id-app-choice'), null);
  assert.equal(phonePanel.querySelector('#id-app-open').textContent, 'Open Concordium ID');
  assert.equal(phonePanel.querySelector('#id-app-open').disabled, true);
  assert.doesNotMatch(textOf(phonePanel), PHONE_FORBIDDEN);
});

test('the owner page keeps the browser wallet, and the phone app is a separate choice', () => {
  const html = fs.readFileSync(new URL('./public/owner.html', import.meta.url), 'utf8');
  assert.match(html, /id="wallet-connect"/);
  assert.match(html, /id="id-app-choice"/);
  assert.match(html, /Use the phone app/);
  assert.doesNotMatch(html, /id="id-app-qr"/);
  assert.doesNotMatch(html, /Open Concordium ID/);
  const owner = fs.readFileSync(new URL('./public/withheld/wallet-owner.mjs', import.meta.url), 'utf8');
  assert.match(owner, /phoneNow\(\)/);
  assert.match(owner, /LAPTOP_WRITE/);
  const css = fs.readFileSync(new URL('./public/withheld/onboard.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.id-app-qr/);
});
