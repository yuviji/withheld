// The owner's consent per shop, held on chain: one owner-only Agent Registry metadata key per shop (gate 0's
// mechanism). Absent or empty = the owner lends the fact to that shop; any other value = the owner stopped.
import { mcp } from '../../spike/mcp.mjs';

export const consentKey = (shop) => `sameHands.consent.${shop}`;
export const WITHDRAWN = 'withdrawn';

// -> true (lent) or false (withdrawn). Throws when the registry can't be read, so the check is "not checked".
export function registryConsent(read = mcp) {
  return async ({ shop, agentId }) => {
    const value = await read('get_metadata', { token_id: Number(agentId), key: consentKey(shop) });
    if (value === null) return true;
    if (value && typeof value.value_hex === 'string') return value.value_hex === '';
    throw new Error('consent answer unreadable');
  };
}
