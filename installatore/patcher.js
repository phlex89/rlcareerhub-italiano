'use strict';
process.noAsar = true;
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const VERSIONE = '__VERSIONE__';
const RELEASE_API = 'https://api.github.com/repos/phlex89/rlcareerhub-italiano/releases/latest';
const fromCmd = typeof sezioni !== 'undefined';
const [, appArg, mode] = process.argv.slice(1);
const appDir = path.resolve(appArg);
const installDir = path.join(process.env.LOCALAPPDATA || '', 'RL Career Hub Italiano');
const patcherCode = fromCmd ? sezioni[1].replace(/^\r?\n/, '') : fs.readFileSync(__filename, 'utf8');
let pack = JSON.parse(fromCmd ? sezioni[2] : fs.readFileSync(path.join(__dirname, 'it.json'), 'utf8'));
let version = fromCmd ? VERSIONE : readVersion();
let itText = wrap(pack);
const EXE = 'RL Career Hub.exe';
const exePath = path.join(appDir, EXE);
const asarPath = path.join(appDir, 'resources', 'app.asar');
const isWindows = process.platform === 'win32';
const system32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');

function readVersion() {
  try {
    return fs.readFileSync(path.join(__dirname, 'versione.txt'), 'utf8').trim();
  } catch (e) {
    return VERSIONE;
  }
}

function wrap(p) {
  return "(function (g) {\n  'use strict';\n  var pack = " + JSON.stringify(p, null, 1) + ";\n  if (typeof module !== 'undefined' && module.exports) module.exports = pack;\n  else (g.I18N_PACKS = g.I18N_PACKS || {})['it'] = pack;\n})(typeof globalThis !== 'undefined' ? globalThis : this);\n";
}

function isValidPack(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p) || Object.keys(p).length < 1000) return false;
  return Object.values(p).every(v => typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string' && Object.keys(v).length === 2));
}

function fail(msg) {
  throw new Error(msg);
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readHeader(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(16);
    fs.readSync(fd, head, 0, 16, 0);
    const headerPickleSize = head.readUInt32LE(4);
    const jsonLen = head.readUInt32LE(12);
    const json = Buffer.alloc(jsonLen);
    fs.readSync(fd, json, 0, jsonLen, 16);
    return { header: JSON.parse(json.toString('utf8')), dataStart: 8 + headerPickleSize };
  } finally {
    fs.closeSync(fd);
  }
}

function node(header, rel, create) {
  let cur = header;
  const parts = rel.split('/');
  for (let i = 0; i < parts.length; i++) {
    if (!cur.files) return null;
    if (!cur.files[parts[i]]) {
      if (!create) return null;
      cur.files[parts[i]] = i === parts.length - 1 ? {} : { files: {} };
    }
    cur = cur.files[parts[i]];
  }
  return cur;
}

function integrity(content) {
  const blockSize = 4 * 1024 * 1024;
  const blocks = [];
  for (let i = 0; i < content.length; i += blockSize) blocks.push(sha256(content.subarray(i, i + blockSize)));
  if (!blocks.length) blocks.push(sha256(Buffer.alloc(0)));
  return { algorithm: 'SHA256', hash: sha256(content), blockSize, blocks };
}

function isUpToDate() {
  const n = node(readHeader(asarPath).header, 'renderer/lang/it.js');
  return !!(n && n.integrity && n.integrity.hash === sha256(Buffer.from(itText, 'utf8')));
}

function replaceOnce(text, re, fn, label) {
  if (!re.test(text)) fail('punto di aggancio non trovato (' + label + '). Questa versione di RL Career Hub non è ancora supportata.');
  return text.replace(re, fn);
}

