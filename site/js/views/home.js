import { h } from '../util.js';
import * as store from '../store.js';
import { loadModule } from '../data.js';
import { cheers, pick } from '../fx.js';

export async function home({ root, reg }) {
  const cards = [];
  for (const entry of reg) {
    let pct = 0;
    try {
      const mod = await loadModule(entry.id);
      const items = mod.activeItems(store.plusOn(entry.id));
      const got = items.reduce((a, i) => a + store.stars(entry.id, i.id), 0);
      pct = Math.round((got / (items.length * 3)) * 100);
    } catch (e) { console.error(e); }
    cards.push(h('a', { class: 'card module-card', href: `#/module/${entry.id}` },
      h('span', { class: 'tag' }, entry.subtitle),
      h('h3', {}, entry.title),
      h('p', { class: 'muted' }, 'Kaart, flitskaarten, oefenen en een proeftoets.'),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Voortgang' }, h('i', { style: { width: `${pct}%` } })),
      h('small', { class: 'muted' }, `${pct}% geleerd`)));
  }
  const feathers = store.getFeathers();
  root.append(
    h('section', { class: 'welcome' },
      h('div', {},
        h('div', { class: 'eyebrow' }, 'Topografie oefenen'),
        h('h1', {}, 'Hoi! Ik ben ', h('span', {}, 'Timo'), ' de Toekan.'),
        h('p', { class: 'welcome-text' }, 'Ik help je met je topotoets. We kijken naar de kaart, oefenen de namen en maken samen een proeftoets. Zin om te beginnen?'),
        h('div', { class: 'welcome-actions' },
          h('a', { class: 'btn', href: `#/module/${reg[0]?.id || ''}` }, 'Start met oefenen'),
          h('a', { class: 'text-link', href: '#/uitleg' }, 'Hoe werkt het?')),
        h('p', { class: 'muted' }, feathers ? `Je hebt al ${feathers} Toekan-veren verdiend! 🪶` : 'Verdien Toekan-veren door goed te oefenen. 🪶')),
      h('div', { class: 'mascot-scene' },
        h('div', { class: 'scene-orbit' }),
        h('span', { class: 'scene-spark', style: { left: '8%', top: '30%' } }, '✦'),
        h('span', { class: 'scene-spark', style: { right: '6%', bottom: '25%' } }, '✦'),
        h('div', { class: 'bubble' }, pick(cheers)),
        h('img', { src: 'img/toekan-zwaai.svg', alt: 'Timo de Toekan zwaait naar je' }))),
    h('h2', {}, 'Kies een toets'),
    h('div', { class: 'module-grid' }, cards));
}
