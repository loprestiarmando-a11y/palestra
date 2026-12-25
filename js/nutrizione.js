// nutrizione.js — calcolo di calorie e macronutrienti, e giornate di esempio.
// Logica pura: riceve dati, restituisce dati. Tutti i numeri vengono da REGOLE (→ docs/FONTI.md).

import { REGOLE } from './regole.js';
import { ALIMENTI } from './data/alimenti.js';
import { bloccoSicurezza, eMinorenne } from './sicurezza.js';
import { giorniConPesi } from './motore-scheda.js';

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
  // contano solo i giorni con i pesi davvero in scheda (es. principianti: al massimo 4)
  return metabolismoBasale(p) * pal + kcalAllenamento({ ...p, giorni: giorniConPesi(p) });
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
  // Screening di sicurezza (gravidanza compresa): nessun piano, invito al medico
  const blocco = bloccoSicurezza(p);
  if (blocco.bloccato) {
    return {
      disponibile: false,
      bloccato: true,
      motivo: s.gravidanza === true
        ? 'In gravidanza o nel post-parto il fabbisogno cambia: il piano va concordato con il medico o con un nutrizionista.'
        : 'Hai segnalato una condizione di salute importante: prima di cambiare alimentazione parlane con il tuo medico o con un nutrizionista.',
    };
  }
  // Sotto i 18 anni: niente calorie, solo consigli generali
  if (eMinorenne(p)) {
    return {
      disponibile: false,
      minorenne: true,
      motivo: 'Sotto i 18 anni l’app non calcola calorie né propone integratori: durante la crescita il fabbisogno cambia molto. Qui trovi solo consigli generali; per un piano su misura parlane con il medico o con un nutrizionista.',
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
  const tipoProteine = obiettivo === 'salute' ? 'salute' : deficit ? 'deficit' : 'normale';
  const proteine = pesoRif * N.proteine[tipoProteine];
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
    // 0,25–0,40 g/kg per pasto, entro 20–40 g (ISSN)
    proteinePerPasto: N.proteinePerPasto.gPerKg.map((gk) => Math.round(Math.min(
      N.proteinePerPasto.grammi[1], Math.max(N.proteinePerPasto.grammi[0], gk * pesoRif),
    ))),
    saturiMaxG: Math.round((kcal * N.saturiMassimo) / N.kcalPerGrammo.grassi),
    variazioneSettimanaleKg: Math.round(variazioneSettimanaleKg * 100) / 100,
    tipoProteine,
    pesoRiferimento: Math.round(pesoRif * 10) / 10,
    // regole usate, per il "Perché?"
    perche: {
      metabolismo: ['nutrizione.mifflin'],
      dispendio: ['nutrizione.pal', 'nutrizione.metPesi'],
      calorie: obiettivo === 'dimagrimento'
        ? ['nutrizione.perditaSettimanale', 'nutrizione.kcalPerKg', 'nutrizione.minimoKcal']
        : ['nutrizione.surplus', 'nutrizione.minimoKcal'],
      proteine: pesoRif < p.peso ? ['nutrizione.proteine', 'nutrizione.bmiSogliaProteine', 'nutrizione.bmiRiferimentoProteine'] : ['nutrizione.proteine'],
      proteinePerPasto: ['nutrizione.proteinePerPasto'],
      grassi: ['nutrizione.grassi', 'nutrizione.saturiMassimo'],
      fibre: ['nutrizione.fibre'],
      acqua: ['nutrizione.acqua'],
    },
    avvisi,
  };
}

/**
 * Integratori con prove solide (ISSN), con dosi calcolate sul peso e avvertenze.
 * Nessun integratore sotto i 18 anni o con segnali di rischio.
 */
