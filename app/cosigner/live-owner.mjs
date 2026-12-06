// A fictional Test IDP owner that proves server-side from a testnet seed (as in gates 0b and 0c), for the live test
// and the fixture recorder only. Seeds are read from SPIKE_SECRETS, outside the repo; nothing here prints a value.
import { CRED_NUMBER, proxyOk, readSecret } from '../spike/lib.mjs';
import { prover } from '../spike/zk.mjs';

let globalContext;

// role: 'owner' (agent #1799's registry owner, 21+) or 'owner2' (18 but not 21 during the event).
export async function testOwner(role) {
  globalContext ??= (await proxyOk('/v0/global')).value;
  const { seedHex, credId, address, credNumber = CRED_NUMBER } = readSecret(`${role}.json`);
  const idObject = readSecret(`${role}.identity.json`).value;
  const prove = prover({ seedHex, idObject, credId, credNumber, globalContext });
  return {
    role,
    credId,
    address,
    attributeValues: Object.values(idObject.attributeList.chosenAttributes),
    // Proves `build` against the challenge record's hex. Like the wallet's prover, it may make a proof of a false claim
    // (gate 0c a2): the hosted verifier is what refuses it.
    prove: (challenge, build) => prove(challenge.hex, build).toString(),
  };
}
