// Voortgang in localStorage (versie 1). Werkt ook zonder localStorage (dan alleen tijdens dit bezoek).
const KEY = 'topotoekan.v1';
let memory = null;
let persistent = true;

function fresh() {
  return { v: 1, feathers: 0, sound: false, modules: {} };
}
function load() {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    memory = data && data.v === 1 ? data : fresh();
  } catch {
    persistent = false;
    memory = fresh();
  }
  return memory;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    persistent = false;
  }
}
export const isPersistent = () => { load(); return persistent; };
const listeners = new Set();
export const onChange = (fn) => listeners.add(fn);
function commit() { save(); listeners.forEach((f) => f()); }

export const getFeathers = () => load().feathers;
export function addFeathers(n) { if (n > 0) { load().feathers += n; commit(); } }
export const soundOn = () => !!load().sound;
export function setSound(on) { load().sound = !!on; commit(); }

export function mod(id) {
  const st = load();
  if (!st.modules[id]) st.modules[id] = { plus: true, items: {}, tests: [], race: { best: 0 }, rounds: 0 };
  return st.modules[id];
}
export const plusOn = (id) => mod(id).plus !== false;
export function setPlus(id, on) { mod(id).plus = !!on; commit(); }

// score: 0..1. Leitner-doosje 1..5.
export function record(modId, itemId, score) {
  const m = mod(modId);
  const it = m.items[itemId] || (m.items[itemId] = { c: 0, w: 0, box: 1, t: 0 });
  if (score >= 1) { it.c += 1; it.box = Math.min(5, it.box + 1); }
  else if (score > 0) { it.c += 0.5; it.w += 0.5; }
  else { it.w += 1; it.box = 1; }
  it.t = Date.now();
  commit();
}
export function itemStats(modId, itemId) {
  return mod(modId).items[itemId] || { c: 0, w: 0, box: 1, t: 0 };
}
// 0..3 sterren per item
export function stars(modId, itemId) {
  const s = itemStats(modId, itemId);
  if (s.c < 1) return 0;
  if (s.c >= 6 && s.w <= s.c / 4 && s.box >= 4) return 3;
  if (s.c >= 3 && s.w <= s.c / 2) return 2;
  return 1;
}
export function roundDone(modId) { mod(modId).rounds += 1; commit(); }
export function addTest(modId, entry) {
  const m = mod(modId);
  m.tests.push(entry);
  m.tests = m.tests.slice(-30);
  commit();
}
export function raceBest(modId) { return mod(modId).race?.best || 0; }
export function setRaceBest(modId, n) { mod(modId).race = { best: n }; commit(); }
export function resetAll() { memory = fresh(); commit(); }
export function resetModule(id) { load().modules[id] = undefined; delete load().modules[id]; commit(); }
