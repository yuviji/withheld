// Gate 0: who can write an agent's registry metadata, how fast it reads back, and whether it can be cleared.
// Only touches agent M (#1807), the gate-0 throwaway owned by `gate0-owner` with wallet `gate0-wallet`.
// Setup: node 03-deploy-account.mjs gate0-owner owner 7 (and gate0-wallet owner 8), fund both,
// OWNER_ROLE=gate0-owner node 06-register-agent.mjs M, OWNER_ROLE=gate0-owner node 07-agent-wallet.mjs gate0-wallet M.
// Re-runs skip every step already on chain (registry-record.json).
import { proxy, sleep } from './lib.mjs';
import { mcp } from './mcp.mjs';
import { addressOf, CIS8004, readRecord, recordFinal, saveRecord, sendOnce, signUpdate, submitRaw } from './registry.mjs';

const KEY = 'sameHands.paused';
const { tokenId } = readRecord().registerM;
if (tokenId !== 1807) throw new Error(`agent M is #${tokenId}, expected the gate-0 agent #1807`);
const hex = (text) => Buffer.from(text, 'utf8').toString('hex');
const read = () => mcp('get_metadata', { token_id: tokenId, key: KEY });

const setMetadata = (role, value) => () => mcp('build_set_metadata', {
  token_id: tokenId, key: KEY, value_hex: hex(value), sender: addressOf(role),
});
const operatorUpdate = (op) => () => mcp('build_update_operator', {
  updates: [{ op, operator: addressOf('sponsor') }], sender: addressOf('gate0-owner'),
});

// A rejected transaction is an answer here, not a failure: sendOnce has already recorded it.
// sendOnce only skips steps that succeeded, so a recorded rejection must be skipped here, or a re-run sends it again.
async function attempt(step, role, build) {
  if (!readRecord()[step]?.outcome) {
    try {
      await sendOnce(step, role, build);
    } catch (e) {
      if (!/finalized but rejected/.test(e.message)) throw e;
    }
  }
  const { hash, outcome, rejectReason, costCcd, explorer } = readRecord()[step];
  const result = { step, sender: `${role} ${addressOf(role)}`, hash, outcome, rejectReason, costCcd, explorer };
  console.log(JSON.stringify(result));
  return result;
}

// An owner write, timed from the PUT until get_metadata shows the new value and until the proxy says finalized.
// A hash with no outcome means a run died after signing; if the chain has seen it, sendOnce (via attempt) settles it, untimed.
async function timedOwnerWrite(step, value) {
  const rec = readRecord()[step];
  const sent = rec?.hash && !rec.outcome && (await proxy(`/v0/submissionStatus/${rec.hash}`)).body?.status !== 'absent';
  if (rec?.outcome || sent) return attempt(step, 'gate0-owner', null);
  const built = await setMetadata('gate0-owner', value)();
  const { hash, raw } = await signUpdate('gate0-owner', built, CIS8004);
  saveRecord(step, { hash, sender: 'gate0-owner', receiveName: built.receive_name, parameterHex: built.parameter_hex });
  const submittedAt = new Date().toISOString();
  const t0 = performance.now();
  const since = () => Math.round(performance.now() - t0);
  await submitRaw(raw);
  const watch = async (done) => {
    while (since() < 120_000) {
      if (await done()) return since();
      await sleep(300);
    }
    return null;
  };
  const [visibleMs, finalizedMs] = await Promise.all([
    watch(async () => (await read())?.value_hex === hex(value)),
    watch(async () => (await proxy(`/v0/submissionStatus/${hash}`)).body.status === 'finalized'),
  ]);
  saveRecord(step, { timing: { submittedAt, visibleMs, finalizedMs } });
  await recordFinal(step, hash);
  console.log(step, { visibleMs, finalizedMs, readBack: await read() });
  return attempt(step, 'gate0-owner', null);
}

async function readSamples(n) {
  const ms = [];
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    await read();
    ms.push(Math.round(performance.now() - t));
  }
  return ms;
}

console.log('before', await read());
const results = [];
results.push(await timedOwnerWrite('gate0-pause', 'paused'));
// The agent's own wallet and an unrelated account both try to un-pause it.
results.push(await attempt('gate0-write-agent-wallet', 'gate0-wallet', setMetadata('gate0-wallet', 'resumed')));
results.push(await attempt('gate0-write-unrelated', 'sponsor', setMetadata('sponsor', 'resumed')));
// The owner approves the same unrelated account as a CIS-2 operator; it tries again, then the approval is removed.
results.push(await attempt('gate0-operator-add', 'gate0-owner', operatorUpdate('add')));
results.push(await attempt('gate0-write-operator', 'sponsor', setMetadata('sponsor', 'operator-wrote')));
results.push(await attempt('gate0-operator-remove', 'gate0-owner', operatorUpdate('remove')));
console.log('after the non-owner attempts', await read());
// Resume: overwrite with an empty value, which is the closest the contract offers to clearing the key.
results.push(await timedOwnerWrite('gate0-resume', ''));
const samples = await readSamples(10);
const history = await mcp('agent_history', { token_id: tokenId });
if (!readRecord()['gate0-summary']) saveRecord('gate0-summary', { tokenId, key: KEY, readSamplesMs: samples, finalValue: await read() });
console.log('final', await read());
console.log('get_metadata ms', samples);
console.log(JSON.stringify(history, null, 1));
console.log(JSON.stringify(results.map(({ step, outcome, rejectReason }) => ({ step, outcome, rejectReason }))));
