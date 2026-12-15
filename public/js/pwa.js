/**
 * pwa.js - LECO-LINK TP.HCM Progressive Web App Registration & Smart Install Prompt
 */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  let deferredPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  function showInstallButtons() {
    document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
      btn.hidden = false;
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone) {
      showInstallButtons();
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
      btn.hidden = true;
    });
  });

  document.addEventListener('DOMContentLoaded', () => {
    // On iOS Safari (not yet standalone), reveal the install guide button inside the mobile sidebar drawer
    if (isIos && !isStandalone) {
      showInstallButtons();
    }

    document.querySelectorAll('[data-pwa-install]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try { await deferredPrompt.userChoice; } catch (_) {}
          deferredPrompt = null;
          return;
        }
        if (isIos) {
          alert('Để cài ứng dụng LECO-LINK trên iPhone / iPad:\n1. Bấm biểu tượng Chia sẻ (ô vuông có mũi tên lên ↑) ở thanh trình duyệt Safari.\n2. Chọn "Thêm vào MH chính" (Add to Home Screen).\n3. Bấm "Thêm" để dùng như App!');
        }
      });
    });
  });
})();
