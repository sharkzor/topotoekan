// "Waar ligt...?" (tik op de kaart) en de Toekan-race (60 seconden).
import { h, clear, pick } from '../util.js';
import { runRound, pickItems, itemPool, activeIds, emptyState } from '../round.js';
import { createMap } from '../map.js';
import * as store from '../store.js';
import { confetti, sfx } from '../fx.js';

function revealTap(map, item, tap) {
  map.mark(item.id, 'right');
  const first = tap.cands[0];
  if (first && first !== item.id) map.mark(first, 'wrong');
  return first;
}

export function waar(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Waar ligt…?',
    build: (n) => pickItems(mod, itemPool(ctx), n).map((item) => ({ item })),
    render({ item }, api) {
      api.panel.append(h('div', { class: 'q' }, 'Waar ligt ', h('b', {}, item.name), '?'),
        h('p', { class: 'muted' }, 'Tik op de juiste plek op de kaart. Je mag inzoomen.'));
      api.onTap = (tap) => {
        const ok = tap.cands.includes(item.id);
        const first = revealTap(api.map, item, tap);
        const other = first && first !== item.id ? mod.byId[first] : null;
        api.answer({
          score: ok ? 1 : 0, items: [item.id], label: item.name,
          title: ok ? undefined : 'Dat is niet de goede plek',
          text: ok ? item.fact : `${other ? `Je tikte op ${other.name}. ` : 'Je tikte ergens anders. '}${item.name} ligt op de groene plek. ${item.fact}`,
        });
      };
    },
  });
}

export function race(ctx) {
  const { mod, root, plus } = ctx;
  const pool = itemPool(ctx);
  if (pool.length < 3) { root.replaceChildren(emptyState(ctx, 'Er zijn te weinig onderdelen voor een race.')); return; }
  const best = store.raceBest(mod.id);
  const panel = h('div', { class: 'qcard card' });
  const mapHolder = h('div', { class: 'card map-card' });
  let tapHandler = null;
  const map = createMap(mapHolder, mod, { onTap: (t) => tapHandler?.(t), label: 'Kaart voor de race' });
  map.setDots(activeIds(mod, plus));
  root.replaceChildren(
    h('div', { class: 'round-head' }, h('h1', {}, 'Toekan-race'), h('a', { class: 'btn btn-quiet btn-small', href: `#/module/${mod.id}` }, 'Stoppen')),
    h('div', { class: 'round' }, h('div', { class: 'map-col' }, mapHolder), panel));

  function intro() {
    clear(panel);
    panel.append(h('img', { src: 'img/toekan-loep.svg', alt: '', style: { width: '140px', display: 'block', margin: '0 auto' } }),
      h('div', { class: 'q', style: { textAlign: 'center' } }, 'Hoeveel plekken vind jij in 60 seconden?'),
      h('p', { class: 'muted', style: { textAlign: 'center' } }, `Tik zo snel mogelijk op de goede plek. Jouw record: ${best}.`),
      h('div', { class: 'row', style: { justifyContent: 'center' } }, h('button', { class: 'btn', type: 'button', onclick: start }, 'Start de race!')));
  }

  function start() {
    clear(panel);
    map.clearMarks();
    let score = 0;
    let tries = 0;
    let current = null;
    let busy = false;
    const total = 60000;
    const t0 = performance.now();
    const bar = h('i');
    const nameEl = h('div', { class: 'race-name', 'aria-live': 'polite' });
    const scoreEl = h('div', { class: 'race-score' }, '0');
    const left = h('small', { class: 'muted' }, '60 seconden');
    panel.append(h('div', { class: 'bar race-bar' }, bar), left, h('p', { class: 'muted', style: { textAlign: 'center', margin: '1rem 0 0' } }, 'Waar ligt…'), nameEl, scoreEl);
    const nextItem = () => {
      let it;
      do { it = pick(pool); } while (it === current && pool.length > 1);
      current = it;
      nameEl.textContent = it.name;
      busy = false;
    };
    nextItem();
    const timer = setInterval(() => {
      const t = performance.now() - t0;
      bar.style.width = `${Math.max(0, 100 - (t / total) * 100)}%`;
      left.textContent = `${Math.max(0, Math.ceil((total - t) / 1000))} seconden`;
      if (t >= total) finish();
    }, 100);
    let over = false;
    function finish() {
      if (over) return;
      over = true;
      clearInterval(timer);
      tapHandler = null;
      map.clearMarks();
      const record = score > store.raceBest(mod.id);
      if (record && score > 0) store.setRaceBest(mod.id, score);
      store.addFeathers(score);
      if (record && score > 0) { confetti(); sfx('win'); }
      clear(panel);
      panel.append(h('div', { class: 'result' },
        h('img', { class: 'hero', src: `img/${record && score > 0 ? 'toekan-feest' : 'toekan-zwaai'}.svg`, alt: '' }),
        h('h1', {}, record && score > 0 ? 'Nieuw record!' : 'Tijd is om!'),
        h('p', { class: 'race-score' }, `${score} goed`),
        h('p', { class: 'muted' }, `${tries - score} keer misgeklikt. Record: ${Math.max(best, store.raceBest(mod.id))}. Je verdient ${score} 🪶.`),
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => { map.clearMarks(); start(); } }, 'Nog een keer'),
          h('a', { class: 'btn btn-quiet', href: `#/module/${mod.id}` }, 'Terug naar het overzicht'))));
    }
    tapHandler = (tap) => {
      if (busy || over) return;
      busy = true;
      tries += 1;
      const ok = tap.cands.includes(current.id);
      map.clearMarks();
      store.record(mod.id, current.id, ok ? 1 : 0);
      if (ok) {
        score += 1;
        scoreEl.textContent = String(score);
        map.mark(current.id, 'right');
        sfx('tick');
        setTimeout(() => { map.clearMarks(); if (!over) nextItem(); }, 220);
      } else {
        map.mark(current.id, 'right');
        if (tap.cands[0]) map.mark(tap.cands[0], 'wrong');
        sfx('no');
        setTimeout(() => { map.clearMarks(); if (!over) nextItem(); }, 900);
      }
    };
  }
  intro();
}
