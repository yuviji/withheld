// Real past runs, committed as public values only (tx hashes, signatures, public keys, check results).
// The page shows them labelled "Recorded run · testnet" when the host can't run live.
import fs from 'node:fs';

export const RECORDED = new URL('../recorded-runs.json', import.meta.url);

export function readRecorded(file = RECORDED) {
  try {
    const runs = JSON.parse(fs.readFileSync(file, 'utf8')).runs;
    return Array.isArray(runs) ? runs.map((r) => ({ ...r, recorded: true })).sort((a, b) => b.at.localeCompare(a.at)) : [];
  } catch {
    return [];
  }
}

export function saveRecorded(result, file = RECORDED) {
  const runs = readRecorded(file).filter((r) => r.id !== result.id);
  runs.unshift({ ...result, recorded: true });
  fs.writeFileSync(file, `${JSON.stringify({ note: 'Real Concordium testnet runs of the judge path. Public values only.', runs }, null, 2)}\n`);
}
