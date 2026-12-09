// Token payments on recorded answers. Fetch is mocked: nothing here reaches the wallet proxy or submits a transaction.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { test } from 'node:test';
import { buildBasicAccountSigner, DataBlob, ed25519, x402Client, x402HTTPClient } from '../../../app/spike/sdk.mjs';
import { HttpsConcordiumScheme, NETWORK } from '../../../app/spike/x402-https.mjs';
import {
  allowlistedToken, ccdText, checkPayment, createShop, isAllowlistedToken, memoHex, paymentFor, paymentMemoOk, walletSpentToday, WINE_EUDEMO_PAYOUT,
} from '../index.mjs';
import { signer } from '../src/tokens.mjs';

const recorded = JSON.parse(fs.readFileSync(new URL('../../../app/cosigner/fixtures/recorded.json', import.meta.url), 'utf8'));
const AGENT = 1799;
const WALLET = recorded.registry.agent_of.agent_wallet;
const AT = Date.parse(recorded.recordedAt);
const wine = recorded.cases['wine-owner'];
const grant = { nonce: wine.challenge.nonce, issuedAt: recorded.recordedAt, statement: wine.challenge.statement };
const CCD = 1_000_000n;
const SPONSOR = '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1';
const SPONSOR_KEY = '22'.repeat(32);
const HASH = 'ab'.repeat(32);

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const b64 = (value) => JSON.parse(Buffer.from(value, 'base64').toString());
const requiredOf = (out) => b64(out.headers['PAYMENT-REQUIRED'] ?? out.headers['payment-required']);

function eudemoInfo({ paused = false, allowList = true, denyList = false, decimals = 6 } = {}) {
  return { tokenId: 'EUDemo', tokenState: { decimals, moduleState: { allowList, denyList, paused, name: 'EUDemo' } } };
}
function tokenAccount({ allowList = true, balance = '50000000', denyList } = {}) {
  const state = denyList === undefined ? { allowList } : { allowList, denyList };
  return {
    token: { tokenId: 'EUDemo' },
    tokenAccountState: { balance: { decimals: 6, value: balance }, state },
  };
}
function accBalance({ tokens = [tokenAccount()], nonce = 7 } = {}) {
  return { finalizedBalance: { accountNonce: nonce, accountAtDisposal: '100000000000', accountTokens: tokens } };
}

function installProxy(over = {}) {
  const calls = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    calls.push(`${init.method ?? 'GET'} ${u}`);
    if (u.includes('/v0/submitRawTransaction')) return json({ submissionId: HASH });
    if (u.includes('/v0/accNonce/')) return json({ nonce: 7, allFinal: true });
    if (u.includes('/v0/keyAccounts/')) {
      return json([{
        address: WALLET, credential_index: 0, is_simple_account: true, key_index: 0,
        public_key: { schemeId: 'Ed25519', verifyKey: over.publicKey },
      }]);
    }
    if (u.includes('/v0/plt/tokenInfo/')) return json(over.tokenInfo ?? eudemoInfo());
    if (u.includes('/v2/accBalance/')) {
      const address = decodeURIComponent(u.split('/v2/accBalance/')[1]);
      const tokens = address === WALLET ? (over.payerTokens ?? [tokenAccount()]) : (over.shopTokens ?? [tokenAccount()]);
      return json(accBalance({ tokens }));
    }
    if (u.includes('/v0/submissionStatus/')) return json(over.status ?? { status: 'finalized' });
    if (u.includes('/v3/accTransactions/')) return json(over.v3 ?? { transactions: [] });
    if (u.includes('/v1/accTransactions/')) return json({ transactions: [] });
    throw new Error(`unexpected fetch ${u}`);
  };
  return {
    calls,
    submitted: () => calls.filter((c) => c.includes('submitRawTransaction')),
    restore: () => { globalThis.fetch = previous; },
  };
}

function walletOf() {
  const signingKey = randomBytes(32).toString('hex');
  const publicKey = Buffer.from(ed25519.getPublicKey(signingKey)).toString('hex');
  return { address: WALLET, publicKey, signingKey };
}

