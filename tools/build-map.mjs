#!/usr/bin/env node
// Bouwt site/modules/<id>/map.json: voorgeprojecteerde SVG-paden uit Natural Earth (publiek domein).
// Gebruik: node build-map.mjs <module-id> [--refresh]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoPath, geoConicConformal, geoMercator, geoBounds } from 'd3-geo';
import { line, curveCatmullRomClosed } from 'd3-shape';
import { topology } from 'topojson-server';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { feature } from 'topojson-client';

const here = path.dirname(fileURLToPath(import.meta.url));
const cacheDir = path.join(here, '.cache');
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const args = process.argv.slice(2);
const moduleId = args.find((a) => !a.startsWith('--'));
if (!moduleId) {
  console.error('Gebruik: node build-map.mjs <module-id> [--refresh]');
  process.exit(1);
}

async function loadNE(name) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, name.replace('ne_10m_admin_0_', '').replace('ne_10m_', '') + '.geojson');
  if (!fs.existsSync(file) || args.includes('--refresh')) {
    console.log('Downloaden', name);
    const res = await fetch(`${NE}${name}.geojson`);
    if (!res.ok) throw new Error(`Download mislukt: ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const cfg = JSON.parse(fs.readFileSync(path.join(here, 'maps', `${moduleId}.json`), 'utf8'));
const modDir = path.join(here, '..', 'site', 'modules', moduleId);
const content = JSON.parse(fs.readFileSync(path.join(modDir, 'content.json'), 'utf8'));
const items = content.items;
const byId = Object.fromEntries(items.map((i) => [i.id, i]));
const W = cfg.width;
const H = cfg.height;
const r1 = (n) => Math.round(n * 10) / 10;

const proj = geoConicConformal()
  .parallels(cfg.projection.parallels)
  .rotate(cfg.projection.rotate)
  .center(cfg.projection.center)
  .scale(cfg.projection.scale)
  .translate(cfg.projection.translate)
  .clipExtent([[0, 0], [W, H]]);
const pathGen = geoPath(proj).digits(1);
const areaOf = (geom) => geoPath(proj).area({ type: 'Feature', geometry: geom });

const countriesRaw = await loadNE('ne_10m_admin_0_countries');
const lakesRaw = await loadNE('ne_10m_lakes');

// Welke landen komen in beeld?
const inset = cfg.inset;
const insetIso = inset ? inset.country : null;
const wanted = [];
for (const f of countriesRaw.features) {
  const iso = f.properties.ADM0_A3;
  if (iso === insetIso) continue;
  const g = f.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const kept = polys.filter((p) => {
    const geom = { type: 'Polygon', coordinates: p };
    const a = areaOf(geom);
    return a > (cfg.minIslandArea ?? 2);
  });
  if (!kept.length) continue;
  wanted.push({ type: 'Feature', id: iso, properties: { iso }, geometry: { type: 'MultiPolygon', coordinates: kept } });
}

const lakeFeatures = [];
for (const f of lakesRaw.features) {
  const g = f.geometry;
  if (!g) continue;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const kept = polys.filter((p) => areaOf({ type: 'Polygon', coordinates: p }) > (cfg.minLakeArea ?? 6));
  if (kept.length) lakeFeatures.push({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: kept } });
}

function simplified(features, minArea) {
  const topo = topology({ f: { type: 'FeatureCollection', features } }, 1e6);
  const pre = presimplify(topo, sphericalTriangleArea);
  const simp = simplify(pre, minArea);
  return feature(simp, simp.objects.f).features;
}
// 1 pixel^2 in steradialen: 1 / scale^2
const minW = (cfg.simplify ?? 0.35) / (cfg.projection.scale ** 2);
const landS = simplified(wanted, minW);
const lakesS = simplified(lakeFeatures, minW);

const testIso = new Map();
for (const it of items) if (it.type === 'country') testIso.set(it.iso, it);

const land = [];
for (const f of landS) {
  const d = pathGen(f);
  if (!d) continue;
  const iso = f.id ?? f.properties?.iso;
  const it = testIso.get(iso);
  land.push({ id: iso, item: it ? it.id : null, color: cfg.colors?.[iso] ?? cfg.neutral, d });
}

// Eilandjes van Rusland rond Kaliningrad etc. blijven in dezelfde kleur door één id.
const lakesD = lakesS.map((f) => pathGen(f)).filter(Boolean).join('');

// Inzet (bijv. IJsland)
let insetOut = null;
const insetProj = inset ? geoMercator() : null;
if (inset) {
  const feat = countriesRaw.features.find((f) => f.properties.ADM0_A3 === inset.country);
  const pad = inset.padding ?? 18;
  const box = [[inset.x + pad, inset.y + pad], [inset.x + inset.w - pad, inset.y + inset.h - pad]];
  insetProj.fitExtent(box, feat);
  const ip = geoPath(insetProj).digits(1);
  const iceTopo = simplified([{ type: 'Feature', id: inset.country, properties: {}, geometry: feat.geometry }], 0.3 / (insetProj.scale() ** 2));
  const d = ip(iceTopo[0]);
  const it = testIso.get(inset.country);
  land.push({ id: inset.country, item: it ? it.id : null, color: cfg.colors?.[inset.country] ?? cfg.neutral, d, inset: true });
  const c = inset.cut ?? 50;
  const { x, y, w, h } = inset;
  insetOut = { x, y, w, h, d: `M${x} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}Z` };
}

// Posities
const pos = {};
const isoOfItem = (it) => (it.inCountry && byId[it.inCountry]?.iso) || it.iso;
function project(it, lonlat) {
  const useInset = inset && isoOfItem(it) === insetIso;
  const p = (useInset ? insetProj : proj)(lonlat);
  return p ? [p[0], p[1]] : null;
}
const largestCentroid = (iso, hint) => {
  const f = landS.find((x) => (x.id ?? x.properties?.iso) === iso);
  if (!f) return null;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let best = null;
  let bestA = -1;
  for (const p of polys) {
    const g = { type: 'Polygon', coordinates: p };
    const a = areaOf(g);
    if (a > bestA) { bestA = a; best = g; }
  }
  return geoPath(proj).centroid(best);
};
for (const it of items) {
  let xy = null;
  const ov = cfg.anchors?.[it.id];
  if (ov) xy = project(it, ov);
  else if (it.type === 'country') {
    xy = it.iso === insetIso ? (() => { const f = countriesRaw.features.find((q) => q.properties.ADM0_A3 === insetIso); return geoPath(insetProj).centroid(f); })() : largestCentroid(it.iso);
  } else if (it.lon != null) xy = project(it, [it.lon, it.lat]);
  if (!xy || xy.some((v) => Number.isNaN(v))) { console.warn('Geen positie voor', it.id); continue; }
  const off = cfg.labelOffsets?.[it.id];
  const defOff = it.type === 'city' || it.type === 'point' ? [9, -7] : [0, 0];
  const [dx, dy] = off ?? defOff;
  const o = { x: r1(xy[0]), y: r1(xy[1]), lx: r1(xy[0] + dx), ly: r1(xy[1] + dy) };
  if (dx !== 0) o.a = dx < 0 ? 'end' : 'start';
  pos[it.id] = o;
}

// Dotted outlines en regio's
const lineGen = line().curve(curveCatmullRomClosed.alpha(0.5)).x((p) => p[0]).y((p) => p[1]);
const outlines = [];
for (const [itemId, def] of Object.entries(cfg.outlines ?? {})) {
  const pts = def.points.map((p) => proj(p)).filter(Boolean);
  const d = lineGen(pts.map((p) => [r1(p[0]), r1(p[1])]));
  outlines.push({ item: itemId, d });
}
const regions = {};
// Regio's worden in lon/lat verdicht en dan pas geprojecteerd (geen bolle-rand-problemen bij grote vlakken).
function densify(poly) {
  const res = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 0; k < n; k++) res.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return res;
}
const rawProj = geoConicConformal().parallels(cfg.projection.parallels).rotate(cfg.projection.rotate)
  .center(cfg.projection.center).scale(cfg.projection.scale).translate(cfg.projection.translate);
for (const [itemId, def] of Object.entries(cfg.regions ?? {})) {
  const pts = densify(def.polygon).map((p) => rawProj(p)).filter(Boolean);
  const d = 'M' + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join('L') + 'Z';
  regions[itemId] = { d, clip: def.clip ?? null };
}

const out = {
  version: 1,
  width: W,
  height: H,
  sea: cfg.sea ?? '#cfe8f3',
  land,
  lakes: lakesD,
  inset: insetOut,
  outlines,
  regions,
  pos,
};
const json = JSON.stringify(out);
fs.writeFileSync(path.join(modDir, 'map.json'), json);
console.log(`map.json geschreven: ${(json.length / 1024).toFixed(0)} KB, ${land.length} landen, ${Object.keys(pos).length} posities`);
const missing = items.filter((i) => !pos[i.id]).map((i) => i.id);
if (missing.length) console.warn('Zonder positie:', missing.join(', '));
