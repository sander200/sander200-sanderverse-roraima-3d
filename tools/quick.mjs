import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: 1024, height: 576 });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
const w = ms => new Promise(r => setTimeout(r, ms));
const key = async k => { await page.keyboard.down(k); await w(250); await page.keyboard.up(k); await w(150); };
await page.goto('http://localhost:4173/?shot=1&fast=1', { waitUntil: 'networkidle0', timeout: 120000 });
await w(2000); await page.click('#btn-start'); await w(2500);
await page.evaluate(() => window.__sv.forcePlay());
// talk to nayara -> choice
await page.evaluate(() => { const sv = window.__sv; sv.teleport(-22, 438.6); });
await w(800); await key('KeyE'); await w(400);
for (let i = 0; i < 5; i++) { await key('Space'); }
await page.screenshot({ path: 'shots/20-decision.png' });
await key('Digit1'); await w(400); await page.screenshot({ path: 'shots/20b-reaccion.png' }); await key('Space');
console.log('flags', JSON.stringify(await page.evaluate(() => window.__sv.save().flags)));
// jump to summit objective
await page.evaluate(() => { const s = window.__sv.save(); s.objective = 7; window.__sv.teleport(316, -343); });
await w(3000);
await page.evaluate(() => window.__sv.forcePlay()); await w(1500);
await page.screenshot({ path: 'shots/21-cima.png' });
console.log('obj', await page.evaluate(() => window.__sv.save().objective), 'pos', JSON.stringify(await page.evaluate(() => window.__sv.player.pos)));
console.log('ERR', errs.join('\n'));
await browser.close();
