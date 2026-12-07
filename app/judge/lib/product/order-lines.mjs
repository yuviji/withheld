// What a payment bought. The shop is stateless and the chain keeps only the memo ("agent 7 wine <order id>"), so the
// deploy writes each paid order's lines under its order id when the shop co-signs, and the read-back receipt looks
// them up by the memo. A payment made before this record existed has no lines: the receipt says so.
const ORDER_ID = /^agent \d+ [a-z]+ ([0-9a-f]{32})$/;

export const orderIdOf = (memo) => ORDER_ID.exec(String(memo ?? ''))?.[1] ?? null;

// -> { onRecord, wrap }: pass onRecord to createShop, then wrap(shop) for a shop whose read-back receipt carries the lines.
export function orderLines(store, shopKey) {
  const keyOf = (orderId) => `order-lines/${shopKey}-${orderId}`;
  return {
    onRecord(record) {
      const orderId = record.type === 'receipt' ? orderIdOf(record.memo) : null;
      if (!orderId || !record.lines?.length) return;
      Promise.resolve(store.put(keyOf(orderId), { lines: record.lines })).catch(() => {}); // a lost line never changes the answer
    },
    wrap: (shop) => ({
      ...shop,
      async receipt(hash) {
        const receipt = await shop.receipt(hash);
        if (!receipt || receipt.lines?.length) return receipt;
        const orderId = orderIdOf(receipt.memo);
        const kept = orderId ? await Promise.resolve(store.get(keyOf(orderId))).catch(() => null) : null;
        return { ...receipt, lines: kept?.lines ?? null };
      },
    }),
  };
}
