// motore-scheda.js — genera la scheda settimanale dal profilo.
// Logica pura: riceve dati, restituisce dati. Niente DOM, niente localStorage.
// Tutti i numeri vengono da REGOLE (js/regole.js → docs/FONTI.md).

import { REGOLE } from './regole.js';
import { ESERCIZI, esercizio, MUSCOLI } from './data/esercizi.js';

const R = REGOLE.allenamento;

export const MUSCOLI_PRINCIPALI = MUSCOLI.map((m) => m.id).filter((m) => !R.muscoliAccessori.includes(m));

// ---------------------------------------------------------------------
// Modelli di seduta: elenco di "posti" (slot) da riempire con un esercizio.
// ruolo: 'fondamentale' (pesante, all'inizio), 'complementare', 'accessorio' (polpacci/addome, opzionali)
// schemi: tipi di movimento preferiti, in ordine
// ---------------------------------------------------------------------
const slot = (muscolo, schemi, ruolo = 'complementare') => ({ muscolo, schemi, ruolo });
const F = (m, s) => slot(m, s, 'fondamentale');
const C = (m, s) => slot(m, s, 'complementare');
const A = (m, s) => slot(m, s, 'accessorio');

const MODELLI = {
  fullbodyA: {
    nome: 'Full body A',
    slot: [F('quadricipiti', ['squat', 'affondo']), F('petto', ['spinta_orizzontale']), F('dorsali', ['tirata_verticale', 'tirata_orizzontale']),
      C('femorali', ['hinge', 'isolamento_femorali']), C('spalle', ['isolamento_spalle', 'spinta_verticale']),
      C('tricipiti', ['isolamento_tricipiti']), C('bicipiti', ['isolamento_bicipiti']),
      A('polpacci', ['isolamento_polpacci']), A('addome', ['core'])],
  },
  fullbodyB: {
    nome: 'Full body B',
    slot: [F('femorali', ['hinge']), F('spalle', ['spinta_verticale']), F('dorsali', ['tirata_orizzontale', 'tirata_verticale']),
      C('quadricipiti', ['affondo', 'squat']), C('petto', ['spinta_orizzontale', 'isolamento_petto']),
      C('spalle', ['isolamento_spalle_post', 'isolamento_spalle']), C('bicipiti', ['isolamento_bicipiti']),
      C('tricipiti', ['isolamento_tricipiti']), A('addome', ['core'])],
  },
  fullbodyC: {
    nome: 'Full body C',
    slot: [F('quadricipiti', ['squat']), F('petto', ['spinta_orizzontale']), F('dorsali', ['tirata_orizzontale', 'tirata_verticale']),
      C('glutei', ['ponte', 'hinge']), C('femorali', ['isolamento_femorali', 'hinge']), C('spalle', ['isolamento_spalle']),
      C('bicipiti', ['isolamento_bicipiti']), C('tricipiti', ['isolamento_tricipiti']), A('polpacci', ['isolamento_polpacci'])],
  },
  upper1: {
    nome: 'Parte alta A',
    slot: [F('petto', ['spinta_orizzontale']), F('dorsali', ['tirata_orizzontale']), C('spalle', ['spinta_verticale']),
      C('dorsali', ['tirata_verticale']), C('petto', ['isolamento_petto', 'spinta_orizzontale']), C('spalle', ['isolamento_spalle']),
      C('bicipiti', ['isolamento_bicipiti']), C('tricipiti', ['isolamento_tricipiti'])],
  },
  upper2: {
    nome: 'Parte alta B',
    slot: [F('spalle', ['spinta_verticale']), F('dorsali', ['tirata_verticale']), C('petto', ['spinta_orizzontale']),
      C('dorsali', ['tirata_orizzontale']), C('spalle', ['isolamento_spalle_post', 'isolamento_spalle']), C('spalle', ['isolamento_spalle']),
      C('bicipiti', ['isolamento_bicipiti']), C('tricipiti', ['isolamento_tricipiti'])],
  },
  lower1: {
    nome: 'Parte bassa A',
    slot: [F('quadricipiti', ['squat']), C('femorali', ['hinge']), C('quadricipiti', ['affondo']),
      C('femorali', ['isolamento_femorali']), A('polpacci', ['isolamento_polpacci']), A('addome', ['core'])],
  },
  lower2: {
    nome: 'Parte bassa B',
    slot: [F('femorali', ['hinge']), C('quadricipiti', ['squat', 'affondo']), C('glutei', ['ponte']),
      C('quadricipiti', ['isolamento_quadricipiti', 'affondo']), A('polpacci', ['isolamento_polpacci']), A('addome', ['core'])],
  },
  push: {
    nome: 'Spinta (petto, spalle, tricipiti)',
    slot: [F('petto', ['spinta_orizzontale']), F('spalle', ['spinta_verticale']), C('petto', ['spinta_orizzontale', 'isolamento_petto']),
      C('petto', ['isolamento_petto']), C('spalle', ['isolamento_spalle']), C('tricipiti', ['isolamento_tricipiti']),
      C('tricipiti', ['isolamento_tricipiti', 'spinta_orizzontale'])],
  },
  pull: {
    nome: 'Tirata (schiena, bicipiti)',
    slot: [F('dorsali', ['tirata_verticale']), C('dorsali', ['tirata_orizzontale']), C('dorsali', ['tirata_orizzontale', 'tirata_verticale']),
      C('spalle', ['isolamento_spalle_post']), C('bicipiti', ['isolamento_bicipiti']), C('bicipiti', ['isolamento_bicipiti']),
      A('addome', ['core'])],
  },
  legs: {
    nome: 'Gambe',
    slot: [F('quadricipiti', ['squat']), C('femorali', ['hinge']), C('quadricipiti', ['affondo']),
      C('femorali', ['isolamento_femorali']), C('glutei', ['ponte']), A('polpacci', ['isolamento_polpacci']), A('addome', ['core'])],
  },
};

