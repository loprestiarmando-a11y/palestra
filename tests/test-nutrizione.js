import { test, vero, uguale, circa } from './mini-test.js';
import { metabolismoBasale, dispendioGiornaliero, pianoCalorico, pesoRiferimentoProteine, kcalAllenamento } from '../js/nutrizione.js';
import { REGOLE } from '../js/regole.js';

// Esempi calcolati a mano (vedi i commenti con i passaggi)
const uomo = { eta: 30, sesso: 'M', peso: 80, altezza: 180, attivita: 'leggero', giorni: 3, durata: 60, obiettivo: 'ipertrofia', salute: {} };
// MB = 10·80 + 6,25·180 − 5·30 + 5 = 800 + 1125 − 150 + 5 = 1780
// Allenamento = (3,5 − 1) · 80 · 1 h · 3/7 = 85,714
// TDEE = 1780 · 1,55 + 85,714 = 2759 + 85,714 = 2844,714

test('uomo 30 anni, 80 kg, 180 cm: metabolismo basale 1780 kcal', () => {
  circa(metabolismoBasale(uomo), 1780, 1);
});

test('uomo: dispendio giornaliero 2845 kcal', () => {
  circa(kcalAllenamento(uomo), 85.714, 0.01);
  circa(dispendioGiornaliero(uomo), 2844.714, 1);
});

test('uomo ipertrofia: +10% = 3129 kcal, proteine 128 g, grassi 87 g', () => {
  const r = pianoCalorico(uomo);
  circa(r.kcal, 3129, 1);            // 2844,714 · 1,10 = 3129,19
  uguale(r.proteine, 128);           // 1,6 · 80
  circa(r.grassi, 87, 1);            // 3129,19 · 0,25 / 9 = 86,92
  circa(r.carboidrati, 459, 1);      // (3129,19 − 128·4 − 86,92·9) / 4 = (3129,19 − 512 − 782,30) / 4 = 458,72
});

test('uomo dimagrimento: −440 kcal/giorno (0,5% del peso a settimana) = 2405 kcal, proteine 160 g', () => {
  const r = pianoCalorico({ ...uomo, obiettivo: 'dimagrimento' });
  // deficit = 80 · 0,005 · 7700 / 7 = 440
  circa(r.kcal, 2405, 1);
  uguale(r.proteine, 160);           // 2,0 · 80
  circa(r.variazioneSettimanaleKg, -0.4, 0.01);
});

test('donna 25 anni, 60 kg, 165 cm sedentaria: MB 1345 kcal', () => {
  // 600 + 1031,25 − 125 − 161 = 1345,25
  circa(metabolismoBasale({ peso: 60, altezza: 165, eta: 25, sesso: 'F' }), 1345.25, 0.01);
});

test('le calorie non scendono mai sotto la soglia di sicurezza', () => {
  // donna 60 anni, 45 kg, 150 cm: MB = 450 + 937,5 − 300 − 161 = 926,5; TDEE ≈ 1313; −247,5 → 1066 < 1200
  const r = pianoCalorico({ eta: 60, sesso: 'F', peso: 45, altezza: 150, attivita: 'sedentario', giorni: 2, durata: 30, obiettivo: 'dimagrimento', salute: {} });
  uguale(r.kcal, REGOLE.nutrizione.minimoKcal.F);
  vero(r.avvisi.length > 0);
});

test('soglia di sicurezza su molti profili diversi', () => {
  for (const sesso of ['M', 'F']) {
    for (const peso of [40, 60, 90, 140]) {
      for (const eta of [18, 40, 80]) {
        const p = { sesso, peso, altezza: 160, eta, attivita: 'sedentario', giorni: 2, durata: 30, obiettivo: 'dimagrimento', salute: {} };
        const r = pianoCalorico(p);
        vero(r.kcal >= REGOLE.nutrizione.minimoKcal[sesso], `${sesso} ${peso} kg ${eta} anni: ${r.kcal}`);
        vero(r.kcal >= Math.round(metabolismoBasale(p)), `sotto il metabolismo basale: ${r.kcal}`);
        vero(r.variazioneSettimanaleKg >= -peso * REGOLE.nutrizione.perditaSettimanale.massimo - 0.01, 'perdita troppo rapida');
      }
    }
  }
});

test('BMI oltre 30: proteine calcolate sul peso a BMI 25', () => {
  // 130 kg, 175 cm → BMI 42,4; peso di riferimento = 25 · 1,75² = 76,5625
  circa(pesoRiferimentoProteine({ peso: 130, altezza: 175 }), 76.5625, 0.001);
  uguale(pesoRiferimentoProteine({ peso: 80, altezza: 180 }), 80);
});

test('gravidanza: nessun piano calorico, rimando al medico', () => {
  const r = pianoCalorico({ ...uomo, sesso: 'F', salute: { gravidanza: true } });
  uguale(r.disponibile, false);
});

test('disturbi alimentari: niente deficit anche se l\'obiettivo è dimagrire', () => {
  const p = { ...uomo, obiettivo: 'dimagrimento', salute: { dca: true } };
  const r = pianoCalorico(p);
  vero(r.kcal >= Math.round(dispendioGiornaliero(p)) - 1, `${r.kcal}`);
});

test('i macronutrienti tornano con le calorie (entro 10 kcal per arrotondamenti)', () => {
  for (const obiettivo of ['ipertrofia', 'forza', 'dimagrimento', 'ricomposizione']) {
    const r = pianoCalorico({ ...uomo, obiettivo });
    circa(r.proteine * 4 + r.carboidrati * 4 + r.grassi * 9, r.kcal, 10, obiettivo);
  }
});

test('fibre almeno 25 g e acqua secondo il sesso', () => {
  const r = pianoCalorico(uomo);
  vero(r.fibre >= 25);
  uguale(r.acqua, 2.5);
});
