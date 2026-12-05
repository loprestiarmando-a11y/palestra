// sw.js — "service worker": salva i file dell'app nel dispositivo così funziona anche senza internet.
// Strategia "prima la rete": con internet si usano sempre i file aggiornati (e se ne salva una copia);
// senza rete, o se la rete non risponde entro 3 secondi, si usa la copia salvata.
// Se aggiungi un file all'app, aggiungilo anche a FILE (un test in tests/ lo controlla).

const CACHE = 'palestra-v3';
const ATTESA_RETE_MS = 3000;

const FILE = [
  './',
  './index.html',
  './manifest.json',
  './data/linee-guida.json',
  './css/style.css',
  './js/app.js',
  './js/alimentazione.js',
  './js/backup.js',
  './js/diario.js',
  './js/grafico.js',
  './js/motore-scheda.js',
  './js/nutrizione.js',
  './js/questionario.js',
  './js/regole.js',
  './js/scheda.js',
  './js/sicurezza.js',
  './js/storage.js',
  './js/timer.js',
  './js/util.js',
  './js/perche.js',
  './js/immagini.js',
  './js/data/immagini.js',
  './js/data/passi-esercizi.js',
  './js/data/alimenti.js',
  './js/data/esercizi.js',
  './js/data/opzioni.js',
  './icons/icona-192.png',
  './icons/icona-512.png',
  './icons/icona-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILE.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  // elimina le copie di versioni vecchie
  evento.waitUntil(
    caches.keys()
      .then((nomi) => Promise.all(nomi.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  const url = new URL(richiesta.url);
  // solo file dell'app; la pagina dei test va sempre letta dalla rete
  if (richiesta.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/tests/')) return;
  evento.respondWith(rispondi(evento.request));
});

async function rispondi(richiesta) {
  const cache = await caches.open(CACHE);
  try {
    // "no-cache": chiede sempre al server se il file è cambiato (evita copie vecchie del browser)
    // (per l'apertura della pagina il browser non permette opzioni sulla richiesta originale: si usa l'indirizzo)
    const rete = richiesta.mode === 'navigate'
      ? fetch(richiesta.url, { cache: 'no-cache', credentials: 'same-origin' })
      : fetch(richiesta, { cache: 'no-cache' });
    const risposta = await conLimite(rete, ATTESA_RETE_MS);
    if (risposta.ok) cache.put(richiesta, risposta.clone());
    return risposta;
  } catch {
    const salvata = await cache.match(richiesta, { ignoreSearch: true });
    if (salvata) return salvata;
    if (richiesta.mode === 'navigate') return cache.match('./index.html');
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

function conLimite(promessa, ms) {
  return new Promise((ok, ko) => {
    const t = setTimeout(() => ko(new Error('rete lenta')), ms);
    promessa.then((r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); ko(e); });
  });
}
