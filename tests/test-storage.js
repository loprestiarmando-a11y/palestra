import { test, uguale, vero, lancia, memoriaFinta } from './mini-test.js';
import { CHIAVE, VERSIONE, datiVuoti, leggi, salva, aggiorna, migra, esportaJSON, importaJSON, cancellaTutto, nomeFileBackup, CHIAVE_ROVINATI, sostituisciDati, annullaImportazione } from '../js/storage.js';

test('memoria vuota → dati vuoti con versione', () => {
  const d = leggi(memoriaFinta());
  uguale(d, datiVuoti());
  uguale(d.versione, VERSIONE);
});

test('salvo e rileggo → stessi dati', () => {
  const m = memoriaFinta();
  const d = datiVuoti();
  d.profilo = { eta: 30 };
  vero(salva(d, m));
  uguale(leggi(m).profilo, { eta: 30 });
});

test('dati rovinati non bloccano: restituiscono dati vuoti', () => {
  const m = memoriaFinta({ [CHIAVE]: '{non è json' });
  uguale(leggi(m), datiVuoti());
});

test('dati senza alcuni campi vengono completati', () => {
  const m = memoriaFinta({ [CHIAVE]: JSON.stringify({ versione: 1, profilo: { eta: 40 } }) });
  const d = leggi(m);
  uguale(d.profilo, { eta: 40 });
  uguale(d.diario, []);
  uguale(d.pesi, []);
});

test('dati di una versione futura vengono rifiutati da migra', () => {
  lancia(() => migra({ versione: VERSIONE + 1 }));
});

test('aggiorna modifica e salva', () => {
  const m = memoriaFinta();
  aggiorna((d) => { d.pesi.push({ data: '2026-01-01', kg: 80 }); }, m);
  uguale(leggi(m).pesi, [{ data: '2026-01-01', kg: 80 }]);
});

test('esporta → importa restituisce gli stessi dati', () => {
  const d = datiVuoti();
  d.profilo = { eta: 25, sesso: 'F' };
  d.diario = [{ data: '2026-02-01', esercizi: [] }];
  uguale(importaJSON(esportaJSON(d)), d);
});

test('importa rifiuta un file che non è JSON', () => {
  lancia(() => importaJSON('ciao'));
});

test('importa rifiuta un JSON di un\'altra app', () => {
  lancia(() => importaJSON(JSON.stringify({ versione: 1 })));
});

test('cancellaTutto svuota la memoria', () => {
  const m = memoriaFinta();
  salva({ ...datiVuoti(), profilo: { eta: 1 } }, m);
  cancellaTutto(m);
  uguale(leggi(m), datiVuoti());
});

test('migrazione v1 → v2: profilo, diario e pesi restano; la scheda vecchia è marcata da aggiornare', () => {
  const v1 = {
    versione: 1,
    profilo: { eta: 30, obiettivo: 'ricomposizione' },
    scheda: { giorni: [{ nome: 'Giorno 1', esercizi: [] }] },
    diario: [{ data: '2026-11-01', esercizi: [] }],
    pesi: [{ data: '2026-11-01', kg: 80 }],
    impostazioni: { bozzaDiario: null },
  };
  const d = migra(v1);
  uguale(d.versione, VERSIONE);
  uguale(d.profilo, v1.profilo);
  uguale(d.diario, v1.diario);
  uguale(d.pesi, v1.pesi);
  uguale(d.scheda.versioneMotore, 1);
  uguale(d.scheda.giorni, v1.scheda.giorni);
});

test('un backup della versione 1 si importa nella versione 2', () => {
  const testo = JSON.stringify({ app: 'palestra', versione: 1, profilo: { eta: 40 }, diario: [], pesi: [] });
  uguale(importaJSON(testo).versione, VERSIONE);
});

test('nome del file di backup contiene la data', () => {
  uguale(nomeFileBackup(new Date('2026-03-05T10:00:00Z')), 'palestra-backup-2026-03-05.json');
});

test('dati illeggibili: se ne tiene una copia, così il salvataggio successivo non li distrugge', () => {
  const m = memoriaFinta({ 'palestra-app': '{rotto' });
  leggi(m);
  uguale(m.getItem(CHIAVE_ROVINATI), '{rotto');
});

test('backup vuoto o danneggiato: rifiutato, così non sostituisce dati buoni', () => {
  const file = (d) => JSON.stringify({ app: 'palestra', versione: 2, ...d });
  lancia(() => importaJSON(file({})));
  lancia(() => importaJSON(file({ diario: [{ data: '2026-01-01' }] })));
  lancia(() => importaJSON(file({ diario: [{ data: 'ieri', esercizi: [] }] })));
  lancia(() => importaJSON(file({ pesi: [{ data: '2026-01-01', kg: 'x' }] })));
  uguale(importaJSON(file({ diario: [{ data: '2026-01-01', esercizi: [{ id: 'plank', serie: [{ kg: null, rip: 30 }] }] }] })).diario.length, 1);
});

test('dopo un\'importazione si può tornare ai dati di prima', () => {
  const m = memoriaFinta();
  salva({ ...datiVuoti(), profilo: { eta: 30 } }, m);
  vero(sostituisciDati({ ...datiVuoti(), profilo: { eta: 50 } }, m));
  uguale(leggi(m).profilo.eta, 50);
  vero(annullaImportazione(m));
  uguale(leggi(m).profilo.eta, 30);
  uguale(annullaImportazione(m), false);
});
