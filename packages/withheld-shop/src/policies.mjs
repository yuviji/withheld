// Each shop asks for one fact about the agent's owner, as a Concordium ID statement,
// and carries the line its slip prints when it signs, the line it prints when that fact can't be proven and the line
// it prints when the owner stopped lending it.
import fs from 'node:fs';
import { EEA, EU_MEMBERS, MIN_DATE } from './zk.mjs';

// The broker's demo client file: fictional client numbers keyed by the account credential each client proved with
// at onboarding (a one-time reveal, not run here). No attribute value is stored.
const clientFile = JSON.parse(fs.readFileSync(new URL('../fixtures/broker-client-file.json', import.meta.url), 'utf8'));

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

// The facts a market shop can ask for, each a Concordium ID statement. Age, residence and citizenship use attributes
// every identity holds. Document and company facts use attributes only some credentials hold; a credential without
// the attribute gets a refusal, not an error. `group` is how the directory sorts.
// A shop is `registerShop({ key, name, fact })`: its policy is the fact's, under its own challenge id.
const NEVER = '99991231';
const only = (country) => (b) => b.addMembership('countryOfResidence', [country]);
const pad = (n) => String(n).padStart(2, '0');
const utcDay = (at) => {
  const now = new Date(at);
  if (Number.isNaN(now.getTime())) throw new TypeError(`needs a date, got ${at}`);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};
