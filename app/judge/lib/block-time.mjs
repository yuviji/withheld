// When did a payment land? The slot time of the finalized block that holds it, from the wallet proxy's list of the
// sender's transactions. CCDScan was tried first and dropped: on Dec 6, 2026 its newest indexed block was about 35 s
// behind the chain right after a run, so it had no answer for a fresh payment.
import { proxy, sleep } from '../../spike/lib.mjs';

// -> ISO time, or null if the chain can't show it within budgetMs. blockHash is submissionStatus blockHashes[0] for the
// finalized transaction; the listed entry must name the same block.
export async function blockTimeOf(hash, blockHash, sender, { walletProxy = proxy, budgetMs = 8000, waitMs = 1500 } = {}) {
  if (!blockHash) return null;
  const deadline = Date.now() + budgetMs;
  for (let first = true; Date.now() < deadline; first = false) {
    if (!first) await sleep(waitMs);
    try {
      const { status, body } = await walletProxy(`/v1/accTransactions/${sender}?order=descending&limit=20`);
      const entry = status === 200 ? body?.transactions?.find((t) => t.transactionHash === hash) : undefined;
      if (!entry) continue;
      if (entry.blockHash !== blockHash || typeof entry.blockTime !== 'number') return null;
      return new Date(Math.round(entry.blockTime * 1000)).toISOString();
    } catch {
      // A failed read is retried like a missing one; past the budget the time is unknown.
    }
  }
  return null;
}
