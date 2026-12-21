const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sources = require('../docs/merchant-sources.json');

test('Merchant names resolve to local WebP assets with sources and photo credits', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../site/merchant-media.js'), 'utf8'), { window });
  const {keys, assets} = window.salegoMerchants;
  assert.ok(keys.starbucks);
  assert.deepEqual([...new Set(Object.values(keys))].sort(), Object.keys(assets).sort());
  for (const [id, art] of Object.entries(assets)) {
    assert.match(sources[id].source, /^https:\/\//);
    for (const src of [art.logo, ...(art.photo ? [art.photo] : [])]) {
      assert.match(src, /^data:image\/webp;base64,/);
      const bytes = Buffer.from(src.split(',')[1], 'base64');
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
    }
    if (art.photo) {
      assert.ok(art.credit.author);
      assert.equal(art.credit.url, sources[id].photo.url);
      assert.match(art.credit.license, /^CC BY-SA [34]\.0$/);
    }
  }
});
