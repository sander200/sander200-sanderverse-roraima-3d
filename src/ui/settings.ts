import { applyDom, getLang, setLang, t, tx, type Lang } from '../i18n';
import { getVoiceMode, getVoiceVolume, setSubtitleScale, setVoiceMode, setVoiceVolume, type VoiceMode } from '../game/voices';
import { getQuality, setQuality, getControlMode, setControlMode, type ControlMode, type Quality } from '../game/quality';
import { hintsOn, setHints } from '../game/freeroam';

const SAVE_KEY = 'sanderverse-aventuras-monte-roraima:v1';
const NEXT_KEY = 'sanderverse:capitulo4';

export function mountShell(hooks: {
  onMusic: (v: number) => void;
  onEffects: (v: number) => void;
  music: () => number;
  effects: () => number;
  replayIntro: () => void;
}) {
  const langPick = document.querySelector('#lang-pick') as HTMLElement;
  langPick.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b => {
    b.addEventListener('click', () => {
      setLang(b.dataset.lang as Lang);
      langPick.hidden = true;
      renderSettings(hooks);
      renderRights();
    });
  });

  const paint = () => { renderSettings(hooks); renderRights(); };
  window.addEventListener('sanderverse:lang', paint);
  paint();

  document.querySelector('#btn-settings')?.addEventListener('click', () => openSettings());
  document.querySelector('#btn-settings-menu')?.addEventListener('click', () => openSettings());
}

export function openLangPick() {
  (document.querySelector('#lang-pick') as HTMLElement).hidden = false;
}

export function openSettings() {
  (document.querySelector('#pause') as HTMLElement).hidden = true;
  (document.querySelector('#menu') as HTMLElement).hidden = true;
  (document.querySelector('#settings') as HTMLElement).hidden = false;
}

export function openRights() {
  (document.querySelector('#settings') as HTMLElement).hidden = true;
  (document.querySelector('#rights') as HTMLElement).hidden = false;
}

function row(label: string, control: string) {
  return `<label class="row"><span>${label}</span>${control}</label>`;
}

function renderSettings(hooks: { onMusic: (v: number) => void; onEffects: (v: number) => void; music: () => number; effects: () => number; replayIntro: () => void }) {
  const el = document.querySelector('#settings') as HTMLElement;
  const lang = getLang();
  const mode = getVoiceMode();
  const q = getQuality();
  const ctrl = getControlMode();
  el.innerHTML = `<div class="menu-inner small" style="max-height:92dvh;overflow:auto">
    <h2>${t('ui.settings')}</h2>
    ${row(t('ui.lang'), `<select id="set-lang">
      <option value="pt" ${lang === 'pt' ? 'selected' : ''}>Português</option>
      <option value="es" ${lang === 'es' ? 'selected' : ''}>Español</option>
      <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
    </select>`)}
    ${row(t('ui.music'), `<input id="set-music" type="range" min="0" max="1" step="0.05" value="${hooks.music()}" />`)}
    ${row(t('ui.effects'), `<input id="set-fx" type="range" min="0" max="1" step="0.05" value="${hooks.effects()}" />`)}
    ${row(t('ui.voices'), `<input id="set-voice" type="range" min="0" max="1" step="0.05" value="${getVoiceVolume()}" />`)}
    ${row(t('ui.voiceMode'), `<select id="set-vmode">
      <option value="recorded" ${mode === 'recorded' ? 'selected' : ''}>${t('ui.voiceRecorded')}</option>
      <option value="tts" ${mode === 'tts' ? 'selected' : ''}>${t('ui.voiceTts')}</option>
      <option value="off" ${mode === 'off' ? 'selected' : ''}>${t('ui.voiceOff')}</option>
    </select>`)}
    ${row(t('ui.subs'), `<input id="set-subs" type="range" min="0.8" max="1.6" step="0.1" value="${localStorage.getItem('sanderverse:legendas') || '1'}" />`)}
    ${row(t('ui.hints'), `<button type="button" id="set-hints">${hintsOn() ? t('ui.on') : t('ui.off')}</button>`)}
    ${row(t('ui.quality'), `<button type="button" id="set-q">${q === 'alta' ? t('ui.qualityHigh') : t('ui.qualityLow')}</button>`)}
    ${row(t('ui.ctrl'), `<button type="button" id="set-ctrl">${ctrl}</button>`)}
    ${row(t('ui.vibe'), `<button type="button" id="set-vibe">${localStorage.getItem('sanderverse:vibrar') === 'no' ? t('ui.off') : t('ui.on')}</button>`)}
    <button type="button" id="set-replay">${t('ui.replay')}</button>
    <button type="button" id="set-rights">${t('ui.rights')}</button>
    <div class="danger">
      <h3>${t('ui.danger')}</h3>
      <p>${t('ui.deleteHelp')}</p>
      <p>${t('ui.localOnly')}</p>
      <button type="button" class="danger-btn" id="set-delete">${t('ui.delete')}</button>
      <div id="delete-box" hidden>
        <p>${t('ui.deleteType')}</p>
        <input id="delete-word" autocomplete="off" />
        <button type="button" class="danger-btn" id="delete-go">${t('ui.delete')}</button>
      </div>
    </div>
    <button type="button" id="set-close">${t('ui.close')}</button>
  </div>`;

  el.querySelector('#set-lang')?.addEventListener('change', e => setLang((e.target as HTMLSelectElement).value as Lang));
  el.querySelector('#set-music')?.addEventListener('input', e => hooks.onMusic(Number((e.target as HTMLInputElement).value)));
  el.querySelector('#set-fx')?.addEventListener('input', e => hooks.onEffects(Number((e.target as HTMLInputElement).value)));
  el.querySelector('#set-voice')?.addEventListener('input', e => setVoiceVolume(Number((e.target as HTMLInputElement).value)));
  el.querySelector('#set-vmode')?.addEventListener('change', e => setVoiceMode((e.target as HTMLSelectElement).value as VoiceMode));
  el.querySelector('#set-subs')?.addEventListener('input', e => setSubtitleScale(Number((e.target as HTMLInputElement).value)));
  el.querySelector('#set-hints')?.addEventListener('click', () => { setHints(!hintsOn()); renderSettings(hooks); });
  el.querySelector('#set-q')?.addEventListener('click', () => {
    const next: Quality = getQuality() === 'alta' ? 'baja' : 'alta';
    setQuality(next);
    location.reload();
  });
  el.querySelector('#set-ctrl')?.addEventListener('click', () => {
    const order: ControlMode[] = ['auto', 'touch', 'keyboard'];
    const next = order[(order.indexOf(getControlMode()) + 1) % order.length];
    setControlMode(next);
    renderSettings(hooks);
  });
  el.querySelector('#set-vibe')?.addEventListener('click', () => {
    const on = localStorage.getItem('sanderverse:vibrar') !== 'no';
    localStorage.setItem('sanderverse:vibrar', on ? 'no' : 'si');
    renderSettings(hooks);
  });
  el.querySelector('#set-replay')?.addEventListener('click', () => { el.hidden = true; hooks.replayIntro(); });
  el.querySelector('#set-rights')?.addEventListener('click', () => { el.hidden = true; (document.querySelector('#rights') as HTMLElement).hidden = false; });
  el.querySelector('#set-close')?.addEventListener('click', () => { el.hidden = true; });
  el.querySelector('#set-delete')?.addEventListener('click', () => { (el.querySelector('#delete-box') as HTMLElement).hidden = false; });
  el.querySelector('#delete-go')?.addEventListener('click', async () => {
    const word = (el.querySelector('#delete-word') as HTMLInputElement).value.trim();
    if (word !== t('ui.deleteWord')) return;
    await wipeLocalAccount();
    location.reload();
  });
}

