// Which owner-page changes animate. A change animates only when this page session saw the value before and sees a
// different one now, after the registry write finalized and was read back (the caller only renders read-back values).
// A first load, an unreadable value (null) and a repeat read of the same value never animate.

// lent: the value last seen for this agent and shop (undefined: never seen); next: true, false or null (unreadable).
// -> 'stopped' | 'lent' | null
export function lendChange(prev, next) {
  if (typeof prev !== 'boolean' || typeof next !== 'boolean' || prev === next) return null;
  return next ? 'lent' : 'stopped';
}

// The agent's registry status, seen before and now. -> true when it just turned Revoked in this session.
export const justRevoked = (prevRevoked, revoked) => prevRevoked === false && revoked === true;
