import { test, uguale, circa, vero } from './mini-test.js';
import { calcolaPunti, scalaY, caricoMassimoPerSeduta, registraPeso, eserciziConCarico, graficoSVG } from '../js/grafico.js';

const riquadro = { larghezza: 340, altezza: 200, sx: 40, dx: 12, su: 12, giu: 28 };
// area utile: x da 40 a 328 (288 px), y da 12 a 172 (160 px)

test('scala verticale con margine e valori interi', () => {
  uguale(scalaY([80, 90]), { min: 79, max: 91 });   // margine 10%: 79–91
  uguale(scalaY([70, 70]), { min: 68, max: 72 });   // valore unico: ±1, poi margine
});

test('punti nella posizione corretta (dati di prova)', () => {
  const dati = [
    { data: '2026-01-01', valore: 80 },
    { data: '2026-01-11', valore: 85 },
    { data: '2026-01-21', valore: 90 },
  ];
  const { punti } = calcolaPunti(dati, riquadro);
  // x: proporzionale ai giorni (0, 10, 20 su 20 giorni)
  circa(punti[0].x, 40, 0.01);
  circa(punti[1].x, 184, 0.01);
  circa(punti[2].x, 328, 0.01);
  // y: scala 79–91; 80 → 12 + 160·(1 − 1/12) = 158,67; 85 → 92; 90 → 25,33
  circa(punti[0].y, 158.67, 0.01);
  circa(punti[1].y, 92, 0.01);
  circa(punti[2].y, 25.33, 0.01);
});

test('i punti vengono ordinati per data', () => {
  const { punti } = calcolaPunti([{ data: '2026-02-01', valore: 1 }, { data: '2026-01-01', valore: 2 }], riquadro);
  uguale(punti.map((p) => p.data), ['2026-01-01', '2026-02-01']);
});

test('un solo punto sta al centro', () => {
  const { punti } = calcolaPunti([{ data: '2026-01-01', valore: 70 }], riquadro);
  circa(punti[0].x, 184, 0.01);
});

test('carico massimo per seduta: il più alto tra le serie fatte', () => {
  const diario = [
    { data: '2026-01-05', esercizi: [{ id: 'squat_bil', serie: [{ kg: 60, rip: 10 }, { kg: 70, rip: 8 }, { kg: 80, rip: null }] }] },
    { data: '2026-01-08', esercizi: [{ id: 'squat_bil', serie: [{ kg: 72.5, rip: 8 }] }, { id: 'curl_man', serie: [{ kg: 10, rip: 12 }] }] },
  ];
  uguale(caricoMassimoPerSeduta(diario, 'squat_bil'), [{ data: '2026-01-05', valore: 70 }, { data: '2026-01-08', valore: 72.5 }]);
  uguale(eserciziConCarico(diario).sort(), ['curl_man', 'squat_bil']);
});

test('registrare il peso due volte nello stesso giorno sostituisce la misura', () => {
  let pesi = registraPeso([], '2026-01-02', 80);
  pesi = registraPeso(pesi, '2026-01-01', 81);
  pesi = registraPeso(pesi, '2026-01-02', 79.5);
  uguale(pesi, [{ data: '2026-01-01', kg: 81 }, { data: '2026-01-02', kg: 79.5 }]);
});

test('il grafico SVG contiene un punto per ogni misura', () => {
  const svg = graficoSVG([{ data: '2026-01-01', valore: 80 }, { data: '2026-01-08', valore: 79 }], { titolo: 'Peso' });
  uguale((svg.match(/<circle/g) ?? []).length, 2);
  vero(svg.includes('aria-label'));
});
