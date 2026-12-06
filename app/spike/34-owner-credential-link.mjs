// Does a proof's credential belong to the agent's registry owner? Read-only, public data only, no secrets.
//   node 34-owner-credential-link.mjs <agentTokenId> [credId | did:ccd:testnet:cred:<credId> | presentation.json] ...
// Reads the agent's CIS-8004 owner from the hosted registry MCP, then over gRPC (TLS, the public testnet node)
// lists the owner account's credentials and looks up which account holds each credential given.
// Exits 0 if every gRPC read worked, 1 otherwise; a credential that is not the owner's is a result, not an error.
import fs from 'node:fs';
import { AccountAddress, CredentialRegistrationId } from '@concordium/web-sdk';
import { ConcordiumGRPCNodeClient, credentials } from '@concordium/web-sdk/nodejs';
import { mcp } from './mcp.mjs';

const GRPC_HOST = process.env.GRPC_HOST ?? 'grpc.testnet.concordium.com';
const GRPC_PORT = Number(process.env.GRPC_PORT ?? 20000);
const [tokenArg, ...credArgs] = process.argv.slice(2);
if (!/^\d+$/.test(tokenArg ?? '')) {
  console.error('usage: node 34-owner-credential-link.mjs <agentTokenId> [credId | did | presentation.json] ...');
  process.exit(2);
}

// A presentation names each credential as did:ccd:<net>:cred:<credId>; the credId is public (it is on chain).
function credIdsOf(arg) {
  if (fs.existsSync(arg)) {
    return JSON.parse(fs.readFileSync(arg, 'utf8')).verifiableCredential.map((c) => c.credentialSubject.id.split(':').at(-1));
  }
  return [arg.split(':').at(-1)];
}
const timed = async (fn) => {
  const t = performance.now();
  const value = await fn();
  return { value, ms: Math.round(performance.now() - t) };
};

const agent = await timed(() => mcp('agent_of', { token_id: Number(tokenArg) }));
const ownerAccount = agent.value.owner_account;
console.log(`registry: agent #${tokenArg} owner ${ownerAccount}, status ${agent.value.status} (MCP ${agent.ms} ms)`);

const client = new ConcordiumGRPCNodeClient(GRPC_HOST, GRPC_PORT, credentials.createSsl(), { timeout: 15_000 });
let failed = false;
async function grpc(label, fn) {
  try {
    const r = await timed(fn);
    console.log(`gRPC ${label}: ok in ${r.ms} ms`);
    return r.value;
  } catch (err) {
    failed = true;
    console.log(`gRPC ${label}: FAILED ${err.name}: ${err.code ?? ''} ${err.message}`);
    return undefined;
  }
}

const info = await grpc(`getAccountInfo(${ownerAccount})`, () => client.getAccountInfo(AccountAddress.fromBase58(ownerAccount)));
const ownerCredIds = info ? Object.values(info.accountCredentials).map((c) => c.value.contents.credId ?? c.value.contents.regId) : [];
if (info) {
  console.log(`owner account index ${info.accountIndex}, ${ownerCredIds.length} credential(s): ${ownerCredIds.join(', ')}`);
  // The first call includes the TLS handshake; these show the steady-state cost of one owner lookup.
  const ms = [];
  for (let i = 0; i < 5; i += 1) ms.push((await timed(() => client.getAccountInfo(AccountAddress.fromBase58(ownerAccount)))).ms);
  console.log(`gRPC getAccountInfo(owner) x5 on an open channel: ${ms.join(' ')} ms`);
}

for (const credId of credArgs.flatMap(credIdsOf)) {
  const holder = await grpc(`getAccountInfo(credId ${credId.slice(0, 8)}...)`, () => client.getAccountInfo(CredentialRegistrationId.fromHexString(credId)));
  const holderAddress = holder && AccountAddress.toBase58(holder.accountAddress);
  let verdict = 'UNKNOWN (gRPC read failed) for';
  if (info && holder) verdict = ownerCredIds.includes(credId) && holderAddress === ownerAccount ? 'BELONGS to' : 'does NOT belong to';
  console.log(`credential ${credId}: held by ${holderAddress ?? 'unknown'}; ${verdict} agent #${tokenArg}'s owner`);
}
process.exit(failed ? 1 : 0);
