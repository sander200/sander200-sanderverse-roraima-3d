import es from './es.json';
import pt from './pt.json';
import en from './en.json';
import enc from './enc.json';

Object.assign(pt, { enc: enc.pt });
Object.assign(es, { enc: enc.es });
Object.assign(en, { enc: enc.en });

export type Lang = 'es' | 'pt' | 'en';
const ALL: Record<Lang, typeof pt> = { es, pt, en };
const LANG_KEY = 'sanderverse:lang';
const LANG_SET = 'sanderverse:lang-set';

let current: Lang = 'pt';

export function detectLang(): Lang {
  const nav = (navigator.language || 'pt').toLowerCase();
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('en')) return 'en';
  return 'pt';
}

export function getLang(): Lang { return current; }

export function setLang(lang: Lang, persist = true) {
  current = lang;
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  if (persist) {
    try {
      localStorage.setItem(LANG_KEY, lang);
      localStorage.setItem(LANG_SET, '1');
    } catch { /* */ }
  }
  applyDom();
  window.dispatchEvent(new CustomEvent('sanderverse:lang'));
}

export function langChosen(): boolean {
  try { return localStorage.getItem(LANG_SET) === '1'; } catch { return false; }
}

export function bootLang() {
  let lang: Lang = detectLang();
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'es' || saved === 'pt' || saved === 'en') lang = saved;
  } catch { /* */ }
  setLang(lang, false);
}

function dig(obj: unknown, path: string): string | null {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (!cur || typeof cur !== 'object' || !(p in (cur as object))) return null;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === 'string' ? cur : null;
}

/** Tradução. Se a chave não existir, devolve fallback ou a própria chave. */
export function tx(key: string, fallback = ''): string {
  const nested = dig(ALL[current], key) ?? dig(ALL.pt, key);
  if (nested) return nested;
  if (key.startsWith('arc.') || key.startsWith('dlg.')) {
    const prefix = key.startsWith('arc.') ? 'arc' : 'dlg';
    const flat = key.slice(prefix.length + 1);
    const bag = (obj: typeof pt) => (obj as { arc?: Record<string, string>; dlg?: Record<string, string> })[prefix]?.[flat];
    const hit = bag(ALL[current]) ?? bag(ALL.pt);
    if (hit) return hit;
  }
  return fallback || key;
}

export function t(key: string): string { return tx(key); }

export function introLines(): string[] {
  const lines = (ALL[current] as { intro?: string[] }).intro;
  return lines && lines.length ? lines : (ALL.pt as { intro: string[] }).intro;
}

export function applyDom() {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (!key) return;
    el.innerHTML = t(key);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach(el => {
    const key = el.dataset.i18nAria;
    if (key) el.setAttribute('aria-label', t(key));
  });
}

export const SPEECH: Record<Lang, string> = { pt: 'pt-BR', es: 'es-ES', en: 'en-US' };
