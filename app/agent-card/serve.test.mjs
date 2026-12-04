// Hash and serve path, against 127.0.0.1 only. Never signs or sends. Run: node --test serve.test.mjs
// Uses the hosted registry for reads and payload encoding, so it needs network access.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { sha256 } from './card.mjs';

const here = import.meta.dirname;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-card-'));
const file = path.join(dir, 'agent-card.json');
const PIN = 'a'.repeat(40);
let server;
let origin;
let good;
let body;

const run = (script, ...args) => new Promise((resolve) => {
  execFile(process.execPath, [path.join(here, script), ...args], (error, stdout, stderr) => {
    resolve({ code: error?.code ?? 0, out: stdout + stderr });
  });
});

before(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/moved') return res.writeHead(302, { location: '/raw/agent-card.json' }).end();
    if (!/^\/raw\/([0-9a-f]{40}\/)?agent-card\.json$/.test(req.url)) return res.writeHead(404).end();
    return res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  origin = `http://127.0.0.1:${server.address().port}`;
  const built = await run('build-card.mjs', `${origin}/raw/agent-card.json`, file, '--sample');
  assert.equal(built.code, 0, built.out);
  good = fs.readFileSync(file);
  assert.match(built.out, new RegExp(sha256(good)));
});
after(() => {
  server.close();
  fs.rmSync(dir, { recursive: true });
});

test('building twice for the same URL gives the same bytes', async () => {
  const again = path.join(dir, 'again.json');
  assert.equal((await run('build-card.mjs', `${origin}/raw/agent-card.json`, again, '--sample')).code, 0);
  assert.deepEqual(fs.readFileSync(again), good);
});

test('dry run accepts the served card at the plain and the pinned URL', async () => {
  body = good;
  for (const url of [`${origin}/raw/agent-card.json`, `${origin}/raw/${PIN}/agent-card.json`]) {
    const { code, out } = await run('pin-card.mjs', url, sha256(good));
    assert.equal(code, 0, out);
    assert.match(out, /matches the local encoding/);
    assert.match(out, /dry run: nothing signed, nothing sent/);
  }
});

test('one extra newline is refused', async () => {
  body = Buffer.concat([good, Buffer.from('\n')]);
  const { code, out } = await run('pin-card.mjs', `${origin}/raw/agent-card.json`, sha256(good));
  assert.equal(code, 1);
  assert.match(out, /served bytes do not match/);
});

test('a matching hash does not excuse a wrong wallet', async () => {
  const card = JSON.parse(good);
  card.capabilities.extensions[0].params.agentWallet = card.capabilities.extensions[0].params.owner.account;
  body = Buffer.from(JSON.stringify(card, null, 2));
  const { code, out } = await run('pin-card.mjs', `${origin}/raw/agent-card.json`, sha256(body));
  assert.equal(code, 1);
  assert.match(out, /badge wallet is the current on-chain wallet/);
});

test('redirects and missing files are refused', async () => {
  body = good;
  assert.equal((await run('pin-card.mjs', `${origin}/moved`, sha256(good))).code, 1);
  assert.match((await run('pin-card.mjs', `${origin}/nope`, sha256(good))).out, /not being served/);
});

test('--submit refuses a local URL before fetching or signing', async () => {
  const { code, out } = await run('pin-card.mjs', `${origin}/raw/agent-card.json`, sha256(good), '--submit');
  assert.equal(code, 1);
  assert.match(out, /not a plain https URL/);
  assert.doesNotMatch(out, /served/);
});

test('build refuses placeholders and pinned URLs', async () => {
  const gist = 'https://gist.githubusercontent.com/yuviji';
  const placeholder = await run('build-card.mjs', `${gist}/<GIST_ID>/raw/agent-card.json`, path.join(dir, 'x.json'));
  assert.match(placeholder.out, /placeholder/);
  const pinned = await run('build-card.mjs', `${gist}/${'0'.repeat(32)}/raw/${PIN}/agent-card.json`, path.join(dir, 'x.json'));
  assert.match(pinned.out, /cannot contain it/);
  assert.equal(fs.existsSync(path.join(dir, 'x.json')), false);
});
