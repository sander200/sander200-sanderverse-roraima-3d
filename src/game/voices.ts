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

const CHAR_VOICE: Record<string, { pitch: number; rate: number }> = {
  sander: { pitch: 0.95, rate: 0.95 },
  nayara: { pitch: 1.12, rate: 0.98 },
  ramon: { pitch: 0.82, rate: 0.88 },
  abuelo: { pitch: 0.80, rate: 0.86 },
  luna: { pitch: 1.18, rate: 1.02 },
  montiel: { pitch: 0.92, rate: 0.94 },
  caiman: { pitch: 0.75, rate: 0.90 },
  ernesto: { pitch: 0.88, rate: 0.93 },
  krim: { pitch: 1.05, rate: 0.97 },
  barbara: { pitch: 0.88, rate: 0.90 },   // voz madura, mística
  donabarbara: { pitch: 0.88, rate: 0.90 },
  sabio: { pitch: 1.25, rate: 1.05 },     // menino
  bei: { pitch: 1.22, rate: 1.04 },
  lucha: { pitch: 1.08, rate: 0.96 },
  kai: { pitch: 1.15, rate: 1.00 },
  default: { pitch: 1.0, rate: 0.94 },
};

function tts(text: string, who?: string) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ' '));
  u.lang = SPEECH[getLang()];
  u.volume = Math.max(0.15, volume);
  const key = (who || '').toLowerCase().replace(/[^a-z]/g, '');
  const v = CHAR_VOICE[key] || CHAR_VOICE.default;
  u.pitch = v.pitch;
  u.rate = v.rate;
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

const CHAR_ALIAS: Record<string, string> = {
  abuelo: 'ramon', ramón: 'ramon', 'ramon': 'ramon',
  barbara: 'barbara', 'bárbara': 'barbara', donabarbara: 'barbara'
};

/** Constrói lista de fallbacks do mais específico ao genérico. */
function buildFallbacks(id: string, who?: string): string[] {
  const list: string[] = [];
  if (id) list.push(id);
  const raw = (who || '').toLowerCase().replace(/[^a-z]/g, '');
  const char = CHAR_ALIAS[raw] || raw;
  if (char) {
    // ordem: estado neutro → emoções comuns → genérico
    list.push(
      `${char}.s0`,
      `${char}.m.happy`,
      `${char}.m.worried`,
      `${char}.m.sad`,
      `${char}.c1`,
    );
  }
  return [...new Set(list)];
}

/** Legenda sempre. Áudio gravado se existir; senão TTS, conforme o modo. */
export async function speak(id: string, text: string, who?: string) {
  showSub(text);
  if (mode === 'off' || volume <= 0.01) return;

  if (mode === 'recorded') {
    const candidates = buildFallbacks(id, who);
    for (const cand of candidates) {
      if (await tryFile(cand)) return;
    }
    tts(text, who);
    return;
  }
  if (mode === 'tts') tts(text, who);
}

export function subtitleHint() {
  return tx('ui.subs');
}
