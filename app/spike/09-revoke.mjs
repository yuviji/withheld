// Revoke throwaway agent C and time how long each public check takes to notice. Never touches agent A.
// Usage: node 06-register-agent.mjs C && node 09-revoke.mjs
import { proxy, sleep } from './lib.mjs';
import { checkBadge, mcp, REGISTRY } from './mcp.mjs';
import { addressOf, CIS8004, readBack, readRecord, recordFinal, saveRecord, signUpdate, submitRaw } from './registry.mjs';

const POLL_MS = 400;
const TIMEOUT_MS = 120_000;
const { registerA, registerC, revokeC } = readRecord();
const { tokenId, badge } = registerC;
if (tokenId === registerA.tokenId) throw new Error('refusing to revoke agent A');

const badgeJson = async () => {
  const res = await fetch(`${REGISTRY}/v1/get-badge-JSON/${badge}`, { signal: AbortSignal.timeout(30_000) });
  return { status: res.status, body: await res.json() };
};

if (revokeC?.outcome !== 'success') {
  const before = await mcp('is_active', { token_id: tokenId });
  if (!before.active) throw new Error(`agent C is not active: ${JSON.stringify(before)}`);
  const badgeJsonBefore = await badgeJson();
  console.log('before:', JSON.stringify(before), '| get-badge-JSON', badgeJsonBefore.status);

  const started = performance.now();
  const built = await mcp('build_revoke', { token_id: tokenId, reason: 'spike test', sender: addressOf('owner') });
  const { hash, raw } = await signUpdate('owner', built, CIS8004);
  saveRecord('revokeC', { hash, sender: 'owner', receiveName: built.receive_name, parameterHex: built.parameter_hex });

  const submittedAt = new Date().toISOString();
  const t0 = performance.now(); // just before the PUT
  const since = () => Math.round(performance.now() - t0);
  const accepted = submitRaw(raw).then((id) => ({ id, ms: since() }));

  // lastOldMs: start of the last request that still saw the old state. firstNewMs: when the first new answer arrived.
  async function watch(read, isNew) {
    const seen = { polls: 0, lastOldMs: null, firstNewMs: null, errors: [] };
    while (since() < TIMEOUT_MS) {
      const asked = since();
      seen.polls++;
      try {
        if (isNew(await read())) return { ...seen, firstNewMs: since() };
        seen.lastOldMs = asked;
      } catch (e) {
        seen.errors.push(`${asked} ms: ${e.message.slice(0, 200)}`);
      }
      await sleep(POLL_MS);
    }
    return seen;
  }
  const [isActive, badgeCheck, getBadge, finalized, put] = await Promise.all([
    watch(() => mcp('is_active', { token_id: tokenId }), (r) => r.active === false),
    watch(() => checkBadge(badge), (r) => r.body.checks?.status_active === false),
    watch(badgeJson, (r) => r.status === 409),
    watch(() => proxy(`/v0/submissionStatus/${hash}`), (r) => r.body.status === 'finalized'),
    accepted,
  ]);
  const timing = {
    submittedAt,
    buildAndSignMs: Math.round(t0 - started),
    putAcceptedMs: put.ms,
    'is_active=false': isActive,
    'check-badge status_active=false': badgeCheck,
    'get-badge-JSON 409': getBadge,
    'proxy finalized': finalized,
  };
  saveRecord('revokeC', { tokenId, badge, timing });
  console.log(JSON.stringify(timing, null, 1));
  await recordFinal('revokeC', hash);
}

const after = { ...(await readBack(tokenId, badge)), getBadgeJson: await badgeJson() };
console.log(JSON.stringify(after, null, 1));
saveRecord('revokeC', {
  after: {
    isActive: after.isActive,
    checkBadge: { status: after.checkBadge.status, checks: after.checkBadge.body.checks, issues: after.checkBadge.body.issues },
    getBadgeJson: after.getBadgeJson,
    revokedAt: after.agent.revoked_at,
  },
});
console.log('agent A still active:', JSON.stringify(await mcp('is_active', { token_id: registerA.tokenId })));
