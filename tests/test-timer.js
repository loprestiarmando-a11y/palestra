import { test, uguale } from './mini-test.js';
import { secondiRestanti, formattaTempo, nuovoStato, pausa, riprendi, aggiungi } from '../js/timer.js';

const T0 = 1_000_000;

test('90 secondi appena avviato → 1:30', () => {
  const s = nuovoStato(90, T0);
  uguale(secondiRestanti(s, T0), 90);
  uguale(formattaTempo(secondiRestanti(s, T0)), '1:30');
});

test('dopo 40 s ne mancano 50; alla fine 0 (mai negativo)', () => {
  const s = nuovoStato(90, T0);
  uguale(secondiRestanti(s, T0 + 40_000), 50);
  uguale(secondiRestanti(s, T0 + 200_000), 0);
});

test('in pausa il tempo si ferma; riprendendo riparte da lì', () => {
  let s = nuovoStato(60, T0);
  s = pausa(s, T0 + 20_000);                       // mancano 40
  uguale(secondiRestanti(s, T0 + 100_000), 40);    // anche molto dopo, sempre 40
  s = riprendi(s, T0 + 100_000);
  uguale(secondiRestanti(s, T0 + 110_000), 30);
});

test('+15 s aggiunge tempo, anche in pausa', () => {
  uguale(secondiRestanti(aggiungi(nuovoStato(60, T0), 15, T0), T0), 75);
  uguale(secondiRestanti(aggiungi(pausa(nuovoStato(60, T0), T0), 15, T0), T0), 75);
});

test('formato minuti:secondi', () => {
  uguale(formattaTempo(0), '0:00');
  uguale(formattaTempo(5), '0:05');
  uguale(formattaTempo(180), '3:00');
});

test('−15 s toglie tempo ma non scende sotto zero', () => {
  uguale(secondiRestanti(aggiungi(nuovoStato(60, T0), -15, T0), T0), 45);
  uguale(secondiRestanti(aggiungi(nuovoStato(10, T0), -15, T0), T0), 0);
  uguale(secondiRestanti(aggiungi(pausa(nuovoStato(10, T0), T0), -15, T0), T0), 0);
});
