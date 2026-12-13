// Flitskaarten: denk na, laat zien, en zeg of je het wist (Leitner-doosjes).
import { h } from '../util.js';
import { runRound, pickItems, itemPool } from '../round.js';
import { showTarget, typeText } from './common.js';

export function leren(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Flitskaarten',
    unit: 'Kaart',
    build: (n) => pickItems(mod, itemPool(ctx), n).map((item) => ({ item })),
    render({ item }, api) {
      showTarget(api, item);
      const reveal = h('div', { hidden: true },
        h('div', { class: 'q' }, h('span', { class: `code${item.plus ? ' plus' : ''}` }, item.code), ' = ', item.name),
        h('p', {}, item.fact),
        h('div', { class: 'row' },
          h('button', { class: 'btn btn-teal', type: 'button', onclick: () => api.answer({ score: 1, items: [item.id], auto: true }) }, 'Wist ik! ✓'),
          h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => api.answer({ score: 0, items: [item.id], auto: true, label: `${item.code} = ${item.name}` }) }, 'Nog niet')));
      const show = h('button', { class: 'btn', type: 'button', onclick: () => { show.hidden = true; ask.hidden = true; reveal.hidden = false; reveal.querySelector('button').focus(); } }, 'Laat zien');
      const ask = h('div', {}, h('div', { class: 'q' }, 'Weet je wat dit is?'), h('p', { class: 'muted' }, `${typeText(item.type)} Denk eerst na, dan tik je op “Laat zien”.`));
      api.panel.append(ask, show, reveal);
      show.focus();
    },
  });
}