export function integratori(p, piano) {
  if (!piano?.disponibile) return [];
  const cr = N.integratori.creatina;
  const ca = N.integratori.caffeina;
  const caricoG = Math.round(cr.caricoGPerKg * p.peso);
  const caffeinaMg = Math.min(Math.round((ca.propostaMgKg * p.peso) / 10) * 10, ca.maxDoseSingolaMg);
  return [
    {
      id: 'proteine_polvere',
      nome: 'Proteine in polvere',
      dose: `solo se con il cibo fatichi ad arrivare a ${piano.proteine} g di proteine al giorno; una dose da ${piano.proteinePerPasto[0]}–${piano.proteinePerPasto[1]} g vale come un pasto proteico`,
      avvertenze: ['Sono un alimento comodo, non indispensabile: il cibo resta la base.', 'Controlla allergeni (latte, soia) ed etichetta.'],
      regole: ['nutrizione.proteine', 'nutrizione.proteinePerPasto'],
    },
    {
      id: 'creatina',
      nome: 'Creatina monoidrato',
      dose: `${cr.mantenimentoG[0]}–${cr.mantenimentoG[1]} g al giorno, ogni giorno, in qualsiasi momento. Facoltativo: fase di carico di circa ${caricoG} g al giorno (divisi in 4 dosi) per ${cr.caricoGiorni[0]}–${cr.caricoGiorni[1]} giorni; in alternativa ${cr.alternativaG} g al giorno e l'effetto pieno arriva dopo circa ${cr.alternativaGiorni} giorni`,
      avvertenze: ['Nelle prime settimane il peso può salire un po’ per l’acqua trattenuta nei muscoli: è normale.', 'Se hai problemi ai reni o prendi farmaci, chiedi prima al medico.', 'Scegli creatina monoidrato semplice.'],
      regole: ['nutrizione.integratori.creatina'],
    },
    {
      id: 'caffeina',
      nome: 'Caffeina',
      dose: `circa ${caffeinaMg} mg (${ca.propostaMgKg} mg per kg, massimo ${ca.maxDoseSingolaMg} mg) circa ${ca.minutiPrima} minuti prima dell'allenamento`,
      avvertenze: [`Non superare ${ca.maxGiornoMg} mg al giorno in tutto, contando caffè, tè ed energy drink.`, 'Evitala nelle ore prima di dormire: disturba il sonno.', 'Se ti dà ansia, palpitazioni o mal di stomaco, riduci o smetti.', 'Se prendi farmaci o hai problemi di pressione o di cuore, chiedi al medico.'],
      regole: ['nutrizione.integratori.caffeina'],
    },
  ];
}

// =====================================================================
// Giornate di esempio
// =====================================================================

// Parole comuni che indicano un gruppo di alimenti: categorie del database o elenco di id
const GRUPPI = {
  carne: ['carne'], pesce: ['pesce'], latticini: ['latticino'], latticino: ['latticino'], uova: ['uova'], uovo: ['uova'],
  verdura: ['verdura'], verdure: ['verdura'], frutta: ['frutta'], 'frutta secca': ['frutta_secca'], legumi: ['legumi'], cereali: ['cereali'],
  formaggio: ['ricotta', 'mozzarella', 'parmigiano', 'fiocchi_latte'], formaggi: ['ricotta', 'mozzarella', 'parmigiano', 'fiocchi_latte'],
  maiale: ['maiale', 'prosciutto_crudo'], salumi: ['bresaola', 'prosciutto_crudo'], affettati: ['bresaola', 'prosciutto_crudo'],
  'carne rossa': ['manzo', 'maiale', 'bresaola', 'prosciutto_crudo'], 'carne bianca': ['pollo', 'tacchino'],
  crostacei: ['gamberi'], molluschi: ['cozze'], soia: ['tofu', 'tempeh', 'edamame', 'bevanda_soia', 'yogurt_soia'],
};

const senzaAccenti = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Radice di una parola: "broccolo" e "broccoli", "fungo" e "funghi" diventano uguali. */
const radice = (parola) => (parola.length < 4 ? parola : parola.replace(/[aeiou]+$/, '').replace(/([cg])h$/, '$1'));
const radici = (testo) => senzaAccenti(testo).split(/[^a-z0-9]+/).filter((w) => w.length > 2).map(radice);

