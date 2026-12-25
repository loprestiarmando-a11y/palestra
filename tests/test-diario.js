import { test, vero, uguale } from './mini-test.js';
import { suggerimento, caricoSuccessivo, incrementoPer, prossimoGiorno, nuovaSeduta, storicoEsercizio, obiettivoSerie, serieSospetta, serveRiscaldamento, serieRiscaldamento } from '../js/progressione.js';
import { esercizio } from '../js/data/esercizi.js';

// Voce di scheda di esempio: panca con manubri 3 × 8–12, RIR 2
const panca = { id: 'panca_piana_man', serie: 3, ripMin: 8, ripMax: 12, rir: 2, recupero: 120, unita: 'ripetizioni' };

function seduta(data, kg, ripetizioni, rirFatto = null, voce = panca) {
  return {
    id: data, data, giorno: 0,
    esercizi: [{ id: voce.id, ripMin: voce.ripMin, ripMax: voce.ripMax, rir: voce.rir, rirFatto, serie: ripetizioni.map((rip) => ({ kg, rip })) }],
  };
}

test('nessuno storico → suggerimento "prima volta"', () => {
  uguale(suggerimento([], panca).tipo, 'primo');
});

test('ripetizioni sotto il massimo → stesso carico, +1 ripetizione', () => {
  const s = suggerimento([seduta('2026-01-05', 20, [10, 9, 9])], panca);
  uguale(s.tipo, 'ripetizioni');
  uguale(s.kg, 20);
});

test('massimo raggiunto una volta → conferma il carico (servono 2 sedute di fila)', () => {
  const s = suggerimento([seduta('2026-01-05', 20, [12, 12, 12])], panca);
  uguale(s.tipo, 'mantieni');
  uguale(s.kg, 20);
});

test('due allenamenti al massimo con RIR corretto → il secondo suggerisce di aumentare', () => {
  const diario = [seduta('2026-01-05', 20, [12, 12, 12], 2), seduta('2026-01-08', 20, [12, 12, 12], 2)];
  const s = suggerimento(diario, panca);
  uguale(s.tipo, 'aumenta');
  // panca = multiarticolare per il petto → +5%: 21 kg, arrotondato al passo dei manubri (1 kg)
  uguale(s.kg, 21);
});

test('massimo raggiunto ma più vicino al cedimento del previsto (RIR 0 invece di 2) → non aumentare', () => {
  const diario = [seduta('2026-01-05', 20, [12, 12, 12], 0), seduta('2026-01-08', 20, [12, 12, 12], 0)];
  vero(suggerimento(diario, panca).tipo !== 'aumenta');
});

test('serie sotto il minimo → mantieni il carico', () => {
  const s = suggerimento([seduta('2026-01-05', 30, [8, 6, 5])], panca);
  uguale(s.tipo, 'mantieni');
  vero(s.testo.includes('sotto'));
});

test('carico cambiato tra le due sedute → non conta come conferma', () => {
  const diario = [seduta('2026-01-05', 18, [12, 12, 12]), seduta('2026-01-08', 20, [12, 12, 12])];
  uguale(suggerimento(diario, panca).tipo, 'mantieni');
});

test('incrementi: +5% multiarticolari grandi, +2,5% monoarticolari; almeno un passo', () => {
  uguale(incrementoPer(esercizio('squat_bil')), 0.05);
  uguale(incrementoPer(esercizio('curl_man')), 0.025);
  uguale(caricoSuccessivo(100, esercizio('squat_bil')), 105);       // 100 · 1,05 = 105, passo 2,5
  uguale(caricoSuccessivo(10, esercizio('curl_man')), 11);          // 10,25 → almeno +1 kg (passo manubri)
  uguale(caricoSuccessivo(60, esercizio('panca_piana_bil')), 62.5); // 63 → arrotondato a 62,5
});

test('esercizio a corpo libero al massimo → variante più difficile', () => {
  const voce = { id: 'piegamenti', serie: 3, ripMin: 8, ripMax: 12, rir: 2, unita: 'ripetizioni' };
  const diario = [seduta('2026-01-05', null, [12, 12, 12], null, voce), seduta('2026-01-08', null, [12, 12, 12], null, voce)];
  uguale(suggerimento(diario, voce).tipo, 'difficolta');
});

test('lo storico è ordinato dalla seduta più recente', () => {
  const diario = [seduta('2026-01-08', 22, [10]), seduta('2026-01-05', 20, [12])];
  uguale(storicoEsercizio(diario, 'panca_piana_man')[0].data, '2026-01-08');
});

test('prossimo giorno proposto: quello dopo l\'ultimo registrato', () => {
  uguale(prossimoGiorno([], 3), 0);
  uguale(prossimoGiorno([{ data: '2026-01-05', giorno: 0, esercizi: [] }, { data: '2026-01-07', giorno: 1, esercizi: [] }], 3), 2);
  uguale(prossimoGiorno([{ data: '2026-01-09', giorno: 2, esercizi: [] }], 3), 0);
});

test('nuova seduta precompila il carico suggerito', () => {
  const scheda = { inizioCiclo: '2026-01-05', giorni: [{ nome: 'Giorno 1', esercizi: [panca] }] };
  const diario = [seduta('2026-01-05', 20, [12, 12, 12], 2), seduta('2026-01-08', 20, [12, 12, 12], 2)];
  const s = nuovaSeduta(scheda, 0, '2026-01-12', diario);
  uguale(s.esercizi[0].serie.length, 3);
  uguale(s.esercizi[0].serie[0].kg, 21);
});

