import puppeteer from 'puppeteer-core';
const out = '/workspace/sanderverse/shots';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto('http://localhost:4173/?shot=1&touch=1&fast=1', { waitUntil: 'networkidle0', timeout: 120000 });
await wait(3000);
console.log('coarse', await page.evaluate(() => matchMedia('(pointer: coarse)').matches));
await page.screenshot({ path: `${out}/m01-menu-movil.png` });
await page.tap('#btn-start');
await wait(3000);
await page.screenshot({ path: `${out}/m02-juego-movil.png` });
// joystick: arrastrar en la zona izquierda
const t0 = await page.evaluate(() => ({ ...window.__sv.player.pos }));
const cdp = await page.createCDPSession();
const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await touch('touchStart', 150, 300); await touch('touchMove', 150, 250);
for (let i = 0; i < 10; i++) { await touch('touchMove', 150, 245 - (i % 2)); await wait(300); }
await page.screenshot({ path: `${out}/m03-joystick-movil.png` });
await touch('touchEnd');
const t1 = await page.evaluate(() => ({ ...window.__sv.player.pos }));
console.log('joystick moved', Math.hypot(t1.x - t0.x, t1.z - t0.z).toFixed(2));
// cerca de Nayara: prompt y botón de acción
await page.evaluate(() => window.__sv.teleport(-24, 438)); await wait(1500);
await page.screenshot({ path: `${out}/m04-prompt-movil.png` });
await page.tap('.t-act'); await wait(1500);
console.log('mode after tap', await page.evaluate(() => window.__sv.mode));
await page.screenshot({ path: `${out}/m05-dialogo-movil.png` });
// curiara en el río (móvil)
await page.evaluate(() => { const s = window.__sv; document.querySelector('#dialogue').hidden = true; s.canoeState.x = 20; s.canoeState.z = 150; s.canoeState.yaw = Math.PI; s.canoeState.inside = true; s.forcePlay(); });
await wait(2500);
await page.screenshot({ path: `${out}/m06-curiara-movil.png` });
console.log('ERRORS', errs);
await browser.close();
