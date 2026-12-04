// Step 1a: create a BIP39 seed and a V1 identity object request for the Concordium Test IDP (testnet, no KYC).
import { generateMnemonic, mnemonicToSeedSync } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { createIdentityRequest } from '@concordium/web-sdk/wasm';
import fs from 'node:fs';
const SECRETS = '/workspace/trusted-agents-spike-secrets';
const name = process.argv[2] || 'owner';
const f = `${SECRETS}/${name}.json`;
let s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
if (!s.mnemonic) { s.mnemonic = generateMnemonic(wordlist, 256); }
s.seedHex = Buffer.from(mnemonicToSeedSync(s.mnemonic)).toString('hex');
const ips = await (await fetch('https://wallet-proxy.testnet.concordium.com/v1/ip_info')).json();
const ip = ips.find(x => x.ipInfo.ipIdentity === 0);
// gRPC port 20000 is blocked from this box, so read global params from the public wallet-proxy (HTTPS).
const global = (await (await fetch('https://wallet-proxy.testnet.concordium.com/v0/global')).json()).value;
const req = createIdentityRequest({ ipInfo: ip.ipInfo, globalContext: global, arsInfos: ip.arsInfos, arThreshold: Math.min(Object.keys(ip.arsInfos).length, 1), seed: s.seedHex, net: 'Testnet', identityIndex: 0 });
s.ipMeta = ip.metadata;
fs.writeFileSync(f, JSON.stringify(s, null, 1), { mode: 0o600 });
fs.writeFileSync(`${SECRETS}/${name}.idreq.json`, JSON.stringify(req), { mode: 0o600 });
console.log('ok', name, ip.metadata.issuanceStart);
