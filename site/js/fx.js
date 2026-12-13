// Confetti, geluidjes en aanmoedigingen.
import * as store from './store.js';
import { pick } from './util.js';

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function confetti(count = 90) {
  if (reducedMotion()) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#f97316', '#facc15', '#14b8a6', '#4d9d3a', '#ec4899', '#0f766e'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = pick(colors);
    p.style.animationDuration = 2 + Math.random() * 2.2 + 's';
    p.style.animationDelay = Math.random() * 0.8 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 5500);
}

let ctx = null;
function tone(freq, start, dur, type = 'sine', vol = 0.12) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.02);
}
export function sfx(kind) {
  if (!store.soundOn()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (kind === 'ok') { tone(660, 0, 0.12); tone(880, 0.1, 0.18); }
    else if (kind === 'no') { tone(220, 0, 0.22, 'triangle'); }
    else if (kind === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25)); }
    else if (kind === 'tick') tone(500, 0, 0.05);
  } catch { /* geluid is optioneel */ }
}

export const praise = ['Super!', 'Goed gedaan!', 'Yes, dat klopt!', 'Prachtig!', 'Top hoor!', 'Lekker bezig!', 'Dat wist je!', 'Toekan is trots!'];
export const oops = ['Bijna! Probeer het nog eens.', 'Niet erg, dat leer je nog.', 'Oeps! Kijk nog eens goed.', 'Geen zorgen, oefening baart kunst.', 'Dat onthoud je de volgende keer!'];
export const cheers = ['Kijk goed, onthoud slim!', 'Jij kunt dit!', 'Eén stap tegelijk.', 'Fouten maken mag, zo leer je!', 'Zullen we samen oefenen?', 'Wat ga je vandaag leren?'];
export { pick };
