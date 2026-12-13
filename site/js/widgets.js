// Herbruikbare onderdelen: lijnen trekken en invuloefening (cloze).
import { h, s, shuffle } from './util.js';

// pairs: [{ left: 'Oslo', right: 'Noorwegen' }]. Rechts staan unieke labels.
export function matchWidget(pairs, { onChange } = {}) {
  const rights = shuffle([...new Set(pairs.map((p) => p.right))]);
  const lefts = shuffle(pairs.map((p, i) => ({ ...p, i })));
  const links = new Map(); // index van linkerrij -> label rechts
  let selected = null;
  let locked = false;
  let result = null;

  const lines = s('svg', { class: 'lines', 'aria-hidden': 'true' });
  const mk = (side, key, label) =>
    h('button', { type: 'button', class: 'mbtn', onclick: () => tap(side, key) }, h('span', {}, label), h('span', { class: 'pin' }));
  const lBtns = new Map(lefts.map((p) => [p.i, mk('l', p.i, p.left)]));
  const rBtns = new Map(rights.map((r) => [r, mk('r', r, r)]));
  const el = h('div', { class: 'match' },
    h('div', { class: 'col l' }, [...lBtns.values()]), h('div', { class: 'gap' }), h('div', { class: 'col r' }, [...rBtns.values()]), lines);

  function tap(side, key) {
    if (locked) return;
    if (!selected) {
      if (side === 'l') links.delete(key);
      else for (const [k, v] of links) if (v === key) links.delete(k);
      selected = { side, key };
    } else if (selected.side === side) {
      selected = selected.key === key ? null : { side, key };
    } else {
      const l = side === 'r' ? selected.key : key;
      const r = side === 'r' ? key : selected.key;
      for (const [k, v] of links) if (v === r) links.delete(k);
      links.set(l, r);
      selected = null;
    }
    draw();
    onChange?.();
  }

  function pinOf(btn) {
    const pin = btn.querySelector('.pin').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return [pin.left + pin.width / 2 - box.left, pin.top + pin.height / 2 - box.top];
  }
  function line(l, r, cls) {
    const a = pinOf(lBtns.get(l));
    const b = pinOf(rBtns.get(r));
    lines.append(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: cls || '' }));
  }
  function draw() {
    lines.replaceChildren();
    const used = new Set(links.values());
    for (const [i, b] of lBtns) {
      b.classList.toggle('sel', selected?.side === 'l' && selected.key === i);
      b.classList.toggle('linked', links.has(i));
    }
    for (const [r, b] of rBtns) {
      b.classList.toggle('sel', selected?.side === 'r' && selected.key === r);
      b.classList.toggle('linked', used.has(r));
    }
    if (!el.isConnected) return;
    if (result) {
      pairs.forEach((p, i) => {
        const got = links.get(i);
        if (got === p.right) line(i, got, 'ok');
        else {
          if (got) line(i, got, 'bad');
          line(i, p.right, 'fix');
        }
      });
    } else for (const [l, r] of links) line(l, r);
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => draw()).observe(el);
  setTimeout(draw, 60);

  return {
    el,
    complete: () => links.size === pairs.length,
    check() {
      locked = true;
      selected = null;
      result = pairs.map((p, i) => links.get(i) === p.right);
      for (const [i, b] of lBtns) b.classList.add(result[i] ? 'right' : 'wrong');
      for (const [r, b] of rBtns) {
        const linkedBy = [...links].filter(([, v]) => v === r);
        if (linkedBy.length) b.classList.add(linkedBy.every(([l]) => pairs[l].right === r) ? 'right' : 'wrong');
      }
      draw();
      return result;
    },
  };
}

// entry: element uit content.locate. Geeft { el, check(), complete() }
export function clozeWidget(entry) {
  const selects = [];
  const wrap = h('div', { class: 'cloze' });
  for (const part of entry.text.split(/(\{\d+\})/)) {
    const m = part.match(/^\{(\d+)\}$/);
    if (!m) { wrap.append(part); continue; }
    const b = entry.blanks[Number(m[1])];
    const sel = h('select', { 'aria-label': `Kies het antwoord bij gat ${Number(m[1]) + 1}` }, h('option', { value: '' }, '…'),
      ...shuffle(b.options).map((o) => h('option', { value: o }, o)));
    selects.push({ sel, blank: b });
    wrap.append(sel);
  }
  return {
    el: wrap,
    complete: () => selects.every(({ sel }) => sel.value),
    check() {
      return selects.map(({ sel, blank }) => {
        const ok = sel.value === blank.answer;
        sel.classList.add(ok ? 'right' : 'wrong');
        sel.disabled = true;
        if (!ok) sel.after(h('span', { class: 'fix' }, ` (${blank.answer})`));
        return ok;
      });
    },
  };
}
