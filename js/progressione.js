// progressione.js — regole del diario: suggerimento di progressione del carico, prossimo giorno, seduta nuova.
// Logica pura: riceve dati, restituisce dati. Niente DOM, niente localStorage.

import { num } from './util.js';
import { REGOLE } from './regole.js';
import { esercizio, attrezzoDiCarico } from './data/esercizi.js';
import { settimanaDelCiclo, eScarico, eserciziScarico } from './motore-scheda.js';

const P = REGOLE.allenamento.progressione;
const MUSCOLI_GRANDI = ['petto', 'dorsali', 'quadricipiti', 'femorali', 'glutei'];

/** Percentuale di aumento: maggiore per i multiarticolari dei muscoli grandi (FONTI.md §A8). */
export function incrementoPer(e) {
  return e.tipo === 'multi' && e.primari.some((m) => MUSCOLI_GRANDI.includes(m)) ? P.incrementoGrandi : P.incrementoPiccoli;
}

/** Arrotonda un carico al passo dell'attrezzo (es. 2,5 kg per il bilanciere), almeno un passo in più. */
export function caricoSuccessivo(kg, e) {
  const passo = P.passoMinimoKg[attrezzoDiCarico(e)] ?? 1;
  const obiettivo = kg * (1 + incrementoPer(e));
  const arrotondato = Math.round(obiettivo / passo) * passo;
  return Math.max(arrotondato, kg + passo);
}

/** Diario ordinato dalla seduta più recente. */
export function dallaPiuRecente(diario) {
  return [...diario].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : (b.creataIl ?? 0) - (a.creataIl ?? 0)));
}

/** Le sedute (dalla più recente) in cui compare l'esercizio, con almeno una serie registrata. */
export function storicoEsercizio(diario, idEsercizio) {
  return dallaPiuRecente(diario)
    .map((s) => ({ data: s.data, ...s.esercizi.find((x) => x.id === idEsercizio) }))
    .filter((x) => x.serie?.some((r) => r.rip > 0));
}

function caricoSeduta(x) {
  return Math.max(0, ...x.serie.map((r) => r.kg || 0));
}

/** In questa seduta tutte le serie sono arrivate al massimo delle ripetizioni senza superare lo sforzo previsto? */
function alMassimo(x, numeroSerie) {
  const fatte = x.serie.filter((r) => r.rip > 0);
  const tutteFatte = fatte.length >= Math.min(numeroSerie ?? fatte.length, x.serie.length);
  const ripOk = fatte.every((r) => r.rip >= x.ripMax);
  const rirOk = x.rirFatto === undefined || x.rirFatto === null || x.rirFatto >= x.rir;
  return tutteFatte && ripOk && rirOk;
}

/**
 * Suggerimento per la prossima seduta di un esercizio.
 * @returns {{ tipo: 'primo'|'aumenta'|'mantieni'|'ripetizioni'|'difficolta', kg?: number, testo: string }}
 */