function headerClient() {
  return new x402HTTPClient(new x402Client());
}
function requirementsFrom(out) {
  return headerClient().getPaymentRequiredResponse((name) => out.headers[name] ?? out.headers[name.toLowerCase()], out.body);
}
async function signRequirements(wallet, requirements, asset) {
  const account = { address: wallet.address, publicKey: wallet.publicKey, signer: buildBasicAccountSigner(wallet.signingKey) };
  const scheme = new HttpsConcordiumScheme(account, ({ extra }) => new DataBlob(Buffer.from(memoHex(String(AGENT), 'wine', extra.orderNonce), 'hex')));
  const core = new x402Client().register(NETWORK, scheme);
  const client = new x402HTTPClient(core);
  core.setSpendControls({ allowedAssets: [{ network: NETWORK, asset, maxAmountPerPayment: requirements.accepts[0].amount }] });
  const payment = await client.createPaymentPayload(requirements);
  const encoded = client.encodePaymentSignatureHeader(payment);
  return { header: encoded['PAYMENT-SIGNATURE'] ?? Object.values(encoded)[0], payment };
}
const signFor = (wallet, out, asset) => signRequirements(wallet, requirementsFrom(out), asset);
const encodePayment = (payment) => Buffer.from(JSON.stringify(payment)).toString('base64');

const shopDeps = (over = {}) => {
  const token = over.token;
  const row = { perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD };
  return {
    key: 'wine', catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
    sponsor: { address: SPONSOR, signingKey: SPONSOR_KEY },
    verify: async (p) => recorded.cases[p].answer,
    read: async (tool) => recorded.registry[tool],
    lookup: { holderOf: async (c) => recorded.holders[c] },
    consent: async () => true,
    limits: async () => (token ? { ...row, asset: token } : row),
    spentToday: async () => 0n,
    sponsorBalance: async () => 20_000_000_000n,
    now: () => AT + 60_000,
    ...(token ? { tokenPayTo: WINE_EUDEMO_PAYOUT } : {}),
    ...over,
  };
};

async function granted(shop) {
  const sealed = signer(createHash('sha256').update(`withheld-shop:wine:${SPONSOR_KEY}`).digest('hex'))
    .seal('proof', { shop: 'wine', agentId: String(AGENT), nonce: grant.nonce, issuedAt: grant.issuedAt, statement: grant.statement });
  const kept = await shop.grant({ agentId: String(AGENT), request: sealed, presentation: 'wine-owner' });
  assert.equal(kept.ok, true);
  return kept.grant.token;
}

test('the allowlist is EUDemo only, and omitting it is CCD', () => {
  assert.equal(isAllowlistedToken('EUDemo'), true);
  assert.equal(isAllowlistedToken('eudemo'), false);
  assert.equal(isAllowlistedToken('USDR'), false);
  assert.equal(allowlistedToken('EUDemo').decimals, 6);
  assert.throws(() => allowlistedToken('USDR'), /not allowlisted/);
  assert.throws(() => allowlistedToken('CCD'), /omit token to take CCD/);
  assert.deepEqual(paymentFor(), { asset: 'CCD', kind: 'ccd', unit: 'CCD', decimals: 6 });
  assert.equal(paymentFor('EUDemo').asset, 'EUDemo');
});

test('a shop that does not opt in still asks for CCD and ignores a token id on the checkout', async () => {
  const shop = createShop(shopDeps());
  assert.equal(shop.info().currency, 'CCD');
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], token: 'EUDemo' });
  const required = requiredOf(out);
  assert.equal(required.accepts[0].asset, 'CCD');
  assert.equal(out.body.currency, undefined);
  assert.equal(out.body.amountCcd, '12');
});

test('an unknown token is refused when the shop is created', () => {
  assert.throws(() => createShop(shopDeps({ token: 'USDR' })), /not allowlisted/);
  assert.throws(() => createShop(shopDeps({ token: 'eudemo' })), /not allowlisted/);
  assert.throws(() => createShop(shopDeps({ token: 'CCD' })), /omit token/);
});

