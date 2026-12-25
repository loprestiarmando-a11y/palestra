import { test, uguale, vero } from './mini-test.js';
import { cercaEsercizi } from '../js/catalogo.js';
import { ESERCIZI } from '../js/data/esercizi.js';
import { listaSpesa, pastiDiOggi, mangiatoOggi } from '../js/nutrizione.js';

test('ricerca vuota → tutti; maiuscole e ordine delle parole non contano', () => {
  uguale(cercaEsercizi().length, ESERCIZI.length);
  vero(cercaEsercizi({ testo: 'MANUBRI panca' }).some((e) => e.id === 'panca_piana_man'));
  uguale(cercaEsercizi({ testo: 'zzz' }).length, 0);
});

test('filtri per muscolo e per profilo (attrezzi e dolori)', () => {
  vero(cercaEsercizi({ muscolo: 'petto' }).every((e) => e.primari.includes('petto')));
  const miei = cercaEsercizi({ profilo: { attrezzi: ['corpo_libero'], dolori: ['spalla'] } });
  vero(miei.length > 0 && miei.every((e) => !e.articolazioni.includes('spalla') && e.attrezzi.every((a) => a === 'corpo_libero')));
});

const giornata = (g) => ({ pasti: [{ alimenti: [{ id: 'pasta', g }, { id: 'riso', g: 50 }], totali: { kcal: 500, proteine: 20 } }, { alimenti: [{ id: 'pasta', g: 10 }], totali: { kcal: 100, proteine: 5 } }] });

test('lista della spesa: le giornate si ripetono e i grammi si sommano', () => {
  const [cereali] = listaSpesa([giornata(100), giornata(80)], 3); // giornate 1, 2, 1
  uguale(cereali.categoria, 'cereali');
  uguale(cereali.voci.map((v) => [v.id, v.g]), [['pasta', 310], ['riso', 150]]);
  uguale(listaSpesa([], 7), []);
});

test('pasti di oggi: restano nella giornata, si azzerano il giorno dopo con il menù successivo', () => {
  const salvati = { data: '2026-12-25', giornata: 1, fatti: [0] };
  uguale(pastiDiOggi(salvati, '2026-12-25', 3), salvati);
  const domani = pastiDiOggi(salvati, '2026-12-26', 3);
  uguale(domani.fatti, []);
  uguale((domani.giornata + 1) % 3, pastiDiOggi(null, '2026-12-27', 3).giornata);
});

test('mangiato oggi: somma solo i pasti segnati', () => {
  uguale(mangiatoOggi(giornata(100), [1]).kcal, 100);
  uguale(mangiatoOggi(giornata(100), [0, 1]).proteine, 25);
  uguale(mangiatoOggi(giornata(100), []).kcal, 0);
});
