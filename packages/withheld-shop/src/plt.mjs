// The only protocol-level token a shop can take. A caller cannot name another token id.
// Decimals are the price scale (the same 6-decimal integers as CCD). The chain's own decimals are read again
// before anything is signed, and a mismatch refuses.
export const PLT_ALLOWLIST = Object.freeze({
  EUDemo: Object.freeze({ id: 'EUDemo', decimals: 6 }),
});

// Never a token payee. The first is the wine shop's CCD sponsor; it still receives CCD.
export const TOKEN_PAYOUT_DENIED = Object.freeze([
  '2yHPLU4Bh36j8nheVpEDudpkeN3jJMT8tcF7ozu8UD6eTwNzW1',
  '4Loer4VhZeVeZaqSSgf2V1HZaHHzQCWnuM4ghL8yWk5SyAWXbU',
]);

// shop-wine. Allowlisted for EUDemo. CCD payouts do not use this account.
export const WINE_EUDEMO_PAYOUT = '2zJA3LpaLCKLE6em5tvmgwc496uu7kxF2Wmh9voZkNftNGWJyw';

export function assertTokenPayout(address) {
  if (typeof address !== 'string' || address.length < 40) throw new TypeError('a token shop needs its own token payout account');
  if (TOKEN_PAYOUT_DENIED.includes(address)) throw new TypeError('that account cannot receive tokens');
  return address;
}

export function isAllowlistedToken(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(PLT_ALLOWLIST, id);
}

export function allowlistedToken(id) {
  if (id === 'CCD') throw new TypeError('omit token to take CCD');
  const token = isAllowlistedToken(id) ? PLT_ALLOWLIST[id] : undefined;
  if (!token) throw new TypeError(`token ${id} is not allowlisted`);
  return token;
}

// A shop that omits `token` takes CCD, exactly as before.
export function paymentFor(token) {
  if (token == null) return { asset: 'CCD', kind: 'ccd', unit: 'CCD', decimals: 6 };
  const listed = allowlistedToken(token);
  return { asset: listed.id, kind: 'token', unit: listed.id, decimals: listed.decimals };
}

// One row of /v2/accBalance `finalizedBalance.accountTokens`, or null when that list is missing.
// undefined: the account has no row for this token.
export function tokenRow(balanceBody, tokenId) {
  const rows = balanceBody?.finalizedBalance?.accountTokens;
  if (!Array.isArray(rows)) return null;
  return rows.find((row) => row?.token?.tokenId === tokenId);
}

export async function readTokenBalance(address, tokenId, { proxyOk }) {
  if (!isAllowlistedToken(tokenId)) throw new Error(`token ${tokenId} is not allowlisted`);
  const row = tokenRow(await proxyOk(`/v2/accBalance/${address}`), tokenId);
  if (row === null) throw new Error('token balance unreadable');
  if (row === undefined) return undefined;
  const value = row.tokenAccountState?.balance?.value;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error('token balance unreadable');
  return BigInt(value);
}

export async function readTokenDecimals(tokenId, { proxyOk }) {
  if (!isAllowlistedToken(tokenId)) throw new Error(`token ${tokenId} is not allowlisted`);
  const decimals = (await proxyOk(`/v0/plt/tokenInfo/${encodeURIComponent(tokenId)}`))?.tokenState?.decimals;
  if (!Number.isInteger(decimals) || decimals < 0) throw new Error('token decimals unreadable');
  return decimals;
}

// Fail closed. An allow-listed token moves only when both accounts are on the list and neither is denied.
// A missing account row is not on the list. An unreadable flag is a refusal.
export function tokenTransferAllowed({ info, payerRow, payToRow, decimals, tokenId }) {
  const unread = { ok: false, reason: 'token state unreadable' };
  if (payerRow === null || payToRow === null) return unread;
  const state = info?.tokenState;
  const moduleState = state?.moduleState;
  if (!state || !moduleState || info?.tokenId !== tokenId) return unread;
  if (state.decimals !== decimals) return { ok: false, reason: 'token decimals do not match the shop' };
  if (moduleState.paused === true) return { ok: false, reason: 'token is paused' };
  if (moduleState.paused !== false) return unread;
  const flagged = (row, flag) => row?.tokenAccountState?.state?.[flag];
  if (moduleState.allowList === true) {
    if (flagged(payerRow, 'allowList') !== true) return { ok: false, reason: 'payer is not on the token allow list' };
    if (flagged(payToRow, 'allowList') !== true) return { ok: false, reason: 'shop is not on the token allow list' };
  } else if (moduleState.allowList !== false) return unread;
  if (moduleState.denyList === true) {
    if (flagged(payerRow, 'denyList') !== false) return { ok: false, reason: 'payer is on the token deny list' };
    if (flagged(payToRow, 'denyList') !== false) return { ok: false, reason: 'shop is on the token deny list' };
  } else if (moduleState.denyList !== false) return unread;
  return { ok: true, reason: 'token can move from this payer to this shop' };
}
