import { isIOS, isStandalone } from '../game/quality';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Gestión PWA completa para Web, Android y Safari en iPhone/iPad:
 * - Limpia cualquier Service Worker antiguo que pueda bloquear el iframe de vista previa.
 * - Captura beforeinstallprompt en Android/Chrome/Edge.
 * - En iPhone/iPad, guía al usuario para «Añadir a pantalla de inicio».
 */
export function initPWA(onToast?: (msg: string, ms?: number) => void) {
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => {
        for (const r of regs) r.unregister();
      }).catch(() => {});
    }
    if ('caches' in window) {
      caches.keys().then(keys => {
        for (const k of keys) caches.delete(k);
      }).catch(() => {});
    }
  } catch {
    // Continuar normalmente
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
