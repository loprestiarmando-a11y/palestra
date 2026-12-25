// Controlli per il funzionamento offline e la pubblicazione su GitHub Pages.
import { test, vero } from './mini-test.js';

const sw = await (await fetch('../sw.js')).text();
const elencoSW = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter((f) => f !== '');
const esistono = await Promise.all(elencoSW.map(async (f) => [f, (await fetch(`../${f}`)).ok]));
const manifest = await (await fetch('../manifest.json')).json();
const index = await (await fetch('../index.html')).text();

// Tutti i file .js dell'app (raccolti seguendo gli import a partire da app.js)
async function moduli(percorso, visti = new Set()) {
  if (visti.has(percorso)) return visti;
  visti.add(percorso);
  const testo = await (await fetch(`../${percorso}`)).text();
  const cartella = percorso.split('/').slice(0, -1).join('/');
  for (const m of testo.matchAll(/from\s+'(\.\.?\/[^']+)'/g)) {
    const parti = `${cartella}/${m[1]}`.split('/');
    const norm = [];
    for (const p of parti) {
      if (p === '.' || p === '') continue;
      if (p === '..') norm.pop(); else norm.push(p);
    }
    await moduli(norm.join('/'), visti);
  }
  return visti;
}
const tuttiIModuli = [...(await moduli('js/app.js'))];

test('ogni file elencato nel service worker esiste', () => {
  for (const [f, ok] of esistono) vero(ok, `manca ${f}`);
});

test('ogni modulo JavaScript usato dall\'app è salvato per l\'uso offline', () => {
  for (const m of tuttiIModuli) vero(elencoSW.includes(m), `${m} non è in sw.js`);
});

test('il manifest ha nome, avvio relativo e icone 192 e 512', () => {
  vero(manifest.name && manifest.short_name);
  vero(manifest.start_url.startsWith('./'), 'start_url deve essere relativo');
  vero(manifest.icons.some((i) => i.sizes === '192x192') && manifest.icons.some((i) => i.sizes === '512x512'));
  vero(manifest.display === 'standalone');
});

test('nessun percorso assoluto (che si romperebbe su GitHub Pages)', () => {
  vero(!/(href|src)="\/(?!\/)/.test(index), 'index.html contiene un percorso che inizia con /');
  for (const i of manifest.icons) vero(i.src.startsWith('./'), i.src);
});

const elencoFile = sw.slice(sw.indexOf('const FILE = ['), sw.indexOf('];'));
const nomi = [...elencoFile.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]);
const contenuti = await Promise.all(nomi.map(async (f) => new Uint8Array(await (await fetch(`../${f}`, { cache: 'no-store' })).arrayBuffer())));
const tutto = new Uint8Array(contenuti.reduce((t, c) => t + c.length, 0));
contenuti.reduce((dove, c) => { tutto.set(c, dove); return dove + c.length; }, 0);
const impronta = [...new Uint8Array(await crypto.subtle.digest('SHA-256', tutto))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);

test('l\'impronta della versione è aggiornata (lancia: python tools/aggiorna-versione.py)', () => {
  vero(sw.includes(`const IMPRONTA = '${impronta}'`), `in sw.js manca ${impronta}`);
});
