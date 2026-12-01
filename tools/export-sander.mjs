// Uso: (cd game && npx vite --port 5199 &) ; node tools/export-sander.mjs
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text()));
await page.goto('http://localhost:5199/export-sander.html', { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction(() => window.__glb || window.__glbErr, { timeout: 60000 });
const err = await page.evaluate(() => window.__glbErr);
if (err) { console.error(err); process.exit(1); }
const b64 = await page.evaluate(() => window.__glb);
const out = new URL('../game/public/models/sander.glb', import.meta.url);
fs.mkdirSync(new URL('../game/public/models/', import.meta.url), { recursive: true });
fs.writeFileSync(out, Buffer.from(b64, 'base64'));
console.log('sander.glb', fs.statSync(out).size, 'bytes');
await browser.close();
