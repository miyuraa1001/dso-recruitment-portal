/**
 * HRD Portal PWA Installer & Service Worker Registration
 * Mendukung instalasi aplikasi di Desktop (Chrome/Edge), Android, dan iOS Safari.
 */

function isRunningStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWebkit = /WebKit/i.test(ua);
  const isNotCriOS = !/CriOS|FxiOS|EdgiOS/i.test(ua);
  return isIos && isWebkit && isNotCriOS;
}

/**
 * Mendaftarkan Service Worker terisolasi (/hrd-portal) dan mengaktifkan tombol Install App.
 *
 * @param {{
 *   installButton: HTMLButtonElement | null,
 *   iosModal: HTMLElement | null
 * }} elements
 */
export function initHrdPwa({ installButton, iosModal }) {
  // 1. Registrasi Service Worker khusus scope /hrd-portal
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw-hrd.js', { scope: '/hrd-portal' })
        .catch(() => {
          // Abaikan jika browser membatasi SW (misal mode incognito tertentu)
        });
    });
  }

  if (!installButton || isRunningStandalone()) {
    return;
  }

  let deferredPrompt = null;

  const hideInstallButton = () => {
    installButton.hidden = true;
    deferredPrompt = null;
  };

  // 2. Chrome / Edge Desktop & Android: Tangkap beforeinstallprompt
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    installButton.hidden = false;
  });

  window.addEventListener('appinstalled', hideInstallButton);

  // 3. iOS Safari: Tampilkan tombol Install App untuk membuka panduan Add to Home Screen
  if (isIosSafari()) {
    installButton.hidden = false;
  }

  installButton.addEventListener('click', async () => {
    if (deferredPrompt) {
      installButton.disabled = true;
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          hideInstallButton();
        }
      } finally {
        installButton.disabled = false;
      }
      return;
    }

    if (isIosSafari() && iosModal) {
      iosModal.hidden = false;
    }
  });

  if (iosModal) {
    iosModal.querySelectorAll('[data-close-ios]').forEach((btn) => {
      btn.addEventListener('click', () => {
        iosModal.hidden = true;
      });
    });
  }
}