function renderRights() {
  const el = document.querySelector('#rights') as HTMLElement;
  el.innerHTML = `<div class="menu-inner small sheet" style="max-height:92dvh;overflow:auto;text-align:left">
    <h2>${t('ui.rightsTitle')}</h2>
    <p><b>© 2026 Beisander Lameda (Sander) — Sanderverse. Todos os direitos reservados.</b></p>
    <p>© 2026 Beisander Lameda (Sander) — Sanderverse. All rights reserved.</p>
    <p>O jogo, a história, os personagens, o logo, a arte e a música “Sanderverse remast3r (Remix)” são de Beisander Lameda (Sander).</p>
    <p>${t('ui.tribute')}</p>
    <h3>${t('ui.tech')}</h3>
    <ul>
      <li>Three.js — MIT</li>
      <li>Vite — MIT</li>
      <li>Capacitor — MIT</li>
      <li>TypeScript — Apache-2.0</li>
      <li>Fontsource (Cinzel, Montserrat) — MIT / OFL-1.1</li>
      <li>vite-plugin-pwa / Workbox — MIT</li>
    </ul>
    <p>${tx('ui.localOnly')}</p>
    <button type="button" id="rights-close">${t('ui.close')}</button>
  </div>`;
  el.querySelector('#rights-close')?.addEventListener('click', () => { el.hidden = true; });
}

export async function wipeLocalAccount() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* */ }
  try { localStorage.removeItem(NEXT_KEY); } catch { /* */ }
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('sanderverse') || k.includes('sanderverse'))) keys.push(k);
    }
    keys.forEach(k => localStorage.removeItem(k));
  } catch { /* */ }
  try {
    const dbs = await indexedDB.databases?.();
    if (dbs) await Promise.all(dbs.map(d => d.name ? new Promise<void>((res, rej) => {
      const req = indexedDB.deleteDatabase(d.name!);
      req.onsuccess = () => res();
      req.onerror = () => rej(req.error);
      req.onblocked = () => res();
    }) : Promise.resolve()));
  } catch { /* */ }
  const cap = (window as unknown as { Capacitor?: { Plugins?: { Preferences?: { clear: () => Promise<void> } } } }).Capacitor;
  try { await cap?.Plugins?.Preferences?.clear(); } catch { /* sem plugin */ }
}

export function bootShell() {
  applyDom();
}