function preparePatch() {
  const buf = fs.readFileSync(asarPath);
  const { header, dataStart } = readHeader(asarPath);
  const dataLen = buf.length - dataStart;
  const appended = [];
  let appendedLen = 0;

  const getText = rel => {
    const n = node(header, rel);
    if (!n || n.unpacked || n.offset === undefined) fail('file non trovato nell\'app: ' + rel);
    const start = dataStart + Number(n.offset);
    return buf.toString('utf8', start, start + n.size);
  };
  const put = (rel, text) => {
    const content = Buffer.from(text, 'utf8');
    const n = node(header, rel, true);
    for (const k of Object.keys(n)) delete n[k];
    n.size = content.length;
    n.offset = String(dataLen + appendedLen);
    n.integrity = integrity(content);
    appended.push(content);
    appendedLen += content.length;
  };

  const i18n = getText('renderer/i18n.js');
  const firstTime = !i18n.includes("'code':'it'");
  if (firstTime) {
    let patched = replaceOnce(i18n, /(\{'code':'de',[^}]*\})/, m => m + ",{'code':'it','name':'Italiano','locale':'it-IT'}", 'lista delle lingue');
    patched = replaceOnce(patched, /case'pt':return (\w+)\+'º';/, (m, v) => m + "case'it':return " + v + "+'º';", 'numeri ordinali');
    put('renderer/i18n.js', patched);
    put('renderer/app.js', replaceOnce(getText('renderer/app.js'), /(LANG_FLAG_FILE=\{[^}]*)\}/, (m, a) => a + ",'it':'Italy.svg'}", 'bandiere'));
    let pages = 0;
    for (const p of Object.keys(node(header, 'renderer').files).filter(f => f.endsWith('.html'))) {
      const html = getText('renderer/' + p);
      const tag = '<script src="lang/es.js"></script>';
      if (!html.includes(tag)) continue;
      put('renderer/' + p, html.replace(tag, tag + '\n  <script src="lang/it.js"></script>'));
      pages++;
    }
    if (!pages) fail('punto di aggancio non trovato (pagine).');
  }
  put('renderer/lang/it.js', itText);

  const json = Buffer.from(JSON.stringify(header), 'utf8');
  const padded = Math.ceil(json.length / 4) * 4;
  const headerPickle = Buffer.alloc(8 + padded);
  headerPickle.writeUInt32LE(4 + padded, 0);
  headerPickle.writeUInt32LE(json.length, 4);
  json.copy(headerPickle, 8);
  const sizePickle = Buffer.alloc(8);
  sizePickle.writeUInt32LE(4, 0);
  sizePickle.writeUInt32LE(headerPickle.length, 4);
  const tmp = asarPath + '.tmp';
  fs.closeSync(fs.openSync(tmp, 'w'));
  return {
    firstTime,
    write() {
      if (firstTime) fs.copyFileSync(asarPath, asarPath + '.originale');
      fs.writeFileSync(tmp, Buffer.concat([sizePickle, headerPickle, buf.subarray(dataStart), ...appended]));
      fs.renameSync(tmp, asarPath);
    },
  };
}

function isAppRunning() {
  if (!isWindows) return false;
  try {
    return cp.execFileSync(path.join(system32, 'tasklist.exe'), ['/FI', `IMAGENAME eq ${EXE}`, '/FI', `PID ne ${process.pid}`, '/NH'], { encoding: 'utf8' }).includes(EXE);
  } catch (e) {
    return false;
  }
}

