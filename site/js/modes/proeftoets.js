// Proeftoets in de stijl van het echte toetsblad, met nakijken en cijfer.
import { h, sample, shuffle, pick, checkName, grade, fmtGrade, fmtDate } from '../util.js';
import { createMap } from '../map.js';
import * as store from '../store.js';
import { matchWidget, clozeWidget } from '../widgets.js';
import { linePool, pickPairs } from './lijnen.js';
import { confetti, sfx } from '../fx.js';
import { activeIds } from '../round.js';

function buildTest(mod, plus) {
  const items = mod.activeItems(plus);
  const ofType = (...t) => items.filter((i) => t.includes(i.type));
  const sel = [
    ...sample(ofType('country'), 2),
    ...sample(ofType('city', 'point'), 3),
    ...sample(ofType('water'), 2),
    ...(Math.random() < 0.5 ? sample(ofType('area'), 1) : []),
  ];
  const order = (it) => mod.groups.findIndex((g) => g.id === it.group) * 1000 + mod.items.indexOf(it);
  sel.sort((a, b) => order(a) - order(b));
  const lines = pickPairs(mod, linePool(mod, plus), 3);
  const cmp = mod.compare(plus);
  const loc = mod.locate(plus);
  return {
    q1: sel,
    q2: lines,
    q3: cmp.length ? pick(cmp) : null,
    q4: sample(mod.statements(plus), 5),
    q5: loc.length ? pick(loc) : null,
  };
}