/** Il testo scritto dall'utente ("pesce", "zucchina", "uova") indica questo alimento? */
export function esclusoDa(cibo, testo) {
  const t = senzaAccenti(testo ?? '');
  if (!t) return false;
  if (Object.hasOwn(GRUPPI, t)) return GRUPPI[t].some((x) => x === cibo.categoria || x === cibo.id);
  // pezzi di parola solo se abbastanza lunghi: "mela" non deve togliere le melanzane
  if (t.length > 4 && senzaAccenti(cibo.nome).includes(t)) return true;
  const nel = radici(cibo.nome);
  const cercate = radici(t);
  return cercate.length > 0 && cercate.every((r) => nel.includes(r));
}

/** Cosa succede con le parole scritte: { trovati: [{ testo, nomi }], ignoti: [testo] }. */
export function riconosciEsclusi(elenco) {
  const esito = { trovati: [], ignoti: [] };
  for (const testo of elenco) {
    const nomi = ALIMENTI.filter((c) => esclusoDa(c, testo)).map((c) => c.nome);
    if (nomi.length) esito.trovati.push({ testo, nomi }); else esito.ignoti.push(testo);
  }
  return esito;
}

/** L'alimento rispetta dieta, allergie, intolleranze e cibi esclusi del profilo? */
export function alimentoPermesso(cibo, p) {
  if (p.dieta === 'vegano' && !cibo.vegano) return false;
  if (p.dieta === 'vegetariano' && !cibo.vegetariano) return false;
  if ((p.allergie ?? []).some((x) => cibo.allergeni.includes(x))) return false;
  const intolleranze = p.intolleranze ?? [];
  if (intolleranze.includes('lattosio') && cibo.lattosio) return false;
  if (intolleranze.includes('glutine') && cibo.glutine) return false;
  return !(p.esclusi ?? []).some((t) => esclusoDa(cibo, t));
}

// Struttura dei pasti: quali "ruoli" di alimento compaiono in ogni pasto
const PASTI_TIPO = {
  colazione: { nome: 'Colazione', ruoli: ['colazione_p', 'colazione_c', 'frutta', 'colazione_g'] },
  pranzo: { nome: 'Pranzo', ruoli: ['principale_c', 'principale_p', 'verdura', 'condimento'] },
  cena: { nome: 'Cena', ruoli: ['principale_p', 'principale_c', 'verdura', 'condimento'] },
  spuntino: { nome: 'Spuntino', ruoli: ['spuntino_p', 'frutta'] },
};
const SEQUENZA_PASTI = {
  3: ['colazione', 'pranzo', 'cena'],
  4: ['colazione', 'pranzo', 'spuntino', 'cena'],
  5: ['colazione', 'spuntino', 'pranzo', 'spuntino', 'cena'],
};

// Ruoli le cui quantità vengono regolate per centrare gli obiettivi
const REGOLA_PROTEINE = ['principale_p', 'colazione_p', 'spuntino_p'];
const REGOLA_GRASSI = ['condimento', 'colazione_g'];
const REGOLA_CALORIE = ['principale_c', 'colazione_c'];

function totali(voci) {
  const t = { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0, fibre: 0 };
  for (const v of voci) {
    for (const k of Object.keys(t)) t[k] += (v.cibo[k] * v.g) / 100;
  }
  return t;
}

function limita(v, g) {
  return Math.min(v.max, Math.max(v.min, g));
}

/** Corregge le grammature di un gruppo di voci per ridurre l'errore su un nutriente. */
function correggi(voci, ruoli, nutriente, errore) {
  const regolabili = voci.filter((v) => ruoli.includes(v.ruolo) && v.cibo[nutriente] > 0);
  if (!regolabili.length) return;
  const quota = (errore * 0.7) / regolabili.length; // 0,7 = passo "smorzato" per non oscillare
  for (const v of regolabili) v.g = limita(v, v.g + (quota / v.cibo[nutriente]) * 100);
}

