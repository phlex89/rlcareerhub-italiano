'use strict';
const fs = require('fs');
const path = require('path');

const [newPath] = process.argv.slice(2);
if (!newPath) {
  console.error('Uso: node strumenti/unisci.js <traduzioni nuove.json>');
  process.exit(1);
}
const itPath = path.join(__dirname, '..', 'it.json');
const it = JSON.parse(fs.readFileSync(itPath, 'utf8'));
const added = JSON.parse(fs.readFileSync(newPath, 'utf8'));
const tokens = s => (s.match(/\{[^}]+\}|<[^>]+>|&[a-z#0-9]+;/g) || []).sort().join('|');

const errors = [];
for (const [key, value] of Object.entries(added)) {
  const forms = key.split('||');
  if (forms.length > 1) {
    if (!value || typeof value.one !== 'string' || typeof value.other !== 'string' || Object.keys(value).length !== 2) errors.push(`plurale senza one/other: ${key}`);
    else if (tokens(value.one) !== tokens(forms[0]) || tokens(value.other) !== tokens(forms[1])) errors.push(`segnaposto diversi: ${key}`);
  } else if (typeof value !== 'string' || !value.trim()) errors.push(`traduzione vuota: ${key}`);
  else if (tokens(value) !== tokens(key)) errors.push(`segnaposto diversi: ${key} → ${value}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
Object.assign(it, added);
fs.writeFileSync(itPath, JSON.stringify(it, null, 1) + '\n');
console.log(`${Object.keys(added).length} voci unite, it.json ne ha ${Object.keys(it).length}`);
