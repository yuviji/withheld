// One real judge run from the command line, on Concordium testnet: node app/judge/scripts/run.mjs <owner|owner2>
// Prints the NDJSON events to stdout and saves the final result (public values only) to app/judge/recorded-runs.json.
// The accepted run spends 1 test CCD from Agent 1799's wallet and a fee from the wine shop's sponsor account.
import { loadKeys } from '../lib/keys.mjs';
import { saveRecorded } from '../lib/recorded.mjs';
import { wineRun } from '../lib/run.mjs';

const owner = process.argv[2];
if (!['owner', 'owner2'].includes(owner)) {
  console.error('usage: node app/judge/scripts/run.mjs <owner|owner2>');
  process.exit(2);
}
const loaded = loadKeys();
if (!loaded.ok) {
  console.error(`missing keys: ${loaded.missing.join(', ')}`);
  process.exit(1);
}
const where = process.env.RUN_WHERE ?? 'our development machine';
const result = await wineRun(owner, { keys: loaded.keys, emit: (e) => process.stdout.write(`${JSON.stringify(e)}\n`) });
if (result.outcome !== 'error') saveRecorded({ ...result, recorded: true, ranFrom: where });
process.exit(result.outcome === 'error' ? 1 : 0);
