// What a payment bought. The shop is stateless and the chain keeps only a memo, so the deploy writes each paid order's
// lines under the transaction hash that paid for it, and the read-back receipt looks them up by its own hash. Keyed by
// the hash, never the memo's order id: a memo can be copied into another transfer, a hash can't.
// The record also keeps the two hands' inputs the pay answer carried (the agent's key and payment signature, the
// shop's key and co-signature): the chain read-back can't return signatures, and a hand must come from its own payment.
// It keeps the ID check's two anchor hashes the same way, and the receipt rebuilds their explorer links from the hashes.
// A payment made before this record existed has no lines or signatures: the receipt says so, and draws its hands from
// the signers' public keys alone.
import { auditHashes, auditLinks } from '../../../../packages/withheld-shop/index.mjs';

export const SAVE_WAIT_MS = 1500;

// Payments made before lines were kept, whose item is on record elsewhere: the landing's recorded receipt (Agent 1926)
// and the release gate's production run (Agent 1933, critique/verdicts/2026-12-07-product-release-r3d-production.md).
const RIDGE = [{ sku: 'red-ridge', name: 'Ridge Line Red 2019', qty: 1, priceCcd: '18', subtotalCcd: '18' }];
export const KNOWN = {
  '6725b25e1d0e66cd8abf4938d6233c22a62b867fe23e3b296fc2c9837f86d57d': RIDGE,
  'bbf25cb75138ccb6a827c95a686aaab2d3205540e5402746abcbed7dba1cfe0d': RIDGE,
};

const HANDS = ['agentPublicKey', 'paymentSigHex', 'sponsorPublicKey', 'sponsorSigHex'];
const hex = (v, n) => typeof v === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(v);
export const handsOf = (body = {}) => (hex(body.agentPublicKey, 64) && hex(body.paymentSigHex, 128) && hex(body.sponsorPublicKey, 64) && hex(body.sponsorSigHex, 128)
  ? Object.fromEntries(HANDS.map((k) => [k, body[k]])) : null);

// -> { wrap }: a shop whose co-signed payment saves its lines before the answer returns, and whose read-back receipt carries them.
export function orderLines(store, shopKey, { waitMs = SAVE_WAIT_MS } = {}) {
  const keyOf = (hash) => `order-lines/${shopKey}-${hash}`;
  return {
    wrap: (shop) => ({
      ...shop,
      async pay(args) {
        const out = await shop.pay(args);
        const { id, lines } = out.body ?? {};
        const hands = handsOf(out.body);
        const audit = auditHashes(out.body?.audit);
        if (out.status === 200 && /^[0-9a-f]{64}$/.test(id ?? '') && (lines?.length || hands || audit)) {
          // Awaited, because a serverless function may be frozen once it answers; capped and swallowed because the payment is already final.
          let timer;
          await Promise.race([
            Promise.resolve().then(() => store.put(keyOf(id), {
              lines: lines?.length ? lines : null, ...(hands ? { hands } : {}), ...(audit ? { audit } : {}),
            })).catch(() => {}),
            new Promise((resolve) => { timer = setTimeout(resolve, waitMs); }),
          ]);
          clearTimeout(timer);
        }
        return out;
      },
      async receipt(hash) {
        const receipt = await shop.receipt(hash);
        if (!receipt) return receipt;
        const linesReady = Boolean(receipt.lines?.length);
        const handsReady = Boolean(receipt.signaturesRecovered);
        const auditReady = Boolean(auditHashes(receipt.audit));
        if (linesReady && handsReady && auditReady) return receipt;
        const kept = await Promise.resolve().then(() => store.get(keyOf(receipt.id))).catch(() => null);
        const hands = handsOf(kept?.hands);
        // Kept hands count only when the chain read back both signers' keys and they match: an unread key proves nothing.
        const mine = Boolean(hands && receipt.sponsorPublicKey && receipt.agentPublicKey
          && receipt.sponsorPublicKey === hands.sponsorPublicKey && receipt.agentPublicKey === hands.agentPublicKey);
        const audit = auditLinks(kept?.audit) ?? (auditReady ? auditLinks(receipt.audit) : null);
        return {
          ...receipt, lines: linesReady ? receipt.lines : kept?.lines ?? KNOWN[receipt.id] ?? null,
          ...(mine && !receipt.signaturesRecovered ? { ...hands, signaturesRecovered: true } : {}),
          ...(audit ? { audit } : {}),
        };
      },
    }),
  };
}
