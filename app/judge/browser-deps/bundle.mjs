// node bundle.mjs -> ../public/withheld/vendor/concordium-web-sdk.mjs (ESM, minified, licences kept at the end).
import fs from 'node:fs';
import { build } from 'esbuild';

const sdk = JSON.parse(fs.readFileSync(new URL('./node_modules/@concordium/web-sdk/package.json', import.meta.url), 'utf8'));
const outfile = new URL('../public/withheld/vendor/concordium-web-sdk.mjs', import.meta.url).pathname;
await build({
  entryPoints: [new URL('./entry.mjs', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  banner: { js: `// @concordium/web-sdk ${sdk.version} (${sdk.license}), only the types in app/judge/browser-deps/entry.mjs. Built by app/judge/browser-deps/bundle.mjs; do not edit.` },
  outfile,
});
console.log(`wrote ${outfile} (${fs.statSync(outfile).size} bytes)`);

const wc = JSON.parse(fs.readFileSync(new URL('./node_modules/@walletconnect/sign-client/package.json', import.meta.url), 'utf8'));
const wcOut = new URL('../public/withheld/vendor/walletconnect-sign-client.mjs', import.meta.url).pathname;
await build({
  entryPoints: [new URL('./wc-entry.mjs', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: `// @walletconnect/sign-client ${wc.version} (WalletConnect Community License). Built by app/judge/browser-deps/bundle.mjs; do not edit.` },
  outfile: wcOut,
});
console.log(`wrote ${wcOut} (${fs.statSync(wcOut).size} bytes)`);

const qr = JSON.parse(fs.readFileSync(new URL('./node_modules/qrcode/package.json', import.meta.url), 'utf8'));
const qrOut = new URL('../public/withheld/vendor/qrcode.mjs', import.meta.url).pathname;
await build({
  entryPoints: [new URL('./qr-entry.mjs', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  banner: { js: `// qrcode ${qr.version} (${qr.license}). Built by app/judge/browser-deps/bundle.mjs; do not edit.` },
  outfile: qrOut,
});
console.log(`wrote ${qrOut} (${fs.statSync(qrOut).size} bytes)`);
