// Gedeelde motor voor oefenrondes van ~10 vragen: voortgang, feedback, resultaat, "oefen je fouten".
import { h, clear, sample, pick, shuffle } from './util.js';
import * as store from './store.js';
import { createMap } from './map.js';
import { confetti, sfx, praise, oops } from './fx.js';

export function activeIds(mod, plus) {
  return new Set(mod.activeItems(plus).map((i) => i.id));
}

// Kies n items; items die ze nog niet kent komen vaker aan bod (Leitner-doosjes).
export function pickItems(mod, pool, n) {
  const left = [...pool];
  const out = [];
  while (out.length < n && left.length) {
    const weights = left.map((it) => {
      const st = store.itemStats(mod.id, it.id);
      return 1 + (5 - st.box) + (st.c + st.w === 0 ? 2 : 0) + (st.w > st.c ? 2 : 0);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let idx = 0;
    while (idx < left.length - 1 && (r -= weights[idx]) > 0) idx++;
    out.push(left.splice(idx, 1)[0]);
  }
  return out;
}

export function itemPool(ctx, types) {
  let pool = ctx.mod.activeItems(ctx.plus);
  if (types) pool = pool.filter((i) => types.includes(i.type));
  const only = ctx.query.items ? new Set(ctx.query.items.split(',')) : null;
  if (only) pool = pool.filter((i) => only.has(i.id));
  return pool;
}

export function emptyState(ctx, text) {
  return h('div', { class: 'card empty' }, h('img', { src: 'img/toekan-slaap.svg', alt: '' }), h('p', {}, text),
    h('a', { class: 'btn btn-teal', href: `#/module/${ctx.mod.id}` }, 'Terug naar het overzicht'));
}

export function runRound(ctx, cfg) {
  const { mod, root, plus } = ctx;
  const modHref = `#/module/${mod.id}`;
  const questions = cfg.questions || cfg.build(cfg.n ?? 10);
  if (!questions.length) { root.replaceChildren(emptyState(ctx, 'Hier is niets om te oefenen. Zet Plus TOPO aan of kies iets anders.')); return; }
  const total = questions.length;
  let i = 0;
  let sum = 0;
  const mistakes = [];
  let answered = false;
  let map = null;

  const bar = h('i');
  const counter = h('small', {}, '');
  const panel = h('div', { class: 'qcard card' });
  const head = h('div', { class: 'round-head' },
    h('h1', {}, cfg.title),
    h('div', { class: 'round-prog' }, counter, h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total }, bar)),
    h('a', { class: 'btn btn-quiet btn-small', href: modHref }, 'Stoppen'));
  const layout = h('div', { class: 'round' + (cfg.map === false ? ' no-map' : '') });
  if (cfg.map !== false) {
    const mapCol = h('div', { class: 'map-col' }, h('div', { class: 'card map-card' }));
    layout.append(mapCol);
    map = createMap(mapCol.firstChild, mod, { onTap: (t) => api.onTap?.(t), label: 'Kaart bij de vraag' });
  }
  layout.append(panel);
  root.replaceChildren(head, layout);

  const api = {
    ctx, panel, map, onTap: null,
    answer(result) {
      if (answered) return;
      answered = true;
      api.onTap = null;
      const score = Math.max(0, Math.min(1, result.score));
      sum += score;
      for (const id of result.items || []) store.record(mod.id, id, score);
      if (score < 1) mistakes.push({ q: questions[i], label: result.label || '' });
      sfx(score >= 1 ? 'ok' : 'no');
      if (result.auto) { next(); return; }
      showFeedback(result, score);
    },
  };

  function showFeedback(result, score) {
    const kind = score >= 1 ? 'ok' : score > 0 ? 'mid' : 'no';
    const img = score >= 1 ? 'toekan-feest.svg' : 'toekan-denk.svg';
    const last = i === total - 1;
    const nextBtn = h('button', { class: 'btn', type: 'button', onclick: next }, last ? 'Klaar! Bekijk je score' : 'Volgende →');
    panel.append(h('div', { class: `feedback ${kind}`, role: 'status' },
      h('img', { src: `img/${img}`, alt: '' }),
      h('div', {},
        h('div', { class: 'fb-title' }, result.title || (score >= 1 ? pick(praise) : score > 0 ? 'Bijna goed!' : pick(oops))),
        result.text ? h('p', {}, result.text) : null,
        result.node || null,
        nextBtn)));
    setTimeout(() => nextBtn.focus(), 50);
  }

  function next() {
    if (answered) i += 1;
    answered = false;
    if (i >= total) return showResult();
    counter.textContent = `${cfg.unit || 'Vraag'} ${i + 1} van ${total}`;
    bar.style.width = `${(i / total) * 100}%`;
    bar.parentElement.setAttribute('aria-valuenow', i);
    clear(panel);
    if (map) {
      map.clearMarks();
      map.setLabels({ mode: 'none' });
      map.setDots(activeIds(mod, plus));
      map.setDim(null);
    }
    cfg.render(questions[i], api, i);
  }

  function showResult() {
    const pct = sum / total;
    const nStars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    const feathers = Math.round(sum) + (nStars === 3 ? 5 : 0);
    store.addFeathers(feathers);
    store.roundDone(mod.id);
    const great = pct >= 0.8;
    if (great) { confetti(); sfx('win'); }
    const msg = pct >= 0.9 ? 'Wauw, geweldig gedaan!' : pct >= 0.7 ? 'Heel goed! Bijna alles raak.' : pct >= 0.4 ? 'Goed bezig! Nog een keertje, dan weet je het.' : 'Dit was lastig. Geen zorgen, oefenen helpt!';
    const starsEl = h('div', { class: 'big-stars', 'aria-label': `${nStars} van 3 sterren` });
    for (let k = 0; k < 3; k++) starsEl.append(h('span', { class: k < nStars ? 'f' : '' }, '★'));
    const actions = h('div', { class: 'actions' },
      h('button', { class: 'btn', type: 'button', onclick: () => runRound(ctx, { ...cfg, questions: null }) }, 'Nog een keer'));
    if (mistakes.length) {
      actions.append(h('button', { class: 'btn btn-teal', type: 'button', onclick: () => runRound(ctx, { ...cfg, questions: mistakes.map((m) => m.q) }) }, 'Oefen je fouten'));
    }
    actions.append(h('a', { class: 'btn btn-quiet', href: modHref }, 'Terug naar het overzicht'));
    const labels = mistakes.filter((m) => m.label);
    root.replaceChildren(h('div', { class: 'result card' },
      h('img', { class: 'hero', src: `img/${great ? 'toekan-feest' : pct >= 0.4 ? 'toekan-zwaai' : 'toekan-denk'}.svg`, alt: '' }),
      h('h1', {}, msg),
      starsEl,
      h('p', { class: 'score' }, `${Math.round(sum * 10) / 10} van ${total} goed`),
      h('p', { class: 'muted' }, `Je verdient ${feathers} 🪶 Toekan-veren${nStars === 3 ? ' (inclusief bonus)' : ''}.`),
      labels.length ? h('div', {}, h('p', { class: 'muted' }, 'Dit mag je nog even oefenen:'), h('ul', { class: 'mistake-list' }, labels.map((m) => h('li', {}, m.label)))) : null,
      actions));
    window.scrollTo({ top: 0 });
  }

  next();
}

export { sample, shuffle };
