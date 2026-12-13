// Speelt elke oefenvorm door en meldt fouten. SMOKE_BASE kan naar een draaiende server wijzen.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srv = process.env.SMOKE_BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', '-d', path.join(root, 'site'), '8125'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = process.env.SMOKE_BASE || 'http://localhost:8125/';
const M = `${base}#/module/noord-europa-2027`;
const problems = [];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
const go = async (mode) => { await page.goto(`${M}/${mode}`); await page.reload(); await page.waitForTimeout(300); };
const next = async () => { const b = page.getByRole('button', { name: /Volgende|Klaar! Bekijk/ }); await b.click({ timeout: 3000, force: true }); };
const log = (s) => console.log('ok', s);

// naam: typ goede en foute namen
await go('naam');
for (let k = 0; k < 10; k++) {
  await page.locator('input[type=text]').fill(k % 2 ? 'xyz' : 'Kopenhagn');
  await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  const retry = await page.locator('input[type=text]:not([disabled])').count();
  if (retry && !(await page.getByRole('button', { name: /Volgende|Klaar! Bekijk/ }).count())) { await page.keyboard.press('Enter'); await page.waitForTimeout(100); }
  await next();
}
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('naam');

await go('kies');
for (let k = 0; k < 10; k++) { await page.locator('.opt').first().click(); await next(); }
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('kies');

await go('leren');
for (let k = 0; k < 10; k++) { await page.getByRole('button', { name: 'Laat zien' }).click(); await page.getByRole('button', { name: /Wist ik|Nog niet/ }).first().click(); }
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('leren');

await go('waar');
for (let k = 0; k < 10; k++) { await page.locator('.map-box').click({ position: { x: 200 + k * 10, y: 300 } }); await next(); }
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('waar');

await go('janee');
for (let k = 0; k < 10; k++) { await page.locator('.opt').first().click(); await next(); }
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('janee');

await go('kaart');
for (let k = 0; k < 10; k++) { await page.locator('.opt').first().click(); await next(); }
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('kaart');

await go('leguit');
for (let k = 0; k < 6; k++) {
  for (const sel of await page.locator('select').all()) await sel.selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Controleer' }).click(); await next();
}
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('leguit');

await go('lijnen');
for (let k = 0; k < 3; k++) {
  const n = await page.locator('.match .col.l .mbtn').count();
  for (let i = 0; i < n; i++) {
    await page.locator('.match .col.l .mbtn').nth(i).click();
    await page.locator('.match .col.r .mbtn').nth(i).click();
  }
  await page.getByRole('button', { name: 'Nakijken' }).click(); await next();
}
await page.getByRole('button', { name: 'Nog een keer' }).waitFor(); log('lijnen');

await go('race');
await page.getByRole('button', { name: 'Start de race!' }).click();
for (let k = 0; k < 4; k++) { await page.locator('.map-box').click({ position: { x: 250, y: 350 } }); await page.waitForTimeout(200); }
log('race');

await go('ontdekken');
await page.locator('.map-box').click({ position: { x: 250, y: 400 } });
await page.waitForTimeout(200);
log('ontdekken');

await go('proeftoets');
for (const s of await page.locator('.sheet select').all()) await s.selectOption({ index: 1 });
await page.locator('.mcq label').first().click();
await page.locator('.ynrow .pair button').first().click();
await page.getByRole('button', { name: 'Nakijken' }).click();
await page.locator('.grade').waitFor();
console.log('cijfer', await page.locator('.grade').first().textContent());
await page.goto(`${base}#/voortgang`); await page.waitForTimeout(300);
log('voortgang');
await browser.close(); srv.kill();
console.log(problems.length ? problems.join('\n') : 'Geen fouten');
process.exit(problems.length ? 1 : 0);