test('nuova seduta in settimana di scarico: serie ridotte', () => {
  const scheda = { inizioCiclo: '2026-01-05', giorni: [{ nome: 'Giorno 1', esercizi: [{ ...panca, serie: 4 }] }] };
  const s = nuovaSeduta(scheda, 0, '2026-02-02');
  vero(s.scarico);
  uguale(s.esercizi[0].serie.length, 2);
});

test('obiettivo di una serie: +1 ripetizione a pari carico, minimo se il carico cambia, mai oltre il massimo', () => {
  const diario = [seduta('2026-01-05', 20, [10, 12, 5])];
  uguale(obiettivoSerie(diario, panca, 0, 20), 11);
  uguale(obiettivoSerie(diario, panca, 1, 20), 12); // già al massimo
  uguale(obiettivoSerie(diario, panca, 2, 20), 8);  // sotto il minimo → minimo
  uguale(obiettivoSerie(diario, panca, 0, 21), 8);  // carico nuovo → si riparte dal minimo
  uguale(obiettivoSerie([], panca, 0, null), 8);
});

const scarica = (s) => ({ ...s, scarico: true });

test('scarico: mai "aumenta", stesso carico dell\'ultima settimana normale', () => {
  const diario = [seduta('2026-01-05', 20, [12, 12, 12], 2), seduta('2026-01-08', 20, [12, 12, 12], 2)];
  const s = suggerimento(diario, panca, { scarico: true });
  uguale([s.tipo, s.kg], ['scarico', 20]);
  uguale(obiettivoSerie(diario, panca, 0, 20, true), 8);
});

test('le sedute di scarico non contano per la progressione', () => {
  // una sola seduta normale al massimo + una di scarico al massimo: non bastano per aumentare
  uguale(suggerimento([seduta('2026-01-05', 20, [12, 12, 12], 2), scarica(seduta('2026-01-08', 20, [12]))], panca).tipo, 'mantieni');
  // carico alleggerito in scarico: dopo si riparte da quello normale
  uguale(suggerimento([seduta('2026-01-05', 20, [10, 10, 10]), scarica(seduta('2026-01-08', 12, [8]))], panca).kg, 20);
});

test('carico non scritto o corpo libero: mai "0 kg" nei consigli', () => {
  const p = { id: 'piegamenti', serie: 3, ripMin: 8, ripMax: 12, rir: 2, unita: 'ripetizioni' };
  for (const rip of [[10, 10, 10], [12, 12, 12], [5, 5, 5]]) {
    vero(!suggerimento([seduta('2026-01-05', null, rip)], panca).testo.includes('0 kg'));
    vero(!suggerimento([seduta('2026-01-05', null, rip, null, p)], p).testo.includes('kg'));
  }
});

test('esercizi a tempo: si parla di secondi e posizione, non di carico', () => {
  const plank = { id: 'plank', serie: 3, ripMin: 20, ripMax: 45, rir: 2, unita: 'secondi' };
  const testo = suggerimento([], plank).testo;
  vero(testo.includes('secondi') && !testo.includes('carico') && !testo.includes('riserva'));
});

test('errori di battitura: 425 kg o 100 ripetizioni sono sospetti, un aumento normale no', () => {
  const diario = [seduta('2026-01-05', 40, [10, 10, 10])];
  vero(serieSospetta(diario, panca, { kg: 425, rip: 10 }));
  vero(serieSospetta(diario, panca, { kg: 40, rip: 100 }));
  uguale(serieSospetta(diario, panca, { kg: 45, rip: 12 }), null);
  uguale(serieSospetta([], panca, { kg: 60, rip: 10 }), null);
});

test('riscaldamento: 40% e 80% del peso, arrotondati e mai sotto il bilanciere', () => {
  uguale(serieRiscaldamento('panca_piana_bil', 100, 20), [{ kg: 40, rip: 6 }, { kg: 80, rip: 6 }]);
  uguale(serieRiscaldamento('panca_piana_bil', 30, 20).map((s) => s.kg), [20, 25]);
  uguale(serieRiscaldamento('panca_piana_bil', 20, 20), []); // solo il bilanciere: niente di più leggero
  for (const kg of [1, 2, 7.5, 22, 60]) vero(serieRiscaldamento('panca_piana_man', kg).every((s) => s.kg > 0 && s.kg < kg));
});

test('riscaldamento solo per il primo esercizio di ogni gruppo muscolare, e solo con i pesi', () => {
  const seduta = ['panca_piana_man', 'panca_piana_bil', 'squat_bil', 'plank'].map((id) => ({ id, unita: id === 'plank' ? 'secondi' : 'ripetizioni' }));
  uguale(seduta.map((x, i) => serveRiscaldamento(seduta, i)), [true, false, true, false]);
  uguale(serveRiscaldamento([{ id: 'piegamenti' }], 0), false);
  uguale(serveRiscaldamento([{ id: 'squat_bil' }, { id: 'stacco_bil' }], 1), true); // femorali solo di aiuto nello squat
  uguale(serveRiscaldamento([{ id: 'rematore_bil' }, { id: 'curl_bil' }], 1), false);
});
