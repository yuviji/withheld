// The eight receipt and shop moments. Durations and easings stay the existing tokens.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { BEAT_MS, beatRemaining, inkedKey } from './public/withheld/receipt-view.mjs';

const PUBLIC = new URL('./public/', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(PUBLIC, file), 'utf8');

test('the beat after a pen lifts is the homepage\'s 400 ms, and a cold receipt key is per transaction', () => {
  assert.equal(BEAT_MS, 400);
  assert.equal(beatRemaining(null, 1000), 400);
  assert.equal(beatRemaining(1000, 1100), 300);
  assert.equal(beatRemaining(1000, 1500), 0);
  assert.equal(inkedKey('abc'), 'withheld.inked.abc');
  assert.notEqual(inkedKey('abc'), 'withheld.inked');
});

test('A1: only the shown fact\'s bar retracts, and reduced motion never draws it', () => {
  const css = read('withheld/pages.css');
  assert.match(css, /\.fact-shown::after \{[^}]*background: var\(--bar\)[^}]*transform-origin: right[^}]*animation: uncover var\(--dur-sheet\) var\(--ease-sheet\) 240ms both/);
  assert.match(css, /@keyframes uncover \{ to \{ transform: scaleX\(0\); \} \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.fact-shown::after \{ display: none; \} \}/);
  assert.doesNotMatch(css, /\.fact-row \.bar[^{]*animation|\.bar \{[^}]*animation/);
});

test('R1: amount, badge and footer wait for the shop\'s pen, and the badge is only faded', () => {
  const css = read('withheld/base.css');
  const src = read('withheld/receipt-view.mjs');
  assert.match(css, /\.receipt\.signing \.receipt-foot\.arrive \{ animation-delay: var\(--dur-ink\); \}/);
  assert.match(css, /\.receipt\.signing \.receipt-amount \{ animation: amount-ink var\(--dur-state\) var\(--ease-out\) var\(--dur-ink\) both; \}/);
  assert.match(css, /\.receipt\.signing \.sign-sub > \* \{ animation: arrive var\(--dur-state\) var\(--ease-out\) var\(--dur-ink\) both; \}/);
  assert.match(css, /@keyframes amount-ink \{ from \{ color: var\(--withheld\); \} \}/);
  assert.match(src, /if \(animate\) el\.classList\.add\('signing'\)/);
  assert.match(src, /el\.classList\.remove\('signing'\)/);
  assert.doesNotMatch(src, /function refuse[\s\S]*signing/);
  assert.doesNotMatch(css, /Badge_Light_Square_Logomark\.svg[^}]*filter|Badge_Light_Square_Logomark\.svg[^}]*mask/);
});

test('R2: a live receipt\'s agent hand writes, then the shop waits out the beat', () => {
  const src = read('withheld/receipt-view.mjs');
  const buy = read('withheld/pages/purchase.mjs');
  assert.match(src, /agentWriting = Boolean\(pending && r\.agentWrites && motion\)/);
  assert.match(src, /agentWriting \|\| handsOn \? 'writing'/);
  assert.match(src, /animate && el\.agentInk \? afterAgent\(el\)/);
  assert.match(buy, /agentWrites: true/);
  assert.match(read('withheld/pages/landing.mjs'), /agentWrites: true/);
});

test('H2: the headline bar is tied to the write-on, and reduced motion leaves the word legible', () => {
  const html = read('index.html');
  const css = read('withheld/landing.css');
  assert.match(html, /Not your <span class="redact">name<\/span>\./);
  assert.doesNotMatch(html, /sessionStorage|withheld\.inked/);
  assert.match(css, /\.redact\.on::after \{[^}]*background: var\(--bar\)[^}]*transform-origin: left[^}]*animation: redact-on var\(--dur-sheet\) var\(--ease-out\) both/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.redact\.on::after \{ display: none; \} \}/);
});

test('S1: shop art engraves once, on the first list, and a filter does not replay it', () => {
  const js = read('withheld/shop-cards.mjs');
  const css = read('withheld/onboard.css');
  assert.match(js, /let first = true/);
  assert.match(js, /shopCard\(shop, first \? i\+\+ : undefined\)/);
  assert.match(js, /first = false/);
  assert.match(js, /class: 'sc-art engrave'/);
  assert.match(css, /\.sc-art\.engrave > \* \{ animation: engrave var\(--dur-sheet\) var\(--ease-pen\) calc\(var\(--i, 0\) \* 50ms\) both; \}/);
  assert.match(css, /@keyframes engrave \{ from \{ clip-path: inset\(0 0 100% 0\); \} \}/);
  assert.match(css, /\.sc-art\.engrave > \* \{ animation: none; \}/);
});

test('S2: the approved card stays until the receipt replaces it, and the receipt reserves its final height', () => {
  const buy = read('withheld/pages/purchase.mjs');
  const css = read('withheld/pages.css');
  assert.match(buy, /if \(!SHOPPER\) show\(\$\('#ask'\), false\)/);
  assert.match(buy, /classList\.add\('holding'\)/);
  assert.match(buy, /function dismissAsk\(\)/);
  assert.match(buy, /reserveFinalReceipt\(live, props\)/);
  assert.match(buy, /live\?\.whenShopLifts/);
  assert.match(buy, /SHOPPER \? 'Bought\.'/);
  assert.match(buy, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(buy, /ask\.classList\.add\('leaving'\)/);
  assert.match(buy, /reserveFinalReceipt\(null,/);
  assert.match(buy, /pinReceiptHeight\(box,/);
  assert.match(css, /\.purchase #ask-status \{ min-height: var\(--lh-small\); \}/);
  assert.match(css, /\.purchase #purchase-status \{ position: absolute;/);
  assert.match(css, /\.purchase:not\(\.holding\):has\(#ask:not\(\[hidden\]\), #result:not\(\[hidden\]\)\) #purchase-status \{ display: none; \}/);
  assert.match(css, /\.purchase #result:not\(\[hidden\]\) p:has\(> #result-receipt\) \{ min-height: var\(--button-desktop\); \}/);
  assert.match(read('withheld/receipt-view.mjs'), /el\._resolveShopLift\?\.\(\)/);
  assert.match(read('withheld/receipt-view.mjs'), /export function pinReceiptHeight/);
});

test('R3: a cold receipt draws the agent hand, then the shop hand, once per tab per transaction', () => {
  const page = read('withheld/pages/receipt.mjs');
  const css = read('withheld/base.css');
  const src = read('withheld/receipt-view.mjs');
  assert.match(page, /inkedKey\(id\)/);
  assert.match(page, /sessionStorage\.getItem\(seenKey\) === '1'/);
  assert.match(page, /animateHands = true/);
  assert.match(page, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(page, /withheld\.inked'/);
  assert.doesNotMatch(page, /Checking before it signs/);
  assert.match(src, /handsOn \? 'writing second'/);
  assert.match(css, /\.hand\.writing\.second \.ink-pen \{ animation-delay: var\(--dur-ink\); \}/);
});
