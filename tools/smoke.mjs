// Rooktest: bezoekt alle routes, meldt consolefouten en 404's, maakt screenshots in .cache/shots.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'tools/.cache/shots');
mkdirSync(out, { recursive: true });
const port = 8123;
const srv = process.env.SMOKE_BASE ? { kill() {} } : spawn('python3', ['-m', 'http.server', '-d', path.join(root, 'site'), String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = process.env.SMOKE_BASE || `http://localhost:${port}/`;
const M = '#/module/noord-europa-2027';
const routes = ['#/', M, `${M}/ontdekken`, `${M}/leren`, `${M}/naam`, `${M}/kies`, `${M}/waar`, `${M}/lijnen`, `${M}/janee`, `${M}/kaart`, `${M}/leguit`, `${M}/race`, `${M}/proeftoets`, '#/voortgang', '#/uitleg'];
const problems = [];
const browser = await chromium.launch();
for (const [name, vp] of [['desktop', { width: 1280, height: 800 }], ['ipad', { width: 820, height: 1180 }]]) {
  const page = await (await browser.newContext({ viewport: vp })).newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${name}] console: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${name}] pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`[${name}] ${r.status()} ${r.url()}`); });
  for (const r of routes) {
    await page.goto(base + r);
    await page.reload();
    await page.waitForTimeout(500);
    const slug = r.replace(/[^a-z]+/g, '_');
    await page.screenshot({ path: `${out}/${name}${slug}.png`, fullPage: true });
  }
  if (name === 'desktop') {
    await page.goto(base + `${M}/proeftoets`); await page.waitForTimeout(400);
    await page.locator('.q1 input').first().fill('test');
    await page.getByRole('button', { name: 'Nakijken' }).click(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${name}_proeftoets_nakijken.png`, fullPage: true });
    await page.goto(base + `${M}/naam`); await page.waitForTimeout(400);
    await page.locator('input[type=text]').first().fill('Oslo'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${name}_naam_feedback.png` });
  }
}
await browser.close();
srv.kill();
console.log(problems.length ? problems.join('\n') : 'Geen fouten');
process.exit(problems.length ? 1 : 0);
