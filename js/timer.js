// timer.js — timer di recupero tra le serie.
// Il timer vive fuori dalle sezioni (barra fissa in basso), quindi continua anche cambiando sezione.
// Il tempo si calcola dall'orario di fine: resta preciso anche se il browser rallenta la pagina.
// Lo stato è salvato in impostazioni.timer, così sopravvive anche a un ricaricamento.

import { leggi, aggiorna } from './storage.js';
import { ICONE } from './icone.js';

// ---------- Logica pura ----------

/** Secondi che mancano. stato = { fine (ms) } oppure { inPausa: true, restanti (s) } */
export function secondiRestanti(stato, ora = Date.now()) {
  if (!stato) return 0;
  if (stato.inPausa) return Math.max(0, Math.ceil(stato.restanti));
  return Math.max(0, Math.ceil((stato.fine - ora) / 1000));
}

export function formattaTempo(secondi) {
  const s = Math.max(0, Math.round(secondi));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function nuovoStato(secondi, ora = Date.now()) {
  return { fine: ora + secondi * 1000, totale: secondi };
}

export function pausa(stato, ora = Date.now()) {
  return stato.inPausa ? stato : { inPausa: true, restanti: secondiRestanti(stato, ora), totale: stato.totale };
}

export function riprendi(stato, ora = Date.now()) {
  return stato.inPausa ? { fine: ora + stato.restanti * 1000, totale: stato.totale } : stato;
}

export function aggiungi(stato, secondi, ora = Date.now()) {
  // "secondi" può essere negativo (−15 s): il tempo rimasto non scende mai sotto zero
  const restanti = Math.max(0, secondiRestanti(stato, ora) + secondi);
  const totale = Math.max(stato.totale, restanti);
  return stato.inPausa
    ? { ...stato, restanti, totale }
    : { ...stato, fine: Math.max(ora, Math.max(stato.fine, ora) + secondi * 1000), totale };
}

// ---------- Interfaccia ----------

let stato = null;
let intervallo = null;
let audio = null;
let finitoAlle = null;   // quando è finito il recupero: il riquadro resta e conta il tempo in più
let alTermine = null;    // cosa fare alla fine (usato per contare i secondi del plank)

function salvaStato() {
  aggiorna((d) => {
    d.impostazioni = { ...d.impostazioni };
    // il conto di una posizione (plank) non si riprende dopo una ricarica: non saprebbe più quale serie segnare
    if (stato && !alTermine) d.impostazioni.timer = stato;
    else delete d.impostazioni.timer;
  });
}

function barra() {
  let el = document.getElementById('timer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'timer';
    el.className = 'timer';
    el.setAttribute('role', 'timer');
    el.innerHTML = `
      <div class="timer__progresso"><span></span></div>
      <div class="timer__riga">
        <span class="timer__tempo" aria-live="off">0:00</span>
        <button type="button" class="btn" data-t="meno" aria-label="Togli 15 secondi">−15</button>
        <button type="button" class="btn" data-t="piu" aria-label="Aggiungi 15 secondi">+15</button>
        <button type="button" class="btn btn--icona" data-t="pausa"></button>
        <button type="button" class="btn btn--icona" data-t="stop" aria-label="Ferma il timer">${ICONE.chiudi}</button>
      </div>`;
    document.body.append(el);
    // a timer finito (stato vuoto) i pulsanti Pausa e ±15 sono nascosti: vedi .timer--finito nel CSS
    el.querySelector('[data-t="pausa"]').addEventListener('click', () => {
      if (!stato) return;
      stato = stato.inPausa ? riprendi(stato) : pausa(stato);
      salvaStato();
      aggiornaVista();
    });
    for (const [nome, secondi] of [['meno', -15], ['piu', 15]]) {
      el.querySelector(`[data-t="${nome}"]`).addEventListener('click', () => {
        if (!stato) return;
        stato = aggiungi(stato, secondi);
        salvaStato();
        aggiornaVista();
      });
    }
    el.querySelector('[data-t="stop"]').addEventListener('click', ferma);
  }
  return el;
}

function aggiornaVista() {
  const el = barra();
  el.classList.toggle('timer--finito', !stato && Boolean(finitoAlle));
  if (!stato && finitoAlle) {
    el.querySelector('.timer__tempo').textContent = `Recupero finito · +${formattaTempo((Date.now() - finitoAlle) / 1000)}`;
    return;
  }
  if (!stato) {
    el.hidden = true;
    document.body.classList.remove('con-timer');
    return;
  }
  el.hidden = false;
  document.body.classList.add('con-timer');
  const restanti = secondiRestanti(stato);
  el.querySelector('.timer__tempo').textContent = formattaTempo(restanti);
  const pulsantePausa = el.querySelector('[data-t="pausa"]');
  const etichetta = stato.inPausa ? 'Riprendi' : 'Pausa';
  if (pulsantePausa.getAttribute('aria-label') !== etichetta) {
    pulsantePausa.setAttribute('aria-label', etichetta);
    pulsantePausa.innerHTML = stato.inPausa ? ICONE.play : ICONE.pausa;
  }
  el.querySelector('.timer__progresso > span').style.width = `${Math.min(100, (100 * restanti) / (stato.totale || 1))}%`;
  if (restanti === 0 && !stato.inPausa) fine();
}

function suona() {
  try {
    if (!audio) return;
    const ora = audio.currentTime;
    for (const [inizio, freq] of [[0, 880], [0.3, 880], [0.6, 1320]]) {
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      osc.frequency.value = freq;
      vol.gain.setValueAtTime(0.3, ora + inizio);
      vol.gain.exponentialRampToValueAtTime(0.001, ora + inizio + 0.25);
      osc.connect(vol).connect(audio.destination);
      osc.start(ora + inizio);
      osc.stop(ora + inizio + 0.25);
    }
  } catch { /* audio non disponibile */ }
}

function fine() {
  suona();
  // vibrazione: funziona su Android; su iPhone il browser non la permette
  try { navigator.vibrate?.([300, 150, 300, 150, 500]); } catch { /* niente */ }
  const azione = alTermine;
  finitoAlle = stato.fine;
  stato = null;
  alTermine = null;
  salvaStato();
  if (azione) {
    ferma();
    azione();
    return;
  }
  aggiornaVista();
}

function ferma() {
  clearInterval(intervallo);
  intervallo = null;
  stato = null;
  finitoAlle = null;
  alTermine = null;
  salvaStato();
  aggiornaVista();
}

function avviaGiro() {
  clearInterval(intervallo);
  intervallo = setInterval(aggiornaVista, 250);
  aggiornaVista();
}

/** Ferma il timer (chiamato quando l'allenamento finisce o viene annullato). */
export function fermaTimer() {
  if (stato || finitoAlle) ferma();
}

/**
 * Avvia il timer (chiamato dal diario quando si spunta una serie).
 * Con "azione" il conto alla rovescia non è un recupero: alla fine si esegue l'azione (es. segnare il plank).
 */
export function avviaTimer(secondi, azione = null) {
  // il suono va "sbloccato" durante un tocco dell'utente (regola dei browser)
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
  } catch { audio = null; }
  finitoAlle = null;
  alTermine = azione;
  stato = nuovoStato(secondi);
  salvaStato();
  avviaGiro();
}

/** All'avvio dell'app: riprende un timer rimasto attivo. */
export function ripristinaTimer() {
  const salvato = leggi().impostazioni?.timer;
  if (!salvato) return;
  stato = salvato;
  if (secondiRestanti(stato) === 0 && !stato.inPausa) {
    stato = null;
    salvaStato();
    return;
  }
  avviaGiro();
}
