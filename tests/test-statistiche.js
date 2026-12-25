import { test, uguale, vero, circa } from './mini-test.js';
import {
  lunediDi, spostaData, massimaleStimato, riassuntoSeduta, recordPersonali, recordBattuti, massimalePerSeduta, settimanaCorrente,
  settimaneDiFila, calendario, volumeFatto, mediaMobile, tendenzaPeso, dischiPerLato, pesoDaAggiornare,
} from '../js/statistiche.js';

const s = (data, id, serie, extra = {}) => ({ data, esercizi: [{ id, serie: serie.map(([kg, rip]) => ({ kg, rip })), ...extra }] });

test('lunedì della settimana, anche di domenica e a cavallo dell\'anno', () => {
  uguale(lunediDi('2026-12-25'), '2026-12-21'); // venerdì
  uguale(lunediDi('2026-12-27'), '2026-12-21'); // domenica
  uguale(lunediDi('2026-12-21'), '2026-12-21'); // lunedì
  uguale(lunediDi('2027-01-01'), '2026-12-28');
  uguale(spostaData('2026-03-28', 2), '2026-03-30'); // cambio dell'ora legale
});

test('massimale stimato (Epley): 100 kg × 6 → 120; niente stima oltre 10 ripetizioni o senza carico', () => {
  uguale(massimaleStimato(100, 6), 120);
  uguale(massimaleStimato(100, 1), 100);
  uguale(massimaleStimato(100, 11), null);
  uguale(massimaleStimato(null, 8), null);
});

test('riassunto: conta solo le serie fatte; i secondi del plank non sono ripetizioni', () => {
  const seduta = { esercizi: [...s('x', 'squat_bil', [[100, 5], [100, null], [80, 10]]).esercizi, { id: 'plank', unita: 'secondi', serie: [{ kg: null, rip: 40 }] }] };
  uguale(riassuntoSeduta(seduta), { serie: 3, ripetizioni: 15, chili: 1300 });
});

test('record personali: serie più pesante e massimale possono venire da giorni diversi', () => {
  const [r] = recordPersonali([s('2026-01-05', 'squat_bil', [[100, 10]]), s('2026-01-12', 'squat_bil', [[110, 2]])]);
  uguale([r.kg, r.rip, r.data], [110, 2, '2026-01-12']);
  uguale(r.dataMassimale, '2026-01-05');
  circa(r.massimale, 133.3, 0.01);
});

test('record battuti: carico, ripetizioni, nessuno; la prima volta non è un record', () => {
  const prima = [s('2026-01-05', 'squat_bil', [[100, 5]])];
  uguale(recordBattuti(s('2026-01-08', 'squat_bil', [[105, 3]]), prima)[0].tipo, 'carico');
  uguale(recordBattuti(s('2026-01-08', 'squat_bil', [[100, 6]]), prima)[0].tipo, 'ripetizioni');
  uguale(recordBattuti(s('2026-01-08', 'squat_bil', [[90, 10]]), prima)[0].tipo, 'massimale');
  uguale(recordBattuti(s('2026-01-08', 'squat_bil', [[100, 5]]), prima), []);
  uguale(recordBattuti(s('2026-01-08', 'curl_man', [[10, 12]]), prima), []);
});

test('massimale per seduta: il migliore del giorno', () => {
  uguale(massimalePerSeduta([s('2026-01-05', 'squat_bil', [[100, 6], [90, 6], [60, 15]])], 'squat_bil'), [{ data: '2026-01-05', valore: 120 }]);
});

test('settimana corrente: 7 giorni da lunedì, con oggi e futuro', () => {
  const g = settimanaCorrente([{ data: '2026-12-21', esercizi: [] }], '2026-12-25');
  uguale(g.length, 7);
  vero(g[0].fatto && g[4].oggi && g[5].futuro && !g[1].fatto);
});

test('settimane di fila: la settimana in corso ancora vuota non interrompe; un buco sì', () => {
  const d = (...date) => date.map((data) => ({ data, esercizi: [] }));
  uguale(settimaneDiFila(d('2026-12-15', '2026-12-08'), '2026-12-25'), 2);
  uguale(settimaneDiFila(d('2026-12-22', '2026-12-15', '2026-12-01'), '2026-12-25'), 2);
  uguale(settimaneDiFila(d('2026-12-08'), '2026-12-25'), 0);
  uguale(settimaneDiFila([], '2026-12-25'), 0);
});

test('calendario: 12 settimane che finiscono con quella di oggi', () => {
  const c = calendario([{ data: '2026-12-25', esercizi: [] }], '2026-12-25');
  uguale([c.length, c[11][0].data, c[11][4].sedute, c[0][0].data], [12, '2026-12-21', 1, '2026-10-05']);
});

test('volume fatto: principali 1, secondari metà, solo nella settimana scelta', () => {
  const v = volumeFatto([s('2026-12-22', 'panca_piana_bil', [[60, 8], [60, 8], [60, null]]), s('2026-12-15', 'panca_piana_bil', [[60, 8]])], '2026-12-21');
  uguale([v.petto, v.tricipiti, v.bicipiti], [2, 1, 0]);
});

test('media mobile di 7 giorni', () => {
  uguale(mediaMobile([{ data: '2026-01-01', kg: 80 }, { data: '2026-01-04', kg: 82 }, { data: '2026-01-10', kg: 84 }]).map((x) => x.valore), [80, 81, 83]);
});

test('tendenza del peso: −0,5 kg a settimana; null con pochi dati o pochi giorni', () => {
  const pesi = [{ data: '2026-01-01', kg: 80 }, { data: '2026-01-08', kg: 79.5 }, { data: '2026-01-15', kg: 79 }, { data: '2026-01-22', kg: 78.5 }];
  uguale(tendenzaPeso(pesi, '2026-01-22'), -0.5);
  uguale(tendenzaPeso(pesi.slice(0, 3), '2026-01-22'), null);
  uguale(tendenzaPeso([1, 2, 3, 4, 5].map((g) => ({ data: `2026-01-0${g}`, kg: 80 })), '2026-01-06'), null);
});

test('dischi per lato', () => {
  uguale(dischiPerLato(100, 20), { dischi: [25, 15], resto: 0 });
  uguale(dischiPerLato(62.5, 20), { dischi: [20, 1.25], resto: 0 });
  uguale(dischiPerLato(20, 20), { dischi: [], resto: 0 });
  uguale(dischiPerLato(61, 20).resto, 0.5);
  uguale(dischiPerLato(15, 20), null);
});

test('peso da aggiornare nel piano: solo da 2 kg di differenza, con misure recenti e più nuove del profilo', () => {
  const pesi = [{ data: '2026-01-20', kg: 80.5 }, { data: '2026-01-22', kg: 80.3 }];
  uguale(pesoDaAggiornare({ peso: 78 }, pesi, '2026-01-23'), 80.4);
  uguale(pesoDaAggiornare({ peso: 79 }, pesi, '2026-01-23'), null);
  uguale(pesoDaAggiornare({ peso: 78 }, pesi, '2026-04-01'), null);
  uguale(pesoDaAggiornare({ peso: 78, aggiornatoIl: '2026-01-23T08:00:00Z' }, pesi, '2026-01-23'), null);
});