test('an EUDemo shop asks for EUDemo, and the limit is named in that token', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  assert.equal(shop.info().currency, 'EUDemo');
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }] });
  const required = requiredOf(out);
  assert.equal(required.accepts[0].asset, 'EUDemo');
  assert.equal(required.accepts[0].amount, '12000000');
  assert.equal(required.accepts[0].payTo, WINE_EUDEMO_PAYOUT);
  assert.notEqual(required.accepts[0].payTo, SPONSOR);
  assert.equal(out.body.currency, 'EUDemo');
  const deps = {
    challenges: { consume: () => ({ status: 'open', record: { shop: 'wine', agentId: String(AGENT), nonce: 'n', issuedAt: grant.issuedAt, statement: grant.statement } }) },
    verify: async (p) => recorded.cases[p].answer,
    read: async (tool) => recorded.registry[tool],
    holderOf: async (c) => recorded.holders[c],
    consent: async () => true,
    spentToday: async () => 0n,
    now: () => AT + 60_000,
    unit: 'EUDemo',
  };
  const none = await checkPayment(
    { shop: 'wine', agentId: AGENT, payer: WALLET, proof: 'wine-owner', nonce: 'n', amountMicroCcd: String(12n * CCD), grant },
    { ...deps, limits: async () => ({ perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD }) },
  );
  assert.equal(none.reason, 'I have no limit set for EUDemo. I didn’t try to pay.');
  const over = await checkPayment(
    { shop: 'wine', agentId: AGENT, payer: WALLET, proof: 'wine-owner', nonce: 'n', amountMicroCcd: String(32n * CCD), grant },
    { ...deps, limits: async () => ({ asset: 'EUDemo', perPaymentMicroCcd: 25n * CCD, perDayMicroCcd: 60n * CCD }) },
  );
  assert.equal(over.reason, 'Over Agent 1799’s limit of 25 EUDemo a payment. The shop didn’t sign.');
});

test('today’s token spend is summed from v3, and CCD still uses v1', async () => {
  const now = Date.parse('2026-12-07T15:00:00Z');
  const urls = [];
  const tx = (time, details, origin = 'self') => ({
    id: urls.length + 1, blockTime: Date.parse(time) / 1000, origin: { type: origin }, details,
  });
  const fetchImpl = async (url) => {
    urls.push(String(url));
    const rows = String(url).includes('/v3/')
      ? [
        tx('2026-12-07T14:00:00Z', { type: 'tokenUpdate', outcome: 'success', tokenId: 'EUDemo', transferSource: 'W', tokenTransferAmount: { decimals: 6, value: '18000000' } }),
        tx('2026-12-07T13:00:00Z', { type: 'tokenUpdate', outcome: 'success', tokenId: 'USDR', transferSource: 'W', tokenTransferAmount: { decimals: 6, value: '9000000' } }),
        tx('2026-12-07T12:00:00Z', { type: 'transferWithMemo', outcome: 'success', transferSource: 'W', transferAmount: '5000000' }),
        tx('2026-12-07T11:00:00Z', { type: 'tokenUpdate', outcome: 'reject', tokenId: 'EUDemo', transferSource: 'W', tokenTransferAmount: { decimals: 6, value: '1000000' } }),
        tx('2026-12-06T23:00:00Z', { type: 'tokenUpdate', outcome: 'success', tokenId: 'EUDemo', transferSource: 'W', tokenTransferAmount: { decimals: 6, value: '30000000' } }),
      ]
      : [tx('2026-12-07T14:00:00Z', { type: 'transferWithMemo', outcome: 'success', transferSource: 'W', transferAmount: '4000000' })];
    return { status: 200, json: async () => ({ transactions: rows }) };
  };
  const spent = walletSpentToday({ now: () => now, fetchImpl });
  assert.equal(await spent({ payer: 'W', asset: 'EUDemo' }), 18_000_000n);
  assert.equal(await spent({ payer: 'W' }), 4_000_000n);
  assert.ok(urls[0].includes('/v3/accTransactions/'));
  assert.ok(urls[1].includes('/v1/accTransactions/'));
  await assert.rejects(spent({ payer: 'W', asset: 'USDR' }), /not allowlisted/);
});

test('a CCD transfer presented to an EUDemo shop is refused before the proof is checked', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const wallet = walletOf();
  const proxy = installProxy({ publicKey: wallet.publicKey });
  try {
    const asked = requirementsFrom(out);
    const ccd = structuredClone(asked);
    ccd.accepts[0].asset = 'CCD';
    const signed = await signRequirements(wallet, ccd, 'CCD');
    signed.payment.accepted = asked.accepts[0];
    const paid = await shop.pay({ order: out.body.order, paymentHeader: encodePayment(signed.payment), grant: grantToken });
    assert.equal(paid.status, 402);
    assert.match(paid.body.checks[0].reason, /asset_type_mismatch/);
    assert.equal(paid.body.checks.some((c) => c.id === 'proof'), false);
    assert.equal(proxy.submitted().length, 0);
  } finally {
    proxy.restore();
  }
});

