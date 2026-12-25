// sw.js — "service worker": salva i file dell'app nel dispositivo così funziona anche senza internet.
// Strategia "prima la rete": con internet si usano sempre i file aggiornati (e se ne salva una copia);
// senza rete, o se la rete non risponde entro 3 secondi, si usa la copia salvata.
// In palestra il segnale è spesso debole: dopo un'attesa a vuoto, per un po' si usano SUBITO le copie salvate
// (altrimenti ogni file aspetterebbe i suoi 3 secondi). I disegni e MediaPipe non cambiano: sempre prima la copia.
// Se aggiungi un file all'app, aggiungilo anche a FILE (un test in tests/ lo controlla).

const CACHE = 'palestra-v11';
// I file di MediaPipe (vendor/mediapipe, ~15 MB) NON sono in elenco: si scaricano solo se usi l'Analisi video
// e da quel momento restano salvati automaticamente (vedi "rispondi" più sotto).
const ATTESA_RETE_MS = 3000;
const PAUSA_RETE_MS = 30000;
// cache a parte, che resta quando esce una versione nuova dell'app: così i 15 MB non si riscaricano
const CACHE_VIDEO = 'palestra-mediapipe-0.10.14';
let reteLentaFino = 0;

const FILE = [
  './',
  './index.html',
  './manifest.json',
  './data/linee-guida.json',
  './css/style.css',
  './js/app.js',
  './js/alimentazione.js',
  './js/allenamento.js',
  './js/catalogo.js',
  './js/oggi.js',
  './js/progressione.js',
  './js/statistiche.js',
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
  './js/video.js',
  './js/analisi-curl.js',
  './js/perche.js',
  './js/immagini.js',
  './js/icone.js',
  './js/data/immagini.js',
  './js/data/passi-esercizi.js',
  './js/data/alimenti.js',
  './js/data/esercizi.js',
  './js/data/opzioni.js',
  './img/esercizi/affondi_man-1.png',
  './img/esercizi/affondi_man-2.png',
  './img/esercizi/alzate_laterali_man-1.png',
  './img/esercizi/alzate_laterali_man-2.png',
  './img/esercizi/alzate_posteriori_man-1.png',
  './img/esercizi/alzate_posteriori_man-2.png',
  './img/esercizi/calf_macchina-1.png',
  './img/esercizi/calf_macchina-2.png',
  './img/esercizi/chest_press-1.png',
  './img/esercizi/chest_press-2.png',
  './img/esercizi/croci_cavi-1.png',
  './img/esercizi/croci_cavi-2.png',
  './img/esercizi/croci_man-1.png',
  './img/esercizi/croci_man-2.png',
  './img/esercizi/crunch-1.png',
  './img/esercizi/crunch-2.png',
  './img/esercizi/curl_bil-1.png',
  './img/esercizi/curl_bil-2.png',
  './img/esercizi/curl_cavo-1.png',
  './img/esercizi/curl_cavo-2.png',
  './img/esercizi/curl_elastico-1.png',
  './img/esercizi/curl_elastico-2.png',
  './img/esercizi/curl_man-1.png',
  './img/esercizi/curl_man-2.png',
  './img/esercizi/curl_martello-1.png',
  './img/esercizi/curl_martello-2.png',
  './img/esercizi/dip_panca-1.png',
  './img/esercizi/dip_panca-2.png',
  './img/esercizi/estensioni_sopra_testa-1.png',
  './img/esercizi/estensioni_sopra_testa-2.png',
  './img/esercizi/french_press_man-1.png',
  './img/esercizi/french_press_man-2.png',
  './img/esercizi/iperestensioni-1.png',
  './img/esercizi/iperestensioni-2.png',
  './img/esercizi/lat_machine-1.png',
  './img/esercizi/lat_machine-2.png',
  './img/esercizi/leg_curl-1.png',
  './img/esercizi/leg_curl-2.png',
  './img/esercizi/leg_extension-1.png',
  './img/esercizi/leg_extension-2.png',
  './img/esercizi/lento_man-1.png',
  './img/esercizi/lento_man-2.png',
  './img/esercizi/panca_inclinata_bil-1.png',
  './img/esercizi/panca_inclinata_bil-2.png',
  './img/esercizi/panca_inclinata_man-1.png',
  './img/esercizi/panca_inclinata_man-2.png',
  './img/esercizi/panca_piana_bil-1.png',
  './img/esercizi/panca_piana_bil-2.png',
  './img/esercizi/panca_piana_man-1.png',
  './img/esercizi/panca_piana_man-2.png',
  './img/esercizi/panca_stretta-1.png',
  './img/esercizi/panca_stretta-2.png',
  './img/esercizi/pec_deck-1.png',
  './img/esercizi/pec_deck-2.png',
  './img/esercizi/piegamenti-1.png',
  './img/esercizi/piegamenti-2.png',
  './img/esercizi/piegamenti_stretti-1.png',
  './img/esercizi/piegamenti_stretti-2.png',
  './img/esercizi/ponte_glutei-1.png',
  './img/esercizi/ponte_glutei-2.png',
  './img/esercizi/pulley-1.png',
  './img/esercizi/pulley-2.png',
  './img/esercizi/pullover_man-1.png',
  './img/esercizi/pullover_man-2.png',
  './img/esercizi/pushdown_cavo-1.png',
  './img/esercizi/pushdown_cavo-2.png',
  './img/esercizi/rematore_inverso-1.png',
  './img/esercizi/rematore_inverso-2.png',
  './img/esercizi/shoulder_press-1.png',
  './img/esercizi/shoulder_press-2.png',
  './img/esercizi/stacco_bil-1.png',
  './img/esercizi/stacco_bil-2.png',
  './img/esercizi/stacco_rumeno_bil-1.png',
  './img/esercizi/stacco_rumeno_bil-2.png',
  './img/esercizi/stacco_rumeno_man-1.png',
  './img/esercizi/stacco_rumeno_man-2.png',
  './img/esercizi/step_up_man-1.png',
  './img/esercizi/step_up_man-2.png',
  './img/esercizi/trazioni-1.png',
  './img/esercizi/trazioni-2.png',
  './img/esercizi/trazioni_supine-1.png',
  './img/esercizi/trazioni_supine-2.png',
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
      .then((nomi) => Promise.all(nomi.filter((n) => n !== CACHE && n !== CACHE_VIDEO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  const url = new URL(richiesta.url);
  if (richiesta.method !== 'GET' || url.origin !== self.location.origin) return;
  // la pagina dei test e i suoi file vanno sempre letti freschi dalla rete (mai copie salvate)
  if (url.pathname.includes('/tests/')) {
    evento.respondWith(fetch(richiesta, { cache: 'no-store' }));
    return;
  }
  evento.respondWith(rispondi(evento.request));
});

async function rispondi(richiesta) {
  const video = richiesta.url.includes('/vendor/mediapipe/');
  const cache = await caches.open(video ? CACHE_VIDEO : CACHE);
  const fisso = video || richiesta.url.includes('/img/') || richiesta.url.includes('/icons/');
  if (fisso || Date.now() < reteLentaFino) {
    const copia = await cache.match(richiesta, { ignoreSearch: true });
    if (copia) return copia;
    if (video) {
      // file grandi: nessun limite di tempo
      const risposta = await fetch(richiesta);
      if (risposta.ok) cache.put(richiesta, risposta.clone());
      return risposta;
    }
  }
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
    reteLentaFino = Date.now() + PAUSA_RETE_MS;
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
