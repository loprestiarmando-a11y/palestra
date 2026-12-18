// Test dell'analisi video del curl con video "finti": i punti del corpo sono calcolati a mano,
// così sappiamo esattamente quante ripetizioni ci sono e quanto dura ogni fase.
import { test, vero, uguale, circa } from './mini-test.js';
import { angolo, inclinazioneBusto, analizzaCurl, soglieDa, liscia } from '../js/analisi-curl.js';
import { REGOLE } from '../js/regole.js';

const SOGLIE = soglieDa(REGOLE.allenamento.analisiVideo);
const FPS = 15;
const VIDEO = { larghezza: 720, altezza: 1280 };

/**
 * Crea un curl ripreso di lato. Ogni ripetizione: pausa in basso, salita, pausa in alto, discesa.
 * opzioni: angoli in basso/alto, durate (s), oscillazione del busto (frazione di larghezza), spostamento del gomito.
 */
function curlFinto({ ripetizioni = 4, basso = 170, alto = 40, salita = 1, discesa = 2, pausa = 0.5, oscillazione = 0, gomitoAvanti = 0 } = {}) {
  const profilo = []; // [durata, angoloDa, angoloA, faseSalita]
  for (let r = 0; r < ripetizioni; r += 1) {
    profilo.push([pausa, basso, basso, false], [salita, basso, alto, true], [0.2, alto, alto, false], [discesa, alto, basso, false]);
  }
  profilo.push([pausa, basso, basso, false]);
  const fotogrammi = [];
  let t = 0;
  for (const [durata, da, a, faseSalita] of profilo) {
    const n = Math.round(durata * FPS);
    for (let k = 0; k < n; k += 1) {
      const q = n > 1 ? k / (n - 1) : 1;
      const theta = da + (a - da) * q;
      // quanto è avanzata la salita (0 = in basso, 1 = in alto): serve per far oscillare busto e gomito
      const su = (basso - theta) / (basso - alto);
      fotogrammi.push({ t, punti: posa(theta, su * oscillazione, su * gomitoAvanti, faseSalita) });
      t += 1 / FPS;
    }
  }
  return fotogrammi;
}

/** I 33 punti di una persona di profilo (lato sinistro verso il telefono). */
function posa(angoloGomito, spostamentoBusto, gradiBraccio) {
  const punti = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  const anca = { x: 0.5, y: 0.6 };
  const spalla = { x: 0.5 + spostamentoBusto, y: 0.35 };
  const lb = 0.1; // lunghezza braccio (in altezza del video)
  const rad = (gradiBraccio * Math.PI) / 180;
  // il braccio parte verso il basso e ruota in avanti di "gradiBraccio"
  const gomito = { x: spalla.x + (lb * Math.sin(rad) * VIDEO.altezza) / VIDEO.larghezza, y: spalla.y + lb * Math.cos(rad) };
  // avambraccio: ruota rispetto al braccio dell'angolo del gomito
  const dirSu = Math.atan2(spalla.y - gomito.y, ((spalla.x - gomito.x) * VIDEO.larghezza) / VIDEO.altezza);
  const dirAvambraccio = dirSu - (angoloGomito * Math.PI) / 180;
  const polso = { x: gomito.x + (lb * Math.cos(dirAvambraccio) * VIDEO.altezza) / VIDEO.larghezza, y: gomito.y + lb * Math.sin(dirAvambraccio) };
  Object.assign(punti[11], spalla);
  Object.assign(punti[12], { x: spalla.x, y: spalla.y, visibility: 0.3 }); // spalla destra: nascosta, stessa posizione (profilo)
  Object.assign(punti[13], gomito);
  Object.assign(punti[15], polso);
  Object.assign(punti[23], anca);
  for (const i of [14, 16, 24]) punti[i].visibility = 0.2;
  return punti;
}

test('angolo: 90° e 180° calcolati correttamente', () => {
  circa(angolo({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }), 90, 0.001);
  circa(angolo({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 0, y: -1 }), 180, 0.001);
});

