import { h, starsEl, fmtGrade, fmtDate } from '../util.js';
import * as store from '../store.js';

export async function voortgang({ root, reg, load }) {
  root.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Jouw resultaten'), h('h1', {}, 'Voortgang'))));
  for (const entry of reg) {
    const mod = await load(entry.id);
    const plus = store.plusOn(entry.id);
    const m = store.mod(entry.id);
    const items = mod.activeItems(plus);
    const total = items.reduce((a, i) => a + store.stars(entry.id, i.id), 0);
    const hard = items.map((i) => ({ i, s: store.itemStats(entry.id, i.id) })).filter((x) => x.s.w > 0 && x.s.w >= x.s.c / 2)
      .sort((a, b) => b.s.w - a.s.w).slice(0, 8);
    const tests = m.tests;
    const best = tests.length ? Math.max(...tests.map((t) => t.grade)) : null;

    const groupBlocks = mod.groups.filter((g) => plus || !g.plus).map((g) => h('div', { class: 'group-block' }, h('h3', {}, g.title),
      h('table', { class: 'prog-table' }, h('tbody', {}, items.filter((i) => i.group === g.id).map((i) =>
        h('tr', {}, h('td', {}, h('span', { class: `code${mod.isPlus(i) ? ' plus' : ''}` }, i.code)), h('td', {}, i.name), h('td', {}, starsEl(store.stars(entry.id, i.id)))))))));

    root.append(h('section', { class: 'stack' },
      h('h2', {}, entry.title),
      h('div', { class: 'grid2' },
        h('div', { class: 'card' }, h('h3', {}, 'Totaal'), h('p', {}, h('b', {}, `${total} van ${items.length * 3}`), ' sterren'),
          h('div', { class: 'bar' }, h('i', { style: { width: `${items.length ? (total / (items.length * 3)) * 100 : 0}%` } })),
          h('p', { class: 'muted' }, `${m.rounds} rondes geoefend · Race-record: ${store.raceBest(entry.id)}`)),
        h('div', { class: 'card' }, h('h3', {}, 'Proeftoetsen'),
          tests.length ? h('div', {}, h('p', {}, `Beste cijfer: `, h('b', {}, fmtGrade(best)), ` · Laatste: `, h('b', {}, fmtGrade(tests[tests.length - 1].grade))),
            h('table', { class: 'prog-table' }, h('tbody', {}, tests.slice(-6).reverse().map((t) => h('tr', {}, h('td', {}, fmtDate(t.t)), h('td', {}, h('b', {}, fmtGrade(t.grade))))))))
            : h('div', { class: 'row' }, h('img', { src: 'img/toekan-slaap.svg', alt: '', width: 70, height: 70 }), h('p', { class: 'muted' }, 'Je hebt nog geen proeftoets gemaakt.')),
          h('a', { class: 'btn btn-small', href: `#/module/${entry.id}/proeftoets` }, 'Maak een proeftoets'))),
      h('div', { class: 'card' }, h('h3', {}, 'Moeilijke namen'),
        hard.length ? h('div', {}, h('p', { class: 'muted' }, 'Hier maak je nog de meeste fouten. Oefen ze nog even!'),
          h('div', { class: 'row' }, hard.map(({ i }) => h('span', { class: 'chip' }, h('span', { class: 'code' }, i.code), ' ', i.name))),
          h('a', { class: 'btn', href: `#/module/${entry.id}/naam?items=${hard.map((x) => x.i.id).join(',')}` }, 'Oefen deze namen'))
          : h('p', { class: 'muted' }, 'Nog geen moeilijke namen. Goed bezig!')),
      h('details', { class: 'card' }, h('summary', {}, h('b', {}, 'Alle onderdelen met sterren')), groupBlocks)));
  }
  const dlg = h('dialog', {}, h('h2', {}, 'Alles wissen?'), h('p', {}, 'Al je sterren, cijfers en veren verdwijnen. Dit kan niet ongedaan worden gemaakt.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn btn-danger', type: 'button', onclick: () => { store.resetAll(); dlg.close(); location.reload(); } }, 'Ja, wis alles'),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => dlg.close() }, 'Nee, laat maar')));
  root.append(h('div', { class: 'row', style: { marginTop: '2rem' } }, h('button', { class: 'btn btn-danger btn-small', type: 'button', onclick: () => dlg.showModal() }, 'Alles wissen')), dlg);
}