function closeApp() {
  if (!isAppRunning()) return;
  const kill = force => {
    try {
      cp.execFileSync(path.join(system32, 'taskkill.exe'), [...(force ? ['/F'] : []), '/FI', `IMAGENAME eq ${EXE}`, '/FI', `PID ne ${process.pid}`], { stdio: 'ignore' });
    } catch (e) {}
  };
  kill(false);
  for (let i = 0; i < 10 && isAppRunning(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  if (isAppRunning()) kill(true);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
}

function setItalianLanguage() {
  if (!process.env.APPDATA) return;
  for (const name of ['rl-career-hub', 'RL Career Hub']) {
    const dir = path.join(process.env.APPDATA, name);
    if (fs.existsSync(dir)) fs.writeFileSync(path.join(dir, 'language.json'), JSON.stringify({ language: 'it' }));
  }
}

function writeAtomic(file, text) {
  fs.writeFileSync(file + '.tmp', text);
  fs.renameSync(file + '.tmp', file);
}

function saveFiles() {
  fs.mkdirSync(installDir, { recursive: true });
  writeAtomic(path.join(installDir, 'it.json'), JSON.stringify(pack));
  writeAtomic(path.join(installDir, 'versione.txt'), version);
  writeAtomic(path.join(installDir, 'patcher.js'), patcherCode);
}

function installShortcut() {
  const q = s => s.replace(/'/g, "''");
  const args = `/c set ELECTRON_RUN_AS_NODE=1&& "${EXE}" "%LOCALAPPDATA%\\RL Career Hub Italiano\\patcher.js" . avvia`;
  const ps = [
    "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'RL Career Hub (italiano).lnk'))",
    `$s.TargetPath='${q(path.join(system32, 'cmd.exe'))}'`,
    `$s.Arguments='${q(args)}'`,
    `$s.WorkingDirectory='${q(appDir)}'`,
    `$s.IconLocation='${q(exePath)},0'`,
    '$s.WindowStyle=7',
    '$s.Save()',
  ].join(';');
  cp.execFileSync(path.join(system32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], { stdio: 'ignore' });
}

async function downloadUpdate() {
  try {
    const headers = { 'User-Agent': 'rlcareerhub-italiano' };
    const res = await fetch(RELEASE_API, { headers, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const release = await res.json();
    const newVersion = String(release.tag_name || '').replace(/^v/, '');
    if (!newVersion || newVersion === version) return;
    const asset = (release.assets || []).find(a => a.name === 'it.json');
    if (!asset) return;
    const newPack = await (await fetch(asset.browser_download_url, { headers, signal: AbortSignal.timeout(30000) })).json();
    if (!isValidPack(newPack)) return;
    pack = newPack;
    version = newVersion;
    itText = wrap(pack);
    saveFiles();
  } catch (e) {}
}

function startApp() {
  if (!isWindows) return;
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  cp.spawn(exePath, [], { cwd: appDir, env, detached: true, stdio: 'ignore' }).unref();
}

function explain(e) {
  if (e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES') return 'non riesco a modificare i file di RL Career Hub. Chiudi il gioco e l\'app e riprova; se l\'app è installata in "Programmi", fai clic destro su questo file e scegli "Esegui come amministratore".';
  return e.message;
}

async function launch() {
  if (isUpToDate() || isAppRunning()) {
    startApp();
    await downloadUpdate();
    return;
  }
  try {
    preparePatch().write();
  } catch (e) {
    console.error(explain(e));
  }
  startApp();
  await downloadUpdate();
}

function install() {
  try {
    console.log('RL Career Hub trovato in ' + appDir);
    if (isUpToDate()) console.log('L\'italiano è già installato e aggiornato.');
    else {
      const plan = preparePatch();
      closeApp();
      plan.write();
      console.log(plan.firstTime ? 'Italiano installato.' : 'Traduzione italiana aggiornata.');
    }
    setItalianLanguage();
  } catch (e) {
    console.error('\nErrore: ' + explain(e));
    process.exit(1);
  }
  if (process.env.LOCALAPPDATA) {
    try {
      saveFiles();
      if (isWindows) installShortcut();
      console.log('Sul desktop trovi l\'icona "RL Career Hub (italiano)": apri sempre l\'app da lì, così l\'italiano si aggiorna e torna da solo dopo ogni aggiornamento.');
    } catch (e) {
      console.error('Non sono riuscito a creare l\'icona sul desktop: l\'italiano è installato, ma dopo un aggiornamento dell\'app dovrai rilanciare questo file.');
    }
  }
  startApp();
}

if (!fs.existsSync(asarPath)) {
  console.error('\nErrore: RL Career Hub non trovato in ' + appDir);
  process.exit(1);
}
if (mode === 'avvia') launch();
else install();
