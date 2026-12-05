// regole.js — legge la knowledge base (data/linee-guida.json) e la rende disponibile al codice.
// TUTTI i numeri di scheda e dieta vengono da quel file: qui non ci sono valori scritti a mano.
// - REGOLE: oggetto con i valori, organizzato per percorso (es. REGOLE.allenamento.volumeMinimo)
// - regola(id): la regola completa (valore, unità, a chi si applica, fonti, spiegazione) per il "Perché?"
// - fonte(chiave): titolo, anno, DOI e link di una fonte

const indirizzo = new URL('../data/linee-guida.json', import.meta.url);

async function caricaKnowledgeBase() {
  const risposta = await fetch(indirizzo);
  if (!risposta.ok) throw new Error(`Impossibile leggere le linee guida (${risposta.status})`);
  return risposta.json();
}

export const LINEE_GUIDA = await caricaKnowledgeBase();

function congela(oggetto) {
  if (oggetto && typeof oggetto === 'object' && !Object.isFrozen(oggetto)) {
    Object.freeze(oggetto);
    for (const v of Object.values(oggetto)) congela(v);
  }
  return oggetto;
}

function costruisciRegole(regole) {
  const radice = {};
  for (const r of regole) {
    const parti = r.id.split('.');
    let nodo = radice;
    for (const p of parti.slice(0, -1)) nodo = (nodo[p] ??= {});
    nodo[parti[parti.length - 1]] = structuredClone(r.valore);
  }
  return congela(radice);
}

export const REGOLE = costruisciRegole(LINEE_GUIDA.regole);

const PER_ID = new Map(LINEE_GUIDA.regole.map((r) => [r.id, r]));

/** La regola con questo id, oppure quella del "genitore" più vicino (es. ripetizioni.forza.principiante). */
export function regola(id) {
  const parti = id.split('.');
  for (let n = parti.length; n > 0; n -= 1) {
    const r = PER_ID.get(parti.slice(0, n).join('.'));
    if (r) return r;
  }
  return null;
}

export function fonte(chiave) {
  return LINEE_GUIDA.fonti[chiave] ?? null;
}

/** Citazione breve, es. "ACSM 2026" → "Currier BS et al., 2026". */
export function citazioneBreve(chiave) {
  const f = fonte(chiave);
  return f ? `${f.autori.split(',')[0]}, ${f.anno}` : chiave;
}

export const ETICHETTE_AFFIDABILITA = {
  verificato: 'confermato dalla fonte',
  scelta: 'scelta dell\'app dentro le indicazioni della fonte',
  debole: 'evidenza debole o da confermare',
  pratico: 'dato pratico, non scientifico',
};
