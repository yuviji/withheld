// Bind a throwaway Ethereum key and a throwaway Solana key to the owner account in CIS-8,
// then attach the Ethereum binding to agent A as its external_reference. External keys live in the secrets dir only.
import fs from 'node:fs';
import { AccountAddress } from '@concordium/web-sdk';
import { ed25519 } from '@noble/curves/ed25519';
import { secp256k1 } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
import { readSecret, secretPath, writeSecret } from './lib.mjs';
import { mcp } from './mcp.mjs';
import { addressOf, CIS8, readRecord, saveRecord, sendOnce } from './registry.mjs';

const hex = (bytes) => Buffer.from(bytes).toString('hex');
const KEY_FILE = 'external-keys.json';
if (!fs.existsSync(secretPath(KEY_FILE))) {
  writeSecret(KEY_FILE, {
    evm: hex(secp256k1.utils.randomPrivateKey()),
    solana: hex(ed25519.utils.randomPrivateKey()),
  });
}
const keys = readSecret(KEY_FILE);
const owner = addressOf('owner');

const BINDINGS = {
  cis8Evm: {
    externalKey: {
      namespace: 'eip155:1',
      key_type: 'secp256k1-uncompressed',
      public_key_hex: hex(secp256k1.getPublicKey(keys.evm, false)),
    },
    scheme: 'ethereum-personal-sign',
    // Standard wallet output: r || s || v, with v = 27 + recovery bit.
    sign(message) {
      const prefix = Buffer.from(`\x19Ethereum Signed Message:\n${message.length}`);
      const signature = secp256k1.sign(keccak_256(Buffer.concat([prefix, message])), keys.evm);
      return Buffer.concat([signature.toCompactRawBytes(), Buffer.from([27 + signature.recovery])]);
    },
  },
  cis8Solana: {
    externalKey: {
      namespace: 'solana:mainnet',
      key_type: 'ed25519',
      public_key_hex: hex(ed25519.getPublicKey(keys.solana)),
    },
    scheme: 'solana-ed25519',
    sign: (message) => ed25519.sign(message, keys.solana),
  },
};

for (const [step, { externalKey, scheme, sign }] of Object.entries(BINDINGS)) {
  console.log(step, 'before:', JSON.stringify(await mcp('owner_of_key', { external_key: externalKey })));
  await sendOnce(step, 'owner', async () => {
    const canonical = await mcp('build_cis8_canonical_bytes', {
      concordium_account: owner,
      external_namespace: externalKey.namespace,
      external_key_namespace: externalKey.namespace,
      external_key_type: externalKey.key_type,
      external_public_key_hex: externalKey.public_key_hex,
      proof_scheme: scheme,
    });
    const message = Buffer.from(canonical.bytes_hex, 'hex');
    const ownerBytes = Buffer.from(AccountAddress.fromBase58(owner).decodedAddress);
    if (!message.subarray(0, 18 + 32).equals(Buffer.concat([Buffer.from('CIS-8/v1/canonical'), ownerBytes]))) {
      throw new Error(`canonical bytes do not name our account: ${canonical.bytes_hex}`);
    }
    return mcp('build_cis8_register', {
      external_key: externalKey,
      proof: { scheme, signature_hex: hex(sign(message)) },
      sender: owner,
    });
  }, CIS8);
  const registration = await mcp('owner_of_key', { external_key: externalKey });
  console.log(step, 'after:', JSON.stringify(registration));
  if (!JSON.stringify(registration).includes(owner)) throw new Error(`${step}: owner_of_key does not return our account`);
  saveRecord(step, { externalKey, ownerOfKey: registration });
}

const { tokenId } = readRecord().registerA;
const reference = { contract_address: CIS8, kind: 'Cis8', key: BINDINGS.cis8Evm.externalKey };
await sendOnce('setExternalReferenceA', 'owner', () =>
  mcp('build_set_external_reference', { token_id: tokenId, external_reference: reference, sender: owner }));
const agent = await mcp('agent_of', { token_id: tokenId });
const byReference = await mcp('agent_by_external_reference', { external_reference: reference });
console.log(JSON.stringify({ agent, byReference }, null, 1));
saveRecord('setExternalReferenceA', { tokenId, externalReference: agent.external_reference });
