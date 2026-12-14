/* Service worker: l'app funciona sense connexió. MAI intercepta les crides a Google Apps Script/Drive. */
const CACHE = 'margaritense-v17';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/crest-96.png', './crests/a-llubi.png','./crests/alaro.png','./crests/alcudia.png','./crests/campanet.png','./crests/consell.png','./crests/constancia.png','./crests/huialfas.png','./crests/llosetense.png','./crests/margaritense.png','./crests/montaura.png','./crests/murense.png','./crests/poblenc.png','./crests/pollenca.png','./crests/soller.png','./crests/xilvar.png'];
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
const PASS = ['script.google.com', 'script.googleusercontent.com', 'drive.google.com', 'docs.google.com', 'googleapis.com/drive', 'youtube.com', 'youtu.be', 'vimeo.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL);
    await Promise.all(CDN.map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r)).catch(() => {})));
  }));   // no s'activa sola: l'usuari decideix des de l'avís
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (PASS.some(p => (url.hostname + url.pathname).includes(p))) return;        // Drive/Apps Script: xarxa directa
  const sameOrigin = url.origin === location.origin;
  const known = sameOrigin || /cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.hostname);
  if (!known) return;
  if (req.mode === 'navigate') {                                                 // HTML: xarxa primer, còpia local si no hi ha línia
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {                                  // recursos: cache + actualització en segon pla
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
