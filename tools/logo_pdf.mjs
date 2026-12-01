import puppeteer from 'puppeteer-core';
import { marked } from 'marked';
import fs from 'fs';
const root = '/workspace/sanderverse';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
// Logo PNG (transparente) 1600x1150
const svg = fs.readFileSync(`${root}/logo/sanderverse-logo.svg`, 'utf8');
await page.setViewport({ width: 1600, height: 1150 });
await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', '<svg width="1600" height="1150" ')}</body></html>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${root}/logo/sanderverse-logo.png`, omitBackground: true });
// variante con fondo oscuro
await page.setContent(`<html><body style="margin:0;background:#120a07">${svg.replace('<svg ', '<svg width="1600" height="1150" ')}</body></html>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${root}/logo/sanderverse-logo-fondo-oscuro.png` });

// GDD PDF
let md = fs.readFileSync(`${root}/docs/GDD_Sanderverse.md`, 'utf8');
const shots = `\n\n**Capturas del prototipo funcionando (Chrome headless, WebGL por software):**\n\n![Sander en el mirador Laime frente a Kerepakupai Vená](file://${root}/shots/00-heroe-mirador.png)\n\n![Laguna de Canaima y diálogo con Nayara](file://${root}/shots/09-dialogo-nayara.png)\n\n![Curiara en el río Carrao](file://${root}/shots/08-curiara-3ra-persona.png)\n\n![Enigma de las Piedras de Mawari](file://${root}/shots/05-enigma-piedras.png)\n\n![Galería de hallazgos](file://${root}/shots/10-galeria.png)\n\n`;
md = md.replace('**Cómo se juega:**', shots + '**Cómo se juega:**');
md = md.replace(/^# Sanderverse: Aventuras Monte Roraima\n/, '');
const body = marked.parse(md);
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 18mm 16mm; }
body { font-family: Montserrat, Arial, sans-serif; font-size: 10.2pt; line-height: 1.5; color: #231510; }
h1, h2, h3 { font-family: Cinzel, Georgia, serif; color: #7a3324; }
h2 { border-bottom: 2px solid #e8c27a; padding-bottom: 4px; margin-top: 26px; page-break-after: avoid; }
h3 { page-break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 8.8pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th { background: #3a1712; color: #f6e6c4; text-align: left; }
th, td { border: 1px solid #d9c3a0; padding: 4px 6px; vertical-align: top; }
tr:nth-child(even) td { background: #fbf4e8; }
blockquote { border-left: 4px solid #e8c27a; margin: 10px 0; padding: 6px 12px; background: #fbf4e8; }
img { max-width: 100%; border-radius: 6px; margin: 6px 0; page-break-inside: avoid; }
code { background: #f3e9d8; padding: 1px 4px; border-radius: 3px; }
.cover { height: 255mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: #120a07; color: #f6e6c4; margin: -18mm -16mm 0; padding: 0 20mm; page-break-after: always; }
.cover img { width: 120mm; }
.cover h1 { color: #f3d79a; font-size: 22pt; letter-spacing: 3px; margin: 8mm 0 2mm; }
.cover p { font-size: 11pt; opacity: .9; }
</style></head><body>
<div class="cover"><img src="file://${root}/logo/sanderverse-logo.svg"/><h1>Documento de Diseño de Juego</h1><p>Versión 0.1 · noviembre de 2026</p><p>Protagonista: Sander · Prototipo: Capítulo III, Kerepakupai Vená</p></div>
${body}</body></html>`;
fs.writeFileSync(`${root}/docs/GDD_Sanderverse.html`, html);
await page.goto(`file://${root}/docs/GDD_Sanderverse.html`, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: '/workspace/sanderverse-gdd.pdf', format: 'A4', printBackground: true, displayHeaderFooter: true,
  headerTemplate: '<div></div>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#7a3324;font-family:Montserrat">Sanderverse: Aventuras Monte Roraima · GDD v0.1 · <span class="pageNumber"></span>/<span class="totalPages"></span></div>',
  margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' } });
await browser.close();
console.log('ok');