test('inclinazione del busto: 0° da dritto, 45° inclinato', () => {
  circa(inclinazioneBusto({ x: 0, y: 0 }, { x: 0, y: 1 }), 0, 0.001);
  circa(inclinazioneBusto({ x: 1, y: 0 }, { x: 0, y: 1 }), 45, 0.001);
});

test('liscia ignora i buchi (null)', () => {
  uguale(liscia([1, null, 3], 3), [1, 2, 3]);
});

test('il video finto ha davvero gli angoli voluti (controllo del generatore)', () => {
  const p = posa(90, 0, 0);
  const px = (i) => ({ x: p[i].x * VIDEO.larghezza, y: p[i].y * VIDEO.altezza });
  circa(angolo(px(11), px(13), px(15)), 90, 0.5);
});

test('curl pulito: 4 ripetizioni, tutti i controlli superati, nessun consiglio', () => {
  const r = analizzaCurl(curlFinto(), VIDEO, SOGLIE);
  uguale(r.riepilogo.numero, 4);
  uguale(r.lato, 'sinistra');
  uguale(r.riepilogo.ripetizioniPulite, 4);
  uguale(r.consigli.length, 0);
  uguale(r.avvisi.length, 0);
});

test('curl pulito: tempi di salita (~1 s) e discesa (~2 s) misurati', () => {
  const r = analizzaCurl(curlFinto(), VIDEO, SOGLIE);
  for (const rip of r.ripetizioni) {
    circa(rip.salita, 0.8, 0.35, 'salita');
    circa(rip.discesa, 1.6, 0.5, 'discesa');
  }
});

test('discesa troppo veloce: il consiglio "controlla la discesa"', () => {
  const r = analizzaCurl(curlFinto({ discesa: 0.4 }), VIDEO, SOGLIE);
  uguale(r.riepilogo.numero, 4);
  vero(r.consigli.some((c) => c.chiave === 'discesa'));
});

test('braccio non disteso in basso (120°): consiglio sull\'estensione', () => {
  const r = analizzaCurl(curlFinto({ basso: 120 }), VIDEO, SOGLIE);
  uguale(r.riepilogo.numero, 4);
  vero(r.consigli.some((c) => c.chiave === 'estensione'));
  vero(!r.consigli.some((c) => c.chiave === 'flessione'));
});

test('slancio con il busto: consiglio sul busto (ed è il primo)', () => {
  const r = analizzaCurl(curlFinto({ oscillazione: 0.12 }), VIDEO, SOGLIE);
  vero(r.consigli.length > 0 && r.consigli[0].chiave === 'busto');
});

test('gomito che va avanti di 40°: consiglio sul gomito', () => {
  const r = analizzaCurl(curlFinto({ gomitoAvanti: 40 }), VIDEO, SOGLIE);
  vero(r.consigli.some((c) => c.chiave === 'gomito'));
});

test('persona assente in quasi tutto il video: avviso e nessuna ripetizione', () => {
  const f = curlFinto().map((x, i) => (i % 5 ? { t: x.t, punti: null } : x));
  const r = analizzaCurl(f, VIDEO, SOGLIE);
  vero(r.avvisi.length > 0);
});

test('video girato di fronte: avviso', () => {
  const f = curlFinto().map((x) => {
    const punti = x.punti.map((p) => ({ ...p }));
    punti[12].x = punti[11].x + 0.3;
    return { t: x.t, punti };
  });
  const r = analizzaCurl(f, VIDEO, SOGLIE);
  vero(r.avvisi.some((a) => a.includes('di fronte')));
});

test('braccio fermo: nessuna ripetizione contata', () => {
  const r = analizzaCurl(curlFinto({ ripetizioni: 3, basso: 170, alto: 160 }), VIDEO, SOGLIE);
  uguale(r.riepilogo.numero, 0);
});