export function suggerimento(diario, voceScheda) {
  const e = esercizio(voceScheda.id);
  const storico = storicoEsercizio(diario, voceScheda.id);
  const unita = voceScheda.unita === 'secondi' ? 'secondi' : 'ripetizioni';
  if (!storico.length) {
    return { tipo: 'primo', testo: `Prima volta: scegli un carico con cui arrivi a ${voceScheda.ripMin}–${voceScheda.ripMax} ${unita} lasciandone circa ${voceScheda.rir} in riserva.` };
  }
  const ultima = storico[0];
  const kg = caricoSeduta(ultima);
  const recenti = storico.slice(0, P.sedutePerConferma);
  const confermato = recenti.length >= P.sedutePerConferma
    && recenti.every((x) => alMassimo(x, voceScheda.serie) && caricoSeduta(x) === kg);

  if (confermato) {
    if (!attrezzoDiCarico(e) || kg === 0) {
      return { tipo: 'difficolta', testo: `Hai raggiunto ${voceScheda.ripMax} ${unita} in tutte le serie per ${P.sedutePerConferma} sedute: passa a una variante più difficile (o aggiungi un carico).` };
    }
    const nuovo = caricoSuccessivo(kg, e);
    return { tipo: 'aumenta', kg: nuovo, testo: `Ottimo! Massimo raggiunto per ${P.sedutePerConferma} sedute di fila: aumenta a ${num(nuovo, nuovo % 1 ? 1 : 0)} kg e riparti da ${voceScheda.ripMin} ${unita}.` };
  }
  if (alMassimo(ultima, voceScheda.serie)) {
    return { tipo: 'mantieni', kg, testo: `Massimo raggiunto: conferma ${num(kg, kg % 1 ? 1 : 0)} kg anche questa volta; se ci riesci di nuovo, la prossima volta si aumenta.` };
  }
  const fatte = ultima.serie.filter((r) => r.rip > 0);
  if (fatte.some((r) => r.rip < ultima.ripMin)) {
    return { tipo: 'mantieni', kg, testo: `L'ultima volta alcune serie sono rimaste sotto ${ultima.ripMin} ${unita}: mantieni ${num(kg, kg % 1 ? 1 : 0)} kg. Se succede ancora, riduci un po' il carico.` };
  }
  if (ultima.rirFatto !== undefined && ultima.rirFatto !== null && ultima.rirFatto < ultima.rir && fatte.every((r) => r.rip >= ultima.ripMax)) {
    return { tipo: 'mantieni', kg, testo: `Hai fatto tutte le ripetizioni ma più vicino al cedimento del previsto: ripeti ${num(kg, kg % 1 ? 1 : 0)} kg.` };
  }
  return { tipo: 'ripetizioni', kg, testo: `Stesso carico (${num(kg, kg % 1 ? 1 : 0)} kg): prova ad aggiungere 1 ripetizione per serie, fino a ${voceScheda.ripMax}.` };
}

/**
 * Ripetizioni (o secondi) da provare in una serie: una in più dell'ultima volta se il carico è lo stesso,
 * il minimo previsto se il carico cambia o è la prima volta. Mai fuori dall'intervallo della scheda.
 */
export function obiettivoSerie(diario, voce, indice, kg) {
  const ultima = storicoEsercizio(diario, voce.id)[0]?.serie[indice];
  if (!ultima?.rip || (ultima.kg ?? null) !== (kg ?? null)) return voce.ripMin;
  return Math.min(voce.ripMax, Math.max(voce.ripMin, ultima.rip + 1));
}

/** Indice del giorno di scheda da proporre: quello dopo l'ultimo allenamento registrato. */
export function prossimoGiorno(diario, numeroGiorni) {
  if (!diario.length || !numeroGiorni) return 0;
  const ultima = dallaPiuRecente(diario)[0];
  return ((ultima.giorno ?? -1) + 1) % numeroGiorni;
}

/** Crea una seduta vuota dal giorno di scheda. */
export function nuovaSeduta(scheda, indiceGiorno, data, diario = []) {
  const giorno = scheda.giorni[indiceGiorno];
  const scarico = eScarico(settimanaDelCiclo(scheda.inizioCiclo, data));
  const voci = scarico ? eserciziScarico(giorno.esercizi) : giorno.esercizi;
  return {
    data,
    giorno: indiceGiorno,
    nomeGiorno: giorno.nome,
    scarico,
    esercizi: voci.map((x) => {
      const s = suggerimento(diario, x);
      return {
        id: x.id,
        ruolo: x.ruolo,
        ripMin: x.ripMin,
        ripMax: x.ripMax,
        unita: x.unita,
        rir: x.rir,
        recupero: x.recupero,
        rirFatto: null,
        serie: Array.from({ length: x.serie }, () => ({ kg: s.kg ?? null, rip: null })),
      };
    }),
  };
}
