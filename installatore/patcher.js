'use strict';
process.noAsar = true;
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const VERSIONE = '__VERSIONE__';
const MARKER = '//' + '@@SEZIONE@@';
const RELEASE_API = 'https://api.github.com/repos/phlex89/rlcareerhub-italiano/releases/latest';
const ASSET = 'RL-Career-Hub-italiano.cmd';
const fromCmd = typeof sezioni !== 'undefined';
const [, appDir, mode] = process.argv.slice(1);
const installDir = path.join(process.env.LOCALAPPDATA || '', 'RL Career Hub Italiano');
let patcherCode = fromCmd ? sezioni[1].replace(/^\r?\n/, '') : fs.readFileSync(__filename, 'utf8');
let itText = fromCmd ? sezioni[2].replace(/^\r?\n/, '') : fs.readFileSync(path.join(__dirname, 'it.js'), 'utf8');
let version = VERSIONE;
const EXE = 'RL Career Hub.exe';
const exePath = path.join(appDir, EXE);
const asarPath = path.join(appDir, 'resources', 'app.asar');
const isWindows = process.platform === 'win32';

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

function patch() {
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
    fs.copyFileSync(asarPath, asarPath + '.originale');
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
  fs.writeFileSync(tmp, Buffer.concat([sizePickle, headerPickle, buf.subarray(dataStart), ...appended]));
  fs.renameSync(tmp, asarPath);
  return firstTime;
}

function closeApp() {
  if (!isWindows) return;
  try {
    cp.execSync(`taskkill /F /FI "IMAGENAME eq ${EXE}" /FI "PID ne ${process.pid}"`, { stdio: 'ignore' });
  } catch (e) {}
  cp.execSync('ping -n 3 127.0.0.1', { stdio: 'ignore' });
}

function setItalianLanguage() {
  if (!process.env.APPDATA) return;
  for (const name of ['rl-career-hub', 'RL Career Hub']) {
    const dir = path.join(process.env.APPDATA, name);
    if (fs.existsSync(dir)) fs.writeFileSync(path.join(dir, 'language.json'), JSON.stringify({ language: 'it' }));
  }
}

function saveFiles() {
  fs.mkdirSync(installDir, { recursive: true });
  fs.writeFileSync(path.join(installDir, 'it.js'), itText);
  fs.writeFileSync(path.join(installDir, 'patcher.js'), patcherCode);
}

function installShortcut() {
  const q = s => s.replace(/'/g, "''");
  const args = `/c set ELECTRON_RUN_AS_NODE=1&& "${exePath}" "${path.join(installDir, 'patcher.js')}" "${appDir}" avvia`;
  const ps = [
    "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'RL Career Hub (italiano).lnk'))",
    `$s.TargetPath='${q(process.env.ComSpec || 'C:\\Windows\\System32\\cmd.exe')}'`,
    `$s.Arguments='${q(args)}'`,
    `$s.WorkingDirectory='${q(appDir)}'`,
    `$s.IconLocation='${q(exePath)},0'`,
    '$s.WindowStyle=7',
    '$s.Save()',
  ].join(';');
  cp.execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], { stdio: 'ignore' });
}

async function downloadUpdate() {
  try {
    const headers = { 'User-Agent': 'rlcareerhub-italiano' };
    const res = await fetch(RELEASE_API, { headers, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const release = await res.json();
    if (release.tag_name === 'v' + version) return;
    const asset = (release.assets || []).find(a => a.name === ASSET);
    if (!asset) return;
    const text = await (await fetch(asset.browser_download_url, { headers, signal: AbortSignal.timeout(60000) })).text();
    const parts = text.split(MARKER);
    const found = parts.length === 3 && parts[1].match(/const VERSIONE = '([^']+)';/);
    if (!found || found[1] === version || !parts[2].includes("['it'] = pack")) return;
    patcherCode = parts[1].replace(/^\r?\n/, '');
    itText = parts[2].replace(/^\r?\n/, '');
    version = found[1];
    saveFiles();
    console.log('Traduzione aggiornata alla versione ' + version);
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
  try {
    await downloadUpdate();
    if (!isUpToDate()) {
      console.log('Applico la traduzione italiana...');
      closeApp();
      patch();
    }
  } catch (e) {
    console.error(explain(e));
  }
  startApp();
}

function install() {
  try {
    console.log('RL Career Hub trovato in ' + appDir);
    closeApp();
    if (isUpToDate()) console.log('L\'italiano è già installato e aggiornato.');
    else console.log(patch() ? 'Italiano installato.' : 'Traduzione italiana aggiornata.');
    setItalianLanguage();
    if (process.env.LOCALAPPDATA) saveFiles();
    if (isWindows) {
      installShortcut();
      console.log('Sul desktop trovi l\'icona "RL Career Hub (italiano)": apri sempre l\'app da lì, così l\'italiano si aggiorna e torna da solo dopo ogni aggiornamento.');
    }
    startApp();
  } catch (e) {
    console.error('\nErrore: ' + explain(e));
    process.exit(1);
  }
}

if (!fs.existsSync(asarPath)) {
  console.error('\nErrore: RL Career Hub non trovato in ' + appDir);
  process.exit(1);
}
if (mode === 'avvia') launch();
else install();
