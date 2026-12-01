import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: 1024, height: 576 });
const errs = []; page.on('pageerror', e => errs.push(e.message));
const w = ms => new Promise(r => setTimeout(r, ms));
const key = async k => { await page.keyboard.down(k); await w(250); await page.keyboard.up(k); await w(150); };
await page.goto('http://localhost:4173/?shot=1&fast=1', { waitUntil: 'networkidle0', timeout: 120000 });
await w(2000); await page.click('#btn-start'); await w(2500);
await page.evaluate(() => { const s = window.__sv.save(); s.objective = 11; s.seen.push('luz_cima','criatura_vista'); s.flags.cristal = 'tomado'; s.flags.permiso = false; window.__sv.forcePlay(); });
const ap = await page.evaluate(() => { const sv = window.__sv; return null; });
// find altar via world: teleport near wazaca altar using exported positions is not exposed; brute force: read SUMMIT via objective beacon distance not possible -> use __sv.altar
const pos = await page.evaluate(() => window.__sv.altar);
await page.evaluate(p => window.__sv.teleport(p.x + 1, p.z + 1), pos); await w(1500);
await key('KeyE'); await w(500); await page.screenshot({ path: 'shots/22-altar-decision.png' });
await key('Digit1'); await w(9000);
for (let i = 0; i < 4; i++) await key('Space');
await w(1500); await page.screenshot({ path: 'shots/23-continuara.png' });
console.log('flags', JSON.stringify(await page.evaluate(() => window.__sv.save().flags)), 'ERR', errs.join('|'));
await browser.close();
