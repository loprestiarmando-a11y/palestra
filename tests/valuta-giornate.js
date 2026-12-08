// valuta-giornate.js — strumento di controllo (non è un test): genera le giornate di esempio
// per molti profili diversi e riassume quanto sono precise e quali grammature escono.
// Uso: aprire la console su http://localhost:8010/tests/test.html ed eseguire
//   (await import('./valuta-giornate.js')).valuta()
import { pianoCalorico, generaGiornate } from '../js/nutrizione.js';

const NO = { cuore: false, petto: false, vertigini: false, cronica: false, farmaci: false, ossa: false, supervisione: false, dca: false };
const base = {
  eta: 30, sesso: 'M', peso: 78, altezza: 178, obiettivo: 'ipertrofia', esperienza: 'principiante', attivita: 'leggero',
  giorni: 3, durata: 60, attrezzi: ['manubri'], dolori: [], salute: NO, dieta: 'onnivoro', intolleranze: [], allergie: [], esclusi: [], pasti: 4,
};

function profili() {
  const out = [];
  for (const sesso of ['M', 'F']) {
    for (const peso of sesso === 'M' ? [60, 78, 95, 115] : [50, 62, 75, 95]) {
      for (const obiettivo of ['ipertrofia', 'forza', 'dimagrimento', 'ricomposizione', 'salute']) {
        for (const dieta of ['onnivoro', 'vegetariano', 'vegano']) {
          for (const pasti of [3, 4, 5]) {
            for (const attivita of ['sedentario', 'leggero', 'moderato', 'intenso']) {
              out.push({ ...base, sesso, peso, altezza: sesso === 'M' ? 178 : 165, obiettivo, dieta, pasti, attivita });
            }
          }
        }
      }
    }
  }
  return out;
}

export function valuta() {
  let giornate = 0; let entro5 = 0; let entro10 = 0; let protOk = 0;
  const massimi = {};
  for (const p of profili()) {
    const piano = pianoCalorico(p);
    if (!piano?.disponibile) continue;
    for (const g of generaGiornate(p, piano)) {
      giornate += 1;
      const err = Math.abs(g.totali.kcal - piano.kcal) / piano.kcal;
      if (err <= 0.05) entro5 += 1;
      if (err <= 0.10) entro10 += 1;
      if (g.totali.proteine >= piano.proteine * 0.9) protOk += 1;
      for (const pasto of g.pasti) for (const a of pasto.alimenti) massimi[a.nome] = Math.max(massimi[a.nome] ?? 0, a.g);
    }
  }
  const pct = (n) => `${((n / giornate) * 100).toFixed(1)}%`;
  return {
    giornate,
    caloriaEntro5: pct(entro5),
    caloriaEntro10: pct(entro10),
    proteineOk: pct(protOk),
    grammiMassimi: Object.entries(massimi).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([n, g]) => `${n}: ${g} g`),
  };
}