test('a token id other than the shop’s is refused before the proof is checked', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const wallet = walletOf();
  const proxy = installProxy({ publicKey: wallet.publicKey });
  try {
    const signed = await signFor(wallet, out, 'EUDemo');
    signed.payment.payload.signedTransaction.payload.tokenId = 'USDR';
    const paid = await shop.pay({ order: out.body.order, paymentHeader: encodePayment(signed.payment), grant: grantToken });
    assert.equal(paid.status, 402);
    assert.match(paid.body.checks[0].reason, /token_id_mismatch|token_decimals_lookup_failed|not allowlisted/);
    assert.equal(paid.body.checks.some((c) => c.id === 'proof'), false);
    assert.equal(proxy.submitted().length, 0);
  } finally {
    proxy.restore();
  }
});

test('withdrawn consent on a valid EUDemo payment reaches the same checks and does not submit', async () => {
  const seen = [];
  const shop = createShop(shopDeps({
    token: 'EUDemo',
    consent: async () => false,
    spentToday: async (args) => { seen.push(args); return 0n; },
  }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const wallet = walletOf();
  const proxy = installProxy({ publicKey: wallet.publicKey });
  try {
    const signed = await signFor(wallet, out, 'EUDemo');
    assert.equal(paymentMemoOk(signed.payment.payload.signedTransaction.payload, {
      asset: 'EUDemo', agentId: String(AGENT), shopKey: 'wine', nonce: requirementsFrom(out).accepts[0].extra.orderNonce,
    }), true);
    const paid = await shop.pay({ order: out.body.order, paymentHeader: signed.header, grant: grantToken });
    assert.equal(paid.status, 403);
    assert.equal(paid.body.line, 'Owner stopped lending ‘21 or older’ to this shop.');
    const ids = paid.body.checks.map((c) => c.id);
    assert.ok(ids.includes('proof') && ids.includes('consent') && ids.includes('limit') && ids.includes('token'));
    assert.equal(paid.body.checks.find((c) => c.id === 'consent').ok, false);
    assert.equal(paid.body.checks.find((c) => c.id === 'token').ok, true);
    assert.equal(proxy.submitted().length, 0);
    assert.equal(seen[0].asset, 'EUDemo');
    assert.equal(seen[0].payer, WALLET);
  } finally {
    proxy.restore();
  }
});

test('a paused token, or a payer off the allow list, is not submitted', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const wallet = walletOf();
  for (const over of [
    { tokenInfo: eudemoInfo({ paused: true }), line: /EUDemo refused the transfer\. Nothing was paid\./ },
    { payerTokens: [tokenAccount({ allowList: false })], line: /EUDemo refused the transfer\. Nothing was paid\./ },
  ]) {
    const proxy = installProxy({ publicKey: wallet.publicKey, ...over });
    try {
      const signed = await signFor(wallet, out, 'EUDemo');
      const paid = await shop.pay({ order: out.body.order, paymentHeader: signed.header, grant: grantToken });
      assert.equal(paid.status, 403, paid.body.line);
      assert.match(paid.body.line, over.line);
      assert.equal(paid.body.checks.find((c) => c.id === 'token').ok, false);
      assert.equal(proxy.submitted().length, 0);
    } finally {
      proxy.restore();
    }
  }
});

test('no token row is an x402 refusal, before the proof is checked', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const wallet = walletOf();
  const proxy = installProxy({ publicKey: wallet.publicKey, payerTokens: [] });
  try {
    const signed = await signFor(wallet, out, 'EUDemo');
    const paid = await shop.pay({ order: out.body.order, paymentHeader: signed.header, grant: grantToken });
    assert.equal(paid.status, 402);
    assert.match(paid.body.line, /enough EUDemo/);
    assert.match(paid.body.checks[0].reason, /missing_token_balance/);
    assert.equal(paid.body.checks.some((c) => c.id === 'proof'), false);
    assert.equal(proxy.submitted().length, 0);
  } finally {
    proxy.restore();
  }
});

