/* PEC 0.4.1 — Installation proposée uniquement à la demande de l’utilisateur. */
(() => {
  'use strict';
  const panel = document.getElementById('install-panel');
  const button = document.getElementById('pwa-install');
  const guide = document.getElementById('install-guide');
  const boot = document.getElementById('boot-state');
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  let promptEvent = null;
  let installed = standalone();
  let dismissed = false;
  const show = () => {
    panel.hidden = installed || dismissed || (!mobile && !promptEvent && !new URLSearchParams(location.search).has('installer'));
  };
  show();
  document.getElementById('hide-install').onclick = () => {
    dismissed = true;
    show();
  };
  function help() {
    document.getElementById('install-instructions').textContent = installed || standalone()
      ? 'PEC est déjà ouverte en mode application.'
      : /iPhone|iPad/i.test(navigator.userAgent)
        ? 'Dans Safari, sélectionne Partager puis Sur l’écran d’accueil.'
        : mobile
          ? 'Ouvre cette page dans Chrome. Dans le menu ⋮, choisis « Installer et créer un raccourci » ou « Ajouter à l’écran d’accueil », puis « Installer ».'
          : 'Dans Chrome, utilise l’icône d’installation dans la barre d’adresse ou l’option d’installation du menu ⋮.';
    if (!guide.open) guide.showModal();
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    promptEvent = e;
    if (guide.open) guide.close();
    show();
  });
  button.onclick = async () => {
    if (!promptEvent || installed || standalone()) return help();
    const event = promptEvent;
    promptEvent = null;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') panel.hidden = true;
    } catch { help(); }
  };
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    if (guide.open) guide.close();
    show();
  });
  setTimeout(() => {
    if (boot.hidden) return;
    boot.firstChild.textContent = 'Chargement incomplet. Vérifie ta connexion puis ';
    boot.querySelector('a').href = './index.html?installer=041&relancer=' + Date.now();
  }, 8000);
  if (!isSecureContext || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'}).then(reg => {
    // Une mise à jour déjà en attente doit pouvoir remplacer l’ancien cache.
    reg.waiting?.postMessage({type:'SKIP_WAITING'});
    window.addEventListener('focus', () => reg.update().catch(() => {}));
  }).catch(() => {
    if (!standalone()) {
      panel.querySelector('small').textContent = 'Mode hors ligne indisponible';
    }
  });
})();
