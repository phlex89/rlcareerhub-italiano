'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const [langDir, itPath, outPath] = process.argv.slice(2);
const load = file => {
  const m = { exports: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { module: m, globalThis: {} }, { timeout: 20000 });
  return m.exports;
};
const packs = fs.readdirSync(langDir).filter(f => f.endsWith('.js') && f !== 'it.js').map(f => [path.basename(f, '.js'), load(path.join(langDir, f))]);
const it = JSON.parse(fs.readFileSync(itPath, 'utf8'));
const missing = {};
for (const [, pack] of packs) {
  for (const key of Object.keys(pack)) {
    if (key in it || key in missing) continue;
    missing[key] = Object.fromEntries(packs.filter(([, p]) => key in p).map(([code, p]) => [code, p[key]]));
  }
}
fs.writeFileSync(outPath, JSON.stringify(missing, null, 1) + '\n');
console.log(Object.keys(missing).length);
