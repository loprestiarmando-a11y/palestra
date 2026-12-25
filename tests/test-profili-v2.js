// Test v2 su profili tipo: tutto deve restare dentro i limiti della knowledge base (data/linee-guida.json).
// Genera anche una tabella riassuntiva mostrata in fondo alla pagina dei test.
import { test, vero, uguale } from './mini-test.js';
import { REGOLE } from '../js/regole.js';
import { generaScheda, volumePer, giorniConPesi, eAnziano, MUSCOLI_PRINCIPALI, schemaObiettivo } from '../js/motore-scheda.js';
import { pianoCalorico, metabolismoBasale, integratori, generaGiornate } from '../js/nutrizione.js';
import { caricoSuccessivo, incrementoPer } from '../js/progressione.js';
import { esercizio } from '../js/data/esercizi.js';

const R = REGOLE.allenamento;
const N = REGOLE.nutrizione;
const PALESTRA = ['corpo_libero', 'manubri', 'bilanciere', 'panca', 'macchine', 'cavi', 'sbarra', 'elastici', 'kettlebell'];
const NO = { cuore: false, petto: false, vertigini: false, cronica: false, farmaci: false, ossa: false, supervisione: false, dca: false };
const base = {
  eta: 30, sesso: 'M', peso: 78, altezza: 178, obiettivo: 'ipertrofia', esperienza: 'principiante', attivita: 'leggero',
  giorni: 3, durata: 60, attrezzi: PALESTRA, dolori: [], salute: NO, dieta: 'onnivoro', intolleranze: [], allergie: [], esclusi: [], pasti: 4,
};

export const PROFILI_V2 = [
  { nome: 'Principiante, uomo, massa', p: { ...base } },
  { nome: 'Esperto, uomo, forza 5 giorni', p: { ...base, esperienza: 'avanzato', obiettivo: 'forza', giorni: 5, durata: 75 } },
  { nome: 'Donna, intermedia, dimagrimento', p: { ...base, sesso: 'F', eta: 35, peso: 68, altezza: 165, esperienza: 'intermedio', obiettivo: 'dimagrimento', giorni: 4 } },
  { nome: 'Uomo, intermedio, ricomposizione', p: { ...base, esperienza: 'intermedio', obiettivo: 'ricomposizione', giorni: 4 } },
  { nome: 'Over 60, donna, salute', p: { ...base, sesso: 'F', eta: 67, peso: 64, altezza: 160, obiettivo: 'salute', giorni: 3, durata: 45, attivita: 'sedentario' } },
  { nome: 'Dimagrimento, BMI oltre 30', p: { ...base, peso: 112, altezza: 175, eta: 45, obiettivo: 'dimagrimento' } },
  { nome: 'Donna, principiante, massa', p: { ...base, sesso: 'F', eta: 24, peso: 56, altezza: 163 } },
  { nome: 'Salute, 2 giorni', p: { ...base, eta: 42, obiettivo: 'salute', giorni: 2, durata: 45, attrezzi: ['corpo_libero', 'manubri', 'elastici'] } },
  { nome: 'Solo elastici, intermedio, massa', p: { ...base, esperienza: 'intermedio', attrezzi: ['corpo_libero', 'elastici'] } },
  { nome: 'Principiante con 6 giorni', p: { ...base, giorni: 6, durata: 60 } },
  { nome: 'Vegano, ricomposizione', p: { ...base, dieta: 'vegano', obiettivo: 'ricomposizione', giorni: 4 } },
  { nome: 'Segnali di rischio (cuore)', p: { ...base, salute: { ...NO, cuore: true } }, rischio: true },
  { nome: 'Gravidanza', p: { ...base, sesso: 'F', salute: { ...NO, gravidanza: true } }, rischio: true },
  { nome: 'Minorenne (16 anni)', p: { ...base, eta: 16, peso: 62, altezza: 172 }, minorenne: true },
];

function eserciziDi(s) {
  return s.giorni.flatMap((g) => g.esercizi);
}

function ripetizioniAmmesse(p, ruolo) {
  const schema = schemaObiettivo(p.obiettivo);
  const r = ruolo === 'fondamentale' ? 'fondamentale' : 'complementare';
  return schema === 'salute' ? R.ripetizioni.salute[r] : R.ripetizioni[schema][p.esperienza][r];
}

const righe = [];

