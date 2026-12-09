// The server-side owner's V1 audit: ask Concordium's verification service for a request that names this shop's
// statement, prove it, and hand the pair to the shop. The shop is what talks to /verify and keeps the anchor hashes.
import { createVerificationRequest } from '../../../../packages/withheld-shop/index.mjs';
import { auditPresentation } from './owners.mjs';

export async function presentAudit(owner, request) {
  const statement = request.credentialStatements?.[0]?.statement;
  const created = await createVerificationRequest({
    connectionId: request.id,
    resourceId: `/shops/${request.shop}`,
    contextString: request.asks,
    publicInfo: { shop: request.shop },
    statement,
  });
  const presentation = await auditPresentation(owner, created);
  return {
    verificationRequest: created,
    presentation,
    auditRecordId: `${request.shop}-${request.agentId}-${created.transactionRef.slice(0, 12)}`,
  };
}
