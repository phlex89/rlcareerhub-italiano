'use strict';
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+[\w.-]*$/.test(version)) {
  console.error('Uso: node build.js <versione della mod, es. 0.2.0-beta.38> [--pubblica]');
  process.exit(1);
}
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
const patcher = fs.readFileSync(path.join(dir, 'installatore', 'patcher.js'), 'utf8').replace("'__VERSIONE__'", `'${version}'`);
const marker = '//@@SEZIONE@@';
const out = path.join(dir, 'RL-Career-Hub-italiano.cmd');
fs.writeFileSync(out, head + marker + '\n' + patcher + '\n' + marker + '\n' + itJs);
console.log(`${Object.keys(sorted).length} voci, scritto ${path.basename(out)} (versione ${version})`);

if (process.argv.includes('--pubblica')) {
  require('child_process').execFileSync('gh', ['release', 'create', 'v' + version, out, '--title', `Italiano per RL Career Hub ${version}`, '--notes', `Traduzione italiana di RL Career Hub ${version} (${Object.keys(sorted).length} frasi). Chi apre l'app dall'icona «RL Career Hub (italiano)» la riceve da solo al prossimo avvio.`], { cwd: dir, stdio: 'inherit' });
}
