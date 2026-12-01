import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
const w = ms => new Promise(r => setTimeout(r, ms));
await page.goto('http://localhost:4173/?shot=1&fast=1', { waitUntil: 'networkidle0', timeout: 120000 });
await w(2000); await page.click('#btn-start'); await w(3000);
const shot = async (name, clip, time, camFn, setup) => {
  if (setup) { await page.evaluate((setup) => { const sv = window.__sv; sv.forcePlay(); new Function('sv', setup)(sv); }, setup); await w(900); }
  await page.evaluate((clip, time, camFn, setup) => {
    const sv = window.__sv; sv.forcePlay();
    if (setup) sv.player.swimming = true;
    sv.sander.debugClip = clip; sv.sander.debugTime = time;
    const p = sv.sander.root.position, y = sv.player.yaw;
    const c = new Function('p', 'y', 'return ' + camFn)(p, y);
    sv.view(c[0], c[1], c[2], c[3], c[4], c[5]);
  }, clip, time, camFn, setup);
  await w(1800);
  await page.screenshot({ path: `/workspace/sanderverse/shots/${name}.png` });
};
// frente (pulgares arriba, como la referencia)
const only = process.argv[2];
if (only === 'swim') { await shot('40-nadando', 'swim', 0.35, '[p.x+Math.sin(y+0.7)*3.4, p.y+1.6, p.z+Math.cos(y+0.7)*3.4, p.x, p.y+0.6, p.z]', 'sv.teleport(-28.9,416.7); sv.player.swimming = true; sv.player.yaw = 2.4;'); console.log('ERR', errs.join('\n')); await browser.close(); process.exit(0); }
await shot('40-frente', 'thumbs_up', 0.4, '[p.x+Math.sin(y)*2.6, p.y+1.35, p.z+Math.cos(y)*2.6, p.x, p.y+1.0, p.z]');
// lado caminando
await shot('40-lado', 'walk', 0.25, '[p.x+Math.cos(y)*2.8, p.y+1.2, p.z-Math.sin(y)*2.8, p.x, p.y+0.95, p.z]');
// corriendo a media zancada (3/4)
await shot('40-correndo', 'run', 0.16, '[p.x+Math.sin(y+0.9)*3.2, p.y+1.3, p.z+Math.cos(y+0.9)*3.2, p.x, p.y+0.9, p.z]');
// sombra visible (cámara alta)
await shot('40-sombra', 'idle', 0.5, '[p.x+Math.sin(y+2.2)*4.5, p.y+3.6, p.z+Math.cos(y+2.2)*4.5, p.x, p.y+0.4, p.z]');
// nadando en la laguna
await shot('40-nadando', 'swim', 0.35, '[p.x+Math.sin(y+0.7)*3.4, p.y+1.6, p.z+Math.cos(y+0.7)*3.4, p.x, p.y+0.6, p.z]', 'sv.teleport(-28.9,416.7); sv.player.swimming = true; sv.player.yaw = 2.4;');
console.log('ERR', errs.join('\n'));
await browser.close();
