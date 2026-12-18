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

const SEZIONI = ['profilo', 'scheda', 'alimentazione', 'diario', 'video', 'progressi'];
const SEZIONE_INIZIALE = 'profilo';

// Funzione che "disegna" ogni sezione quando viene aperta
const disegnatori = {
  profilo: () => {
    disegnaQuestionario(document.getElementById('profilo-contenuto'));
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
    document.getElementById(id).hidden = id !== nome;
  }
  for (const voce of document.querySelectorAll('.barra__voce')) {
    if (voce.dataset.sezione === nome) voce.setAttribute('aria-current', 'page');
    else voce.removeAttribute('aria-current');
  }
  document.title = `${document.getElementById(nome).dataset.titolo} · Palestra`;
  try {
    disegnatori[nome]?.();
  } catch (errore) {
    console.error(errore);
    document.getElementById(`${nome}-contenuto`).innerHTML =
      '<p class="msg msg--errore">Si è verificato un errore nel mostrare questa sezione. Prova a ricaricare la pagina.</p>';
  }
}

window.addEventListener('hashchange', () => {
  mostraSezione(sezioneAttuale());
  window.scrollTo(0, 0);
});

// Avvio
mostraSezione(sezioneAttuale());
ripristinaTimer();

// Funzionamento offline: registra il service worker (percorso relativo, va bene anche su GitHub Pages)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((errore) => console.warn('Service worker non registrato:', errore));
}
