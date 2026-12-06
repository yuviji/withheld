// The three demo shops (all fictional). Each asks for one fact about the agent's owner, as a Concordium ID statement,
// and carries the line its slip prints when it signs, the line it prints when that fact can't be proven and the line
// it prints when the owner stopped lending it.
import fs from 'node:fs';
import { EEA, MIN_DATE } from '../spike/zk.mjs';

// The broker's demo client file: fictional client numbers keyed by the account credential each client proved with
// at onboarding (a one-time reveal, not run here). No attribute value is stored.
const clientFile = JSON.parse(fs.readFileSync(new URL('./fixtures/broker-client-file.json', import.meta.url), 'utf8'));

// A shop's day is the UTC day, whatever the server's own timezone. For a shop east of UTC, like the demo slips' CET,
// that is the stricter choice: its new day starts at UTC midnight, after local midnight.
export const SHOP_TIME_ZONE = 'UTC';

// The first birth date (YYYYMMDD, exclusive) that is under `years` on the UTC day of `at`. Same rule as the SDK's
// addMinimumAge (born on or before this day `years` ago), but the SDK reads the server's local date.
export function ageCutoff(years, at) {
  const now = new Date(at);
  if (Number.isNaN(now.getTime())) throw new TypeError(`ageCutoff needs a date, got ${at}`);
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const pad = (n) => String(n).padStart(2, '0');
  return `${next.getUTCFullYear() - years}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
}

// statement(builder, at): the statement the shop asks for a challenge issued at `at`.
export const SHOPS = {
  wine: {
    id: 'demo-wine-shop',
    name: 'Demo wine shop',
    noun: 'shop',
    fact: '21 or older',
    statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(21, at)),
    slipLine: '21 or older. Name withheld.',
    cantProve: () => 'Can’t prove 21 or older. The shop didn’t sign.',
    stoppedLine: () => 'Owner stopped lending ‘21 or older’ to this shop.',
  },
  rail: {
    id: 'demo-rail-pass',
    name: 'Demo rail pass',
    noun: 'shop',
    fact: 'lives in the EU/EEA',
    statement: (b) => b.addMembership('countryOfResidence', EEA),
    slipLine: 'Lives in the EU/EEA. Country withheld.',
    cantProve: () => 'Can’t prove EU/EEA residence. The shop didn’t sign.',
    stoppedLine: () => 'Owner stopped lending ‘lives in the EU/EEA’ to this shop.',
  },
  broker: {
    id: 'demo-broker',
    name: 'Demo broker',
    noun: 'broker',
    fact: 'already a customer',
    // After onboarding the broker needs no new fact, only a fresh proof from the same credential. A presentation needs
    // one statement, so this one is true of every birth date and says nothing (accepted by the hosted verifier, Dec 6).
    statement: (b) => b.addRange('dob', '18000101', '99991231'),
    slipLine: 'Already a customer.',
    cantProve: (agent) => `Can’t prove ${agent}’s owner is a customer. The broker didn’t sign.`,
    stoppedLine: (agent) => `Owner stopped letting ${agent} pay this broker.`,
    clientFile: clientFile.clients,
  },
};