test('when every check passes, the shop co-signs one mocked token payment and reads the receipt', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const grantToken = await granted(shop);
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], grant: grantToken });
  const required = requiredOf(out);
  const nonce = required.accepts[0].extra.orderNonce;
  const wallet = walletOf();
  const proxy = installProxy({
    publicKey: wallet.publicKey,
    status: {
      status: 'finalized', outcome: 'success', sender: WALLET, to: WINE_EUDEMO_PAYOUT, tokenId: 'EUDemo',
      tokenAmount: { decimals: 6, value: required.accepts[0].amount }, cost: '0', memo: memoHex(AGENT, 'wine', nonce),
      blockHashes: ['b'], sponsor: { sponsor: SPONSOR, cost: '7000000' },
    },
  });
  try {
    const signed = await signFor(wallet, out, 'EUDemo');
    const paid = await shop.pay({ order: out.body.order, paymentHeader: signed.header, grant: grantToken });
    assert.equal(paid.status, 200, JSON.stringify(paid.body?.line ?? paid.body));
    assert.equal(paid.body.currency, 'EUDemo');
    assert.equal(paid.body.amountCcd, ccdText(required.accepts[0].amount));
    assert.equal(paid.body.payer, WALLET);
    assert.equal(paid.body.tx.hash, HASH);
    assert.equal(proxy.submitted().length, 1);
    assert.equal(paid.body.checks.every((c) => c.ok === true), true);
  } finally {
    proxy.restore();
  }
});

test('a token receipt falls back to the v3 memo when the status has none', async () => {
  const shop = createShop(shopDeps({ token: 'EUDemo' }));
  const nonce = '0123456789abcdef0123456789abcdef';
  const proxy = installProxy({
    status: {
      status: 'finalized', outcome: 'success', sender: WALLET, to: WINE_EUDEMO_PAYOUT, tokenId: 'EUDemo',
      tokenAmount: { decimals: 6, value: '12000000' }, cost: '0', blockHashes: ['b'],
      sponsor: { sponsor: SPONSOR, cost: '7000000' },
    },
    v3: {
      transactions: [{
        transactionHash: HASH, blockHash: 'b', blockTime: 1,
        details: { type: 'tokenUpdate', tokenId: 'EUDemo', memo: memoHex(AGENT, 'wine', nonce) },
      }],
    },
  });
  try {
    const receipt = await shop.receipt(HASH);
    assert.equal(receipt.currency, 'EUDemo');
    assert.equal(receipt.amountCcd, '12');
    assert.equal(receipt.memo, `agent ${AGENT} wine ${nonce}`);
    assert.equal(receipt.agentId, String(AGENT));
  } finally {
    proxy.restore();
  }
});

test('EUDemo pays shop-wine, and the wine CCD sponsor is not a token payee', async () => {
  assert.throws(() => createShop(shopDeps({ tokenPayTo: SPONSOR })), /cannot receive tokens/);
  assert.throws(() => createShop(shopDeps({ tokenPayTo: '4Loer4VhZeVeZaqSSgf2V1HZaHHzQCWnuM4ghL8yWk5SyAWXbU' })), /cannot receive tokens/);
  assert.throws(() => createShop(shopDeps({ token: 'EUDemo', tokenPayTo: SPONSOR })), /cannot receive tokens/);
  const shop = createShop(shopDeps({ tokenPayTo: WINE_EUDEMO_PAYOUT }));
  assert.equal(shop.sponsor, SPONSOR);
  assert.equal(shop.info().currency, 'CCD');
  assert.deepEqual(shop.info().accepts, ['CCD', 'EUDemo']);
  assert.equal(shop.info().tokenPayTo, WINE_EUDEMO_PAYOUT);
  const ccd = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }] });
  assert.equal(requiredOf(ccd).accepts[0].asset, 'CCD');
  assert.equal(requiredOf(ccd).accepts[0].payTo, SPONSOR);
  assert.equal(ccd.body.currency, undefined);
  const euro = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], pay: 'EUDemo' });
  assert.equal(requiredOf(euro).accepts[0].asset, 'EUDemo');
  assert.equal(requiredOf(euro).accepts[0].payTo, WINE_EUDEMO_PAYOUT);
  assert.equal(euro.body.currency, 'EUDemo');
  assert.equal(euro.body.amountCcd, '12');
  await assert.rejects(() => shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }], pay: 'SPT' }), /doesn.t take SPT/);
});
