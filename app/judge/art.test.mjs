// Catalog art: the generated manifest matches the files on disk, and a lookup never returns a path that is not listed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SHOP_CONFIGS } from './lib/product/shops.mjs';
import { ART_FILES, itemArtSrc, shopArtSrc } from './public/withheld/art-manifest.mjs';

const ART = new URL('./public/withheld/art/', import.meta.url).pathname;
const onDisk = () => fs.readdirSync(ART).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -'.webp'.length)).sort();

test('art manifest: every listed file is on disk, every webp is listed', () => {
  const files = onDisk();
  assert.deepEqual([...ART_FILES].sort(), files);
  for (const name of ART_FILES) assert.ok(fs.existsSync(path.join(ART, `${name}.webp`)), name);
});

test('art lookup: a listed sku or shop returns its path, anything else is null', () => {
  for (const name of ART_FILES) {
    if (name.startsWith('shop-')) assert.equal(shopArtSrc(name.slice('shop-'.length)), `/withheld/art/${name}.webp`);
    else assert.equal(itemArtSrc(name), `/withheld/art/${name}.webp`);
  }
  assert.equal(itemArtSrc('no-such-item'), null);
  assert.equal(shopArtSrc('no-such-shop'), null);
  for (const shop of Object.values(SHOP_CONFIGS)) {
    if (!ART_FILES.has(`shop-${shop.key}`)) assert.equal(shopArtSrc(shop.key), null, shop.key);
    for (const item of shop.catalog) {
      if (!ART_FILES.has(item.sku)) assert.equal(itemArtSrc(item.sku), null, item.sku);
    }
  }
});
