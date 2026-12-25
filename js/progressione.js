// progressione.js — regole del diario: suggerimento di progressione del carico, prossimo giorno, seduta nuova.
// Logica pura: riceve dati, restituisce dati. Niente DOM, niente localStorage.

import { kg as kgIT } from './util.js';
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

const chili = (n) => `${kgIT(n)} kg`;

/**
 * Suggerimento per la prossima seduta di un esercizio.
 * Le settimane di scarico non contano: lì si lavora apposta di meno, non sono una misura dei progressi.
 * @param {{ scarico?: boolean }} [opzioni] scarico: la seduta da preparare è in settimana di scarico
 * @returns {{ tipo: 'primo'|'scarico'|'aumenta'|'mantieni'|'ripetizioni'|'difficolta', kg?: number, testo: string }}
 */
export function suggerimento(diario, voceScheda, { scarico = false } = {}) {
  const e = esercizio(voceScheda.id);
  const storico = storicoEsercizio(diario.filter((s) => !s.scarico), voceScheda.id);
  const secondi = voceScheda.unita === 'secondi';
  const unita = secondi ? 'secondi' : 'ripetizioni';
  const intervallo = `${voceScheda.ripMin}–${voceScheda.ripMax} ${unita}`;
  const conPeso = Boolean(e && attrezzoDiCarico(e));
  if (!storico.length) {
    const testo = secondi ? `Prima volta: tieni la posizione per ${intervallo} e fermati quando non riesci più a mantenerla bene.`
      : conPeso ? `Prima volta: scegli un carico con cui arrivi a ${intervallo} lasciandone circa ${voceScheda.rir} in riserva.`
        : `Prima volta: fai ${intervallo} per serie, lasciandone circa ${voceScheda.rir} in riserva.`;
    return { tipo: 'primo', testo };
  }
  const ultima = storico[0];
  const kg = caricoSeduta(ultima);
  if (scarico) {
    return { tipo: 'scarico', kg: kg || undefined, testo: `Settimana di scarico: ${kg ? `stesso carico dell'ultima volta (${chili(kg)}), ` : ''}meno serie e più margine. Oggi non si aumenta: serve a recuperare.` };
  }
  if (conPeso && kg === 0) {
    return { tipo: 'primo', testo: `L'ultima volta non hai scritto il carico: segnalo oggi, così la prossima volta l'app può dirti quando aumentare. Obiettivo ${intervallo}.` };
  }
  const recenti = storico.slice(0, P.sedutePerConferma);
  const confermato = recenti.length >= P.sedutePerConferma
    && recenti.every((x) => alMassimo(x, voceScheda.serie) && caricoSeduta(x) === kg);

  if (confermato) {
    if (!conPeso) {
      return { tipo: 'difficolta', kg: kg || undefined, testo: `Hai raggiunto ${voceScheda.ripMax} ${unita} in tutte le serie per ${P.sedutePerConferma} sedute: passa a una variante più difficile${secondi ? '' : ' (o aggiungi un carico)'}.` };
    }
    const nuovo = caricoSuccessivo(kg, e);
    return { tipo: 'aumenta', kg: nuovo, testo: `Ottimo! Massimo raggiunto per ${P.sedutePerConferma} sedute di fila: aumenta a ${chili(nuovo)} e riparti da ${voceScheda.ripMin} ${unita}.` };
  }
  const base = { kg: kg || undefined };
  const fatte = ultima.serie.filter((r) => r.rip > 0);
  if (alMassimo(ultima, voceScheda.serie)) {
    return { ...base, tipo: 'mantieni', testo: kg
      ? `Massimo raggiunto: conferma ${chili(kg)} anche questa volta; se ci riesci di nuovo, la prossima volta si aumenta.`
      : `Massimo raggiunto: ripeti ${voceScheda.ripMax} ${unita}; se ci riesci di nuovo, si passa a qualcosa di più difficile.` };
  }
  if (fatte.some((r) => r.rip < ultima.ripMin)) {
    return { ...base, tipo: 'mantieni', testo: `L'ultima volta alcune serie sono rimaste sotto ${ultima.ripMin} ${unita}: ${kg
      ? `mantieni ${chili(kg)}. Se succede ancora, riduci un po' il carico.` : 'punta ad arrivarci in tutte. Se succede ancora, scegli una variante più facile.'}` };
  }
  if (ultima.rirFatto !== undefined && ultima.rirFatto !== null && ultima.rirFatto < ultima.rir && fatte.every((r) => r.rip >= ultima.ripMax)) {
    return { ...base, tipo: 'mantieni', testo: `Hai fatto tutte le ripetizioni ma più vicino al cedimento del previsto: ripeti ${kg ? chili(kg) : 'uguale'}.` };
  }
  return { ...base, tipo: 'ripetizioni', testo: `${kg ? `Stesso carico (${chili(kg)}): prova ad aggiungere` : 'Prova ad aggiungere'} ${secondi ? 'qualche secondo' : '1 ripetizione'} per serie, fino a ${voceScheda.ripMax}.` };
}

/**
 * Ripetizioni (o secondi) da provare in una serie: una in più dell'ultima volta se il carico è lo stesso,
 * il minimo previsto se il carico cambia, se è la prima volta o in scarico. Mai fuori dall'intervallo della scheda.
 */
export function obiettivoSerie(diario, voce, indice, kg, scarico = false) {
  if (scarico) return voce.ripMin;
  const ultima = storicoEsercizio(diario.filter((s) => !s.scarico), voce.id)[0]?.serie[indice];
  if (!ultima?.rip || (ultima.kg || 0) !== (kg || 0)) return voce.ripMin;
  return Math.min(voce.ripMax, Math.max(voce.ripMin, ultima.rip + 1));
}

// Controllo errori di battitura (non regole scientifiche): oltre questi limiti l'app chiede conferma
const SOSPETTO = { volteIlCarico: 1.5, chiliInPiu: 10, primaVoltaKg: 200, volteLeRipetizioni: 3 };

/** Domanda da fare se una serie sembra un errore di battitura (425 invece di 42,5); null se è plausibile. */
export function serieSospetta(diario, voce, { kg, rip }) {
  const passati = storicoEsercizio(diario, voce.id).map(caricoSeduta);
  const massimo = Math.max(0, ...passati);
  if (kg > 0 && (massimo ? kg > massimo * SOSPETTO.volteIlCarico && kg > massimo + SOSPETTO.chiliInPiu : kg > SOSPETTO.primaVoltaKg)) {
    return massimo ? `Hai scritto ${chili(kg)}, ma finora il massimo era ${chili(massimo)}.` : `Hai scritto ${chili(kg)}: è giusto?`;
  }
  if (rip > voce.ripMax * SOSPETTO.volteLeRipetizioni) return `Hai scritto ${rip} ${voce.unita === 'secondi' ? 'secondi' : 'ripetizioni'}: è giusto?`;
  return null;
}

const W = REGOLE.allenamento.riscaldamento.serie;

/** Serve scaldarsi? Solo con i pesi, e solo se il muscolo principale non ha già lavorato negli esercizi prima. */
export function serveRiscaldamento(esercizi, indice) {
  const e = esercizio(esercizi[indice].id);
  if (!e || !attrezzoDiCarico(e) || esercizi[indice].unita === 'secondi') return false;
  const giaCaldi = esercizi.slice(0, indice).flatMap((x) => {
    const prima = esercizio(x.id);
    if (!prima) return [];
    // per un esercizio impegnativo (es. stacco dopo lo squat) aver solo "aiutato" prima non basta
    return e.tipo === 'multi' ? prima.primari : [...prima.primari, ...prima.secondari];
  });
  return !giaCaldi.includes(e.primari[0]);
}

/**
 * Serie leggere prima di quelle vere, con chili che si possono davvero caricare.
 * Con pesi già molto bassi può restarne una sola o nessuna (non esiste un carico più leggero).
 */
export function serieRiscaldamento(idEsercizio, kg, barra = 0) {
  const attrezzo = attrezzoDiCarico(esercizio(idEsercizio));
  const passo = P.passoMinimoKg[attrezzo] ?? 1;
  const minimo = attrezzo === 'bilanciere' ? barra : passo;
  const pesi = W.frazioniDelCarico.map((f) => Math.max(minimo, Math.round((kg * f) / passo) * passo));
  return [...new Set(pesi)].filter((p) => p < kg).map((p) => ({ kg: p, rip: W.ripetizioni }));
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
      const s = suggerimento(diario, x, { scarico });
      return {
        id: x.id,
        ruolo: x.ruolo,
        ripMin: x.ripMin,
        ripMax: x.ripMax,
        unita: x.unita,
        rir: x.rir,
        recupero: x.recupero,
        rirFatto: null,
        serie: Array.from({ length: x.serie }, () => ({ kg: s.kg ?? null, rip: null, fatta: false })),
      };
    }),
  };
}