/** Quota delle calorie di un alimento che viene dalle proteine (0–1). */
function quotaProteica(c) {
  return c.kcal > 0 ? (c.proteine * N.kcalPerGrammo.proteine) / c.kcal : 0;
}

// Rinforzi: se con le porzioni massime non si arriva al piano, si aggiunge un secondo alimento
// a pranzo e cena (prima un altro carboidrato, poi un'altra fonte proteica) invece di gonfiare le porzioni.
const RINFORZI = [[], ['principale_c'], ['principale_c', 'principale_p']];

function componiGiornata(p, indiceGiorno, permessi, piano, rinforzi = []) {
  // Se il piano chiede molte proteine rispetto alle calorie (oltre il 25% delle kcal),
  // per le parti proteiche si usano le fonti più "magre" (più proteine per caloria).
  // Se invece ne chiede poche (sotto il 18%), si preferiscono carboidrati e fonti proteiche meno concentrati.
  const richiesta = (piano.proteine * N.kcalPerGrammo.proteine) / piano.kcal;
  // Per chi ha bisogno di poca energia le porzioni minime si riducono; i massimi invece restano fissi (vedi RINFORZI).
  const scala = piano.kcal / 2500;
  const contatori = {};
  const usatiNelGiorno = new Set();
  const pasti = (SEQUENZA_PASTI[p.pasti] ?? SEQUENZA_PASTI[4]).map((tipo) => {
    const modello = PASTI_TIPO[tipo];
    const usatiNelPasto = new Set();
    const voci = [];
    const ruoli = ['pranzo', 'cena'].includes(tipo) ? [...modello.ruoli, ...rinforzi] : modello.ruoli;
    for (const [i, ruolo] of ruoli.entries()) {
      const rinforzo = i >= modello.ruoli.length;
      let pool = permessi.filter((c) => c.ruoli.includes(ruolo) && !usatiNelPasto.has(c.id)
        // un rinforzo usa solo cibi da pasto principale, per non togliere alternative a colazione e spuntini
        && (!rinforzo || c.ruoli.every((r) => r.startsWith('principale_'))));
      if (richiesta > 0.25 && REGOLA_PROTEINE.includes(ruolo) && pool.length > 3) {
        const magri = pool.filter((c) => quotaProteica(c) >= richiesta * 1.5);
        pool = magri.length >= 2
          ? magri
          : [...pool].sort((x, y) => quotaProteica(y) - quotaProteica(x)).slice(0, 3);
      }
      if (richiesta < 0.18 && [...REGOLA_PROTEINE, ...REGOLA_CALORIE].includes(ruolo)) {
        const soglia = REGOLA_PROTEINE.includes(ruolo) ? 0.45 : 0.12;
        const pocoProteici = pool.filter((c) => quotaProteica(c) <= soglia);
        if (pocoProteici.length >= 2) pool = pocoProteici;
      }
      // evitare lo stesso alimento due volte nella giornata, se ci sono alternative
      const nuovi = pool.filter((c) => !usatiNelGiorno.has(c.id));
      if (nuovi.length) pool = nuovi;
      else if (rinforzo) continue; // un rinforzo non ripete mai un alimento già presente nella giornata
      if (!pool.length) continue;
      const k = contatori[ruolo] ?? 0;
      contatori[ruolo] = k + 1;
      // giorni diversi → alimenti diversi; due usi nello stesso giorno → alimenti diversi
      const cibo = pool[(indiceGiorno * 3 + k * Math.max(1, Math.floor(pool.length / 2))) % pool.length];
      usatiNelPasto.add(cibo.id);
      usatiNelGiorno.add(cibo.id);
      const min = cibo.porzione[0] * Math.min(1, scala) * (richiesta < 0.18 && REGOLA_PROTEINE.includes(ruolo) ? 0.5 : 1);
      const max = cibo.porzione[1]; // porzione massima realistica: non cresce con le calorie (si aggiungono alimenti)
      // frutta e verdura partono dalla porzione minima, il resto da metà porzione
      voci.push({ cibo, ruolo, min, max, g: ['frutta', 'verdura'].includes(ruolo) ? min : (min + max) / 2 });
    }
    return { tipo, nome: modello.nome, voci };
  });
  return pasti;
}

