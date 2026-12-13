// Laadt modules en geeft handige opzoek-functies. Volledig datagedreven.
const cache = new Map();
let registry = null;

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}
export async function loadRegistry() {
  if (!registry) registry = (await getJson('modules/index.json')).modules;
  return registry;
}
export async function loadModule(id) {
  if (cache.has(id)) return cache.get(id);
  const reg = await loadRegistry();
  const entry = reg.find((m) => m.id === id);
  if (!entry) throw new Error('Onbekende module');
  const base = `modules/${entry.folder}/`;
  const [content, map] = await Promise.all([getJson(base + 'content.json'), getJson(base + 'map.json')]);
  const items = content.items;
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  const m = { id, entry, content, map, items, byId, groups: content.groups };
  m.groupOf = (item) => content.groups.find((g) => g.id === item.group);
  m.isPlus = (item) => !!item.plus || !!m.groupOf(item)?.plus;
  m.activeItems = (plus) => items.filter((i) => plus || !m.isPlus(i));
  m.statements = (plus) => content.statements.filter((s) => plus || !s.plus);
  m.compare = (plus) => content.compare.filter((s) => plus || !s.plus);
  m.locate = (plus) => content.locate.filter((s) => plus || !s.plus);
  m.countryOf = (item) => (item.inCountry ? byId[item.inCountry] : null);
  m.typeLabel = (t) => ({ country: 'Land', city: 'Stad', water: 'Water', area: 'Gebied', point: 'Plek' }[t] || t);
  cache.set(id, m);
  return m;
}
