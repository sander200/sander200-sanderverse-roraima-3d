import puppeteer from 'puppeteer-core';
const out = '/workspace/sanderverse/shots';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto('http://localhost:4173/?shot=1', { waitUntil: 'networkidle0', timeout: 120000 });
await wait(4000);
await page.screenshot({ path: `${out}/01-menu.png` });
await page.evaluate(() => { const u = new URL(location.href); });
await page.click('#btn-start');
await wait(3000);
await page.screenshot({ path: `${out}/02-intro-cine.png` });
await page.keyboard.press('Space');
await wait(2500);
await page.screenshot({ path: `${out}/03-laguna-start.png` });
const info = await page.evaluate(() => ({ mode: window.__sv.mode, wall: window.__sv.wall, p: window.__sv.player.pos }));
console.log(JSON.stringify(info));
// vista cinematográfica del Salto Ángel desde el mirador
const w = info.wall;
await page.evaluate((w) => window.__sv.view(118, 34, -128, w.fx, w.fallTop * 0.55, w.wallZ), w);
await wait(2500);
await page.screenshot({ path: `${out}/04-salto-angel-mirador.png` });
// jugador en el mirador + enigma
await page.evaluate(() => { window.__sv.teleport(98, -138); window.__sv.save().objective = 5; });
await page.evaluate(() => { const s = window.__sv; s.view(s.player.pos.x - 3, s.player.pos.y + 4, s.player.pos.z + 9, 102, s.player.pos.y, -150); });
await wait(2000);
await page.screenshot({ path: `${out}/05-enigma-piedras.png` });
const solved = await page.evaluate(() => window.__sv.solvePuzzle());
console.log('solved', solved);
await wait(2500);
await page.evaluate((w) => window.__sv.view(150, 62, -105, w.fx, w.fallTop * 0.35, w.wallZ), w);
await wait(2500);
await page.screenshot({ path: `${out}/06-arcoiris.png` });
// curiara en el río
await page.evaluate(() => { const s = window.__sv; s.canoeState.x = 20; s.canoeState.z = 150; s.canoeState.yaw = Math.PI; s.view(30, 14, 172, 18, 0, 140); });
await wait(2000);
await page.screenshot({ path: `${out}/07-curiara-rio.png` });
// en la curiara, tercera persona
await page.evaluate(() => { const s = window.__sv; s.save().objective = 1; });
await page.evaluate(() => { const s = window.__sv; s.teleport(-30, 432); });
await page.evaluate(() => { document.querySelector('#title-card').hidden = true; });
await page.evaluate(() => { const s = window.__sv; s.canoeState.x = 20; s.canoeState.z = 150; s.canoeState.yaw = Math.PI; s.canoeState.inside = true; });
await page.evaluate(() => { window.__sv.forcePlay(); });
await wait(2500);
await page.screenshot({ path: `${out}/08-curiara-3ra-persona.png` });
// diálogo con Nayara
await page.evaluate(() => { const s = window.__sv; s.canoeState.inside = false; s.save().objective = 0; s.teleport(-24, 438); s.forcePlay(); });
await wait(800);
await page.keyboard.press('KeyE');
await wait(1200);
await page.screenshot({ path: `${out}/09-dialogo-nayara.png` });
await page.evaluate(() => { const s = window.__sv; s.save().gallery.push('diario','orquidea','heliamphora','gallito'); s.openPanel('galeria'); });
await wait(1000);
await page.screenshot({ path: `${out}/10-galeria.png` });
await page.evaluate(() => window.__sv.openPanel('vestimentas'));
await wait(600);
await page.screenshot({ path: `${out}/11-vestimentas.png` });

// héroe: Sander en el mirador mirando el salto (cámara sobre el hombro)
await page.evaluate((w) => { const s = window.__sv; s.teleport(104, -156); s.forcePlay(); s.aim(Math.atan2(w.fx - 104, w.wallZ + 156), -0.05); }, w);
await wait(3000);
await page.screenshot({ path: `${out}/00-heroe-mirador.png` });
console.log('ERRORS:\n' + errs.join('\n'));
await browser.close();
