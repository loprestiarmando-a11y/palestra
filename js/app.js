// app.js — avvio dell'app e navigazione tra le sezioni.
// La sezione visibile dipende dall'indirizzo dopo il "#" (es. #scheda),
// così il tasto "indietro" del telefono funziona e il ricaricamento resta sulla stessa sezione.

const SEZIONI = ['profilo', 'scheda', 'alimentazione', 'diario', 'progressi'];
const SEZIONE_INIZIALE = 'profilo';

// Funzioni che "disegnano" una sezione quando viene aperta (riempite nelle fasi successive)
const disegnatori = {};

export function registraSezione(nome, funzione) {
  disegnatori[nome] = funzione;
}

function sezioneDaIndirizzo() {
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
  if (disegnatori[nome]) disegnatori[nome]();
  window.scrollTo(0, 0);
}

export function vaiA(nome) {
  if (location.hash === `#${nome}`) mostraSezione(nome);
  else location.hash = nome;
}

window.addEventListener('hashchange', () => mostraSezione(sezioneDaIndirizzo()));

// Avvio
mostraSezione(sezioneDaIndirizzo());