export function proeftoets(ctx) {
  const { mod, root, plus } = ctx;
  const t = buildTest(mod, plus);
  const hist = store.mod(mod.id).tests;
  let checked = false;

  // Vraag 1
  const ids = new Set(t.q1.map((i) => i.id));
  const mapHolder = h('div', {});
  const map = createMap(mapHolder, mod, { label: 'Kaart bij vraag 1', interactive: false });
  map.setDots(ids);
  map.setLabels({ mode: 'codes', ids });
  const inputs = t.q1.map((it) => h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', id: `q1-${it.id}`, 'aria-label': `Naam bij ${it.code}` }));
  const fill = h('div', { class: 'fill' }, t.q1.flatMap((it, i) => [h('label', { for: `q1-${it.id}` }, it.code), inputs[i]]));

  // Vraag 2
  const widget = t.q2.length >= 2 ? matchWidget(t.q2) : null;

  // Vraag 3
  const c = t.q3;
  const radios = c ? shuffle(c.options).map((o, i) => ({ o, input: h('input', { type: 'radio', name: 'q3', value: o, id: `q3-${i}` }) })) : [];
  const mcq = h('div', { class: 'mcq' }, radios.map(({ o, input }) => h('label', {}, input, o)));

  // Vraag 4
  const yn = t.q4.map((st) => {
    const row = h('div', { class: 'ynrow' });
    const mkBtn = (v, label) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
      if (checked) return;
      row.dataset.val = String(v);
      row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btns[v ? 0 : 1])));
    } }, label);
    const btns = [mkBtn(true, 'ja'), mkBtn(false, 'nee')];
    row.append(h('div', { class: 'pair' }, btns[0], '/', btns[1]), h('div', {}, st.text));
    return { st, row };
  });

  // Vraag 5
  const cloze = t.q5 ? clozeWidget(t.q5) : null;
  const subject = t.q5 ? mod.byId[t.q5.subject] : null;

  const num = (n) => h('span', { class: 'q-num' }, n);
  const dateInput = h('input', { type: 'text', value: new Date().toLocaleDateString('nl-NL'), 'aria-label': 'Datum' });
  const resultEl = h('span', { class: 'res' });
  const gradeBox = h('div', { class: 'q-block full no-print', hidden: true });
  const checkBtn = h('button', { class: 'btn', type: 'button', onclick: check }, 'Nakijken');
  const closeBooks = () => books.close();
  const books = h('dialog', { class: 'book-dialog' },
    h('div', { class: 'book-head' },
      h('div', {}, h('h2', {}, 'Bronnenboek: de kaart met namen'), h('p', { class: 'muted' }, 'Alleen gebruiken bij vraag 3 en 5.')),
      h('button', { class: 'btn', type: 'button', onclick: closeBooks, 'aria-label': 'Sluiten' }, 'Sluiten ✕')));
  const bookMapHolder = h('div', { class: 'book-map' });
  books.append(bookMapHolder);
  let bookMap = null;
  const openBooks = () => {
    if (!bookMap) {
      bookMap = createMap(bookMapHolder, mod, { label: 'Kaart met namen' });
      bookMap.setLabels({ mode: 'names', ids: activeIds(mod, plus) });
      bookMap.setDots(activeIds(mod, plus));
    }
    books.showModal();
  };

  const sheet = h('article', { class: 'sheet', 'aria-label': 'Proeftoets' },
    h('div', { class: 'sheet-top' }, h('small', {}, 'Topo Toekan – Toetsblad'), h('b', {}, `Proeftoets ${mod.content.title}`)),
    h('div', { class: 'sheet-name' },
      h('label', {}, 'Naam ', h('input', { type: 'text', 'aria-label': 'Naam' })),
      h('label', {}, 'Datum ', dateInput),
      h('label', {}, 'Resultaat: ', resultEl)),
    h('div', { class: 'sheet-body' },
      h('section', { class: 'q-block full' }, h('h3', {}, num(1), h('span', {}, 'Kijk naar de kaart. Welke namen horen bij de codes op de kaart?')),
        h('div', { class: 'q1' }, mapHolder, fill)),
      h('section', { class: 'q-block' }, h('h3', {}, num(2), h('span', {}, 'In welk land vind je dit gebied? Trek lijnen.')), widget ? widget.el : h('p', {}, 'Geen opdracht beschikbaar.')),
      h('section', { class: 'q-block' }, h('h3', {}, num(3), h('span', {}, c ? c.question : 'Geen vraag beschikbaar.')), mcq,
        h('button', { class: 'btn btn-quiet btn-small no-print', type: 'button', onclick: openBooks, style: { marginTop: '.5rem' } }, '📖 Bronnenboek (kaart met namen)')),
      h('section', { class: 'q-block' }, h('h3', {}, num(4), h('span', {}, 'De Bosatlas in je bol')), yn.map((y) => y.row)),
      h('section', { class: 'q-block' }, h('h3', {}, num(5), h('span', {}, `Leg uit: waar ligt ${subject?.name || ''}?`)), cloze ? cloze.el : null),
      gradeBox),
    h('div', { class: 'paper-actions no-print' }, checkBtn,
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => window.print() }, '🖨 Print deze toets (zonder antwoorden)'),
      h('a', { class: 'btn btn-quiet', href: `#/module/${mod.id}/proeftoets`, onclick: () => setTimeout(() => location.reload(), 0) }, 'Nieuwe proeftoets')));

  const best = hist.length ? Math.max(...hist.map((x) => x.grade)) : null;
  const last = hist.length ? hist[hist.length - 1] : null;
  root.replaceChildren(
    h('div', { class: 'round-head no-print' }, h('h1', {}, 'Proeftoets'),
      h('p', { class: 'muted', style: { margin: 0, flex: 1 } }, last ? `Beste cijfer: ${fmtGrade(best)} · Laatste: ${fmtGrade(last.grade)} (${fmtDate(last.t)})` : 'Net als de echte toets. Succes!'),
      h('a', { class: 'btn btn-quiet btn-small', href: `#/module/${mod.id}` }, 'Stoppen')),
    sheet, books);

  function check() {
    if (checked) return;
    checked = true;
    let score = 0;
    let max = 0;
    const missed = [];
    t.q1.forEach((it, i) => {
      max += 1;
      const inp = inputs[i];
      const r = checkName(inp.value, it);
      inp.readOnly = true;
      let s1 = 0;
      if (r.status === 'correct') { s1 = 1; inp.classList.add('right'); }
      else if (r.status === 'close') { s1 = 0.5; inp.classList.add('mid'); inp.after(h('div', { class: 'corr' }, `Bijna! Let op de spelling: ${it.name}`)); }
      else { inp.classList.add('wrong'); inp.after(h('div', { class: 'corr' }, `Goed antwoord: ${it.name}`)); }
      score += s1;
      store.record(mod.id, it.id, s1);
    });
    if (widget) {
      const res = widget.check();
      res.forEach((ok, i) => { max += 1; score += ok ? 1 : 0; store.record(mod.id, t.q2[i].id, ok ? 1 : 0); });
    }
    if (c) {
      max += 1;
      const chosen = radios.find((r) => r.input.checked);
      radios.forEach(({ o, input }) => { if (o === c.answer) input.parentElement.classList.add('right'); else if (input.checked) input.parentElement.classList.add('wrong'); input.disabled = true; });
      if (chosen?.o === c.answer) score += 1;
      mcq.after(h('p', { class: 'muted' }, c.explain));
    }
    yn.forEach(({ st, row }) => {
      max += 1;
      const ok = row.dataset.val === String(st.answer);
      row.classList.add(ok ? 'right' : 'wrong');
      row.append(h('div', { class: 'why' }, `${ok ? "✓" : "✗"} Antwoord: ${st.answer ? "ja" : "nee"}. ${st.explain}`));
      if (ok) score += 1;
    });
    if (cloze) {
      const res = cloze.check();
      res.forEach((ok) => { max += 1; score += ok ? 1 : 0; });
      sheet.querySelector('.cloze').after(h('p', { class: 'muted' }, t.q5.explain));
      if (subject) store.record(mod.id, subject.id, res.every(Boolean) ? 1 : res.some(Boolean) ? 0.5 : 0);
    }
    const g = grade(score, max);
    store.addTest(mod.id, { t: Date.now(), grade: g, score, max });
    store.addFeathers(Math.round(score));
    resultEl.textContent = fmtGrade(g);
    const good = g >= 7.5;
    if (g >= 8) { confetti(); sfx('win'); } else sfx(g >= 5.5 ? 'ok' : 'no');
    gradeBox.hidden = false;
    gradeBox.className = 'q-block full grade-box no-print';
    gradeBox.replaceChildren(
      h('img', { src: `img/${good ? 'toekan-feest' : 'toekan-denk'}.svg`, alt: '', width: 130, height: 130 }),
      h('div', { class: 'grade', role: 'status' }, fmtGrade(g)),
      h('p', {}, `${Math.round(score * 10) / 10} van ${max} punten.`),
      h('p', { class: 'muted' }, g >= 9 ? 'Fantastisch! Timo danst van blijdschap.' : good ? 'Mooi gedaan! Bijna alles goed.' : g >= 5.5 ? 'Voldoende! Kijk de rode antwoorden nog even na.' : 'Nog even oefenen en het lukt! Kijk wat er rood is.'));
    checkBtn.disabled = true;
    gradeBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
