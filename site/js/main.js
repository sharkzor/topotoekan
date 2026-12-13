// Router en kader van de app.
import { h, parseHash } from './util.js';
import * as store from './store.js';
import { loadRegistry, loadModule } from './data.js';
import { home } from './views/home.js';
import { moduleView } from './views/module.js';
import { voortgang } from './views/voortgang.js';
import { uitleg } from './views/uitleg.js';
import { naam, kies } from './modes/naam.js';
import { waar, race } from './modes/waar.js';
import { leren } from './modes/leren.js';
import { ontdekken } from './modes/ontdekken.js';
import { lijnen } from './modes/lijnen.js';
import { janee, kaart, leguit } from './modes/tekst.js';
import { proeftoets } from './modes/proeftoets.js';

export const MODES = { naam, kies, waar, race, leren, ontdekken, lijnen, janee, kaart, leguit, proeftoets };
const root = document.getElementById('app');
const feathersEl = document.getElementById('feathers');
const soundBtn = document.getElementById('sound-btn');

function paintHeader() {
  feathersEl.textContent = `🪶 ${store.getFeathers()}`;
  const on = store.soundOn();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.firstChild.textContent = on ? '🔊 ' : '🔇 ';
}
soundBtn.addEventListener('click', () => { store.setSound(!store.soundOn()); paintHeader(); });
store.onChange(paintHeader);
paintHeader();

async function route() {
  const { parts, query } = parseHash();
  const [a, id, mode] = parts;
  const nav = a === 'voortgang' ? 'voortgang' : a === 'uitleg' ? 'uitleg' : 'home';
  document.querySelectorAll('[data-nav]').forEach((l) => (l.dataset.nav === nav ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
  window.scrollTo(0, 0);
  try {
    const notice = store.isPersistent() ? null : h('p', { class: 'note' }, 'Let op: deze browser bewaart je voortgang niet. Je kunt wel gewoon oefenen.');
    root.replaceChildren();
    if (notice) root.append(notice);
    const body = h('div', {});
    root.append(body);
    if (!a) return await home({ root: body, reg: await loadRegistry() });
    if (a === 'voortgang') return await voortgang({ root: body, reg: await loadRegistry(), load: loadModule });
    if (a === 'uitleg') return uitleg({ root: body });
    if (a === 'module' && id) {
      const mod = await loadModule(id);
      const ctx = { mod, root: body, plus: store.plusOn(id), query };
      if (!mode) return moduleView(ctx);
      if (MODES[mode]) return MODES[mode](ctx);
    }
    body.append(h('div', { class: 'card empty' }, h('img', { src: 'img/toekan-slaap.svg', alt: '' }), h('p', {}, 'Deze pagina bestaat niet.'), h('a', { class: 'btn btn-teal', href: '#/' }, 'Naar het begin')));
  } catch (e) {
    console.error(e);
    root.replaceChildren(h('div', { class: 'card empty' }, h('img', { src: 'img/toekan-slaap.svg', alt: '' }), h('p', {}, 'Oeps, er ging iets mis bij het laden. Probeer de pagina te verversen.'), h('a', { class: 'btn btn-teal', href: '#/' }, 'Naar het begin')));
  }
  root.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);
route();
