// Controlla la knowledge base: ogni regola ha tutti i campi e fonti esistenti e complete.
import { test, vero, uguale } from './mini-test.js';
import { REGOLE, LINEE_GUIDA, regola, fonte } from '../js/regole.js';

const AFFIDABILITA = ['verificato', 'scelta', 'debole', 'pratico'];

test('la knowledge base ha versione, fonti e regole', () => {
  vero(LINEE_GUIDA.versione && Object.keys(LINEE_GUIDA.fonti).length > 10 && LINEE_GUIDA.regole.length > 40);
});

test('gli id delle regole sono tutti diversi', () => {
  const ids = LINEE_GUIDA.regole.map((r) => r.id);
  uguale(new Set(ids).size, ids.length);
});

for (const r of LINEE_GUIDA.regole) {
  test(`${r.id}: campi completi`, () => {
    vero(r.valore !== undefined && r.valore !== null, 'valore');
    vero(typeof r.unita === 'string' && r.unita.length > 0, 'unità');
    vero(typeof r.siApplicaA === 'string' && r.siApplicaA.length > 0, 'a chi si applica');
    vero(typeof r.spiegazione === 'string' && r.spiegazione.length > 20, 'spiegazione');
    vero(AFFIDABILITA.includes(r.affidabilita), `affidabilità "${r.affidabilita}"`);
    vero(Array.isArray(r.fonti), 'fonti');
    // solo i dati "pratici" possono non avere una fonte scientifica
    if (r.affidabilita !== 'pratico') vero(r.fonti.length > 0, 'manca la fonte');
    for (const f of r.fonti) vero(fonte(f), `fonte "${f}" inesistente`);
  });
}

for (const [chiave, f] of Object.entries(LINEE_GUIDA.fonti)) {
  test(`fonte ${chiave}: titolo, autori, anno e DOI o link`, () => {
    vero(f.titolo && f.autori && Number.isInteger(f.anno), 'titolo/autori/anno');
    vero(f.doi || f.link, 'DOI o link');
    if (f.link) vero(f.link.startsWith('https://'), 'il link deve essere https');
  });
}

const fontiMd = await (await fetch('../docs/FONTI.md', { cache: 'no-store' })).text();
const sw = await (await fetch('../sw.js', { cache: 'no-store' })).text();

test('docs/FONTI.md è aggiornato (contiene ogni regola: rigeneralo con tools/genera-fonti.py)', () => {
  for (const r of LINEE_GUIDA.regole) vero(fontiMd.includes(`\`${r.id}\``), `${r.id} manca in FONTI.md`);
});

test('la knowledge base è salvata per l\'uso offline', () => {
  vero(sw.includes("'./data/linee-guida.json'"));
});

test('REGOLE è costruito dalla knowledge base e non si può modificare', () => {
  uguale(REGOLE.allenamento.volumeMinimo, 10);
  uguale(REGOLE.nutrizione.mifflin.costanteF, -161);
  vero(Object.isFrozen(REGOLE) && Object.isFrozen(REGOLE.allenamento.volumeSettimanale));
});

test('regola() trova anche il "genitore" più vicino', () => {
  uguale(regola('allenamento.ripetizioni.forza.principiante.fondamentale').id, 'allenamento.ripetizioni.forza.principiante');
  uguale(regola('inesistente.qualcosa'), null);
});

test('valori coerenti con le fonti verificate (tabella verifica-fonti-v2)', () => {
  uguale(REGOLE.allenamento.frequenzaMinimaMuscolo, 2);              // A1
  vero(REGOLE.allenamento.volumeMassimo <= 20);                       // A3
  for (const liv of ['principiante', 'intermedio', 'avanzato']) {
    vero(REGOLE.allenamento.seriePerEsercizio[liv][0] >= 2, liv);    // A4
    vero(REGOLE.allenamento.rir[liv].complementare >= 2, liv);       // A6 + scelta 1
  }
  vero(REGOLE.nutrizione.proteine.normale >= 1.4 && REGOLE.nutrizione.proteine.deficit <= 2.0); // N2
  uguale(REGOLE.nutrizione.perditaSettimanale.massimo, 0.01);        // N5
  uguale(REGOLE.nutrizione.integratori.caffeina.maxGiornoMg, 400);   // N9
});
