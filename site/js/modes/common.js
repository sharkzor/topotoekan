import { h } from '../util.js';
import { activeIds } from '../round.js';

// Toon alle codes zacht en het doel groot en gemarkeerd.
export function showTarget(api, item, { names = false } = {}) {
  const { map, ctx } = api;
  const ids = activeIds(ctx.mod, ctx.plus);
  map.setLabels({ mode: names ? 'names' : 'codes', ids, focus: new Set([item.id]), big: new Set([item.id]) });
  map.mark(item.id, 'target');
}
export const typeText = (t) => ({ country: 'Het is een land.', city: 'Het is een stad.', water: 'Het is een water (zee of oceaan).', area: 'Het is een gebied.', point: 'Het is een plek.' }[t] || '');
export const factNode = (item) => h('p', { class: 'muted' }, item.fact);
export function nameToggle(api, getFocus, defaultOn = true) {
  const ids = activeIds(api.ctx.mod, api.ctx.plus);
  const apply = (on) => api.map.setLabels({ mode: on ? 'names' : 'none', ids, focus: getFocus?.() });
  let on = defaultOn;
  const btn = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => { on = !on; btn.setAttribute('aria-pressed', String(on)); apply(on); } }, 'Namen op de kaart');
  apply(on);
  return btn;
}
