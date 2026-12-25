import { test, vero, uguale } from './mini-test.js';
import { generaScheda, volumeSettimanale, frequenzaMuscolo, MUSCOLI_PRINCIPALI, esercizioAdatto, sostituti, settimanaDelCiclo, eScarico, eserciziScarico } from '../js/motore-scheda.js';
import { esercizio } from '../js/data/esercizi.js';
import { REGOLE } from '../js/regole.js';

const R = REGOLE.allenamento;
const TUTTI = ['corpo_libero', 'manubri', 'bilanciere', 'panca', 'macchine', 'cavi', 'sbarra', 'elastici', 'kettlebell'];

const base = { eta: 30, sesso: 'M', peso: 80, altezza: 180, obiettivo: 'ipertrofia', esperienza: 'principiante', giorni: 3, durata: 60, attrezzi: TUTTI, dolori: [] };

export const PROFILI = {
  principianteManubri: { ...base, attrezzi: ['corpo_libero', 'manubri'] },
  avanzatoForza5: { ...base, obiettivo: 'forza', esperienza: 'avanzato', giorni: 5, durata: 75 },
  intermedio4: { ...base, esperienza: 'intermedio', giorni: 4, durata: 60 },
  intermedio6: { ...base, esperienza: 'intermedio', giorni: 6, durata: 60 },
  principiante2: { ...base, giorni: 2, durata: 90 },
  dimagrimento3: { ...base, obiettivo: 'dimagrimento', giorni: 3, durata: 60 },
  malDiSchiena: { ...base, esperienza: 'intermedio', giorni: 4, dolori: ['schiena'] },
};

function tuttiGliEsercizi(s) {
  return s.giorni.flatMap((g) => g.esercizi);
}

for (const [nome, p] of Object.entries(PROFILI)) {
  test(`${nome}: volume di ogni muscolo principale tra ${R.volumeMinimo} e ${R.volumeMassimo} serie/settimana`, () => {
    const s = generaScheda(p);
    for (const m of MUSCOLI_PRINCIPALI) {
      vero(s.volume[m] >= R.volumeMinimo && s.volume[m] <= R.volumeMassimo, `${m} = ${s.volume[m]}`);
    }
  });
  test(`${nome}: ogni muscolo principale allenato almeno ${R.frequenzaMinimaMuscolo} volte`, () => {
    const s = generaScheda(p);
    for (const m of MUSCOLI_PRINCIPALI) vero(frequenzaMuscolo(s.giorni, m) >= R.frequenzaMinimaMuscolo, `${m}`);
  });
  test(`${nome}: ogni seduta rientra nella durata scelta`, () => {
    const s = generaScheda(p);
    for (const g of s.giorni) vero(g.durataStimata <= p.durata, `${g.nome}: ${g.durataStimata} min`);
  });
  test(`${nome}: solo esercizi con gli attrezzi disponibili e senza zone doloranti`, () => {
    for (const x of tuttiGliEsercizi(generaScheda(p))) vero(esercizioAdatto(esercizio(x.id), p), x.id);
  });
  test(`${nome}: numero di giorni corretto e nessun avviso`, () => {
    const s = generaScheda(p);
    uguale(s.giorni.length, p.giorni);
    uguale(s.avvisi, []);
  });
}

test('serie per esercizio dentro i limiti del livello', () => {
  for (const p of Object.values(PROFILI)) {
    const [min, max] = R.seriePerEsercizio[p.esperienza];
    for (const x of tuttiGliEsercizi(generaScheda(p))) vero(x.serie >= min && x.serie <= max, `${x.id}: ${x.serie}`);
  }
});

test('principiante: nessun esercizio di difficoltà tecnica (3)', () => {
  for (const x of tuttiGliEsercizi(generaScheda(PROFILI.principianteManubri))) vero(esercizio(x.id).difficolta < 3, x.id);
});

test('mal di schiena: niente stacchi da terra né squat con bilanciere', () => {
  const ids = tuttiGliEsercizi(generaScheda(PROFILI.malDiSchiena)).map((x) => x.id);
  vero(!ids.includes('stacco_bil') && !ids.includes('squat_bil') && !ids.includes('rematore_bil'), ids.join(','));
});