const SEQUENZE = {
  fullbody: { 2: ['fullbodyA', 'fullbodyB'], 3: ['fullbodyA', 'fullbodyB', 'fullbodyC'] },
  upperlower: { 4: ['upper1', 'lower1', 'upper2', 'lower2'] },
  ibrida: { 5: ['upper1', 'lower1', 'push', 'pull', 'lower2'] },
  ppl: { 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] },
};

// ---------------------------------------------------------------------
// Funzioni di supporto
// ---------------------------------------------------------------------

/** Dimagrimento e ricomposizione usano lo schema dell'ipertrofia (FONTI.md §A5). */
export function schemaObiettivo(obiettivo) {
  return obiettivo === 'forza' ? 'forza' : 'ipertrofia';
}

/** L'esercizio si può fare con gli attrezzi disponibili e non carica zone doloranti? */
export function esercizioAdatto(e, profilo) {
  const attrezzi = profilo.attrezzi ?? ['corpo_libero'];
  const dolori = profilo.dolori ?? [];
  return e.attrezzi.every((a) => a === 'corpo_libero' || attrezzi.includes(a))
    && !e.articolazioni.some((z) => dolori.includes(z));
}

/** Esercizi che possono sostituirne un altro (stesso muscolo principale), migliori per primi. */
export function sostituti(idEsercizio, profilo, escludi = []) {
  const orig = esercizio(idEsercizio);
  if (!orig) return [];
  return ESERCIZI
    .filter((e) => e.id !== orig.id && !escludi.includes(e.id) && e.primari.includes(orig.primari[0]) && esercizioAdatto(e, profilo))
    .sort((a, b) => (b.schema === orig.schema) - (a.schema === orig.schema) || (b.tipo === orig.tipo) - (a.tipo === orig.tipo));
}

function ruoloRegola(ruolo) {
  return ruolo === 'fondamentale' ? 'fondamentale' : 'complementare';
}

/** Ripetizioni, recupero e RIR di un esercizio della scheda. */
export function parametri(ruolo, profilo, e) {
  const schema = schemaObiettivo(profilo.obiettivo);
  const liv = profilo.esperienza;
  const r = ruoloRegola(ruolo);
  const [min, max] = e?.isometrico ? R.isometricoSecondi : R.ripetizioni[schema][liv][r];
  return {
    ripMin: min,
    ripMax: max,
    unita: e?.isometrico ? 'secondi' : 'ripetizioni',
    recupero: R.recupero[schema][r],
    rir: R.rir[liv][r],
  };
}

/** Durata stimata di una seduta in minuti. */
export function durataSeduta(esercizi) {
  const secondi = esercizi.reduce((tot, x) => tot + x.serie * (R.durata.secondiPerSerie + x.recupero), 0);
  return R.durata.minutiRiscaldamento + secondi / 60;
}

/** Serie settimanali per muscolo: 1 per i muscoli principali, 0,5 per i secondari (FONTI.md §A3). */
export function volumeSettimanale(giorni) {
  const v = Object.fromEntries(MUSCOLI.map((m) => [m.id, 0]));
  for (const g of giorni) {
    for (const x of g.esercizi) {
      const e = esercizio(x.id);
      for (const m of e.primari) v[m] += x.serie;
      for (const m of e.secondari) v[m] += x.serie * R.contaSecondario;
    }
  }
  return v;
}

