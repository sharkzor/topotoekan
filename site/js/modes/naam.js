// "Wat is de naam?" (typen) en "Kies de naam" (meerkeuze).
import { h, shuffle, sample, checkName } from '../util.js';
import { runRound, pickItems, itemPool } from '../round.js';
import { showTarget, typeText, factNode } from './common.js';

export function naam(ctx) {
  const { mod } = ctx;
  runRound(ctx, {
    title: 'Wat is de naam?',
    build: (n) => pickItems(mod, itemPool(ctx), n).map((item) => ({ item })),
    render({ item }, api) {
      showTarget(api, item);
      let attempts = 0;
      let hinted = false;
      const input = h('input', { class: 'txt-input', type: 'text', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', 'aria-label': `Naam bij ${item.code}`, placeholder: 'Typ de naam…' });
      const msg = h('p', { class: 'muted', role: 'status' }, typeText(item.type));
      const submit = () => {
        if (!input.value.trim()) { input.focus(); return; }
        const res = checkName(input.value, item);
        if (res.status === 'close' && attempts === 0) {
          attempts = 1;
          msg.textContent = `Bijna goed! Let op de spelling: ${item.name}. Probeer het nog een keer.`;
          input.select();
          return;
        }
        input.disabled = true;
        check.disabled = true;
        hint.disabled = true;
        if (res.status === 'correct') {
          const tip = res.tip ? `Let op: ${item.name} schrijf je met een speciale letter.` : '';
          input.classList.add('right');
          const score = attempts ? 0.5 : hinted ? 0.5 : 1;
          api.answer({ score, items: [item.id], label: `${item.code} = ${item.name}`, title: attempts || hinted ? 'Goed! Dat was met een beetje hulp.' : undefined, text: [tip, item.fact].filter(Boolean).join(' ') });
        } else {
          input.classList.add('wrong');
          api.answer({ score: 0, items: [item.id], label: `${item.code} = ${item.name}`, title: `Het is ${item.name}`, text: `Jij typte: ${input.value.trim()}. ${item.fact}` });
        }
      };
      const check = h('button', { class: 'btn', type: 'button', onclick: submit }, 'Controleer');
      const hint = h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => {
        hinted = true;
        const letters = item.name.replace(/[\s\-.]/g, '').length;
        msg.textContent = `Hint: de naam begint met een ${item.name[0]} en heeft ${letters} letters.`;
        hint.disabled = true;
        input.focus();
      } }, 'Hint');
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      api.panel.append(
        h('div', { class: 'q' }, 'Wat is de naam bij ', h('span', { class: `code${item.plus ? ' plus' : ''}` }, item.code), '?'),
        input, msg, h('div', { class: 'row' }, check, hint));
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    },
  });
}

export function kies(ctx) {
  const { mod } = ctx;
  const all = mod.activeItems(ctx.plus);
  runRound(ctx, {
    title: 'Kies de naam',
    build: (n) => pickItems(mod, itemPool(ctx), n).map((item) => {
      const same = all.filter((i) => i.type === item.type && i.id !== item.id);
      const other = all.filter((i) => i.type !== item.type && i.id !== item.id);
      const d = sample(same, 3);
      if (d.length < 3) d.push(...sample(other, 3 - d.length));
      return { item, options: shuffle([item, ...d]).map((i) => ({ id: i.id, name: i.name })) };
    }),
    render({ item, options }, api) {
      showTarget(api, item);
      const buttons = options.map((o, idx) => h('button', { type: 'button', class: 'opt', onclick: () => choose(o, btn(o)) }, h('span', { class: 'k' }, idx + 1), o.name));
      const btn = (o) => buttons[options.indexOf(o)];
      function choose(o, b) {
        const ok = o.id === item.id;
        buttons.forEach((x) => (x.disabled = true));
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) btn(options.find((x) => x.id === item.id)).classList.add('right');
        api.answer({ score: ok ? 1 : 0, items: [item.id], label: `${item.code} = ${item.name}`, title: ok ? undefined : `Het is ${item.name}`, text: item.fact });
      }
      api.panel.append(h('div', { class: 'q' }, 'Welke naam hoort bij ', h('span', { class: `code${item.plus ? ' plus' : ''}` }, item.code), '?'),
        h('div', { class: 'opts' }, buttons));
    },
  });
}