/** Regola le grammature (entro i limiti di porzione) per avvicinarsi a proteine, grassi e calorie del piano. */
function regola(voci, piano) {
  for (let i = 0; i < 80; i += 1) {
    correggi(voci, REGOLA_PROTEINE, 'proteine', piano.proteine - totali(voci).proteine);
    correggi(voci, REGOLA_GRASSI, 'grassi', piano.grassi - totali(voci).grassi);
    correggi(voci, REGOLA_CALORIE, 'kcal', piano.kcal - totali(voci).kcal);
    // piano B: se i carboidrati sono al limite e le calorie restano lontane (>3%), si regolano anche condimenti e frutta
    const errore = piano.kcal - totali(voci).kcal;
    if (Math.abs(errore) > piano.kcal * 0.03) correggi(voci, [...REGOLA_GRASSI, 'frutta', 'verdura'], 'kcal', errore);
  }
}

/**
 * Genera giornate di esempio che rispettano preferenze ed esclusioni
 * e si avvicinano alle calorie e alle proteine del piano.
 */
export function generaGiornate(p, piano, quante = 3) {
  if (!piano?.disponibile) return [];
  const permessi = ALIMENTI.filter((c) => alimentoPermesso(c, p));
  const giornate = [];
  for (let d = 0; d < quante; d += 1) {
    let pasti; let voci;
    for (const rinforzi of RINFORZI) {
      pasti = componiGiornata(p, d, permessi, piano, rinforzi);
      voci = pasti.flatMap((x) => x.voci);
      regola(voci, piano);
      const t = totali(voci);
      const scarsa = t.kcal < piano.kcal * 0.97 || t.proteine < piano.proteine * 0.95;
      if (!scarsa) break;
    }
    // grammi "da cucina": multipli di 5
    for (const v of voci) v.g = Math.max(5, Math.round(limita(v, v.g) / 5) * 5);
    const t = totali(voci);
    giornate.push({
      nome: `Giornata ${d + 1}`,
      pasti: pasti.map((x) => ({
        nome: x.nome,
        tipo: x.tipo,
        alimenti: x.voci.map((v) => ({
          id: v.cibo.id,
          nome: v.cibo.nome,
          ruolo: v.ruolo,
          g: v.g,
          kcal: Math.round((v.cibo.kcal * v.g) / 100),
          proteine: Math.round((v.cibo.proteine * v.g) / 10) / 10,
        })),
        totali: Object.fromEntries(Object.entries(totali(x.voci)).map(([k, val]) => [k, Math.round(val)])),
      })),
      totali: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)])),
    });
  }
  return giornate;
}

/**
 * Avvisi se le giornate restano sotto le proteine obiettivo (succede con molte esclusioni)
 * o sotto le calorie (succede con fabbisogni molto alti, perché le porzioni restano realistiche).
 */
export function avvisiGiornate(giornate, piano) {
  const avvisi = [];
  if (giornate.some((g) => g.totali.proteine < piano.proteine * 0.9)) {
    avvisi.push('Con le tue preferenze ed esclusioni le giornate di esempio restano un po’ sotto le proteine obiettivo. '
      + 'Puoi aumentare le porzioni di legumi, tofu, tempeh o latticini (se li mangi), oppure chiedere consiglio a un nutrizionista.');
  }
  if (giornate.some((g) => g.totali.kcal < piano.kcal * 0.9)) {
    avvisi.push('Il tuo fabbisogno è molto alto: con porzioni realistiche alcune giornate di esempio restano sotto le calorie obiettivo. '
      + 'Aggiungi uno spuntino (per esempio pane con burro di arachidi, yogurt con frutta secca o un frutto con fiocchi d’avena) oppure un pasto in più.');
  }
  return avvisi;
}

