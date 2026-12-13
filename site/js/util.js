// Kleine hulpfuncties: DOM, willekeur, tekst vergelijken, cijfers.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
  return el;
}
export const svgNS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs, ...kids) {
  const el = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v);
  add(el, kids);
  return el;
}
export const clear = (el) => { el.replaceChildren(); return el; };

export function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const sample = (a, n) => shuffle(a).slice(0, n);

const stripDia = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Eenvoudige vorm om namen te vergelijken: kleine letters, geen accenten, spaties, streepjes of punten.
export function norm(t) {
  return stripDia(String(t).toLowerCase())
    .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a').replace(/ð/g, 'd').replace(/þ/g, 'th')
    .replace(/\bsaint\b|\bst\b\.?/g, 'sint')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ij/g, 'y');
}
export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Resultaat: { status: 'correct'|'close'|'wrong', tip?: string, expected }
export function checkName(input, item) {
  const given = String(input).trim();
  const names = [item.name, ...(item.accept || [])];
  if (!norm(given)) return { status: 'wrong', expected: item.name };
  const g = norm(given);
  for (const n of names) {
    if (norm(n) === g) {
      const tip = hasDiacritic(n) && lowerKeep(given) !== lowerKeep(n) && stripDia(lowerKeep(given)) === stripDia(lowerKeep(n)) ? item.name : null;
      return { status: 'correct', tip, expected: item.name };
    }
  }
  const best = Math.min(...names.map((n) => levenshtein(g, norm(n))));
  const len = norm(item.name).length;
  if (best === 1 || (best === 2 && len >= 9)) return { status: 'close', expected: item.name };
  return { status: 'wrong', expected: item.name };
}
const lowerKeep = (t) => t.toLowerCase().replace(/[\s.\-]/g, '');
const hasDiacritic = (t) => stripDia(t) !== t;

// Cijfer: 1 + 9 × score/max, afgerond op een halve punt, met komma.
export function grade(score, max) {
  if (!max) return 1;
  const g = Math.round((1 + (9 * score) / max) * 2) / 2;
  return Math.min(10, Math.max(1, g));
}
export const fmtGrade = (g) => String(g).replace('.', ',');
export const fmtDate = (t) => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function starsEl(n, total = 3) {
  const el = h('span', { class: 'stars', 'aria-label': `${n} van ${total} sterren` });
  for (let i = 0; i < total; i++) el.append(h('span', { class: i < n ? 'f' : '' }, '★'));
  return el;
}
export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [p, q] = raw.split('?');
  return { parts: p.split('/').filter(Boolean).map(decodeURIComponent), query: Object.fromEntries(new URLSearchParams(q || '')) };
}
