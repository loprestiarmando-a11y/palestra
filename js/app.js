// app.js — avvio dell'app e navigazione tra le sezioni.
// La sezione visibile dipende dall'indirizzo dopo il "#" (es. #scheda),
// così il tasto "indietro" del telefono funziona e il ricaricamento resta sulla stessa sezione.

import { disegnaBackup } from './backup.js';
import { disegnaQuestionario } from './questionario.js';
import { disegnaScheda } from './scheda.js';
import { disegnaAlimentazione } from './alimentazione.js';
import { disegnaDiario } from './diario.js';
import { ripristinaTimer } from './timer.js';
import { disegnaProgressi } from './grafico.js';
import { htmlTutteLeRegole } from './perche.js';
import { disegnaVideo } from './video.js';
import { disegnaOggi } from './oggi.js';
import { disegnaCatalogo } from './catalogo.js';
import { avviso } from './util.js';

const SEZIONI = ['oggi', 'scheda', 'diario', 'alimentazione', 'progressi', 'profilo', 'video', 'esercizi'];
const SEZIONE_INIZIALE = 'oggi';

// Funzione che "disegna" ogni sezione quando viene aperta
const disegnatori = {
  oggi: () => disegnaOggi(document.getElementById('oggi-contenuto')),
  esercizi: () => disegnaCatalogo(document.getElementById('esercizi-contenuto')),
  profilo: () => {
    disegnaQuestionario(document.getElementById('profilo-contenuto'), () => {
      // chiede al browser di non cancellare i dati quando lo spazio sul telefono è poco
      navigator.storage?.persist?.().catch(() => {});
      location.hash = '#oggi';
    });
    disegnaBackup(document.getElementById('profilo-backup'), () => mostraSezione(sezioneAttuale()));
    const regole = document.querySelector('#profilo-regole [data-regole]');
    if (!regole.innerHTML) regole.innerHTML = htmlTutteLeRegole();
  },
  scheda: () => disegnaScheda(document.getElementById('scheda-contenuto')),
  alimentazione: () => disegnaAlimentazione(document.getElementById('alimentazione-contenuto')),
  diario: () => disegnaDiario(document.getElementById('diario-contenuto')),
  video: () => disegnaVideo(document.getElementById('video-contenuto')),
  progressi: () => disegnaProgressi(document.getElementById('progressi-contenuto')),
};

function sezioneAttuale() {
  const nome = location.hash.replace('#', '');
  return SEZIONI.includes(nome) ? nome : SEZIONE_INIZIALE;
}

function mostraSezione(nome) {
  for (const id of SEZIONI) {
    document.getElementById(`sezione-${id}`).hidden = id !== nome;
  }
  for (const voce of document.querySelectorAll('[data-sezione]')) {
    if (voce.dataset.sezione === nome) voce.setAttribute('aria-current', 'page');
    else voce.removeAttribute('aria-current');
  }
  document.title = `${document.getElementById(`sezione-${nome}`).dataset.titolo} · Palestra`;
  try {
    disegnatori[nome]?.();
  } catch (errore) {
    console.error(errore);
    document.getElementById(`${nome}-contenuto`).innerHTML =
      '<p class="msg msg--errore">Si è verificato un errore nel mostrare questa sezione. Prova a ricaricare la pagina.</p>';
  }
}

// Ogni sezione si apre dall'alto. Gli id nella pagina hanno il prefisso "sezione-" apposta: se fossero uguali
// al testo dopo il "#", il browser scorrerebbe da solo nascondendo il titolo sotto l'intestazione.
history.scrollRestoration = 'manual';
function apri() {
  mostraSezione(sezioneAttuale());
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', apri);

window.addEventListener('palestra-errore-salvataggio', () => {
  avviso('Salvataggio non riuscito: memoria piena o bloccata. Esporta un backup.');
});

// Se l'app resta aperta fino al giorno dopo, tornando su "Oggi" i dati vanno rinfrescati
let giornoMostrato = new Date().toDateString();
document.addEventListener('visibilitychange', () => {
  const oggi = new Date().toDateString();
  if (document.visibilityState !== 'visible' || oggi === giornoMostrato) return;
  giornoMostrato = oggi;
  if (['oggi', 'alimentazione', 'progressi'].includes(sezioneAttuale())) mostraSezione(sezioneAttuale());
});

// Avvio
apri();
ripristinaTimer();
document.documentElement.dataset.avviata = 'si'; // vedi la rete di sicurezza in index.html
document.getElementById('non-parte').hidden = true;

// Funzionamento offline: registra il service worker (percorso relativo, va bene anche su GitHub Pages)
if ('serviceWorker' in navigator) {
  const aggiornamento = Boolean(navigator.serviceWorker.controller); // alla prima visita non c'è niente da aggiornare
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (aggiornamento) avviso('Nuova versione pronta: la vedrai alla prossima apertura');
  });
  navigator.serviceWorker.register('./sw.js').catch((errore) => console.warn('Service worker non registrato:', errore));
}
