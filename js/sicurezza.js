// sicurezza.js — screening di sicurezza (logica pura, niente DOM).
// Usato dal questionario, dal motore della scheda e dal calcolo nutrizionale.

import { REGOLE } from './regole.js';
import { DOMANDE_SALUTE } from './data/opzioni.js';

/** Domande di salute pertinenti per questo profilo (la gravidanza solo se sesso F). */
export function domandeSalutePer(p) {
  return DOMANDE_SALUTE.filter((d) => !d.soloSesso || d.soloSesso === p?.sesso);
}

// Domande di salute che, con un "sì", bloccano la generazione di scheda e dieta (screening ispirato al PAR-Q+)
export const DOMANDE_BLOCCANTI = ['cuore', 'petto', 'vertigini', 'cronica', 'farmaci', 'supervisione', 'gravidanza'];

/**
 * Screening di sicurezza: con segnali di rischio l'app NON genera scheda né dieta e invita a sentire un medico.
 * @returns {{ bloccato: boolean, motivi: string[] }}
 */
export function bloccoSicurezza(p) {
  const s = p?.salute ?? {};
  const motivi = domandeSalutePer(p)
    .filter((d) => DOMANDE_BLOCCANTI.includes(d.id) && s[d.id] === true)
    .map((d) => d.testo);
  return { bloccato: motivi.length > 0, motivi };
}

/** Sotto i 18 anni: niente calorie né integratori, solo consigli generali. */
export function eMinorenne(p) {
  return typeof p?.eta === 'number' && p.eta < REGOLE.salute.etaMinimaPianoCalorico;
}

