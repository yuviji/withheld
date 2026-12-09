// The agent signs the asset the shop's 402 names, and only when that asset is CCD or the allowlist.
// Fetch is mocked. Nothing is submitted.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { ed25519 } from '../spike/sdk.mjs';
import { createShop, paymentMemoOk, WINE_EUDEMO_PAYOUT } from '../../packages/withheld-shop/index.mjs';
import { signPayment } from './lib/product/runner.mjs';

const SPONSOR = '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1';
const PAYER = '4RdnPhrZqx65hwCjBK53qJZxMpCLzsf2EeFozY28tZoLjwdoBg';
const AGENT = 1799;

const json = (body) => new Response(JSON.stringify(body), { status: 200 });
const decode = (header) => JSON.parse(Buffer.from(header, 'base64').toString());

function walletOf() {
  const signingKey = randomBytes(32).toString('hex');
  return { address: PAYER, signingKey, publicKey: Buffer.from(ed25519.getPublicKey(signingKey)).toString('hex') };
}

function install(urls) {
  const previous = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    urls.push(u);
    if (u.includes('/v0/accNonce/')) return json({ nonce: 4, allFinal: true });
    if (u.includes('/v0/plt/tokenInfo/EUDemo')) {
      return json({ tokenId: 'EUDemo', tokenState: { decimals: 6, moduleState: { paused: false, allowList: true, denyList: false } } });
    }
    throw new Error(`unexpected fetch ${u}`);
  };
  return () => { globalThis.fetch = previous; };
}

async function checkout(token) {
  const shop = createShop({
    key: 'wine', ...(token ? { token, tokenPayTo: WINE_EUDEMO_PAYOUT } : {}),
    catalog: [{ sku: 'red', name: 'Red', priceCcd: '12' }],
    sponsor: { address: SPONSOR, signingKey: '33'.repeat(32) },
    sponsorBalance: async () => 20_000_000_000n,
  });
  const out = await shop.checkout({ agentId: String(AGENT), items: [{ sku: 'red' }] });
  return { shop, out };
}

test('signPayment still signs a CCD 402, and does not ask the chain about a token', async () => {
  const urls = [];
  const restore = install(urls);
  try {
    const { shop, out } = await checkout();
    const signed = await signPayment({
      wallet: walletOf(), agentId: AGENT, shopKey: 'wine', payTo: shop.info().sponsor,
      required: { headers: out.headers, body: out.body }, maxMicroCcd: 12_000_000n,
    });
    const payload = decode(signed.header).payload.signedTransaction.payload;
    assert.equal(payload.type, 'transferWithMemo');
    assert.equal(urls.every((u) => u.includes('/v0/accNonce/')), true);
  } finally {
    restore();
  }
});

test('signPayment signs an EUDemo 402 and refuses any other token', async () => {
  const urls = [];
  const restore = install(urls);
  try {
    const { shop, out } = await checkout('EUDemo');
    const wallet = walletOf();
    const signed = await signPayment({
      wallet, agentId: AGENT, shopKey: 'wine', payTo: shop.info().tokenPayTo,
      required: { headers: out.headers, body: out.body }, maxMicroCcd: 12_000_000n,
    });
    const body = decode(signed.header);
    assert.equal(shop.info().tokenPayTo, WINE_EUDEMO_PAYOUT);
    assert.notEqual(shop.info().tokenPayTo, SPONSOR);
    assert.equal(body.accepted.payTo, WINE_EUDEMO_PAYOUT);
    assert.equal(body.accepted.asset, 'EUDemo');
    assert.equal(body.payload.signedTransaction.payload.type, 'tokenUpdate');
    assert.equal(body.payload.signedTransaction.payload.tokenId, 'EUDemo');
    assert.equal(paymentMemoOk(body.payload.signedTransaction.payload, {
      asset: 'EUDemo', agentId: String(AGENT), shopKey: 'wine', nonce: body.accepted.extra.orderNonce,
    }), true);
    assert.ok(urls.some((u) => u.includes('/v0/plt/tokenInfo/EUDemo')));

    const forged = decode(out.headers['PAYMENT-REQUIRED']);
    forged.accepts[0].asset = 'USDR';
    const header = Buffer.from(JSON.stringify(forged)).toString('base64');
    const before = urls.length;
    await assert.rejects(signPayment({
      wallet, agentId: AGENT, shopKey: 'wine', payTo: shop.info().tokenPayTo,
      required: { headers: { 'PAYMENT-REQUIRED': header }, body: {} }, maxMicroCcd: 12_000_000n,
    }), /does not pay/);
    assert.equal(urls.length, before);
  } finally {
    restore();
  }
});
