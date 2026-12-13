// Ontdekken: tik op de kaart en zie naam en weetje.
import { h, clear } from '../util.js';
import { createMap } from '../map.js';
import { activeIds } from '../round.js';

export function ontdekken(ctx) {
  const { mod, root, plus } = ctx;
  const groups = mod.groups.filter((g) => plus || !g.plus);
  const on = new Set(groups.map((g) => g.id));
  let labelMode = 'codes';
  const card = h('div', { class: 'feedback mid', role: 'status', style: { marginTop: 0 } });
  const mapHolder = h('div', { class: 'card map-card' });
  let map;

  const visible = () => new Set(mod.activeItems(plus).filter((i) => on.has(i.group)).map((i) => i.id));
  const refresh = () => {
    const ids = visible();
    map.setLabels({ mode: labelMode, ids });
    map.setDots(ids);
  };
  function intro() {
    clear(card).append(h('img', { src: 'img/toekan-loep.svg', alt: '' }), h('div', {}, h('div', { class: 'fb-title' }, 'Tik op de kaart'), h('p', {}, 'Tik op een land, stad, water of gebied. Dan vertel ik wat het is!')));
  }
  function show(item) {
    clear(card).append(h('img', { src: 'img/toekan-kaart.svg', alt: '' }),
      h('div', {}, h('div', { class: 'fb-title' }, h('span', { class: `code${item.plus ? ' plus' : ''}` }, item.code), ' ', item.name),
        h('p', { class: 'muted', style: { margin: 0 } }, mod.typeLabel(item.type) + (item.capital ? ' · hoofdstad' : '')), h('p', {}, item.fact)));
  }
  map = createMap(mapHolder, mod, {
    a11y: true,
    onTap: ({ cands }) => {
      const ids = visible();
      const id = cands.find((c) => ids.has(c));
      map.clearMarks();
      if (!id) {
        clear(card).append(h('img', { src: 'img/toekan-denk.svg', alt: '' }), h('div', {}, h('div', { class: 'fb-title' }, 'Dat hoort niet bij de toets'), h('p', {}, 'Maar goed gekeken! Probeer een ander plekje.')));
        return;
      }
      map.mark(id, 'hover');
      show(mod.byId[id]);
    },
  });
  const chips = groups.map((g) => {
    const c = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', onclick: () => {
      if (on.has(g.id)) on.delete(g.id); else on.add(g.id);
      c.setAttribute('aria-pressed', String(on.has(g.id)));
      refresh();
    } }, g.title);
    return c;
  });
  const modes = [['codes', 'Codes'], ['names', 'Namen'], ['none', 'Geen labels']].map(([m, t]) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(m === labelMode), onclick: () => {
      labelMode = m;
      modes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      refresh();
    } }, t);
    return b;
  });
  root.replaceChildren(
    h('div', { class: 'round-head' }, h('h1', {}, 'Ontdekken'), h('a', { class: 'btn btn-quiet btn-small', href: `#/module/${mod.id}` }, 'Terug')),
    h('div', { class: 'round' }, h('div', { class: 'map-col' }, mapHolder),
      h('div', { class: 'card qcard' }, card,
        h('h3', { style: { marginTop: '1.2rem' } }, 'Wat laat ik zien op de kaart?'), h('div', { class: 'row', style: { marginTop: 0 } }, modes),
        h('h3', { style: { marginTop: '1rem' } }, 'Welke groepen?'), h('div', { class: 'row', style: { marginTop: 0 } }, chips))));
  intro();
  refresh();
}
