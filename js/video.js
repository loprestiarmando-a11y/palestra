// video.js — sezione "Analisi video": carichi un video di un curl girato di lato e l'app
// controlla ampiezza del movimento, tempi di salita e discesa, slancio del busto e gomito.
//
// Come funziona: MediaPipe Pose (un modello di Google, gratuito) trova 33 punti del corpo in ogni fotogramma.
// Il modello gira DENTRO il telefono (cartella vendor/mediapipe): il video non viene mai inviato da nessuna parte.
// I file di MediaPipe (~15 MB) si scaricano solo la prima volta che premi "Analizza", poi restano salvati.
// La logica che valuta il movimento è in analisi-curl.js (funzioni pure, testate).

import { analizzaCurl, soglieDa, PUNTI } from './analisi-curl.js';
import { REGOLE } from './regole.js';
import { htmlPerche } from './perche.js';
import { esc, num } from './util.js';

const CARTELLA_MP = new URL('../vendor/mediapipe/', import.meta.url).href;
const SOGLIE = soglieDa(REGOLE.allenamento.analisiVideo);
const ID_REGOLE = ['estensioneMinima', 'flessioneMassima', 'discesaMinima', 'oscillazioneBustoMassima', 'gomitoAvantiMassimo', 'rallentamentoFatica']
  .map((k) => `allenamento.analisiVideo.${k}`);

// Collegamenti tra i punti per disegnare lo "scheletro" sopra il video (solo il lato analizzato + busto)
const LINEE = (l) => [[l.spalla, l.gomito], [l.gomito, l.polso], [l.spalla, l.anca]];

let modello = null;       // il PoseLandmarker di MediaPipe, caricato una volta sola
let urlVideo = null;      // indirizzo temporaneo del video scelto
let annulla = false;

