// Dev-hulp: rendert map.json naar een PNG in tools/.cache/ (voor visuele controle van een kaart).
import fs from 'node:fs';
import { chromium } from 'playwright';

const id = process.argv[2] || 'noord-europa-2027';
const m = JSON.parse(fs.readFileSync(`../site/modules/${id}/map.json`, 'utf8'));
const c = JSON.parse(fs.readFileSync(`../site/modules/${id}/content.json`, 'utf8'));
let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.width} ${m.height}" width="${m.width}" height="${m.height}"><rect width="100%" height="100%" fill="${m.sea}"/>`;
for (const l of m.land.filter((x) => !x.inset)) s += `<path d="${l.d}" fill="${l.color}" stroke="#fff" stroke-width="1"/>`;
s += `<path d="${m.lakes}" fill="${m.sea}"/>`;
if (m.inset) s += `<path d="${m.inset.d}" fill="#b9cdd9" stroke="#fff" stroke-width="3"/>`;
for (const l of m.land.filter((x) => x.inset)) s += `<path d="${l.d}" fill="${l.color}" stroke="#fff"/>`;
for (const o of m.outlines) s += `<path d="${o.d}" fill="none" stroke="#333" stroke-dasharray="3 4"/>`;
for (const r of Object.values(m.regions)) s += `<path d="${r.d}" fill="rgba(255,0,0,.08)" stroke="red" stroke-width=".7"/>`;
for (const it of c.items) {
  const p = m.pos[it.id];
  if (!p) continue;
  if (['city', 'point'].includes(it.type)) s += `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#000"/>`;
  s += `<text x="${p.lx}" y="${p.ly}" font-size="18" font-weight="700" text-anchor="${p.a || 'middle'}">${it.code}</text>`;
}
s += '</svg>';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: m.width, height: m.height } });
await pg.setContent(`<body style="margin:0">${s}</body>`);
await pg.screenshot({ path: '.cache/preview.png' });
await b.close();
