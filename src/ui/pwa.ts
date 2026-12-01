import { registerSW } from 'virtual:pwa-register';
import { isIOS, isStandalone } from '../game/quality';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Gestión PWA completa para Web, Android y Safari en iPhone/iPad:
 * - Registra Service Worker con auto-actualización para caché offline.
 * - Captura beforeinstallprompt en Android/Chrome/Edge.
 * - En iPhone/iPad (donde Safari no permite instalador nativo), guía al usuario para
 *   «Añadir a pantalla de inicio» y jugar a pantalla completa como app instalada.
 * - Muestra estado offline/online de forma limpia.
 */
export function initPWA(onToast?: (msg: string, ms?: number) => void) {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        onToast?.('📲 Listo para jugar sin conexión en tu dispositivo.', 3800);
      },
    });
  } catch {
    // En entornos sin Service Worker disponible, continuar normalmente
  }

  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  const ios = isIOS();
  const standalone = isStandalone();
  const installBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-install-app]'));
  const modal = document.querySelector<HTMLDivElement>('#ios-install-modal');
  const modalClose = document.querySelector<HTMLButtonElement>('#ios-install-close');
  const offlineBanner = document.querySelector<HTMLDivElement>('#offline-badge');

  const syncButtons = () => {
    if (standalone) {
      installBtns.forEach(b => { b.hidden = true; });
      return;
    }
    if (deferredPrompt) {
      installBtns.forEach(b => {
        b.hidden = false;
        b.textContent = '📲 Instalar App';
      });
    } else if (ios) {
      installBtns.forEach(b => {
        b.hidden = false;
        b.textContent = '📱 Jugar como App en iPhone';
      });
    } else {
      // Navegador de escritorio sin prompt aún: ocultar para no confundir
      installBtns.forEach(b => { b.hidden = true; });
    }
  };

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    syncButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtns.forEach(b => { b.hidden = true; });
    onToast?.('✨ Sanderverse instalado en tu pantalla de inicio.', 4200);
  });

  const openIosModal = () => {
    if (!modal) return;
    modal.hidden = false;
  };

  const closeIosModal = () => {
    if (!modal) return;
    modal.hidden = true;
  };

  modalClose?.addEventListener('click', closeIosModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeIosModal();
  });

  installBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      if (deferredPrompt) {
        await deferredPrompt.prompt();
        const res = await deferredPrompt.userChoice;
        if (res.outcome === 'accepted') {
          deferredPrompt = null;
          syncButtons();
        }
      } else if (ios) {
        openIosModal();
      }
    });
  });

  const syncOnline = () => {
    if (!offlineBanner) return;
    offlineBanner.hidden = navigator.onLine;
  };
  window.addEventListener('online', () => {
    syncOnline();
    onToast?.('🌐 Conexión restablecida.', 2600);
  });
  window.addEventListener('offline', () => {
    syncOnline();
    onToast?.('📡 Modo sin conexión activo · tu progreso se guarda localmente.', 4200);
  });

  syncButtons();
  syncOnline();

  // Sugerencia suave en iPhone cuando se abre en Safari (una sola vez por sesión)
  if (ios && !standalone && !sessionStorage.getItem('sv:ios_tip')) {
    sessionStorage.setItem('sv:ios_tip', '1');
    setTimeout(() => {
      onToast?.('📱 En iPhone puedes añadir Sanderverse a tu pantalla de inicio para jugar a pantalla completa.', 5600);
    }, 3200);
  }
}
