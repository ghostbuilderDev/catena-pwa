/* PEC 0.6.0 — Chaque génération utilise ses propres URL et son cache. */
const VERSION="pec-pwa-0.6.0-studio";
const SHELL=["./","./index.html","./styles.css","./drawing.js","./model.js","./field.js","./workbench.js","./app.js","./concepteur.html","./coordination.html","./pwa.js","./manifest.webmanifest","./assets/icon-192.png","./assets/icon-512.png","./pdfjs/pdf.min.mjs","./pdfjs/pdf.worker.min.mjs"];
const root = self.registration.scope;
const urlFor = path => new URL(path, root).href;
const tagged = path => /\.(css|js|webmanifest)$/.test(path) || path==='./assets/icon-192.png';
const files = SHELL.filter(path => path !== './').map(path => urlFor(path + (tagged(path) ? '?v=060' : '')));
const main = urlFor('./index.html');
const docPaths = new Set([root,main,urlFor('./concepteur.html'),urlFor('./coordination.html')]);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  await cache.addAll(files.map(u=>new Request(u,{cache:'reload'})));
  // Une ancienne page HTML ne doit jamais être promue dans le nouveau cache.
  const page = await cache.match(main);
  if (!page || !(await page.text()).includes('app.js?v=060')) throw Error('Déploiement PEC incomplet');
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  await Promise.all(['pec-pwa-0.3.0-coordination','pec-pwa-0.4.0-studio','pec-pwa-0.4.1-studio','pec-pwa-0.5.0-studio'].map(key=>caches.delete(key)));
})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(root)) return;
  const url = new URL(req.url);
  const path = url.origin + url.pathname;
  if (req.mode === 'navigate' && docPaths.has(path)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(req,{cache:'no-store'});
        if (response.ok) return response;
      } catch {}
      const cache = await caches.open(VERSION);
      return (await cache.match(main)) || Response.error();
    })());
    return;
  }
  // Aucun accès à l’API, aux brouillons ou aux fichiers de l’utilisateur.
  if (!files.includes(req.url)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(VERSION);
    return (await cache.match(req)) || fetch(req);
  })());
});
