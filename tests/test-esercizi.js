import { test, vero, uguale } from './mini-test.js';
import { ESERCIZI, MUSCOLI, esercizio, ESERCIZI_EQUILIBRIO } from '../js/data/esercizi.js';
import { PASSI } from '../js/data/passi-esercizi.js';
import { IMMAGINI } from '../js/data/immagini.js';
import { fileImmagine } from '../js/immagini.js';
import { ATTREZZI, ZONE_DOLORE } from '../js/data/opzioni.js';

const idMuscoli = MUSCOLI.map((m) => m.id);
const idAttrezzi = ATTREZZI.map((a) => a.id);
const idZone = ZONE_DOLORE.map((z) => z.id);

test('ci sono circa 60 esercizi o più', () => {
  vero(ESERCIZI.length >= 60, `sono ${ESERCIZI.length}`);
});

test('gli id sono tutti diversi', () => {
  uguale(new Set(ESERCIZI.map((e) => e.id)).size, ESERCIZI.length);
});

test('ogni esercizio ha tutti i campi compilati', () => {
  for (const e of ESERCIZI) {
    vero(e.nome && e.descrizione && e.schema, `${e.id}: testo mancante`);
    vero(e.primari.length > 0, `${e.id}: nessun muscolo principale`);
    vero(Array.isArray(e.secondari), `${e.id}: secondari`);
    vero(['multi', 'mono'].includes(e.tipo), `${e.id}: tipo`);
    vero(e.attrezzi.length > 0, `${e.id}: attrezzi`);
    vero(Array.isArray(e.articolazioni), `${e.id}: articolazioni`);
    vero([1, 2, 3].includes(e.difficolta), `${e.id}: difficoltà`);
    vero(e.errori.length > 0, `${e.id}: errori comuni`);
    vero(Array.isArray(e.alternative), `${e.id}: alternative`);
  }
});

test('muscoli, attrezzi e articolazioni usano solo id conosciuti', () => {
  for (const e of ESERCIZI) {
    for (const m of [...e.primari, ...e.secondari]) vero(idMuscoli.includes(m), `${e.id}: muscolo ${m}`);
    for (const a of e.attrezzi) vero(idAttrezzi.includes(a), `${e.id}: attrezzo ${a}`);
    for (const z of e.articolazioni) vero(idZone.includes(z), `${e.id}: zona ${z}`);
  }
});

test('le alternative esistono e lavorano lo stesso muscolo', () => {
  for (const e of ESERCIZI) {
    for (const id of e.alternative) {
      const a = esercizio(id);
      vero(a, `${e.id}: alternativa ${id} inesistente`);
      vero(a.primari[0] === e.primari[0], `${e.id} → ${id}: muscolo diverso`);
    }
  }
});

test('per ogni gruppo muscolare c\'è un esercizio a corpo libero o con soli manubri', () => {
  for (const m of idMuscoli) {
    const ok = ESERCIZI.some((e) => e.primari.includes(m)
      && e.attrezzi.every((a) => a === 'corpo_libero' || a === 'manubri'));
    vero(ok, `manca per ${m}`);
  }
});

test('per ogni gruppo muscolare c\'è un esercizio a SOLO corpo libero', () => {
  for (const m of idMuscoli) {
    if (m === 'bicipiti') continue; // senza attrezzi i bicipiti lavorano nei rematori (come secondari)
    vero(ESERCIZI.some((e) => e.primari.includes(m) && e.attrezzi.every((a) => a === 'corpo_libero')), `manca per ${m}`);
  }
});

test('per ogni gruppo muscolare c\'è almeno un esercizio senza articolazioni a rischio comuni', () => {
  // utile quando l'utente ha dolori: deve restare almeno un'opzione
  for (const m of idMuscoli) {
    vero(ESERCIZI.some((e) => e.primari.includes(m) && !e.articolazioni.includes('schiena')), `${m}: tutti caricano la schiena`);
  }
});

test('ogni esercizio ha 3–5 passaggi di esecuzione', () => {
  for (const e of ESERCIZI) {
    const passi = PASSI[e.id];
    vero(Array.isArray(passi) && passi.length >= 3 && passi.length <= 5, `${e.id}: ${passi?.length ?? 0} passi`);
  }
  for (const id of Object.keys(PASSI)) vero(esercizio(id), `passi per un esercizio inesistente: ${id}`);
});

test('esercizi di equilibrio completi', () => {
  vero(ESERCIZI_EQUILIBRIO.length >= 3);
  for (const e of ESERCIZI_EQUILIBRIO) vero(e.nome && e.durata && e.passi.length >= 3, e.id);
});

const swTesto = await (await fetch('../sw.js', { cache: 'no-store' })).text();
const immaginiEsistenti = await Promise.all(Object.keys(IMMAGINI).flatMap((id) => [1, 2].map(async (n) => {
  const f = fileImmagine(id, n);
  return [f, (await fetch(`../${f}`, { method: 'HEAD', cache: 'no-store' })).ok];
})));

test('disegni del movimento: esistono, hanno autore e licenza e sono salvati per l’uso offline', () => {
  vero(Object.keys(IMMAGINI).length >= 30, `${Object.keys(IMMAGINI).length}`);
  for (const [id, info] of Object.entries(IMMAGINI)) {
    vero(esercizio(id), `immagine per esercizio inesistente: ${id}`);
    vero(info.autore && info.licenza && info.immagini.length === 2, id);
    for (const im of info.immagini) vero(im.pagina.startsWith('https://commons.wikimedia.org/'), `${id}: link d'origine`);
  }
  for (const [f, ok] of immaginiEsistenti) {
    vero(ok, `manca ${f}`);
    vero(swTesto.includes(`'./${f}'`), `${f} non è in sw.js`);
  }
});
