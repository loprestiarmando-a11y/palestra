// nutrizione.js — calcolo di calorie e macronutrienti, e giornate di esempio.
// Logica pura: riceve dati, restituisce dati. Tutti i numeri vengono da REGOLE (→ docs/FONTI.md).

import { REGOLE } from './regole.js';

const N = REGOLE.nutrizione;

/** Metabolismo basale (kcal/giorno), equazione di Mifflin-St Jeor (FONTI.md §N1). */
export function metabolismoBasale({ peso, altezza, eta, sesso }) {
  const m = N.mifflin;
  return m.peso * peso + m.altezza * altezza - m.eta * eta + (sesso === 'F' ? m.costanteF : m.costanteM);
}

/** Calorie medie al giorno spese con gli allenamenti con i pesi (FONTI.md §N3). */
export function kcalAllenamento({ peso, durata = 0, giorni = 0 }) {
  return (N.metPesi - 1) * peso * (durata / 60) * (giorni / 7);
}

/** Dispendio energetico giornaliero totale: MB × PAL + allenamenti (FONTI.md §N2, §N3). */
export function dispendioGiornaliero(p) {
  const pal = N.pal[p.attivita] ?? N.pal.sedentario;
  return metabolismoBasale(p) * pal + kcalAllenamento(p);
}

export function bmi({ peso, altezza }) {
  const m = altezza / 100;
  return peso / (m * m);
}

/** Peso su cui calcolare le proteine: oltre BMI 30 si usa il peso a BMI 25 (FONTI.md §N8). */
export function pesoRiferimentoProteine(p) {
  if (bmi(p) < N.bmiSogliaProteine) return p.peso;
  const m = p.altezza / 100;
  return N.bmiRiferimentoProteine * m * m;
}

/**
 * Piano calorico completo.
 * Restituisce { disponibile, motivo, mb, tdee, kcal, proteine, grassi, carboidrati, fibre, acqua, ... }
 * (kcal arrotondate all'unità, grammi all'unità, acqua in litri).
 */
export function pianoCalorico(p) {
  const s = p.salute ?? {};
  if (s.gravidanza === true) {
    return {
      disponibile: false,
      motivo: 'In gravidanza o nel post-parto il fabbisogno cambia: il piano va concordato con il medico o con un nutrizionista.',
    };
  }

  const mb = metabolismoBasale(p);
  const tdee = dispendioGiornaliero(p);
  const avvisi = [];

  let obiettivo = p.obiettivo;
  if (s.dca === true && (obiettivo === 'dimagrimento')) {
    obiettivo = 'ricomposizione';
    avvisi.push('Per la tua sicurezza l\'app non propone diete ipocaloriche: le calorie sono al mantenimento. Parlane con un professionista.');
  }

  let kcal;
  let deficit = false;
  if (obiettivo === 'dimagrimento') {
    // perdita prudente: 0,5% del peso a settimana (FONTI.md §N5)
    const kcalGiorno = (p.peso * N.perditaSettimanale.obiettivo * N.kcalPerKg) / 7;
    kcal = tdee - kcalGiorno;
    deficit = true;
  } else {
    kcal = tdee * (1 + (N.surplus[obiettivo] ?? 0));
    deficit = obiettivo === 'ricomposizione';
  }

  // Limiti di sicurezza (FONTI.md §N5, §N7)
  const massimoDeficit = (p.peso * N.perditaSettimanale.massimo * N.kcalPerKg) / 7;
  kcal = Math.max(kcal, tdee - massimoDeficit);
  const minimo = Math.max(N.minimoKcal[p.sesso] ?? N.minimoKcal.F, mb);
  if (kcal < minimo) {
    kcal = minimo;
    avvisi.push(`Le calorie sono state portate alla soglia minima di sicurezza (${Math.round(minimo)} kcal).`);
  }

  // Macronutrienti
  const pesoRif = pesoRiferimentoProteine(p);
  const proteine = pesoRif * (deficit ? N.proteine.deficit : N.proteine.normale);
  const grassi = (kcal * N.grassi.quota) / N.kcalPerGrammo.grassi;
  const carboidrati = Math.max(0, (kcal - proteine * N.kcalPerGrammo.proteine - grassi * N.kcalPerGrammo.grassi) / N.kcalPerGrammo.carboidrati);

  const variazioneSettimanaleKg = ((kcal - tdee) * 7) / N.kcalPerKg;

  return {
    disponibile: true,
    obiettivo,
    mb: Math.round(mb),
    tdee: Math.round(tdee),
    kcal: Math.round(kcal),
    proteine: Math.round(proteine),
    grassi: Math.round(grassi),
    carboidrati: Math.round(carboidrati),
    fibre: Math.round(Math.max(N.fibre.minimo, (kcal / 1000) * N.fibre.per1000kcal)),
    acqua: N.acqua[p.sesso] ?? N.acqua.F,
    proteinePerPasto: Math.round(pesoRif * N.proteinePerPasto),
    saturiMaxG: Math.round((kcal * N.saturiMassimo) / N.kcalPerGrammo.grassi),
    variazioneSettimanaleKg: Math.round(variazioneSettimanaleKg * 100) / 100,
    avvisi,
  };
}
