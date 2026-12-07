// Re-read every recorded paid run's finalizedAt from the chain: the slot time of the block holding its transaction
// (lib/block-time.mjs, from the wallet proxy). A time the chain can't show becomes null.
//   node app/judge/scripts/block-times.mjs
import fs from 'node:fs';
import { proxyOk } from '../../spike/lib.mjs';
import { blockTimeOf } from '../lib/block-time.mjs';
import { RECORDED } from '../lib/recorded.mjs';

const file = JSON.parse(fs.readFileSync(RECORDED, 'utf8'));
for (const run of file.runs) {
  if (!run.tx) continue;
  const status = await proxyOk(`/v0/submissionStatus/${run.tx.hash}`);
  const at = status.status === 'finalized' ? await blockTimeOf(run.tx.hash, status.blockHashes?.[0], status.sender) : null;
  console.log(run.id, run.tx.hash.slice(0, 8), `${run.finalizedAt} -> ${at}`);
  run.finalizedAt = at;
}
fs.writeFileSync(RECORDED, `${JSON.stringify(file, null, 2)}\n`);
