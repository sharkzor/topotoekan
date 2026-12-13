// Interactieve SVG-kaart: tekent map.json, zoomen/slepen, labels, markeringen en tik-herkenning.
import { s, h } from './util.js';

let uid = 0;
const KIND = { target: 't', right: 'r', wrong: 'w', hover: 'h', soft: 'h' };

export function createMap(container, mod, opts = {}) {
  const M = mod.map;
  const W = M.width;
  const H = M.height;
  const id = ++uid;
  const byId = mod.byId;
  const box = h('div', { class: 'map-box' + (opts.interactive === false ? '' : ' interactive'), style: { '--ar': String(W / H) } });
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label || `Kaart: ${mod.content.title}` });
  box.append(svg);

  // --- defs: clip per land en zeemasker
  const defs = s('defs');
  const landByItem = {};
  for (const l of M.land) if (l.item) landByItem[l.item] = l;
  for (const [itemId, reg] of Object.entries(M.regions || {})) {
    if (reg.clip && landByItem[reg.clip]) defs.append(s('clipPath', { id: `cp-${id}-${itemId}` }, s('path', { d: landByItem[reg.clip].d })));
  }
  const mask = s('mask', { id: `sea-${id}`, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H },
    s('rect', { width: W, height: H, fill: '#fff' }));
  for (const l of M.land) mask.append(s('path', { d: l.d, fill: '#000' }));
  mask.append(s('path', { d: M.lakes, fill: '#fff' }));
  if (M.inset) mask.append(s('path', { d: M.inset.d, fill: '#000' }));
  defs.append(mask);
  svg.append(defs, s('rect', { width: W, height: H, fill: M.sea }));

  // --- land
  const landEls = {};
  const gLand = s('g', { class: 'lands' });
  const drawLand = (l) => {
    const p = s('path', { class: 'land', d: l.d, fill: l.color, 'data-iso': l.id });
    if (l.item) {
      p.dataset.item = l.item;
      landEls[l.item] = p;
      if (opts.a11y) { p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', byId[l.item].name); }
    }
    return p;
  };
  for (const l of M.land.filter((x) => !x.inset)) gLand.append(drawLand(l));
  svg.append(gLand, s('path', { class: 'lakes', d: M.lakes }));
  if (M.inset) {
    svg.append(s('path', { class: 'inset-frame', d: M.inset.d }));
    const gIn = s('g');
    for (const l of M.land.filter((x) => x.inset)) gIn.append(drawLand(l));
    svg.append(gIn);
  }

  // --- gebieden: stippellijnen en onzichtbare tik-vlakken
  const outlineEls = {};
  const gHit = s('g', { 'pointer-events': 'none' });
  const hitEls = {};
  for (const o of M.outlines) {
    const p = s('path', { class: 'outline', d: o.d });
    outlineEls[o.item] = p;
    svg.append(p);
    hitEls[o.item] = s('path', { d: o.d, fill: '#000', 'fill-opacity': 0 });
    gHit.append(hitEls[o.item]);
  }
  for (const [itemId, reg] of Object.entries(M.regions || {})) {
    hitEls['r:' + itemId] = s('path', { d: reg.d, fill: '#000', 'fill-opacity': 0 });
    gHit.append(hitEls['r:' + itemId]);
  }
  svg.append(gHit);
  const gHl = s('g', { class: 'hl' });
  svg.append(gHl);

  // --- punten en labels
  const dotEls = {};
  const gPts = s('g');
  const gLbl = s('g');
  const lblEls = {};
  for (const it of mod.items) {
    const p = M.pos[it.id];
    if (!p) continue;
    if (it.type === 'city' || it.type === 'point') {
      const g = s('g', { class: 'pt', 'data-item': it.id, style: `transform: translate(${p.x}px, ${p.y}px) scale(var(--inv, 1))` },
        s('circle', { class: 'hit', r: 26, fill: '#000', 'fill-opacity': 0 }),
        s('circle', { class: 'ring', r: 10 }),
        s('circle', { class: 'dot', r: 6.5 }));
      if (opts.a11y) { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', it.name); }
      dotEls[it.id] = g;
      gPts.append(g);
    }
    const t = s('text', { class: `lbl t-${it.type}`, 'data-item': it.id, 'text-anchor': p.a || 'middle', 'dominant-baseline': 'central', style: `transform: translate(${p.lx}px, ${p.ly}px) scale(var(--inv, 1))` });
    lblEls[it.id] = t;
    gLbl.append(t);
  }
  svg.append(gPts, gLbl);
  container.append(box);

  // --- toestand
  const state = { mode: 'codes', ids: null, focus: null, dots: null, labelVisible: new Set() };
  const undo = [];

  function setLabels({ mode = 'codes', ids = null, focus = null, big = null } = {}) {
    state.mode = mode;
    state.ids = ids;
    state.focus = focus;
    state.labelVisible.clear();
    for (const it of mod.items) {
      const el = lblEls[it.id];
      if (!el) continue;
      const on = mode !== 'none' && (!ids || ids.has(it.id));
      el.style.display = on ? '' : 'none';
      if (!on) continue;
      state.labelVisible.add(it.id);
      el.textContent = mode === 'names' ? it.name : it.code;
      el.classList.toggle('names', mode === 'names');
      el.classList.toggle('faint', !!focus && !focus.has(it.id));
      el.classList.toggle('big', !!big && big.has(it.id));
    }
  }
  function setDots(ids) {
    state.dots = ids;
    for (const [k, el] of Object.entries(dotEls)) el.style.display = !ids || ids.has(k) ? '' : 'none';
  }
  function setDim(ids) {
    for (const [k, el] of Object.entries(dotEls)) el.classList.toggle('dim', !!ids && ids.has(k));
    for (const [k, el] of Object.entries(lblEls)) el.classList.toggle('dim', !!ids && ids.has(k));
    for (const [k, el] of Object.entries(landEls)) el.classList.toggle('dim', !!ids && ids.has(k));
  }

  function addHl(itemId, kind) {
    const reg = M.regions?.[itemId];
    const outline = M.outlines.find((o) => o.item === itemId);
    const d = reg ? reg.d : outline ? outline.d : null;
    if (!d) return;
    const p = s('path', { d, class: KIND[kind] });
    if (reg?.clip === 'sea') p.setAttribute('mask', `url(#sea-${id})`);
    else if (reg?.clip && landByItem[reg.clip]) p.setAttribute('clip-path', `url(#cp-${id}-${itemId})`);
    gHl.append(p);
    undo.push(() => p.remove());
  }
  function cls(el, c) {
    if (!el) return;
    el.classList.add(c);
    undo.push(() => el.classList.remove(c));
  }
  function mark(itemId, kind = 'target') {
    const it = byId[itemId];
    if (!it) return;
    const mk = 'mk-' + kind;
    cls(landEls[itemId], kind === 'soft' ? 'mk-soft' : mk);
    cls(dotEls[itemId], mk);
    cls(lblEls[itemId], mk);
    if (kind === 'target' && (it.type === 'water' || it.type === 'area')) cls(lblEls[itemId], 'pulse');
    if (it.type === 'water' || it.type === 'area') {
      addHl(itemId, kind);
      cls(outlineEls[itemId], mk);
    }
    if (it.members) for (const m of it.members) cls(landEls[m], 'mk-soft');
    if (it.inCountries) for (const m of it.inCountries) cls(landEls[m], 'mk-soft');
  }
  function clearMarks() {
    while (undo.length) undo.pop()();
  }

  // --- tik-herkenning
  const pointInFill = (el, x, y) => !!el && el.isPointInFill(new DOMPoint(x, y));
  function resolve(x, y, cx, cy) {
    const cands = [];
    const k = Math.sqrt(view.z);
    let best = null;
    for (const [itemId, el] of Object.entries(dotEls)) {
      if (el.style.display === 'none') continue;
      const p = M.pos[itemId];
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < 26 / k && (!best || d < best.d)) best = { d, itemId };
    }
    if (best) cands.push(best.itemId);
    for (const it of mod.items) {
      if ((it.type === 'water' || it.type === 'area') && state.labelVisible.has(it.id)) {
        const p = M.pos[it.id];
        if (Math.hypot(p.lx - x, p.ly - y) < 30 / k) cands.push(it.id);
      }
    }
    let landHit = false;
    const stack = cx != null ? document.elementsFromPoint(cx, cy) : [];
    const land = stack.find((e) => e.classList?.contains('land') && svg.contains(e));
    if (land) {
      landHit = true;
      if (land.dataset.item) cands.push(land.dataset.item);
    }
    for (const it of mod.items) {
      if (it.type !== 'area' || cands.includes(it.id)) continue;
      if (it.members) { if (it.members.some((m) => cands.includes(m))) cands.push(it.id); continue; }
      const reg = M.regions?.[it.id];
      if (reg) {
        if (pointInFill(hitEls['r:' + it.id], x, y) && (!reg.clip || cands.includes(reg.clip))) cands.push(it.id);
      } else if (hitEls[it.id] && pointInFill(hitEls[it.id], x, y)) cands.push(it.id);
    }
    if (!landHit) {
      for (const it of mod.items) {
        if (it.type === 'water' && !cands.includes(it.id) && pointInFill(hitEls['r:' + it.id], x, y)) cands.push(it.id);
      }
    }
    return cands;
  }

  // --- zoomen en slepen
  const view = { z: 1, cx: W / 2, cy: H / 2 };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function applyView() {
    const w = W / view.z;
    const hh = H / view.z;
    view.cx = clamp(view.cx, w / 2, W - w / 2);
    view.cy = clamp(view.cy, hh / 2, H - hh / 2);
    svg.setAttribute('viewBox', `${view.cx - w / 2} ${view.cy - hh / 2} ${w} ${hh}`);
    svg.style.setProperty('--inv', String(1 / Math.sqrt(view.z)));
    box.classList.toggle('zoomed', view.z > 1.02);
  }
  const toMap = (clientX, clientY) => {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, p.y];
  };
  function zoomAt(factor, mx, my) {
    const nz = clamp(view.z * factor, 1, 8);
    const r = view.z / nz;
    view.cx = mx - (mx - view.cx) * r;
    view.cy = my - (my - view.cy) * r;
    view.z = nz;
    applyView();
  }
  function zoomTo(x, y, z) {
    view.z = clamp(z, 1, 8);
    view.cx = x;
    view.cy = y;
    applyView();
  }
  const reset = () => { view.z = 1; view.cx = W / 2; view.cy = H / 2; applyView(); };
  applyView();

  const ptrs = new Map();
  let gesture = null;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture = gesture || { sx: e.clientX, sy: e.clientY, moved: false, t: Date.now(), pinch: null };
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      gesture.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      gesture.moved = true;
    }
  });
  svg.addEventListener('pointermove', (e) => {
    const prev = ptrs.get(e.pointerId);
    if (!prev || !gesture) return;
    const cur = { x: e.clientX, y: e.clientY };
    if (ptrs.size === 2) {
      ptrs.set(e.pointerId, cur);
      const [a, b] = [...ptrs.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const [mx, my] = toMap((a.x + b.x) / 2, (a.y + b.y) / 2);
      if (gesture.pinch) zoomAt(dist / gesture.pinch, mx, my);
      gesture.pinch = dist;
      return;
    }
    if (!gesture.moved && Math.hypot(cur.x - gesture.sx, cur.y - gesture.sy) > 8) {
      gesture.moved = view.z > 1.02 || Math.hypot(cur.x - gesture.sx, cur.y - gesture.sy) > 14;
    }
    if (gesture.moved && view.z > 1.02) {
      const [px, py] = toMap(prev.x, prev.y);
      const [nx, ny] = toMap(cur.x, cur.y);
      view.cx += px - nx;
      view.cy += py - ny;
      applyView();
      try { svg.setPointerCapture(e.pointerId); } catch { /* niet erg */ }
    }
    ptrs.set(e.pointerId, cur);
  });
  const end = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (!gesture) return;
    const wasTap = !gesture.moved && ptrs.size === 0 && e.type === 'pointerup';
    if (ptrs.size === 0) gesture = null;
    if (wasTap && opts.onTap) {
      const [x, y] = toMap(e.clientX, e.clientY);
      opts.onTap({ x, y, cands: resolve(x, y, e.clientX, e.clientY), ev: e });
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [mx, my] = toMap(e.clientX, e.clientY);
    zoomAt(Math.exp(-e.deltaY * 0.0018), mx, my);
  }, { passive: false });
  svg.addEventListener('keydown', (e) => {
    const t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.dataset?.item && opts.onTap) {
      e.preventDefault();
      opts.onTap({ x: 0, y: 0, cands: [t.dataset.item], ev: e });
    }
  });

  const btn = (txt, label, fn) => h('button', { type: 'button', 'aria-label': label, title: label, onclick: fn }, txt);
  box.append(
    h('div', { class: 'map-tools no-print' },
      btn('+', 'Inzoomen', () => zoomAt(1.6, view.cx, view.cy)),
      btn('−', 'Uitzoomen', () => zoomAt(1 / 1.6, view.cx, view.cy)),
      btn('⌂', 'Hele kaart', reset)));
  if (opts.compass !== false) box.append(h('img', { class: 'map-compass', src: 'img/kompas.svg', alt: 'Kompas: noord boven', width: 74, height: 74 }));

  setLabels({ mode: 'none' });
  return { el: box, svg, setLabels, setDots, setDim, mark, clearMarks, resolve, reset, zoomTo, view, landEls, dotEls, lblEls,
    destroy() { box.remove(); } };
}
