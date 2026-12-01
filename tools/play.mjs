import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 800, height: 450 });
const errs=[]; page.on('pageerror', e => errs.push(e.message));
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
await page.click('#btn-start'); await wait(1500); await page.keyboard.press('Space'); await wait(1500);
const p0 = await page.evaluate(() => ({...window.__sv.player.pos}));
await page.keyboard.down('KeyW'); await wait(2500); await page.keyboard.up('KeyW');
const p1 = await page.evaluate(() => ({...window.__sv.player.pos}));
console.log('walk moved', Math.hypot(p1.x-p0.x,p1.z-p0.z).toFixed(2));
// ir a Nayara y hablar
await page.evaluate(() => window.__sv.teleport(-24, 438)); await wait(500);
await page.keyboard.press('KeyE'); await wait(500);
console.log('mode after E', await page.evaluate(() => window.__sv.mode));
for (let i=0;i<5;i++){ await page.keyboard.press('Space'); await wait(900); }
console.log('objective', await page.evaluate(() => window.__sv.save().objective), 'mode', await page.evaluate(() => window.__sv.mode));
// subir a la curiara
await page.evaluate(() => { const s=window.__sv; s.teleport(-22.4, 425.5); }); await wait(400);
console.log('player h', await page.evaluate(() => window.__sv.player.pos.y.toFixed(2)));
await page.keyboard.press('KeyE'); await wait(500);
console.log('inside canoe', await page.evaluate(() => window.__sv.canoeState.inside), 'objective', await page.evaluate(() => window.__sv.save().objective));
const c0 = await page.evaluate(() => ({x:window.__sv.canoeState.x,z:window.__sv.canoeState.z}));
await page.keyboard.down('KeyW'); await wait(3000); await page.keyboard.up('KeyW');
const c1 = await page.evaluate(() => ({x:window.__sv.canoeState.x,z:window.__sv.canoeState.z}));
console.log('canoe moved', Math.hypot(c1.x-c0.x,c1.z-c0.z).toFixed(2));
// llevar la curiara al embarcadero de Isla Ratón y bajar
await page.evaluate(() => { const s=window.__sv; s.canoeState.x=46; s.canoeState.z=-108; }); await wait(400);
await page.keyboard.press('KeyE'); await wait(600);
console.log('after exit: inside', await page.evaluate(() => window.__sv.canoeState.inside), 'objective', await page.evaluate(() => window.__sv.save().objective), 'mode', await page.evaluate(() => window.__sv.mode));
await page.keyboard.press('Space'); await wait(300);
// mirador
await page.evaluate(() => window.__sv.teleport(104, -152)); await wait(600);
console.log('objective at mirador', await page.evaluate(() => window.__sv.save().objective));
console.log('errors', errs);
await browser.close();
