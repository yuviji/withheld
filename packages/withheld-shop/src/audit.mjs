// Concordium's testnet credential verification service (Verify & Access). The v0 proof check stays the gate.
// Create returns the ConcordiumVerificationRequestV1 itself. Verify returns { result, verificationAuditRecord, anchorTransactionHash }.
// A confirmed anchor is those two transaction hashes. Anything else stays off the grant.
import { VerificationAuditRecordV1, VerificationRequestV1 } from './sdk.mjs';
import { waitFinalized } from './x402.mjs';
import { sameStatement } from './zk.mjs';

export const AUDIT_SERVICE = 'https://credential-verification-service.testnet.concordium.com';
const ISSUER = 'did:ccd:testnet:idp:0';
const HEX64 = /^[0-9a-f]{64}$/;
const AUDIT_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/;

const hex64 = (v) => (typeof v === 'string' && HEX64.test(v.toLowerCase()) ? v.toLowerCase() : null);
const auditId = (v) => (typeof v === 'string' && AUDIT_ID.test(v) ? v : null);

function publicShop(info) {
  return typeof info?.shop === 'string' && /^[a-z0-9-]{1,40}$/.test(info.shop) ? { shop: info.shop } : null;
}

function claimMatches(claim, statement) {
  return claim?.type === 'identity'
    && Array.isArray(claim.source) && claim.source.includes('accountCredential')
    && Array.isArray(claim.issuers) && claim.issuers.includes(ISSUER)
    && sameStatement(claim.statements, statement);
}

async function postJson(url, body, fetchImpl, timeoutMs) {
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { status: res.status, text: await res.text() };
}

// -> the service's verification request (a ConcordiumVerificationRequestV1). Throws when the service refuses or the statement is not ours.
export async function createVerificationRequest({
  connectionId, resourceId, contextString, statement, publicInfo,
}, { fetchImpl = fetch, service = AUDIT_SERVICE, timeoutMs = 60_000 } = {}) {
  if (typeof connectionId !== 'string' || !connectionId || typeof resourceId !== 'string' || !resourceId || typeof contextString !== 'string' || !contextString) {
    throw new Error('verification request needs connectionId, resourceId and contextString');
  }
  if (!sameStatement(statement, statement)) throw new Error('verification request needs a statement');
  const info = publicShop(publicInfo);
  const body = {
    connectionId,
    resourceId,
    contextString,
    ...(info ? { publicInfo: info } : {}),
    requestedClaims: [{ type: 'identity', source: ['accountCredential'], issuers: [ISSUER], statements: statement }],
  };
  const { status, text } = await postJson(`${service}/verifiable-presentations/create-verification-request`, body, fetchImpl, timeoutMs);
  if (status !== 200) throw new Error(`verification request ${status}`);
  const json = JSON.parse(text);
  if (json?.type !== 'ConcordiumVerificationRequestV1' || !hex64(json.transactionRef)) throw new Error('verification request shape');
  if (!claimMatches(json.subjectClaims?.[0], statement)) throw new Error('verification request statement');
  return json;
}

// The anchor transaction's registered data, decoded as a CCDVAA. -> the hash, or null.
export async function readAuditAnchor(hash, {
  wait = (txHash, opts) => waitFinalized(txHash, opts),
  decode = (bytes) => VerificationAuditRecordV1.decodeAnchor(bytes),
  timeoutMs = 15_000,
} = {}) {
  const txHash = hex64(hash);
  if (!txHash) return null;
  try {
    const tx = await wait(txHash, { timeoutMs });
    if (tx?.status !== 'finalized' || tx.outcome !== 'success' || typeof tx.registeredData !== 'string' || !tx.registeredData) return null;
    decode(Buffer.from(tx.registeredData, 'hex'));
    return txHash;
  } catch {
    return null;
  }
}

// -> { id?, request, record } (the two transaction hashes), or null when the service or the chain does not confirm one.
export async function verifyAudit({
  verificationRequest, presentation, statement, auditRecordId,
}, {
  fetchImpl = fetch,
  service = AUDIT_SERVICE,
  confirm = (hash) => readAuditAnchor(hash),
  timeoutMs = 60_000,
} = {}) {
  try {
    const raw = typeof verificationRequest === 'string' ? JSON.parse(verificationRequest) : verificationRequest;
    if (!claimMatches(raw?.subjectClaims?.[0], statement)) return null;
    const request = VerificationRequestV1.fromJSON(raw).toJSON();
    const requestRef = hex64(request.transactionRef);
    if (!requestRef || !claimMatches(request.subjectClaims?.[0], statement)) return null;
    const pres = typeof presentation === 'string' ? JSON.parse(presentation) : presentation;
    if (!Array.isArray(pres?.type) || pres.type[1] !== 'ConcordiumVerifiablePresentationV1') return null;
    const id = auditId(auditRecordId) ?? `withheld-${requestRef.slice(0, 16)}`;
    const { status, text } = await postJson(`${service}/verifiable-presentations/verify`, {
      auditRecordId: id, presentation: pres, verificationRequest: request,
    }, fetchImpl, timeoutMs);
    if (status !== 200) return null;
    const parsed = JSON.parse(text);
    const record = parsed.verificationAuditRecord;
    const anchor = hex64(parsed.anchorTransactionHash);
    if (parsed.result !== 'verified' || !anchor) return null;
    if (record?.type !== 'ConcordiumVerificationAuditRecord' || record.version !== 1) return null;
    if (hex64(record.request?.transactionRef) !== requestRef) return null;
    if (!claimMatches(record.request?.subjectClaims?.[0], statement)) return null;
    if (await confirm(anchor) !== anchor) return null;
    const echoed = auditId(record.id);
    return { ...(echoed ? { id: echoed } : {}), request: requestRef, record: anchor };
  } catch {
    return null;
  }
}
