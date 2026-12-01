// Ajustes de calidad y controles: detecta móvil/iPhone/tablet y permite elegir calidad y modo de control.
const KEY = 'sanderverse:calidad';
const CTRL_KEY = 'sanderverse:controles';

export type Quality = 'alta' | 'baja';
export type ControlMode = 'auto' | 'touch' | 'keyboard';

export const isIOS = (): boolean =>
  /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

export const isTouchDevice = (): boolean =>
  new URLSearchParams(location.search).has('touch') ||
  window.matchMedia?.('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;

export function getControlMode(): ControlMode {
  const q = new URLSearchParams(location.search).get('controles');
  if (q === 'auto' || q === 'touch' || q === 'keyboard') return q;
  try {
    const s = localStorage.getItem(CTRL_KEY);
    if (s === 'auto' || s === 'touch' || s === 'keyboard') return s;
  } catch { /* */ }
  return 'auto';
}

export function setControlMode(m: ControlMode) {
  try { localStorage.setItem(CTRL_KEY, m); } catch { /* */ }
}

export const isTouch = (): boolean => {
  const mode = getControlMode();
  if (mode === 'touch') return true;
  if (mode === 'keyboard') return false;
  return isTouchDevice();
};

export const isNative = (): boolean =>
  !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();

export function getQuality(): Quality {
  const q = new URLSearchParams(location.search).get('calidad');
  if (q === 'alta' || q === 'baja') return q;
  try {
    const s = localStorage.getItem(KEY);
    if (s === 'alta' || s === 'baja') return s;
  } catch { /* */ }
  return isTouchDevice() || isNative() ? 'baja' : 'alta';
}

export function setQuality(q: Quality) {
  try { localStorage.setItem(KEY, q); } catch { /* */ }
}

export function qualitySettings(q: Quality) {
  const ios = isIOS();
  if (q === 'alta') {
    return {
      pixelRatio: Math.min(window.devicePixelRatio || 1, ios ? 1.5 : 2),
      antialias: true,
      shadows: ios ? 1024 : 2048,
      terrainSeg: ios ? 240 : 320,
      vegetation: ios ? 0.72 : 1,
      rain: ios ? 1400 : 2200,
      mist: ios ? 200 : 300,
      far: 950,
    };
  }
  return {
    pixelRatio: Math.min(window.devicePixelRatio || 1, ios ? 1.35 : 1.25),
    antialias: false,
    shadows: 1024,
    terrainSeg: 200,
    vegetation: 0.55,
    rain: 900,
    mist: 140,
    far: 800,
  };
}