/**
 * Alimenti che possono sostituirne uno nella giornata: stesso ruolo nel pasto, compatibili con il profilo.
 * Grammi ricalcolati per avere le stesse proteine (fonti proteiche) o le stesse calorie (gli altri).
 * Ordinati dal più simile (quote di proteine e grassi sulle calorie).
 */
export function sostitutiAlimento(idAlimento, ruolo, grammi, p, quanti = 4) {
  const orig = ALIMENTI.find((c) => c.id === idAlimento);
  if (!orig) return [];
  const base = REGOLA_PROTEINE.includes(ruolo) ? 'proteine' : 'kcal';
  const obiettivo = (orig[base] * grammi) / 100;
  const quota = (c, n) => (c.kcal > 0 ? (c[n] * (n === 'grassi' ? 9 : 4)) / c.kcal : 0);
  const distanza = (c) => Math.abs(quota(c, 'proteine') - quota(orig, 'proteine')) + Math.abs(quota(c, 'grassi') - quota(orig, 'grassi'));
  return ALIMENTI
    .filter((c) => c.id !== orig.id && c.ruoli.includes(ruolo) && c[base] > 0 && alimentoPermesso(c, p))
    .map((c) => {
      const g = Math.max(5, Math.round(((obiettivo / c[base]) * 100) / 5) * 5);
      return {
        id: c.id, nome: c.nome, g,
        kcal: Math.round((c.kcal * g) / 100),
        proteine: Math.round((c.proteine * g) / 10) / 10,
        realistico: g <= c.porzione[1] * 1.5,
        distanza: distanza(c),
      };
    })
    .filter((x) => x.realistico)
    .sort((a, b) => a.distanza - b.distanza || a.nome.localeCompare(b.nome))
    .slice(0, quanti)
    .map(({ realistico, distanza: d, ...resto }) => resto);
}

/** Su cosa si basa l'equivalenza dei sostituti per questo ruolo. */
export function baseSostituzione(ruolo) {
  return REGOLA_PROTEINE.includes(ruolo) ? 'proteine' : 'calorie';
}

/**
 * Lista della spesa per un certo numero di giorni: le giornate di esempio si ripetono in ordine
 * e i grammi dello stesso alimento si sommano. Restituisce [{ categoria, voci: [{ id, nome, g }] }].
 */
export function listaSpesa(giornate, giorni) {
  if (!giornate.length) return [];
  const somma = new Map();
  for (let i = 0; i < giorni; i += 1) {
    for (const a of giornate[i % giornate.length].pasti.flatMap((x) => x.alimenti)) {
      somma.set(a.id, (somma.get(a.id) ?? 0) + a.g);
    }
  }
  const gruppi = new Map();
  for (const c of ALIMENTI) {
    if (!somma.has(c.id)) continue;
    if (!gruppi.has(c.categoria)) gruppi.set(c.categoria, []);
    gruppi.get(c.categoria).push({ id: c.id, nome: c.nome, g: somma.get(c.id) });
  }
  return [...gruppi].map(([categoria, voci]) => ({ categoria, voci }));
}

/**
 * Pasti segnati oggi. Ogni giorno si riparte da zero, con la giornata di esempio successiva
 * (così i menù girano da soli). salvati = impostazioni.pastiOggi: { data, giornata, fatti: [indici] }.
 */
export function pastiDiOggi(salvati, oggi, quanteGiornate) {
  if (salvati?.data === oggi && salvati.giornata < quanteGiornate) return salvati;
  const giorno = Math.floor(Date.parse(oggi) / 86400000);
  return { data: oggi, giornata: quanteGiornate ? giorno % quanteGiornate : 0, fatti: [] };
}

/** Somma di calorie e macronutrienti dei pasti segnati. */
export function mangiatoOggi(giornata, fatti) {
  const t = { kcal: 0, proteine: 0, carboidrati: 0, grassi: 0 };
  giornata?.pasti.forEach((p, i) => {
    if (fatti.includes(i)) for (const k of Object.keys(t)) t[k] += p.totali[k] ?? 0;
  });
  return t;
}
