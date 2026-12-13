// Overzicht van een module: kaart, antwoordenblad en oefenvormen.
import { h, starsEl } from '../util.js';
import * as store from '../store.js';
import { createMap } from '../map.js';

const MODES = [
  ['ontdekken', '🔍', 'Ontdekken', 'Tik op de kaart en leer wat alles is.', ''],
  ['leren', '🃏', 'Flitskaarten', 'Kijk, denk na en kijk of je het wist.', ''],
  ['naam', '✏️', 'Wat is de naam?', 'Typ de naam bij de code, net als op de toets.', 'star'],
  ['kies', '🔘', 'Kies de naam', 'Kies de goede naam uit een rijtje.', ''],
  ['waar', '📍', 'Waar ligt…?', 'Tik de plek aan op de kaart.', ''],
  ['lijnen', '🔗', 'Trek lijnen', 'Verbind plaatsen met het goede land.', 'star'],
  ['janee', '👍', 'Ja of nee?', 'De Bosatlas in je bol.', 'star'],
  ['kaart', '🧭', 'Kaart lezen', 'Welke ligt het noordelijkst? Kijk op de kaart.', 'star'],
  ['leguit', '💬', 'Waar ligt het? Leg uit', 'Maak de zinnen af.', 'star'],
  ['race', '⏱️', 'Toekan-race', '60 seconden, zo snel mogelijk!', 'fun'],
  ['proeftoets', '📝', 'Proeftoets', 'Een hele toets, met cijfer.', 'star'],
];

export function moduleView(ctx) {
  const { mod, root, query } = ctx;
  let plus = ctx.plus;
  const content = mod.content;
  const state = { names: false, hide: false, selected: null };
  const rows = new Map();

  const mapHolder = h('div', { class: 'card map-card' });
  const answersBox = h('div', { class: 'card answers' });
  const modesBox = h('div', {});
  const progressBox = h('div', {});
  const map = createMap(mapHolder, mod, {
    a11y: true,
    onTap: ({ cands }) => {
      const ids = new Set(mod.activeItems(true).map((i) => i.id));
      const id = cands.find((c) => ids.has(c));
      if (id) select(id, true);
    },
  });

  function select(id, scroll) {
    state.selected = id;
    map.clearMarks();
    rows.forEach((r, k) => r.classList.toggle('sel', k === id));
    map.mark(id, 'hover');
    const row = rows.get(id);
    if (row && scroll) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (row && state.hide) row.classList.add('revealed');
  }

  function paintMap() {
    const ids = new Set(mod.activeItems(plus).map((i) => i.id));
    map.setLabels({ mode: state.names ? 'names' : 'codes', ids });
    map.setDots(ids);
  }

  function paintAnswers() {
    rows.clear();
    answersBox.replaceChildren(h('h2', {}, 'Antwoordenblad'));
    answersBox.classList.toggle('hidemode', state.hide);
    for (const g of mod.groups) {
      const items = mod.items.filter((i) => i.group === g.id);
      if (!items.length) continue;
      const tbody = h('tbody', {});
      for (const it of items) {
        const off = mod.isPlus(it) && !plus;
        const tr = h('tr', { class: off ? 'plus-off' : '', tabindex: 0, 'data-item': it.id,
          onclick: () => { select(it.id); if (state.hide) tr.classList.toggle('revealed'); },
          onmouseenter: () => map.mark(it.id, 'hover'),
          onmouseleave: () => { map.clearMarks(); if (state.selected) map.mark(state.selected, 'hover'); },
          onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tr.click(); } } },
          h('td', {}, h('span', { class: `code${mod.isPlus(it) ? ' plus' : ''}` }, it.code)),
          h('td', { class: 'nm' }, h('span', {}, it.name)),
          h('td', { class: 'ft' }, h('span', {}, it.fact)));
        rows.set(it.id, tr);
        tbody.append(tr);
      }
      answersBox.append(h('div', { class: 'group-block' },
        h('h3', {}, g.title, g.plus ? h('span', { class: 'tag-plus' }, 'Plus') : null),
        h('table', { class: 'ans' }, tbody)));
    }
    if (state.selected) rows.get(state.selected)?.classList.add('sel');
    answersBox.append(h('p', { class: 'muted' }, h('b', {}, 'Bron: '), content.source), h('p', { class: 'muted' }, content.verifiedNote));
  }

  function toggle(label, checked, onchange) {
    const input = h('input', { type: 'checkbox', checked: checked || null, onchange: () => onchange(input.checked) });
    return h('label', { class: 'switch' }, input, h('span', { class: 'track' }), label);
  }

  function paintProgress() {
    const act = mod.activeItems(plus);
    progressBox.replaceChildren(h('div', { class: 'group-progress' }, mod.groups.filter((g) => plus || !g.plus).map((g) => {
      const its = act.filter((i) => i.group === g.id);
      const got = its.reduce((a, i) => a + store.stars(mod.id, i.id), 0);
      const pct = its.length ? Math.round((got / (its.length * 3)) * 100) : 0;
      return h('div', { class: 'gp-item' }, h('b', {}, h('span', {}, g.title), h('span', {}, `${pct}%`)), h('div', { class: 'bar' }, h('i', { style: { width: `${pct}%` } })));
    })));
  }

  function paintModes() {
    modesBox.replaceChildren(h('div', { class: 'mode-grid' }, MODES.map(([id, ico, title, text, cls]) =>
      h('a', { class: `card mode-card ${cls}`, href: `#/module/${mod.id}/${id}` },
        cls === 'star' ? h('span', { class: 'badge' }, 'Zoals de toets') : null,
        h('span', { class: 'ico', 'aria-hidden': 'true' }, ico), h('h3', {}, title), h('p', {}, text)))));
  }

  const plusToggle = toggle('Plus TOPO meedoen', plus, (on) => {
    plus = on;
    store.setPlus(mod.id, on);
    paintMap(); paintAnswers(); paintProgress();
  });
  const namesToggle = toggle('Namen op de kaart tonen', false, (on) => { state.names = on; paintMap(); });
  const hideToggle = toggle('Verberg antwoorden (zelf testen)', false, (on) => { state.hide = on; paintAnswers(); });

  root.append(
    h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Start'), ' › ', mod.entry.title),
    h('div', { class: 'page-head' },
      h('div', {}, h('div', { class: 'eyebrow' }, mod.entry.subtitle), h('h1', {}, mod.entry.title)),
      h('div', { class: 'row' }, plusToggle)),
    h('div', { class: 'overview' },
      h('div', { class: 'map-col', style: { position: 'sticky', top: '78px' } }, mapHolder, h('div', { class: 'map-opts' }, namesToggle, hideToggle)),
      answersBox),
    h('h2', { class: 'modes-title' }, 'Kies hoe je wilt oefenen'),
    modesBox,
    h('h2', { class: 'modes-title' }, 'Hoe goed ken je het al?'),
    h('div', { class: 'card' }, progressBox));
  paintMap();
  paintAnswers();
  paintModes();
  paintProgress();
  if (query.item && mod.byId[query.item]) select(query.item);
}