async function caricaModello(aggiornaStato) {
  if (modello) return modello;
  aggiornaStato('Carico il modello (solo la prima volta, ~15 MB)…');
  const { FilesetResolver, PoseLandmarker } = await import('../vendor/mediapipe/vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks(`${CARTELLA_MP}wasm`);
  const opzioni = (delegate) => ({
    baseOptions: { modelAssetPath: `${CARTELLA_MP}pose_landmarker_lite.task`, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
  try {
    modello = await PoseLandmarker.createFromOptions(fileset, opzioni('GPU'));
  } catch {
    // alcuni telefoni non permettono la scheda grafica: si usa il processore (più lento ma funziona)
    modello = await PoseLandmarker.createFromOptions(fileset, opzioni('CPU'));
  }
  return modello;
}

function vai(video, t) {
  return new Promise((ok) => {
    const fatto = () => { video.removeEventListener('seeked', fatto); ok(); };
    video.addEventListener('seeked', fatto);
    video.currentTime = t;
  });
}

/** Scorre il video fotogramma per fotogramma e raccoglie i punti del corpo. */
async function estraiPunti(video, mp, avanzamento) {
  const passo = 1 / SOGLIE.fotogrammiAlSecondo;
  const durata = video.duration;
  const fotogrammi = [];
  for (let t = 0; t < durata; t += passo) {
    if (annulla) throw new Error('annullato');
    await vai(video, t);
    const risultato = mp.detectForVideo(video, Math.round(t * 1000));
    const punti = risultato.landmarks?.[0] ?? null;
    fotogrammi.push({ t, punti: punti ? punti.map((p) => ({ x: p.x, y: p.y, visibility: p.visibility })) : null });
    avanzamento(Math.min(1, (t + passo) / durata));
  }
  return fotogrammi;
}

// ---------- Disegno ----------

function htmlIstruzioni() {
  return `
    <div class="card">
      <h3>Analisi video del curl</h3>
      <p>Carica un video di una serie di <strong>curl per bicipiti</strong>: l'app conta le ripetizioni, misura
        quanto distendi e pieghi il braccio, quanto dura la discesa, e controlla slancio del busto e gomito.</p>
      <ul class="lista-breve">
        <li>Telefono <strong>fermo</strong> (appoggiato o su treppiede), in verticale.</li>
        <li>Ripresa <strong>di lato</strong>, con il braccio che lavora rivolto verso il telefono.</li>
        <li><strong>Tutto il corpo</strong> nell'inquadratura, dalla testa alle anche almeno, con buona luce.</li>
        <li>Una serie sola, al massimo ${num(SOGLIE.durataMassima)} secondi.</li>
      </ul>
      <p class="campo__aiuto">🔒 Il video resta sul tuo telefono: l'analisi avviene qui, senza internet e senza inviarlo a nessuno.</p>
      <label class="btn btn--primario btn--blocco btn--grande carica-video">
        <input type="file" accept="video/*" data-v="file" hidden>
        Scegli o registra un video
      </label>
    </div>
    <div data-v="area"></div>`;
}

function htmlAnteprima(nome) {
  return `
    <div class="card">
      <div class="video-box">
        <video data-v="video" playsinline muted controls preload="auto"></video>
        <canvas data-v="tela" aria-hidden="true"></canvas>
      </div>
      <p class="campo__aiuto">${esc(nome)}</p>
      <div data-v="stato"></div>
      <div class="riga-pulsanti">
        <button type="button" class="btn btn--primario btn--grande" data-v="analizza">Analizza il curl</button>
      </div>
    </div>
    <div data-v="risultato"></div>`;
}

function htmlAvanzamento(testo, quota) {
  return `
    <p class="campo__aiuto" aria-live="polite">${esc(testo)}${quota != null ? ` ${num(quota * 100)}%` : ''}</p>
    <div class="passi__barra"><span style="width:${quota != null ? quota * 100 : 5}%"></span></div>
    <div class="riga-pulsanti"><button type="button" class="btn" data-v="annulla">Annulla</button></div>`;
}

const ETICHETTE = {
  estensione: 'Braccio disteso in basso',
  flessione: 'Gomito chiuso in alto',
  discesa: 'Discesa controllata',
  busto: 'Niente slancio',
  gomito: 'Gomito fermo',
};

function chip(esito, testo) {
  if (esito == null) return `<span class="chip" title="Non misurabile">– ${esc(testo)}</span>`;
  return `<span class="chip ${esito ? 'chip--primario' : 'chip--errore'}">${esito ? '✓' : '✗'} ${esc(testo)}</span>`;
}

function sec(s) { return `${num(s, 1)} s`; }

/** Grafico dell'angolo del gomito nel tempo, con le ripetizioni evidenziate e le due soglie. */
function htmlGrafico(r) {
  const L = 340;
  const H = 140;
  const tMax = r.serie.at(-1)?.t || 1;
  const x = (t) => (t / tMax) * L;
  const y = (a) => H - (a / 180) * H;
  const punti = r.serie.filter((m) => m.gomito != null).map((m) => `${x(m.t).toFixed(1)},${y(m.gomito).toFixed(1)}`).join(' ');
  const fasce = r.ripetizioni.map((rip, i) => `
    <rect x="${x(rip.tInizio).toFixed(1)}" y="0" width="${Math.max(1, x(rip.tFine) - x(rip.tInizio)).toFixed(1)}" height="${H}" class="grafico-v__rip"/>
    <text x="${((x(rip.tInizio) + x(rip.tFine)) / 2).toFixed(1)}" y="12" class="grafico-v__num">${i + 1}</text>`).join('');
  return `
    <svg class="grafico-v" viewBox="0 0 ${L} ${H}" role="img" aria-label="Angolo del gomito durante il video">
      ${fasce}
      <line x1="0" x2="${L}" y1="${y(SOGLIE.estensioneMinima)}" y2="${y(SOGLIE.estensioneMinima)}" class="grafico-v__soglia"/>
      <line x1="0" x2="${L}" y1="${y(SOGLIE.flessioneMassima)}" y2="${y(SOGLIE.flessioneMassima)}" class="grafico-v__soglia"/>
      <polyline points="${punti}" class="grafico-v__linea"/>
    </svg>
    <p class="campo__aiuto">Angolo del gomito (in alto = braccio disteso). Le linee tratteggiate sono le soglie
      di ${num(SOGLIE.estensioneMinima)}° e ${num(SOGLIE.flessioneMassima)}°. Tocca una ripetizione qui sotto per rivederla.</p>`;
}

function htmlRisultato(r) {
  const R = r.riepilogo;
  const avvisi = r.avvisi.length
    ? `<div class="msg msg--avviso">${r.avvisi.map((a) => `<p>${esc(a)}</p>`).join('')}
        <p><strong>Con questo video i numeri qui sotto sono poco affidabili.</strong></p></div>`
    : '';
  if (!R.numero) {
    return `${avvisi}
      <div class="msg msg--errore"><p><strong>Nessuna ripetizione riconosciuta.</strong></p>
      <p>Controlla che il video sia girato di lato, con il braccio ben visibile, e che il movimento sia un curl completo.</p></div>`;
  }
  const consigli = r.consigli.length
    ? r.consigli.map((c, i) => `
        <div class="msg ${i === 0 ? 'msg--avviso' : 'msg--ok'} consiglio">
          <p><strong>${i === 0 ? 'Priorità: ' : ''}${esc(c.titolo)}</strong> <span class="campo__aiuto">(${c.ripetizioni} rip. su ${R.numero})</span></p>
          <p>${esc(c.testo)}</p>
        </div>`).join('')
    : '<div class="msg msg--ok"><p><strong>Esecuzione pulita.</strong> Tutti i controlli sono andati bene nella maggior parte delle ripetizioni: se la serie è stata facile, puoi pensare di aumentare il carico (vedi il Diario).</p></div>';
  const fatica = R.rallentamento != null
    ? `<p class="campo__aiuto">${R.faticaEvidente
      ? `Le ultime salite sono più lente della prima del ${num(R.rallentamento * 100)}%: eri vicino al cedimento.`
      : `Velocità di salita abbastanza costante (${R.rallentamento >= 0 ? '+' : ''}${num(R.rallentamento * 100)}% tra prima e ultima ripetizione): probabilmente avevi ancora margine.`}</p>`
    : '';
  const righe = r.ripetizioni.map((rip, i) => `
    <button type="button" class="ripetizione" data-v-t="${rip.tInizio}">
      <span class="ripetizione__testa"><strong>Rip. ${i + 1}</strong>
        <span>su ${sec(rip.salita)} · giù ${sec(rip.discesa)}</span></span>
      <span class="ripetizione__dati">gomito ${num(rip.estensione)}° → ${num(rip.flessione)}°
        ${rip.oscillazioneBusto != null ? ` · busto ${num(rip.oscillazioneBusto)}°` : ''}
        ${rip.gomitoAvanti != null ? ` · braccio avanti ${num(rip.gomitoAvanti)}°` : ''}</span>
      <span class="chips">${Object.entries(ETICHETTE).map(([k, t]) => chip(rip.controlli[k], t)).join('')}</span>
    </button>`).join('');
  return `
    ${avvisi}
    <div class="card card--evidenza">
      <span class="sopratitolo">Risultato</span>
      <div class="stat-griglia">
        <div class="stat"><span class="stat__etichetta">Ripetizioni</span><span class="stat__valore">${R.numero}</span>
          <span class="stat__nota">${R.ripetizioniPulite} pulite</span></div>
        <div class="stat"><span class="stat__etichetta">Discesa media</span><span class="stat__valore">${num(R.discesaMedia, 1)}<small>s</small></span>
          <span class="stat__nota">min ${num(SOGLIE.discesaMinima, 1)} s</span></div>
        <div class="stat"><span class="stat__etichetta">Salita media</span><span class="stat__valore">${num(R.salitaMedia, 1)}<small>s</small></span>
          <span class="stat__nota">braccio ${r.lato === 'sinistra' ? 'sx' : 'dx'}</span></div>
      </div>
      ${fatica}
    </div>
    <h3>Il consiglio</h3>
    ${consigli}
    <div class="card">
      <h3>Ripetizione per ripetizione</h3>
      ${htmlGrafico(r)}
      <div class="ripetizioni">${righe}</div>
      ${htmlPerche(ID_REGOLE, 'Perché queste soglie?')}
    </div>
    <p class="campo__aiuto">⚠️ Misura indicativa: con una sola telecamera l'app vede il movimento "in piano" (2D).
      Se il telefono è storto o il braccio è coperto, i numeri possono sbagliare di qualche grado.
      Non sostituisce l'occhio di un personal trainer.</p>`;
}

/** Disegna lo scheletro sopra il video mentre lo riguardi. */
function collegaScheletro(video, tela, fotogrammi, lato) {
  const ctx = tela.getContext('2d');
  const l = PUNTI[lato];
  const disegna = () => {
    tela.width = video.clientWidth;
    tela.height = video.clientHeight;
    ctx.clearRect(0, 0, tela.width, tela.height);
    // il video può avere bande nere ai lati: si calcola dove sta l'immagine vera
    const scala = Math.min(tela.width / video.videoWidth, tela.height / video.videoHeight);
    const w = video.videoWidth * scala;
    const h = video.videoHeight * scala;
    const ox = (tela.width - w) / 2;
    const oy = (tela.height - h) / 2;
    const i = Math.min(fotogrammi.length - 1, Math.max(0, Math.round(video.currentTime * SOGLIE.fotogrammiAlSecondo)));
    const punti = fotogrammi[i]?.punti;
    if (!punti) return;
    const P = (k) => [ox + punti[k].x * w, oy + punti[k].y * h];
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3ddc97';
    for (const [a, b] of LINEE(l)) {
      ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); ctx.stroke();
    }
    ctx.fillStyle = '#eef1f6';
    for (const k of [l.spalla, l.gomito, l.polso, l.anca]) {
      ctx.beginPath(); ctx.arc(...P(k), 6, 0, Math.PI * 2); ctx.fill();
    }
  };
  // se si analizza di nuovo, si sostituisce il disegno vecchio invece di aggiungerne un altro
  video.removeEventListener('play', video._giroScheletro);
  video.removeEventListener('seeked', video._disegnaScheletro);
  const giro = () => { disegna(); if (!video.paused) requestAnimationFrame(giro); };
  video._giroScheletro = giro;
  video._disegnaScheletro = disegna;
  video.addEventListener('play', giro);
  video.addEventListener('seeked', disegna);
  disegna();
}

export function disegnaVideo(contenitore) {
  if (contenitore.dataset.pronto) return; // non ridisegnare: si perderebbe il video caricato
  contenitore.dataset.pronto = '1';
  contenitore.innerHTML = htmlIstruzioni();
  const area = contenitore.querySelector('[data-v="area"]');

  contenitore.querySelector('[data-v="file"]').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (urlVideo) URL.revokeObjectURL(urlVideo);
    urlVideo = URL.createObjectURL(file);
    area.innerHTML = htmlAnteprima(file.name);
    const video = area.querySelector('[data-v="video"]');
    const stato = area.querySelector('[data-v="stato"]');
    const bottone = area.querySelector('[data-v="analizza"]');
    const risultato = area.querySelector('[data-v="risultato"]');
    video.src = urlVideo;
    video.addEventListener('error', () => {
      stato.innerHTML = '<div class="msg msg--errore"><p>Questo video non si riesce ad aprire. Prova a registrarlo di nuovo con la fotocamera del telefono.</p></div>';
      bottone.disabled = true;
    });
    video.addEventListener('loadedmetadata', () => {
      if (video.duration > SOGLIE.durataMassima) {
        stato.innerHTML = `<div class="msg msg--avviso"><p>Il video dura ${num(video.duration)} secondi: il massimo è ${num(SOGLIE.durataMassima)}. Taglialo con l'app Foto del telefono e ricaricalo.</p></div>`;
        bottone.disabled = true;
      }
    });
    e.target.value = ''; // permette di scegliere di nuovo lo stesso file

    bottone.addEventListener('click', async () => {
      annulla = false;
      bottone.disabled = true;
      risultato.innerHTML = '';
      video.pause();
      video.controls = false;
      const aggiornaStato = (testo, quota) => {
        stato.innerHTML = htmlAvanzamento(testo, quota);
        stato.querySelector('[data-v="annulla"]').addEventListener('click', () => { annulla = true; });
      };
      try {
        const mp = await caricaModello(aggiornaStato);
        aggiornaStato('Analizzo il video…', 0);
        let ultimo = 0;
        const fotogrammi = await estraiPunti(video, mp, (q) => {
          if (q - ultimo >= 0.02 || q === 1) { ultimo = q; aggiornaStato('Analizzo il video…', q); }
        });
        const r = analizzaCurl(fotogrammi, { larghezza: video.videoWidth, altezza: video.videoHeight }, SOGLIE);
        stato.innerHTML = '';
        risultato.innerHTML = htmlRisultato(r);
        collegaScheletro(video, area.querySelector('[data-v="tela"]'), fotogrammi, r.lato);
        for (const b of risultato.querySelectorAll('[data-v-t]')) {
          b.addEventListener('click', () => {
            video.currentTime = Number(b.dataset.vT);
            video.scrollIntoView({ behavior: 'smooth', block: 'center' });
            video.play();
          });
        }
        await vai(video, 0);
      } catch (errore) {
        console.error(errore);
        stato.innerHTML = errore.message === 'annullato'
          ? '<p class="campo__aiuto">Analisi annullata.</p>'
          : `<div class="msg msg--errore"><p>Non sono riuscito ad analizzare il video.</p>
              <p class="campo__aiuto">Serve un browser aggiornato (Safari o Chrome recenti) e, la prima volta, la connessione per scaricare il modello. Dettaglio: ${esc(errore.message)}</p></div>`;
      } finally {
        video.controls = true;
        bottone.disabled = false;
        bottone.textContent = 'Analizza di nuovo';
      }
    });
  });
}