for (const { nome, p, rischio, minorenne } of PROFILI_V2) {
  const scheda = generaScheda(p, { oggi: '2026-12-07' });
  const piano = pianoCalorico(p);

  if (rischio) {
    test(`${nome}: niente scheda né dieta, invito al medico`, () => {
      vero(scheda.bloccata === true, 'la scheda doveva essere bloccata');
      vero(piano.disponibile === false && piano.bloccato === true, 'il piano doveva essere bloccato');
      uguale(integratori(p, piano), []);
    });
    righe.push({ nome, esito: 'Bloccato: invito al medico', ok: scheda.bloccata && piano.bloccato });
    continue;
  }

  test(`${nome}: serie per esercizio nei limiti`, () => {
    const [min, max] = R.seriePerEsercizio[p.esperienza];
    for (const x of eserciziDi(scheda)) vero(x.serie >= min && x.serie <= max, `${x.id}: ${x.serie}`);
  });

  test(`${nome}: ripetizioni e RIR secondo le regole`, () => {
    for (const x of eserciziDi(scheda)) {
      if (x.unita === 'secondi') { uguale([x.ripMin, x.ripMax], R.isometricoSecondi); continue; }
      uguale([x.ripMin, x.ripMax], ripetizioniAmmesse(p, x.ruolo), x.id);
      vero(x.rir >= 2, `${x.id}: RIR ${x.rir} sotto 2 (ACSM 2026)`);
      if (eAnziano(p)) vero(x.rir >= R.rirMinimoAnziani, `${x.id}: RIR ${x.rir} per over 60`);
      if (p.obiettivo === 'salute') vero(x.rir >= R.rirSalute, `${x.id}: RIR salute`);
    }
  });

  test(`${nome}: volume settimanale dentro i limiti`, () => {
    const vol = volumePer(p);
    for (const m of MUSCOLI_PRINCIPALI) {
      vero(scheda.volume[m] <= R.volumeMassimo, `${m}: ${scheda.volume[m]} oltre ${R.volumeMassimo}`);
      vero(scheda.volume[m] >= vol.minimo, `${m}: ${scheda.volume[m]} sotto ${vol.minimo}`);
    }
  });

  test(`${nome}: giorni con i pesi, durata e scheda sempre uguale`, () => {
    uguale(scheda.giorni.length, giorniConPesi(p));
    for (const g of scheda.giorni) vero(g.durataStimata <= p.durata, `${g.nome}: ${g.durataStimata} min`);
    uguale(generaScheda(p, { oggi: '2026-12-07' }), scheda);
  });

  if (minorenne) {
    test(`${nome}: niente calorie né integratori`, () => {
      vero(piano.disponibile === false && piano.minorenne === true);
      uguale(integratori(p, piano), []);
    });
    righe.push({ nome, esito: `Scheda ${scheda.giorni.length} gg; dieta: solo consigli generali`, ok: true, scheda });
    continue;
  }

  test(`${nome}: calorie sopra le soglie di sicurezza e perdita non oltre l'1% a settimana`, () => {
    vero(piano.kcal >= Math.round(metabolismoBasale(p)), `${piano.kcal} sotto il metabolismo basale`);
    vero(piano.kcal >= N.minimoKcal[p.sesso], `${piano.kcal} sotto la soglia minima`);
    vero(piano.variazioneSettimanaleKg >= -p.peso * N.perditaSettimanale.massimo - 0.01, 'perdita troppo rapida');
  });

  test(`${nome}: proteine tra 1,4 e 2,0 g/kg (ISSN) e 20–40 g per pasto`, () => {
    const gkg = piano.proteine / piano.pesoRiferimento;
    vero(gkg >= 1.4 - 0.02 && gkg <= 2.0 + 0.02, `${gkg.toFixed(2)} g/kg`);
    vero(piano.proteinePerPasto[0] >= 20 && piano.proteinePerPasto[1] <= 40, `${piano.proteinePerPasto}`);
  });

  test(`${nome}: integratori con dosi dentro i limiti ISSN/EFSA`, () => {
    const lista = integratori(p, piano);
    const caffeina = lista.find((i) => i.id === 'caffeina');
    const mg = Number(caffeina.dose.match(/circa (\d+) mg/)[1]);
    vero(mg <= N.integratori.caffeina.maxDoseSingolaMg && mg <= p.peso * N.integratori.caffeina.efficaceMgKg[1], `${mg} mg`);
  });

  test(`${nome}: giornate di esempio generate`, () => {
    uguale(generaGiornate(p, piano).length, 3);
  });

  righe.push({ nome, esito: 'ok', ok: true, scheda, piano });
}

test('progressione del carico: aumenti tra 2% e 10% (ACSM 2009), arrotondati al passo dell\'attrezzo', () => {
  vero(N && R.progressione.incrementoPiccoli >= 0.02 && R.progressione.incrementoGrandi <= 0.10);
  for (const [id, kg] of [['squat_bil', 100], ['panca_piana_bil', 60], ['leg_press', 120]]) {
    const nuovo = caricoSuccessivo(kg, esercizio(id));
    const aumento = (nuovo - kg) / kg;
    vero(aumento >= 0.02 && aumento <= 0.10, `${id}: ${kg} → ${nuovo} (+${(aumento * 100).toFixed(1)}%)`);
    vero(Math.abs(incrementoPer(esercizio(id)) - 0.05) < 1e-9);
  }
});

/** Tabella dei risultati per la pagina dei test. */
export function tabella() {
  const t = document.createElement('section');
  const cella = (v) => `<td>${v}</td>`;
  t.innerHTML = `
    <h2>Riepilogo profili tipo (v2)</h2>
    <div style="overflow-x:auto"><table class="tabella">
      <thead><tr><th>Profilo</th><th>Divisione</th><th>Serie/sett. (min–max)</th><th>Rip.</th><th>RIR</th><th>kcal</th><th>Proteine</th><th>Esito</th></tr></thead>
      <tbody>${righe.map((r) => {
        if (!r.scheda) return `<tr>${cella(r.nome)}<td colspan="6">—</td>${cella(r.ok ? '✔ ' + r.esito : '✘')}</tr>`;
        const vol = MUSCOLI_PRINCIPALI.map((m) => r.scheda.volume[m]);
        const es = eserciziDi(r.scheda).filter((x) => x.unita !== 'secondi');
        const rip = `${Math.min(...es.map((x) => x.ripMin))}–${Math.max(...es.map((x) => x.ripMax))}`;
        const rir = `${Math.min(...es.map((x) => x.rir))}–${Math.max(...es.map((x) => x.rir))}`;
        return `<tr>${cella(r.nome)}${cella(`${r.scheda.divisione} ${r.scheda.giorni.length} gg`)}${cella(`${Math.min(...vol)}–${Math.max(...vol)}`)}${cella(rip)}${cella(rir)}`
          + `${cella(r.piano ? r.piano.kcal : '—')}${cella(r.piano ? `${r.piano.proteine} g (${(r.piano.proteine / r.piano.pesoRiferimento).toFixed(1)} g/kg)` : '—')}${cella(`✔ ${r.esito}`)}</tr>`;
      }).join('')}</tbody>
    </table></div>`;
  return t;
}
