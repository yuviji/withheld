// The three demo shops (all fictional). Each asks for one fact about the agent's owner, as a Concordium ID statement,
// and carries the line its slip prints when it signs and the line it prints when that fact can't be proven.
import fs from 'node:fs';
import { EEA } from '../spike/zk.mjs';

// The broker's demo client file: fictional client numbers keyed by the account credential each client proved with
// at onboarding (a one-time reveal, not run here). No attribute value is stored.
const clientFile = JSON.parse(fs.readFileSync(new URL('./fixtures/broker-client-file.json', import.meta.url), 'utf8'));

export const SHOPS = {
  wine: {
    id: 'demo-wine-shop',
    name: 'Demo wine shop',
    noun: 'shop',
    fact: '21 or older',
    statement: (b) => b.addMinimumAge(21),
    slipLine: '21 or older. Name withheld.',
    cantProve: 'Can’t prove 21 or older. The shop didn’t sign.',
  },
  rail: {
    id: 'demo-rail-pass',
    name: 'Demo rail pass',
    noun: 'shop',
    fact: 'lives in the EU/EEA',
    statement: (b) => b.addMembership('countryOfResidence', EEA),
    slipLine: 'Lives in the EU/EEA. Country withheld.',
    cantProve: 'Can’t prove EU/EEA residence. The shop didn’t sign.',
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
    cantProve: 'Can’t prove this is our customer. The broker didn’t sign.',
    clientFile: clientFile.clients,
  },
};
