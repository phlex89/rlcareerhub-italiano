'use strict';
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const it = JSON.parse(fs.readFileSync(path.join(dir, 'it.json'), 'utf8'));
const sorted = {};
for (const k of Object.keys(it).sort()) sorted[k] = it[k];

const itJs = `(function (g) {
  'use strict';
  var pack = ${JSON.stringify(sorted, null, 1)};
  if (typeof module !== 'undefined' && module.exports) module.exports = pack;
  else (g.I18N_PACKS = g.I18N_PACKS || {})['it'] = pack;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
fs.writeFileSync(path.join(dir, 'it.js'), itJs);

const head = fs.readFileSync(path.join(dir, 'installatore', 'testa.cmd'), 'utf8').replace(/\r?\n/g, '\r\n');
const patcher = fs.readFileSync(path.join(dir, 'installatore', 'patcher.js'), 'utf8');
const marker = '//@@SEZIONE@@';
const out = path.join(dir, 'RL-Career-Hub-italiano.cmd');
fs.writeFileSync(out, head + marker + '\n' + patcher + '\n' + marker + '\n' + itJs);
console.log(`${Object.keys(sorted).length} voci, scritto ${path.basename(out)}`);
