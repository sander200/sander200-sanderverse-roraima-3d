import { getLang, SPEECH, tx } from '../i18n';

export type VoiceMode = 'recorded' | 'tts' | 'off';
const MODE_KEY = 'sanderverse:vozes-modo';
const VOL_KEY = 'sanderverse:vozes-vol';

let mode: VoiceMode = 'recorded';
let volume = 0.85;
let current: HTMLAudioElement | null = null;
let subScale = 1;

export function loadVoicePrefs() {
  try {
    const m = localStorage.getItem(MODE_KEY);
    if (m === 'recorded' || m === 'tts' || m === 'off') mode = m;
    const v = localStorage.getItem(VOL_KEY);
    if (v !== null) volume = Math.max(0, Math.min(1, Number(v) || 0));
    const s = localStorage.getItem('sanderverse:legendas');
    if (s !== null) subScale = Math.max(0.8, Math.min(1.6, Number(s) || 1));
  } catch { /* */ }
}

export function setVoiceMode(m: VoiceMode) {
  mode = m;
  try { localStorage.setItem(MODE_KEY, m); } catch { /* */ }
  if (m === 'off') stopVoice();
}

export function setVoiceVolume(v: number) {
  volume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* */ }
  if (current) current.volume = volume;
}

export function setSubtitleScale(v: number) {
  subScale = Math.max(0.8, Math.min(1.6, v));
  try { localStorage.setItem('sanderverse:legendas', String(subScale)); } catch { /* */ }
  const el = document.querySelector('#subs') as HTMLElement | null;
  if (el) el.style.fontSize = `${15 * subScale}px`;
}

export function getVoiceMode() { return mode; }
export function getVoiceVolume() { return volume; }

function showSub(html: string) {
  const el = document.querySelector('#subs') as HTMLElement | null;
  if (!el) return;
  el.hidden = false;
  el.innerHTML = html;
  el.style.fontSize = `${15 * subScale}px`;
}

export function stopVoice() {
  current?.pause();
  current = null;
  window.speechSynthesis?.cancel();
}

function tts(text: string) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ' '));
  u.lang = SPEECH[getLang()];
  u.volume = Math.max(0.15, volume);
  u.rate = 0.92; // um pouco mais lento para clareza
  window.speechSynthesis.speak(u);
}

async function tryFile(id: string): Promise<boolean> {
  if (!id) return false;
  const url = `./audio/voices/${getLang()}/${id}.mp3`;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) return false;
  } catch { return false; }
  stopVoice();
  const audio = new Audio(url);
  audio.volume = Math.max(0.1, volume); // mínimo audível
  current = audio;
  try {
    await audio.play();
    return true;
  } catch (e) {
    console.warn('[voice] play failed', id, e);
    return false;
  }
}

/** Legenda sempre. Áudio gravado se existir; senão TTS, conforme o modo. */
export async function speak(id: string, text: string) {
  showSub(text);
  if (mode === 'off' || volume <= 0.01) return;
  if (mode === 'recorded') {
    const ok = await tryFile(id);
    if (ok) return;
    tts(text);
    return;
  }
  if (mode === 'tts') tts(text);
}

export function subtitleHint() {
  return tx('ui.subs');
}
