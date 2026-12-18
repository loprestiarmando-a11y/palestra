// analisi-curl.js — analizza un curl per bicipiti a partire dai punti del corpo trovati nel video.
// Logica pura (niente DOM, niente MediaPipe): riceve dati, restituisce dati, quindi si può testare.
//
// Ingresso: un elenco di fotogrammi { t (secondi), punti } dove "punti" sono i 33 punti di MediaPipe Pose
// ({ x, y } da 0 a 1 rispetto al video, più "visibility" da 0 a 1), oppure null se nel fotogramma non c'è nessuno.
// Tutte le soglie vengono dalla knowledge base (REGOLE.allenamento.analisiVideo): qui non ci sono numeri scritti a mano.

// Numeri dei punti di MediaPipe Pose (sono fissi: li decide il modello, non sono scelte dell'app)
export const PUNTI = {
  sinistra: { spalla: 11, gomito: 13, polso: 15, anca: 23 },
  destra: { spalla: 12, gomito: 14, polso: 16, anca: 24 },
};

/** Angolo in gradi nel punto b, formato da a-b-c (es. spalla-gomito-polso = angolo del gomito). */
export function angolo(a, b, c) {
  const v1 = [a.x - b.x, a.y - b.y];
  const v2 = [c.x - b.x, c.y - b.y];
  const n = Math.hypot(...v1) * Math.hypot(...v2);
  if (!n) return null;
  const cos = Math.min(1, Math.max(-1, (v1[0] * v2[0] + v1[1] * v2[1]) / n));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** Inclinazione del busto (anca → spalla) rispetto alla verticale, in gradi (0 = dritto). */
export function inclinazioneBusto(spalla, anca) {
  return (Math.atan2(Math.abs(spalla.x - anca.x), Math.abs(anca.y - spalla.y)) * 180) / Math.PI;
}

/** I punti sono in frazioni del video: li porta in pixel, altrimenti gli angoli su video verticali sarebbero sbagliati. */
function inPixel(p, larghezza, altezza) {
  return { x: p.x * larghezza, y: p.y * altezza, v: p.visibility ?? 1 };
}

/** Lato del corpo più visibile alla telecamera (quello rivolto verso il telefono). */
export function scegliLato(fotogrammi) {
  const somma = { sinistra: 0, destra: 0 };
  for (const f of fotogrammi) {
    if (!f.punti) continue;
    for (const lato of ['sinistra', 'destra']) {
      const p = PUNTI[lato];
      somma[lato] += [p.spalla, p.gomito, p.polso].reduce((s, i) => s + (f.punti[i]?.visibility ?? 0), 0);
    }
  }
  return somma.destra > somma.sinistra ? 'destra' : 'sinistra';
}

/** Media mobile che ignora i buchi (null): toglie il "tremolio" dei punti. */
export function liscia(valori, finestra) {
  const meta = Math.floor(finestra / 2);
  return valori.map((_, i) => {
    let s = 0;
    let n = 0;
    for (let j = Math.max(0, i - meta); j <= Math.min(valori.length - 1, i + meta); j += 1) {
      if (valori[j] != null) { s += valori[j]; n += 1; }
    }
    return n ? s / n : null;
  });
}

/** Misure fotogramma per fotogramma: angolo del gomito, busto, braccio rispetto al busto. */
export function misure(fotogrammi, { larghezza, altezza, lato, visibilitaMinima, finestra }) {
  const p = PUNTI[lato];
  const grezze = fotogrammi.map((f) => {
    if (!f.punti) return { t: f.t, gomito: null, busto: null, braccio: null, frontale: null };
    const [spalla, gomito, polso, anca] = [p.spalla, p.gomito, p.polso, p.anca].map((i) => inPixel(f.punti[i], larghezza, altezza));
    const visibile = Math.min(spalla.v, gomito.v, polso.v) >= visibilitaMinima;
    const ancaVisibile = anca.v >= visibilitaMinima;
    // quanto sono lontane le due spalle rispetto alla lunghezza del busto: se molto, il video è girato di fronte
    const altraSpalla = inPixel(f.punti[lato === 'sinistra' ? PUNTI.destra.spalla : PUNTI.sinistra.spalla], larghezza, altezza);
    const lunghezzaBusto = Math.hypot(spalla.x - anca.x, spalla.y - anca.y);
    return {
      t: f.t,
      gomito: visibile ? angolo(spalla, gomito, polso) : null,
      // braccio: angolo tra braccio (spalla→gomito) e busto (spalla→anca). 0 = braccio lungo il fianco
      braccio: visibile && ancaVisibile ? angolo(gomito, spalla, anca) : null,
      busto: ancaVisibile && spalla.v >= visibilitaMinima ? inclinazioneBusto(spalla, anca) : null,
      frontale: ancaVisibile && lunghezzaBusto ? Math.abs(spalla.x - altraSpalla.x) / lunghezzaBusto : null,
    };
  });
  const gomito = liscia(grezze.map((m) => m.gomito), finestra);
  const busto = liscia(grezze.map((m) => m.busto), finestra);
  const braccio = liscia(grezze.map((m) => m.braccio), finestra);
  return grezze.map((m, i) => ({ ...m, gomito: m.gomito == null ? null : gomito[i], busto: busto[i], braccio: braccio[i] }));
}

function percentile(valori, q) {
  const v = valori.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  return v[Math.min(v.length - 1, Math.max(0, Math.round(q * (v.length - 1))))];
}

/**
 * Trova le ripetizioni nell'angolo del gomito: il braccio parte disteso (angolo grande), si piega (angolo piccolo)
 * e torna disteso. Restituisce per ognuna gli indici di inizio, punto più piegato e fine.
 */
export function trovaRipetizioni(serie, ampiezzaMinima, quotaIsteresi) {
  // estremi "robusti": si scartano i valori più strani (5% in alto e in basso), che di solito sono errori del modello
  const alto = percentile(serie.map((m) => m.gomito), 0.95);
  const basso = percentile(serie.map((m) => m.gomito), 0.05);
  if (alto == null || alto - basso < ampiezzaMinima) return [];
  const meta = (alto + basso) / 2;
  const isteresi = (alto - basso) * quotaIsteresi; // evita di contare due volte un passaggio "tremolante" sulla linea di metà
  const ripetizioni = [];
  let stato = 'disteso';
  let iMinimo = -1;
  let iInizio = 0;
  for (let i = 0; i < serie.length; i += 1) {
    const a = serie[i].gomito;
    if (a == null) continue;
    if (stato === 'disteso') {
      if (iInizio < 0 || a >= (serie[iInizio].gomito ?? -Infinity)) iInizio = i;
      if (a < meta - isteresi) { stato = 'piegato'; iMinimo = i; }
    } else {
      if (a < serie[iMinimo].gomito) iMinimo = i;
      if (a > meta + isteresi) {
        // fine: il punto più disteso prima che il braccio ricominci a piegarsi
        let iFine = i;
        for (let j = i + 1; j < serie.length; j += 1) {
          const b = serie[j].gomito;
          if (b == null) continue;
          if (b >= serie[iFine].gomito) iFine = j;
          if (b < meta - isteresi) break;
        }
        ripetizioni.push({ inizio: iInizio, picco: iMinimo, fine: iFine });
        stato = 'disteso';
        iInizio = iFine;
        i = iFine;
      }
    }
  }
  return ripetizioni;
}

function estremi(serie, da, a, campo) {
  const v = serie.slice(da, a + 1).map((m) => m[campo]).filter((x) => x != null);
  return v.length ? { min: Math.min(...v), max: Math.max(...v) } : null;
}

/** Istante (s) in cui l'angolo attraversa una soglia, cercando da "da" verso "a" (avanti o indietro). */
function quandoAttraversa(serie, da, a, soglia, sopra) {
  const passo = a >= da ? 1 : -1;
  for (let i = da; i !== a + passo; i += passo) {
    const g = serie[i].gomito;
    if (g != null && (sopra ? g >= soglia : g <= soglia)) return serie[i].t;
  }
  return serie[a].t;
}

/** Misure e controlli di una ripetizione. */
export function valutaRipetizione(serie, rip, soglie) {
  const ang = estremi(serie, rip.inizio, rip.fine, 'gomito');
  const ampiezza = ang.max - ang.min;
  const margine = ampiezza * soglie.margineFasi;
  // salita: da quando il braccio lascia la posizione distesa a quando arriva in alto (e viceversa per la discesa)
  const partenza = quandoAttraversa(serie, rip.picco, rip.inizio, serie[rip.inizio].gomito - margine, true);
  const arrivoAlto = quandoAttraversa(serie, rip.inizio, rip.picco, ang.min + margine, false);
  const lasciaAlto = quandoAttraversa(serie, rip.fine, rip.picco, ang.min + margine, false);
  const arrivoBasso = quandoAttraversa(serie, rip.picco, rip.fine, serie[rip.fine].gomito - margine, true);
  const busto = estremi(serie, rip.inizio, rip.fine, 'busto');
  const braccio = estremi(serie, rip.inizio, rip.fine, 'braccio');
  const braccioIniziale = serie[rip.inizio].braccio ?? braccio?.min;

  const misureRip = {
    estensione: Math.max(serie[rip.inizio].gomito, serie[rip.fine].gomito),
    flessione: ang.min,
    salita: Math.max(0, arrivoAlto - partenza),
    discesa: Math.max(0, arrivoBasso - lasciaAlto),
    pausaAlto: Math.max(0, lasciaAlto - arrivoAlto),
    oscillazioneBusto: busto ? busto.max - busto.min : null,
    gomitoAvanti: braccio && braccioIniziale != null ? braccio.max - braccioIniziale : null,
    tInizio: serie[rip.inizio].t,
    tFine: serie[rip.fine].t,
  };
  const controlli = {
    estensione: misureRip.estensione >= soglie.estensioneMinima,
    flessione: misureRip.flessione <= soglie.flessioneMassima,
    discesa: misureRip.discesa >= soglie.discesaMinima,
    busto: misureRip.oscillazioneBusto == null ? null : misureRip.oscillazioneBusto <= soglie.oscillazioneBustoMassima,
    gomito: misureRip.gomitoAvanti == null ? null : misureRip.gomitoAvanti <= soglie.gomitoAvantiMassimo,
  };
  return { ...misureRip, controlli };
}

// Ordine di importanza dei consigli: prima la sicurezza e lo slancio, poi l'ampiezza, poi il ritmo.
const CONSIGLI = {
  busto: { titolo: 'Niente slancio con la schiena', testo: 'Il busto oscilla per far salire il peso: tieni addome e glutei contratti e, se serve, riduci il carico. Puoi anche appoggiare la schiena a un muro per sentire il movimento.' },
  gomito: { titolo: 'Gomito fermo vicino al fianco', testo: 'Il gomito si sposta in avanti durante la salita: così lavora anche la spalla e il bicipite si "riposa". Immagina il gomito come un cardine fisso.' },
  estensione: { titolo: 'Distendi del tutto il braccio in basso', testo: 'In basso il braccio resta piegato: scendi fino a braccio quasi dritto (senza bloccare di scatto il gomito). L\'ampiezza completa fa lavorare il muscolo in tutta la sua lunghezza.' },
  flessione: { titolo: 'Sali fino in alto', testo: 'In alto il gomito non si chiude abbastanza: porta il peso fino all\'altezza della spalla, se il carico lo permette senza slancio.' },
  discesa: { titolo: 'Controlla la discesa', testo: 'Il peso scende troppo in fretta, quasi lasciato cadere. Accompagnalo contando "uno-due" mentre scende.' },
};
export const ORDINE_CONSIGLI = ['busto', 'gomito', 'estensione', 'flessione', 'discesa'];

/** Unisce le regole di REGOLE.allenamento.analisiVideo in un solo oggetto di soglie. */
export function soglieDa(analisiVideo) {
  const { parametriTecnici, ...resto } = analisiVideo;
  return { ...parametriTecnici, ...resto };
}

/** Analisi completa del video: ripetizioni, controlli, avvisi sulla qualità del video e consigli. */
export function analizzaCurl(fotogrammi, { larghezza, altezza }, soglie) {
  const avvisi = [];
  const conPersona = fotogrammi.filter((f) => f.punti).length;
  if (!fotogrammi.length || conPersona / fotogrammi.length < soglie.fotogrammiConPersonaMinimi) {
    avvisi.push('In molti fotogrammi non si vede la persona: inquadra tutto il corpo, con buona luce.');
  }
  const lato = scegliLato(fotogrammi);
  const serie = misure(fotogrammi, { larghezza, altezza, lato, visibilitaMinima: soglie.visibilitaMinima, finestra: soglie.finestraLisciatura });
  const frontale = percentile(serie.map((m) => m.frontale), 0.5);
  if (frontale != null && frontale > soglie.rapportoSpalleFrontale) {
    avvisi.push('Sembra un video girato di fronte: per misure affidabili riprendi di lato, con il braccio che lavora verso il telefono.');
  }
  const conGomito = serie.filter((m) => m.gomito != null).length;
  if (conPersona && conGomito / conPersona < soglie.fotogrammiConPersonaMinimi) {
    avvisi.push('Il braccio è spesso nascosto o poco visibile: metti il telefono dal lato del braccio che lavora.');
  }

  const ripetizioni = trovaRipetizioni(serie, soglie.ampiezzaMinimaRipetizione, soglie.isteresi).map((r) => ({ ...r, ...valutaRipetizione(serie, r, soglie) }));

  // quante ripetizioni falliscono ogni controllo
  const errori = Object.fromEntries(ORDINE_CONSIGLI.map((k) => [k, ripetizioni.filter((r) => r.controlli[k] === false).length]));
  const consigli = ORDINE_CONSIGLI
    .filter((k) => errori[k] > 0 && errori[k] / ripetizioni.length >= soglie.quotaErroriConsiglio)
    .map((k) => ({ chiave: k, ...CONSIGLI[k], ripetizioni: errori[k] }));

  // fatica: le ultime salite durano molto più della prima?
  let rallentamento = null;
  if (ripetizioni.length >= 3) {
    const prima = ripetizioni[0].salita;
    const ultima = ripetizioni[ripetizioni.length - 1].salita;
    if (prima > 0) rallentamento = (ultima - prima) / prima;
  }
  const media = (campo) => (ripetizioni.length ? ripetizioni.reduce((s, r) => s + r[campo], 0) / ripetizioni.length : null);

  return {
    lato,
    serie,
    ripetizioni,
    avvisi,
    consigli,
    errori,
    riepilogo: {
      numero: ripetizioni.length,
      discesaMedia: media('discesa'),
      salitaMedia: media('salita'),
      rallentamento,
      faticaEvidente: rallentamento != null && rallentamento >= soglie.rallentamentoFatica,
      ripetizioniPulite: ripetizioni.filter((r) => Object.values(r.controlli).every((c) => c !== false)).length,
    },
  };
}
