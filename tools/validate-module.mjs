// Controleert een module: node validate-module.mjs <module-id>
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2];
if (!id) { console.error('Gebruik: node validate-module.mjs <module-id>'); process.exit(2); }
const errors = [];
const warns = [];
const err = (m) => errors.push(m);
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

const reg = readJson(path.join(root, 'site/modules/index.json')).modules;
const entry = reg.find((m) => m.id === id);
if (!entry) err(`Module "${id}" staat niet in site/modules/index.json`);
const dir = path.join(root, 'site/modules', entry?.folder || id);
if (!existsSync(path.join(dir, 'content.json'))) { console.error('content.json ontbreekt'); process.exit(1); }
const c = readJson(path.join(dir, 'content.json'));
const mapPath = path.join(dir, 'map.json');
const map = existsSync(mapPath) ? readJson(mapPath) : (err('map.json ontbreekt (draai tools/build-map.mjs)'), null);

const TYPES = ['country', 'city', 'water', 'area', 'point'];
for (const k of ['id', 'title', 'subtitle', 'groups', 'items', 'statements', 'compare', 'locate']) if (c[k] == null) err(`veld "${k}" ontbreekt`);
if (c.id !== id) err(`content.id (${c.id}) is niet gelijk aan ${id}`);
if (entry && (entry.title == null || entry.subtitle == null)) err('index.json: title/subtitle ontbreken');

const groups = new Map();
for (const g of c.groups || []) {
  if (!g.id || !g.title) err(`groep zonder id/title: ${JSON.stringify(g)}`);
  if (groups.has(g.id)) err(`dubbele groep ${g.id}`);
  groups.set(g.id, g);
}
const byId = new Map();
const codes = new Set();
for (const it of c.items || []) {
  const w = `item ${it.id ?? '?'}`;
  for (const k of ['id', 'code', 'name', 'group', 'type', 'fact']) if (!it[k]) err(`${w}: veld "${k}" ontbreekt`);
  if (byId.has(it.id)) err(`${w}: dubbel id`);
  byId.set(it.id, it);
  if (codes.has(it.code)) err(`${w}: dubbele code ${it.code}`);
  codes.add(it.code);
  if (!TYPES.includes(it.type)) err(`${w}: onbekend type ${it.type}`);
  if (!groups.has(it.group)) err(`${w}: onbekende groep ${it.group}`);
  if (!Array.isArray(it.accept)) err(`${w}: accept moet een lijst zijn (mag leeg)`);
  if (it.type === 'country' && !it.iso) err(`${w}: land zonder iso`);
  if ((it.type === 'city' || it.type === 'point') && !(Number.isFinite(it.lon) && Number.isFinite(it.lat))) err(`${w}: stad/punt zonder lon/lat`);
  if (it.fact && !/[.!?)]$/.test(it.fact.trim())) warns.push(`${w}: fact eindigt niet op een leesteken`);
}
for (const it of c.items || []) {
  if (it.inCountry) {
    const t = byId.get(it.inCountry);
    if (!t) err(`item ${it.id}: inCountry "${it.inCountry}" bestaat niet`);
    else if (t.type !== 'country') err(`item ${it.id}: inCountry verwijst niet naar een land`);
  }
}
const names = new Set((c.items || []).map((i) => i.name));
const mapIds = new Set([...(map?.land || []).map((l) => l.item).filter(Boolean), ...Object.keys(map?.pos || {})]);
if (map) {
  for (const it of c.items || []) {
    if (!map.pos?.[it.id]) err(`item ${it.id}: geen positie in map.json`);
    if (it.type === 'country' && !(map.land || []).some((l) => l.item === it.id)) err(`land ${it.id}: geen vorm in map.json`);
    if (it.type === 'water' && !map.regions?.[it.id]) warns.push(`water ${it.id}: geen regio in map.json (alleen label klikbaar)`);
  }
}

const bad = (m) => err(m);
(c.statements || []).forEach((s, i) => {
  if (!s.text) bad(`statement ${i}: text ontbreekt`);
  if (typeof s.answer !== 'boolean') bad(`statement ${i}: answer moet true/false zijn`);
  if (!s.explain) bad(`statement ${i}: explain ontbreekt`);
});
(c.compare || []).forEach((q, i) => {
  if (!q.question) bad(`compare ${i}: question ontbreekt`);
  if (!Array.isArray(q.options) || q.options.length < 2) bad(`compare ${i}: minstens 2 options`);
  else {
    if (!q.options.includes(q.answer)) bad(`compare ${i}: answer "${q.answer}" staat niet in options`);
    if (new Set(q.options).size !== q.options.length) bad(`compare ${i}: dubbele options`);
    for (const o of q.options) if (!names.has(o)) warns.push(`compare ${i}: optie "${o}" is geen itemnaam (geen markering op de kaart)`);
  }
  if (!q.explain) bad(`compare ${i}: explain ontbreekt`);
});
(c.locate || []).forEach((l, i) => {
  if (!byId.has(l.subject)) bad(`locate ${i}: subject "${l.subject}" bestaat niet`);
  if (!l.text) { bad(`locate ${i}: text ontbreekt`); return; }
  const used = [...l.text.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1]));
  if (!used.length) bad(`locate ${i}: geen gaten {n} in text`);
  used.forEach((n) => { if (!l.blanks?.[n]) bad(`locate ${i}: gat {${n}} heeft geen blanks[${n}]`); });
  (l.blanks || []).forEach((b, n) => {
    if (!b.options?.includes(b.answer)) bad(`locate ${i}: blank ${n}: answer "${b.answer}" staat niet in options`);
    if (new Set(b.options).size !== b.options.length) bad(`locate ${i}: blank ${n}: dubbele options`);
  });
  if (!l.explain) bad(`locate ${i}: explain ontbreekt`);
});

warns.forEach((w) => console.log('waarschuwing:', w));
if (errors.length) {
  errors.forEach((e) => console.log('FOUT:', e));
  console.log(`\n${errors.length} fout(en) in ${id}`);
  process.exit(1);
}
console.log(`OK: ${id} — ${c.items.length} items, ${c.statements.length} stellingen, ${c.compare.length} kaart-lezen, ${c.locate.length} leg-uit.`);