/** Quante sedute a settimana allenano il muscolo come principale. */
export function frequenzaMuscolo(giorni, muscolo) {
  return giorni.filter((g) => g.esercizi.some((x) => esercizio(x.id).primari.includes(muscolo))).length;
}

function scegliEsercizio(s, profilo, usatiOggi, usatiSettimana) {
  let candidati = ESERCIZI.filter((e) => e.primari.includes(s.muscolo) && !usatiOggi.has(e.id) && esercizioAdatto(e, profilo));
  if (profilo.esperienza === 'principiante') {
    const facili = candidati.filter((e) => e.difficolta < 3);
    if (facili.length) candidati = facili;
  }
  if (!candidati.length) return null;
  const forza = schemaObiettivo(profilo.obiettivo) === 'forza';
  const haPesi = (profilo.attrezzi ?? []).some((a) => a !== 'corpo_libero' && a !== 'elastici');
  const punteggio = (e) => {
    const posizione = s.schemi.indexOf(e.schema);
    let p = posizione >= 0 ? -2 * posizione : -10;
    if (s.ruolo === 'fondamentale' && e.tipo === 'multi') p += 3;
    if (s.ruolo !== 'fondamentale' && e.tipo === 'mono') p += 1;
    if (e.primari[0] === s.muscolo) p += 1;
    p -= 2 * (usatiSettimana.get(e.id) ?? 0);
    if (forza && s.ruolo === 'fondamentale' && e.attrezzi.includes('bilanciere')) p += 2;
    if (haPesi && s.ruolo === 'fondamentale' && e.attrezzi.every((a) => a === 'corpo_libero')) p -= 1;
    if (profilo.esperienza === 'principiante') p -= e.difficolta - 1;
    return p;
  };
  // ordinamento stabile: a parità vince l'ordine del database (risultato sempre uguale)
  return candidati
    .map((e, i) => ({ e, i, p: punteggio(e) }))
    .sort((a, b) => b.p - a.p || a.i - b.i)[0].e;
}

function costoSerie(x) {
  return (R.durata.secondiPerSerie + x.recupero) / 60;
}

/**
 * I muscoli principali hanno la precedenza sugli accessori (FONTI.md §A11):
 * se togliendo un accessorio da una seduta c'è tempo per una serie in più del muscolo, lo si fa.
 */
function liberaTempo(muscolo, giorni, profilo, v, usatiSettimana, { serieMin, serieMax, volTetto }) {
  for (const g of giorni) {
    const iAcc = g.esercizi.map((x) => x.ruolo).lastIndexOf('accessorio');
    if (iAcc < 0) continue;
    const [tolto] = g.esercizi.splice(iAcc, 1);
    // a) una serie in più a un esercizio del muscolo in questa seduta
    const libero = profilo.durata - durataSeduta(g.esercizi);
    const x = g.esercizi.find((y) => {
      const e = esercizio(y.id);
      return e.primari.includes(muscolo) && y.serie < serieMax && costoSerie(y) <= libero
        && !e.primari.some((m) => v[m] + 1 > volTetto)
        && !e.secondari.some((m) => v[m] + R.contaSecondario > R.volumeMassimo);
    });
    if (x) {
      x.serie += 1;
      return true;
    }
    // b) un esercizio in più per il muscolo in questa seduta
    if (aggiungiEsercizio(muscolo, [g], profilo, v, usatiSettimana, { serieMin, volTetto })) return true;
    // niente da fare: l'accessorio torna al suo posto
    g.esercizi.splice(iAcc, 0, tolto);
  }
  return false;
}