const ymd = (date) => `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
const addDays = (at, days) => {
  const day = utcDay(at);
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + days));
};
const addMonths = (at, months) => {
  const day = utcDay(at);
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + months, day.getUTCDate()));
};
const addYears = (at, years) => {
  const day = utcDay(at);
  return new Date(Date.UTC(day.getUTCFullYear() + years, day.getUTCMonth(), day.getUTCDate()));
};

// The prover accepts 256 dates. A shop grant also seals the presentation, and that token is capped at 8192
// characters: 96 dates still open, 128 do not. `from` is the first year considered.
const DATE_SET = 96;
function monthDayDates(month, day, { limit = DATE_SET, from = 1800 } = {}) {
  const out = [];
  for (let year = from; out.length < limit && year <= 9999; year += 1) {
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) continue;
    out.push(`${year}${pad(month)}${pad(day)}`);
  }
  return out;
}

export const FACTS = {
  age18: { fact: '18 or older', short: '18+', group: 'Age', statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(18, at)), who: 'name' },
  age21: { fact: '21 or older', short: '21+', group: 'Age', statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(21, at)), who: 'name' },
  age25: { fact: '25 or older', short: '25+', group: 'Age', statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(25, at)), who: 'name' },
  age65: { fact: '65 or older', short: '65+', group: 'Age', statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(65, at)), who: 'name' },
  under26: { fact: 'under 26', short: 'Under 26', group: 'Age', statement: (b, at) => b.addRange('dob', ageCutoff(26, at), NEVER), who: 'name' },
  eea: { fact: 'lives in the EU/EEA', short: 'EU/EEA', group: 'Where you live', statement: (b) => b.addMembership('countryOfResidence', EEA), who: 'country', label: 'EU/EEA residence' },
  uk: { fact: 'lives in the UK', short: 'UK', group: 'Where you live', statement: only('GB'), who: 'name', label: 'UK residence' },
  us: { fact: 'lives in the US', short: 'US', group: 'Where you live', statement: only('US'), who: 'name', label: 'US residence' },
  euCitizen: { fact: 'EU citizen', short: 'EU citizen', group: 'Citizenship', statement: (b) => b.addMembership('nationality', EU_MEMBERS), who: 'country', label: 'EU citizenship' },
  licence: { fact: 'holds a driving licence', short: 'Licence', group: 'Document', ask: 'do you hold a driving licence?', statement: (b) => b.addMembership('idDocType', ['3']), who: 'name', label: 'a driving licence' },
  passport180: {
    fact: 'holds a passport still valid for 180 days', short: 'Passport', group: 'Document',
    ask: 'do you hold a passport that is still valid for at least 180 days?',
    statement: (b, at) => b.addMembership('idDocType', ['1']).documentExpiryNoEarlierThan(ymd(addDays(at, 180))),
    who: 'name', label: 'a passport still valid for 180 days',
  },
  // Expiry falls on the UTC day of the challenge or on one of the next six calendar months, through that anniversary.
  expiresSoon: {
    fact: 'document expires within six months', short: 'Expires soon', group: 'Document',
    ask: 'does your document expire within the next six months?',
    statement: (b, at) => b.addRange('idDocExpiresAt', ymd(utcDay(at)), ymd(addDays(addMonths(at, 6), 1))),
    who: 'name', label: 'a document expiring within six months',
  },
  // Issued on the UTC day two years before the challenge, or on any day since, through the challenge's UTC day.
  issuedRecently: {
    fact: 'document issued within the last two years', short: 'Issued recently', group: 'Document',
    ask: 'was your document issued within the last two years?',
    statement: (b, at) => b.addRange('idDocIssuedAt', ymd(addYears(at, -2)), ymd(addDays(at, 1))),
    who: 'name', label: 'a document issued within the last two years',
  },
  issuedBy: {
    fact: 'document issued by Finland or Berlin', short: 'Issued by', group: 'Document',
    ask: 'was your document issued by Finland or Berlin?',
    statement: (b) => b.addMembership('idDocIssuer', ['DE-BE', 'FI']),
    who: 'country', label: 'a document issued by Finland or Berlin',
  },
  immigration: { fact: 'holds an immigration card', short: 'Immigration', group: 'Document', ask: 'do you hold an immigration card?', statement: (b) => b.addMembership('idDocType', ['4']), who: 'name', label: 'an immigration card' },
  mitid: { fact: 'identified with Danish MitID', short: 'MitID', group: 'Document', ask: 'were you identified with Danish MitID?', statement: (b) => b.addMembership('idDocType', ['DK:MITID']), who: 'name', label: 'Danish MitID' },
  birthday: { fact: 'born on 14 March', short: '14 March', group: 'Age', ask: 'were you born on 14 March?', statement: (b) => b.addMembership('dob', monthDayDates(3, 14, { from: 1900 })), who: 'name', label: 'a 14 March birthday' },
  leap: { fact: 'born on 29 February', short: '29 February', group: 'Age', ask: 'were you born on 29 February?', statement: (b) => b.addMembership('dob', monthDayDates(2, 29)), who: 'name', label: 'a 29 February birthday' },
  era: { fact: 'born before 31 October 2008', short: 'Before Oct 2008', group: 'Age', ask: 'were you born before 31 October 2008?', statement: (b) => b.addRange('dob', MIN_DATE, '20081031'), who: 'name' },
  legalDk: { fact: 'company registered in Denmark', short: 'Denmark', group: 'Company', ask: 'is the company registered in Denmark?', statement: (b) => b.addMembership('legalCountry', ['DK']), who: 'country', label: 'registration in Denmark' },
};

export function factAsk(fact) {
  const f = FACTS[fact];
  if (!f) throw new TypeError(`unknown fact ${fact}`);
  if (f.ask) return f.ask;
  if (f.group === 'Age') return `are you ${f.fact}?`;
  if (f.group === 'Citizenship') return 'are you an EU citizen?';
  return `do you live in ${f.fact.replace('lives in ', '')}?`;
}

export function factPolicy({ key, name, fact }) {
  const f = FACTS[fact];
  if (!f) throw new TypeError(`unknown fact ${fact}`);
  const sentence = f.fact[0].toUpperCase() + f.fact.slice(1);
  const cant = f.label ?? f.fact;
  return {
    id: `shop-${key}`,
    name,
    noun: 'shop',
    fact: f.fact,
    factKey: fact,
    group: f.group,
    short: f.short,
    question: `${name} asks: ${factAsk(fact)}`,
    statement: f.statement,
    slipLine: `${sentence}. ${f.who === 'country' ? 'Country withheld.' : 'Name withheld.'}`,
    cantProve: () => `Can’t prove ${cant}. The shop didn’t sign.`,
    stoppedLine: () => `Owner stopped lending ‘${f.fact}’ to this shop.`,
  };
}

// Adds a market shop's policy to SHOPS (idempotent), so the shop middleware and the co-signer find it by key.
export function registerShop(def) {
  const policy = factPolicy(def);
  const old = SHOPS[def.key];
  if (!old) return (SHOPS[def.key] = policy);
  // Wine and the rail pass predate the table and keep their own challenge ids (recorded proofs are bound to them).
  if (old.fact !== policy.fact || old.name !== policy.name) throw new Error(`shop ${def.key} is already registered as another shop`);
  return Object.assign(old, { factKey: policy.factKey, group: policy.group, short: policy.short });
}

// statement(builder, at): the statement the shop asks for a challenge issued at `at`.
export const SHOPS = {
  wine: {
    id: 'demo-wine-shop',
    name: 'Wine shop',
    noun: 'shop',
    fact: '21 or older',
    statement: (b, at) => b.addRange('dob', MIN_DATE, ageCutoff(21, at)),
    question: 'Wine shop asks: are you 21 or older?',
    slipLine: '21 or older. Name withheld.',
    cantProve: () => 'Can’t prove 21 or older. The shop didn’t sign.',
    stoppedLine: () => 'Owner stopped lending ‘21 or older’ to this shop.',
  },
  rail: {
    id: 'demo-rail-pass',
    name: 'Rail pass',
    noun: 'shop',
    fact: 'lives in the EU/EEA',
    statement: (b) => b.addMembership('countryOfResidence', EEA),
    question: 'Rail pass asks: do you live in the EU/EEA?',
    slipLine: 'Lives in the EU/EEA. Country withheld.',
    cantProve: () => 'Can’t prove EU/EEA residence. The shop didn’t sign.',
    stoppedLine: () => 'Owner stopped lending ‘lives in the EU/EEA’ to this shop.',
  },
  broker: {
    id: 'demo-broker',
    name: 'Broker',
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
