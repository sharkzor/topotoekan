// "Trek lijnen": verbind plaats of gebied met het juiste land.
import { h, shuffle, sample } from '../util.js';
import { runRound, pickItems, itemPool } from '../round.js';
import * as store from '../store.js';
import { matchWidget } from '../widgets.js';

// Pool: onderdelen met precies één land (Lapland heeft er meer en valt dus af).
export function linePool(mod, plus, filterIds) {
  let pool = mod.activeItems(plus).filter((i) => i.inCountry && mod.byId[i.inCountry]);
  if (filterIds) pool = pool.filter((i) => filterIds.has(i.id));
  return pool;
}
// Kies k onderdelen met verschillende landen.
export function pickPairs(mod, pool, k) {
  const out = [];
  const used = new Set();
  for (const it of shuffle(pool)) {
    if (used.has(it.inCountry)) continue;
    used.add(it.inCountry);
    out.push({ id: it.id, left: it.name, right: mod.byId[it.inCountry].name });
    if (out.length >= k) break;
  }
  return out;
}

export function lijnen(ctx) {
  const { mod } = ctx;
  const only = ctx.query.items ? new Set(ctx.query.items.split(',')) : null;
  const pool = linePool(mod, ctx.plus, only);
  runRound(ctx, {
    title: 'Trek lijnen',
    unit: 'Opdracht',
    map: false,
    n: 3,
    build: (n) => {
      const qs = [];
      for (let i = 0; i < n; i++) {
        const k = Math.random() < 0.5 ? 3 : 4;
        const pairs = pickPairs(mod, pool, k);
        if (pairs.length >= 2) qs.push({ pairs });
      }
      return qs;
    },
    render({ pairs }, api) {
      const w = matchWidget(pairs, { onChange: () => (check.disabled = !w.complete()) });
      const check = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => {
        const res = w.check();
        check.disabled = true;
        const good = res.filter(Boolean).length;
        pairs.forEach((p, i) => store.record(mod.id, p.id, res[i] ? 1 : 0));
        const wrong = pairs.filter((_, i) => !res[i]);
        api.answer({
          score: good / pairs.length, items: [], label: wrong.map((p) => `${p.left} → ${p.right}`).join(', ') || undefined,
          title: good === pairs.length ? undefined : `${good} van ${pairs.length} goed`,
          text: good === pairs.length ? 'Alle lijnen kloppen!' : `De stippellijnen laten zien wat goed was: ${wrong.map((p) => `${p.left} hoort bij ${p.right}`).join('; ')}.`,
        });
      } }, 'Nakijken');
      api.panel.append(h('div', { class: 'q' }, 'In welk land vind je dit? Trek lijnen.'),
        h('p', { class: 'muted' }, 'Tik links op een plaats of gebied en dan rechts op het land.'), w.el, h('div', { class: 'row' }, check));
    },
  });
}
