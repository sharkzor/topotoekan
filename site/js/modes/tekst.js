// Ja/nee-stellingen, Kaart lezen (meerkeuze) en Leg uit (invuloefening).
import { h, shuffle, sample } from '../util.js';
import { runRound, activeIds } from '../round.js';
import { clozeWidget } from '../widgets.js';
import { nameToggle } from './common.js';

export function janee(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Ja of nee? De Bosatlas in je bol',
    map: false,
    build: (n) => sample(mod.statements(ctx.plus), n).map((st) => ({ st })),
    render({ st }, api) {
      const go = (val, btn) => {
        const ok = val === st.answer;
        yes.disabled = no.disabled = true;
        btn.classList.add(ok ? 'right' : 'wrong');
        (st.answer ? yes : no).classList.add('right');
        api.answer({ score: ok ? 1 : 0, items: [], label: st.text, title: ok ? undefined : `Het antwoord is ${st.answer ? 'ja' : 'nee'}`, text: st.explain });
      };
      const yes = h('button', { type: 'button', class: 'opt', onclick: () => go(true, yes) }, 'Ja');
      const no = h('button', { type: 'button', class: 'opt', onclick: () => go(false, no) }, 'Nee');
      api.panel.append(h('div', { class: 'q' }, st.text), h('div', { class: 'yn' }, yes, no));
    },
  });
}

export function kaart(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Kaart lezen',
    build: (n) => sample(mod.compare(ctx.plus), n).map((c) => ({ c })),
    render({ c }, api) {
      const ids = activeIds(mod, ctx.plus);
      const toggle = nameToggle(api, null, true);
      const buttons = shuffle(c.options).map((o, idx) => h('button', { type: 'button', class: 'opt', onclick: () => pickOpt(o, buttons[idx]) }, h('span', { class: 'k' }, idx + 1), o));
      const pickOpt = (o, b) => {
        const ok = o === c.answer;
        buttons.forEach((x) => { x.disabled = true; if (x.textContent.endsWith(c.answer)) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        const hit = mod.items.find((i) => i.name === c.answer && ids.has(i.id));
        if (hit) api.map.mark(hit.id, 'right');
        api.answer({ score: ok ? 1 : 0, items: [], label: c.question, title: ok ? undefined : `Het goede antwoord is ${c.answer}`, text: c.explain });
      };
      api.panel.append(h('div', { class: 'q' }, c.question), h('div', { class: 'opts' }, buttons),
        h('div', { class: 'row' }, toggle), h('p', { class: 'muted' }, 'Kijk op de kaart om het antwoord te vinden.'));
    },
  });
}

export function leguit(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Waar ligt het? Leg uit',
    build: (n) => sample(mod.locate(ctx.plus), Math.min(n, 6)).map((l) => ({ l })),
    n: 6,
    unit: 'Opdracht',
    render({ l }, api) {
      const subject = mod.byId[l.subject];
      const w = clozeWidget(l);
      const toggle = nameToggle(api, () => new Set([l.subject]), true);
      if (subject) api.map.mark(subject.id, 'target');
      const check = h('button', { class: 'btn', type: 'button', onclick: () => {
        if (!w.complete()) { note.textContent = 'Vul eerst alle gaten in.'; return; }
        const res = w.check();
        check.disabled = true;
        const good = res.filter(Boolean).length;
        api.answer({ score: good / res.length, items: subject ? [subject.id] : [], label: subject?.name, title: good === res.length ? undefined : `${good} van ${res.length} goed`, text: l.explain });
      } }, 'Controleer');
      const note = h('p', { class: 'muted', role: 'status' }, 'Kies bij elk gat het goede woord. Kijk goed op de kaart!');
      api.panel.append(h('div', { class: 'q' }, 'Leg uit: waar ligt ', h('b', {}, subject?.name || ''), '?'), w.el, note, h('div', { class: 'row' }, check, toggle));
    },
  });
}