test('divisione in base ai giorni', () => {
  uguale(generaScheda(PROFILI.principianteManubri).divisione, 'fullbody');
  uguale(generaScheda(PROFILI.intermedio4).divisione, 'upperlower');
  uguale(generaScheda(PROFILI.avanzatoForza5).divisione, 'ibrida');
  uguale(generaScheda(PROFILI.intermedio6).divisione, 'ppl');
});

test('avanzato forza: fondamentali a 3–5 ripetizioni con 180 s di recupero', () => {
  const fond = tuttiGliEsercizi(generaScheda(PROFILI.avanzatoForza5)).filter((x) => x.ruolo === 'fondamentale');
  vero(fond.length > 0);
  for (const x of fond) {
    uguale([x.ripMin, x.ripMax], R.ripetizioni.forza.avanzato.fondamentale);
    uguale(x.recupero, R.recupero.forza.fondamentale);
  }
});

test('dimagrimento usa lo schema dell\'ipertrofia', () => {
  uguale(generaScheda(PROFILI.dimagrimento3).schema, 'ipertrofia');
});

test('stesso profilo → stessa scheda (risultato prevedibile)', () => {
  uguale(generaScheda(PROFILI.intermedio4), generaScheda(PROFILI.intermedio4));
});

test('poco tempo (2 giorni da 30 min): la scheda rispetta il tempo e avvisa del volume basso', () => {
  const p = { ...base, giorni: 2, durata: 30 };
  const s = generaScheda(p);
  for (const g of s.giorni) vero(g.durataStimata <= 30, `${g.durataStimata}`);
  vero(s.avvisi.length > 0);
});

test('dolore al ginocchio: nessun esercizio che carica il ginocchio, e avviso che rimanda al fisioterapista', () => {
  const p = { ...base, esperienza: 'intermedio', giorni: 4, dolori: ['ginocchio'] };
  const s = generaScheda(p);
  for (const x of tuttiGliEsercizi(s)) vero(!esercizio(x.id).articolazioni.includes('ginocchio'), x.id);
  vero(s.avvisi.some((a) => a.includes('fisioterapista') && a.includes('ginocchio')), s.avvisi.join(' / '));
});

test('solo corpo libero: la scheda si genera comunque', () => {
  const s = generaScheda({ ...base, attrezzi: ['corpo_libero'] });
  vero(s.giorni.every((g) => g.esercizi.length > 0));
});

test('sostituti: stesso muscolo e adatti al profilo', () => {
  const p = PROFILI.principianteManubri;
  const alt = sostituti('panca_piana_man', p);
  vero(alt.length > 0);
  for (const e of alt) vero(e.primari.includes('petto') && esercizioAdatto(e, p), e.id);
});

test('ciclo: la 5ª settimana è di scarico, poi si ricomincia', () => {
  uguale(settimanaDelCiclo('2026-01-05', '2026-01-05'), 1);
  uguale(settimanaDelCiclo('2026-01-05', '2026-02-02'), 5);
  vero(eScarico(settimanaDelCiclo('2026-01-05', '2026-02-02')));
  uguale(settimanaDelCiclo('2026-01-05', '2026-02-09'), 1);
});

test('settimana di scarico: serie dimezzate e RIR +2', () => {
  const [x] = eserciziScarico([{ id: 'curl_man', serie: 4, rir: 1 }]);
  uguale(x.serie, 2);
  uguale(x.rir, 3);
});

test('volumeSettimanale conta 0,5 per i muscoli secondari', () => {
  const v = volumeSettimanale([{ esercizi: [{ id: 'panca_piana_man', serie: 4 }] }]);
  uguale(v.petto, 4);
  uguale(v.tricipiti, 2);
});

test('con tutti gli attrezzi, l\'esercizio principale non è mai con elastici o a corpo libero', () => {
  for (const esperienza of ['principiante', 'intermedio', 'avanzato']) {
    for (const giorni of [2, 3, 4]) {
      for (const g of generaScheda({ ...base, esperienza, giorni, attrezzi: TUTTI }).giorni) {
        for (const x of g.esercizi.filter((y) => y.ruolo === 'fondamentale')) {
          vero(!esercizio(x.id).attrezzi.every((a) => a === 'corpo_libero' || a === 'elastici'), `${esperienza} ${giorni}: ${x.id}`);
        }
      }
    }
  }
});
