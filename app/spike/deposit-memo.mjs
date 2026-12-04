// Puts the agent id and a one-time reference inside the payment the wallet signs, as the transfer's memo.
// Without it a payment only names the wallet, so one signed for an agent could be sent in another agent's name.
import { randomBytes } from 'node:crypto';
import { DataBlob } from '@concordium/web-sdk';

const LIFETIME_MS = 5 * 60_000; // x402's default payment timeout

const memoText = (agentId, reference) => `agent ${agentId} deposit ${reference}`;

// A CBOR text string (major type 3, one-byte length), which is how Concordium wallets and explorers show a memo.
export function depositMemo(agentId, reference) {
  const text = Buffer.from(memoText(agentId, reference), 'utf8');
  if (text.length < 24 || text.length > 255) throw new Error(`memo text of ${text.length} bytes`);
  return new DataBlob(Buffer.concat([Buffer.from([0x78, text.length]), text]));
}

// `payload` is the payload of the signed transaction, `issued` what the broker handed out for this reference.
export function checkMemo(payload, agentId, issued) {
  const signed = payload?.type === 'transferWithMemo' && typeof payload.memo === 'string' ? payload.memo : null;
  const mustBe = issued?.agentId === agentId ? depositMemo(agentId, issued.reference).toJSON() : null;
  return {
    ok: mustBe !== null && signed === mustBe,
    is: signed === null ? 'no memo' : Buffer.from(signed.slice(8), 'hex').toString('utf8'),
    mustBe: mustBe === null ? `agent ${agentId} deposit <an unused reference from this broker>` : memoText(agentId, issued.reference),
  };
}

// Held in memory: after a restart every old reference is unknown, which is a refusal.
export class References {
  #open = new Map();

  issue(agentId) {
    for (const [reference, { expiresAt }] of this.#open) if (expiresAt <= Date.now()) this.#open.delete(reference);
    const issued = { agentId, reference: randomBytes(16).toString('hex'), expiresAt: Date.now() + LIFETIME_MS };
    this.#open.set(issued.reference, issued);
    return issued;
  }

  // Gone after one paid attempt, whatever the answer.
  take(reference) {
    const issued = this.#open.get(reference);
    this.#open.delete(reference);
    return issued && issued.expiresAt > Date.now() ? issued : undefined;
  }
}