/** Aggiunge un esercizio complementare per un muscolo, se c'è tempo e non si sfora il volume. */
function aggiungiEsercizio(muscolo, giorni, profilo, v, usatiSettimana, { serieMin, volTetto }) {
  const ordinati = [...giorni].sort((a, b) => durataSeduta(a.esercizi) - durataSeduta(b.esercizi));
  for (const g of ordinati) {
    const usatiOggi = new Set(g.esercizi.map((x) => x.id));
    const e = scegliEsercizio(C(muscolo, []), profilo, usatiOggi, usatiSettimana);
    if (!e) continue;
    const nuovo = { id: e.id, ruolo: 'complementare', serie: serieMin, ...parametri('complementare', profilo, e) };
    if (durataSeduta([...g.esercizi, nuovo]) > profilo.durata) continue;
    const sfora = e.primari.some((m) => v[m] + serieMin > volTetto)
      || e.secondari.some((m) => v[m] + serieMin * R.contaSecondario > R.volumeMassimo);
    if (sfora) continue;
    // va prima degli accessori, così resta in fondo solo ciò che è opzionale
    const posizione = g.esercizi.findIndex((x) => x.ruolo === 'accessorio');
    g.esercizi.splice(posizione < 0 ? g.esercizi.length : posizione, 0, nuovo);
    usatiSettimana.set(e.id, (usatiSettimana.get(e.id) ?? 0) + 1);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------
// Generatore principale
// ---------------------------------------------------------------------

/**
 * Genera la scheda.
 * @param {object} profilo  profilo completo del questionario
 * @param {object} [opzioni] { oggi: 'AAAA-MM-GG' } data di inizio del ciclo
 * @returns {{ giorni, volume, avvisi, ... }}
 */
export function generaScheda(profilo, opzioni = {}) {
  const liv = profilo.esperienza;
  const [serieMin, serieMax] = R.seriePerEsercizio[liv];
  const [volObiettivo, volTetto] = R.volumeSettimanale[liv];
  const divisione = R.divisioni[profilo.giorni];
  const sequenza = SEQUENZE[divisione][profilo.giorni];
  const avvisi = [];

  // 1) Scelta degli esercizi per ogni posto del modello
  const usatiSettimana = new Map();
  const giorni = sequenza.map((chiave, indice) => {
    const modello = MODELLI[chiave];
    const usatiOggi = new Set();
    const esercizi = [];
    for (const s of modello.slot) {
      const e = scegliEsercizio(s, profilo, usatiOggi, usatiSettimana);
      if (!e) continue;
      usatiOggi.add(e.id);
      usatiSettimana.set(e.id, (usatiSettimana.get(e.id) ?? 0) + 1);
      esercizi.push({ id: e.id, ruolo: s.ruolo, serie: serieMin, ...parametri(s.ruolo, profilo, e) });
    }
    return { nome: `Giorno ${indice + 1} — ${modello.nome}`, modello: chiave, esercizi };
  });

  // 2) Rientrare nella durata: prima via gli accessori, poi i complementari dal fondo
  for (const g of giorni) {
    while (durataSeduta(g.esercizi) > profilo.durata) {
      let i = g.esercizi.map((x) => x.ruolo).lastIndexOf('accessorio');
      if (i < 0) i = g.esercizi.map((x) => x.ruolo).lastIndexOf('complementare');
      if (i < 0) {
        // restano solo fondamentali: si toglie l'ultimo (se ne resta almeno uno)
        if (g.esercizi.length <= 1) break;
        i = g.esercizi.length - 1;
      }
      g.esercizi.splice(i, 1);
    }
  }

  // 3) Aggiungere serie dove il volume è sotto l'obiettivo, finché c'è tempo
  const sottoObiettivo = () => {
    const v = volumeSettimanale(giorni);
    return MUSCOLI_PRINCIPALI.filter((m) => v[m] < volObiettivo).sort((a, b) => v[a] - v[b]);
  };
  let sicurezza = 500;
  while (sicurezza-- > 0) {
    const v = volumeSettimanale(giorni);
    let aggiunto = false;
    for (const muscolo of sottoObiettivo()) {
      const opzioni = [];
      for (const g of giorni) {
        const libero = profilo.durata - durataSeduta(g.esercizi);
        for (const x of g.esercizi) {
          const e = esercizio(x.id);
          if (!e.primari.includes(muscolo) || x.serie >= serieMax || costoSerie(x) > libero) continue;
          const sfora = e.primari.some((m) => v[m] + 1 > volTetto) || e.secondari.some((m) => v[m] + R.contaSecondario > R.volumeMassimo);
          if (sfora) continue;
          opzioni.push({ x, libero, principale: e.primari[0] === muscolo });
        }
      }
      if (!opzioni.length) {
        // nessuna serie aggiungibile: si prova ad aggiungere un esercizio nel giorno con più tempo libero
        if (aggiungiEsercizio(muscolo, giorni, profilo, v, usatiSettimana, { serieMin, volTetto })
          || liberaTempo(muscolo, giorni, profilo, v, usatiSettimana, { serieMin, serieMax, volTetto })) {
          aggiunto = true;
          break;
        }
        continue;
      }
      opzioni.sort((a, b) => (b.principale - a.principale) || (a.x.serie - b.x.serie) || (b.libero - a.libero));
      opzioni[0].x.serie += 1;
      aggiunto = true;
      break;
    }
    if (!aggiunto) break;
  }

  // 4) Mai oltre il volume massimo (FONTI.md §A3): si tolgono serie o esercizi complementari
  sicurezza = 500;
  while (sicurezza-- > 0) {
    const v = volumeSettimanale(giorni);
    const troppo = MUSCOLI.map((m) => m.id).find((m) => v[m] > R.volumeMassimo);
    if (!troppo) break;
    let fatto = false;
    for (const g of [...giorni].reverse()) {
      for (const x of [...g.esercizi].reverse()) {
        const e = esercizio(x.id);
        if ((e.primari.includes(troppo) || e.secondari.includes(troppo)) && x.serie > serieMin) {
          x.serie -= 1;
          fatto = true;
          break;
        }
      }
      if (fatto) break;
    }
    if (!fatto) {
      for (const g of [...giorni].reverse()) {
        const i = g.esercizi.findLastIndex((x) => x.ruolo !== 'fondamentale'
          && (esercizio(x.id).primari.includes(troppo) || esercizio(x.id).secondari.includes(troppo)));
        if (i >= 0) { g.esercizi.splice(i, 1); fatto = true; break; }
      }
    }
    if (!fatto) break;
  }

  // 5) Controlli finali e avvisi
  const volume = volumeSettimanale(giorni);
  for (const m of MUSCOLI_PRINCIPALI) {
    const nome = MUSCOLI.find((x) => x.id === m).nome.toLowerCase();
    // esercizi per questo muscolo che si potrebbero fare con gli attrezzi, ma sono esclusi per un dolore
    const senzaDolori = { ...profilo, dolori: [] };
    const zoneEscluse = [...new Set(ESERCIZI
      .filter((e) => e.primari.includes(m) && esercizioAdatto(e, senzaDolori) && !esercizioAdatto(e, profilo))
      .flatMap((e) => e.articolazioni.filter((z) => (profilo.dolori ?? []).includes(z))))];
    const colpaDolore = zoneEscluse.length > 0 && frequenzaMuscolo(giorni, m) < R.frequenzaMinimaMuscolo;
    if (volume[m] < R.volumeMinimo) {
      avvisi.push(colpaDolore
        ? `${nome}: quasi tutti gli esercizi sono stati esclusi per il dolore segnalato (${zoneEscluse.join(', ')}). Chiedi a un fisioterapista quali esercizi puoi fare in sicurezza; quando il dolore è passato, toglilo dal profilo e rigenera la scheda.`
        : `${nome}: ${formatta(volume[m])} serie a settimana, sotto il minimo consigliato di ${R.volumeMinimo}. Con più tempo, più giorni o più attrezzi la scheda sarebbe più completa.`);
    }
    const f = frequenzaMuscolo(giorni, m);
    if (volume[m] > 0 && f < R.frequenzaMinimaMuscolo && !colpaDolore) {
      avvisi.push(`${nome}: allenato ${f} volta a settimana (consigliate almeno ${R.frequenzaMinimaMuscolo}).`);
    }
  }
  for (const g of giorni) g.durataStimata = Math.round(durataSeduta(g.esercizi));

  return {
    creataIl: opzioni.oggi ?? null,
    inizioCiclo: opzioni.oggi ?? null,
    obiettivo: profilo.obiettivo,
    schema: schemaObiettivo(profilo.obiettivo),
    livello: liv,
    divisione,
    durataMax: profilo.durata,
    ciclo: { settimane: R.scarico.ogniSettimane },
    giorni,
    volume,
    avvisi,
  };
}

function formatta(n) {
  return String(Math.round(n * 10) / 10).replace('.', ',');
}

// ---------------------------------------------------------------------
// Ciclo e settimana di scarico (FONTI.md §A9)
// ---------------------------------------------------------------------

/** Numero della settimana nel ciclo (1…ogniSettimane) per una data. */
export function settimanaDelCiclo(inizioISO, oggiISO) {
  if (!inizioISO || !oggiISO) return 1;
  const giorniPassati = Math.floor((Date.parse(oggiISO) - Date.parse(inizioISO)) / 86400000);
  if (!Number.isFinite(giorniPassati) || giorniPassati < 0) return 1;
  return (Math.floor(giorniPassati / 7) % R.scarico.ogniSettimane) + 1;
}

export function eScarico(numeroSettimana) {
  return numeroSettimana === R.scarico.ogniSettimane;
}

/** Esercizi di un giorno adattati alla settimana di scarico: serie ridotte e più margine (RIR). */
export function eserciziScarico(esercizi) {
  return esercizi.map((x) => ({
    ...x,
    serie: Math.max(1, Math.round(x.serie * R.scarico.fattoreSerie)),
    rir: x.rir + R.scarico.rirExtra,
  }));
}
