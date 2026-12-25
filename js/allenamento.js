// allenamento.js — la schermata dell'allenamento in corso (dentro la sezione Diario).
// Un esercizio alla volta: si scrivono chili e ripetizioni, si spunta la serie e parte il recupero.
// Ogni modifica finisce subito nella "bozza" salvata, così non si perde nulla cambiando sezione o chiudendo l'app.

import { leggi, aggiorna } from './storage.js';
import { esc, kg, dataIT, oggiISO, avviso, conferma, finestra, nomeGiorno, numeroDaTesto, num } from './util.js';
import { REGOLE } from './regole.js';
import { esercizio, attrezzoDiCarico } from './data/esercizi.js';
import { suggerimento, storicoEsercizio, obiettivoSerie, nuovaSeduta, serieSospetta, serveRiscaldamento, serieRiscaldamento } from './progressione.js';
import { sostituti, parametri } from './motore-scheda.js';
import { serieFatte, riassuntoSeduta, recordBattuti, dischiPerLato } from './statistiche.js';
import { bloccoSicurezza } from './sicurezza.js';
import { avviaTimer, fermaTimer } from './timer.js';
import { htmlEsecuzione } from './catalogo.js';
import { htmlPerche } from './perche.js';
import { ICONE } from './icone.js';

// Oltre questo tempo la seduta è stata quasi certamente dimenticata aperta: la durata non si registra.
const DURATA_MASSIMA_MIN = 240;

let orologio = null;
let bloccoSchermo = null;
let bozzaViva = null; // l'ultima bozza disegnata: chi finisce più tardi (il conto del plank) deve scrivere in questa

function salvaBozza(bozza) {
  aggiorna((d) => { d.impostazioni = { ...d.impostazioni, bozzaDiario: bozza }; });
}

/**
 * Perché non si può iniziare un allenamento: 'salute' (serve un medico), 'dolori' (la scheda contiene esercizi
 * per una zona segnalata come dolorante dopo averla creata) oppure null se è tutto a posto.
 */
export function motivoBlocco({ profilo, scheda }) {
  if (profilo && bloccoSicurezza(profilo).bloccato) return 'salute';
  const dolori = profilo?.dolori ?? [];
  const aRischio = scheda?.giorni.some((g) => g.esercizi.some((x) => esercizio(x.id)?.articolazioni.some((z) => dolori.includes(z))));
  return aRischio ? 'dolori' : null;
}

/** Prepara l'allenamento per il giorno di scheda indicato (se si può e se non ce n'è già uno in corso). */
export function iniziaAllenamento(indiceGiorno, data = oggiISO()) {
  const d = leggi();
  if (!d.scheda || d.impostazioni?.bozzaDiario || motivoBlocco(d)) return;
  const bozza = nuovaSeduta(d.scheda, indiceGiorno, data, (d.diario ?? []).filter((s) => s.data <= data));
  // l'orologio (e il recupero automatico) hanno senso solo se l'allenamento è di oggi, non se se ne registra uno passato
  if (data === oggiISO()) bozza.iniziataIl = Date.now();
  salvaBozza(bozza);
}

/** Riapre un allenamento già salvato per correggerlo: al salvataggio sostituisce quello vecchio. */
export function modificaAllenamento(id) {
  const d = leggi();
  const seduta = d.diario.find((s) => s.id === id);
  if (!seduta || d.impostazioni?.bozzaDiario) return;
  salvaBozza({ ...structuredClone(seduta), modificaId: id, attuale: 0 });
}

/** L'allenamento era "dal vivo" ma è rimasto aperto da un altro giorno. */
export function rimastoAperto(bozza) {
  return Boolean(bozza?.iniziataIl) && bozza.data !== oggiISO() && Date.now() - bozza.iniziataIl > DURATA_MASSIMA_MIN * 60000;
}

/** Riporta a oggi un allenamento rimasto aperto. */
export function continuaOggi(bozza) {
  salvaBozza({ ...bozza, data: oggiISO(), iniziataIl: Date.now() });
}

// ---------- Schermo acceso durante l'allenamento ----------

async function tieniSchermoAcceso() {
  try {
    if (!bloccoSchermo || bloccoSchermo.released) bloccoSchermo = await navigator.wakeLock?.request('screen');
  } catch { /* telefono o browser che non lo permette: nessun problema */ }
}

function avviaOrologio(contenitore, bozza) {
  clearInterval(orologio);
  tieniSchermoAcceso();
  const giro = () => {
    const el = contenitore.querySelector('[data-orologio]');
    // si è usciti dalla schermata: si ferma tutto e lo schermo torna a spegnersi da solo
    if (!el || contenitore.closest('[hidden]')) {
      clearInterval(orologio);
      bloccoSchermo?.release?.().catch(() => {});
      bloccoSchermo = null;
      return;
    }
    if (document.visibilityState === 'visible') tieniSchermoAcceso();
    const minuti = Math.floor((Date.now() - bozza.iniziataIl) / 60000);
    el.textContent = !bozza.iniziataIl ? dataIT(bozza.data) : minuti > DURATA_MASSIMA_MIN ? 'in corso' : `${minuti} min`;
  };
  giro();
  orologio = setInterval(giro, 5000);
}

// ---------- Disegno ----------

// Una serie è fatta SOLO se è spuntata: è l'unica definizione usata in tutta la schermata e nel salvataggio.
const finita = (r) => r.fatta === true;
const completo = (x) => x.serie.length > 0 && x.serie.every(finita);

/** Bozze di versioni precedenti e allenamenti riaperti non hanno la spunta: vale "ha delle ripetizioni". */
function completaSpunte(bozza) {
  for (const x of bozza.esercizi) for (const s of x.serie) s.fatta ??= s.rip > 0;
}

/** Il diario "di allora": senza l'allenamento che si sta correggendo e senza quelli successivi. */
function diarioPrimaDi(bozza) {
  return (leggi().diario ?? []).filter((s) => s.id !== bozza.modificaId && s.data <= bozza.data);
}

function testoSerie(x) {
  return serieFatte(x).map((r) => `${r.kg ? `${kg(r.kg)} × ` : ''}${r.rip}${x.unita === 'secondi' ? ' s' : ''}`).join(' · ');
}

function htmlDischi(x, e, barra) {
  if (attrezzoDiCarico(e) !== 'bilanciere') return '';
  const corrente = x.serie.find((r) => !finita(r)) ?? x.serie[x.serie.length - 1];
  const r = corrente?.kg ? dischiPerLato(corrente.kg, barra) : null;
  const testo = !corrente?.kg ? 'scrivi i chili per vedere i dischi'
    : !r ? `il bilanciere da solo pesa già ${kg(barra)} kg`
      : `${r.dischi.length ? r.dischi.map(kg).join(' + ') : 'nessun disco'}${r.resto ? ` (mancano ${kg(r.resto)} kg per lato)` : ''}`;
  return `<span><strong>Dischi per lato:</strong> ${testo}</span>`;
}

/** Le serie leggere da fare prima; si aggiornano mentre si scrivono i chili. */
function htmlSerieLeggere(x, barra) {
  const { frazioniDelCarico, ripetizioni, pausaSecondi } = REGOLE.allenamento.riscaldamento.serie;
  const peso = x.serie[0].kg;
  if (!peso) {
    return `<p>${frazioniDelCarico.map((f) => `${ripetizioni} ripetizioni (${num(f * 100)}%)`).join(' e poi ')} con una parte del peso che userai. Scrivi i chili e te li calcolo.</p>`;
  }
  const leggere = serieRiscaldamento(x.id, peso, barra);
  if (!leggere.length) return '<p>Il peso è già leggero: parti dalla prima serie, con calma.</p>';
  const bilanciere = attrezzoDiCarico(esercizio(x.id)) === 'bilanciere';
  return `<ul>${leggere.map((s) => {
    const dischi = bilanciere ? dischiPerLato(s.kg, barra)?.dischi : null;
    return `<li><strong>${kg(s.kg)} kg × ${s.rip}</strong>${dischi ? ` <span class="campo__aiuto">${dischi.length ? `${dischi.map(kg).join(' + ')} per lato` : 'solo il bilanciere'}</span>` : ''}</li>`;
  }).join('')}</ul>
    <p class="campo__aiuto">${leggere.length > 1 ? `${pausaSecondi} s di pausa tra l'una e l'altra, poi` : 'Poi'} riposa ${x.recupero} s e inizia. Non vanno segnate.</p>`;
}

/** Riscaldamento: si vede finché non si è spuntata la prima serie (e mai quando si corregge un allenamento passato). */
function htmlRiscaldamento(bozza, i, barra) {
  const x = bozza.esercizi[i];
  if (bozza.modificaId || x.serie.some(finita) || !serveRiscaldamento(bozza.esercizi, i)) return '';
  return `
    <div class="msg msg--neutro riscaldamento">
      <strong>Prima scaldati</strong>
      <div data-riscaldamento>${htmlSerieLeggere(x, barra)}</div>
      ${htmlPerche(['allenamento.riscaldamento.serie', 'allenamento.riscaldamento.quando'])}
    </div>`;
}

function htmlSerie(x, r, is, diario, scarico) {
  const secondi = x.unita === 'secondi';
  return `
    <div class="serie-riga ${finita(r) ? 'serie-riga--fatta' : ''}">
      <span class="serie-numero">${is + 1}</span>
      ${secondi ? '' : `<input type="text" inputmode="decimal" autocomplete="off" aria-label="Serie ${is + 1}: chili" data-campo="kg" data-serie="${is}" value="${r.kg === null ? '' : String(r.kg).replace('.', ',')}" placeholder="kg">`}
      <input type="text" inputmode="numeric" autocomplete="off" aria-label="Serie ${is + 1}: ${secondi ? 'secondi' : 'ripetizioni'}" data-campo="rip" data-serie="${is}" value="${r.rip ?? ''}" placeholder="${obiettivoSerie(diario, x, is, r.kg, scarico)}">
      <button type="button" class="spunta" data-spunta="${is}" aria-pressed="${finita(r)}" aria-label="Serie ${is + 1} fatta">${ICONE.fatto}</button>
    </div>`;
}

/** Sotto le serie: finché mancano, gli aiuti; quando sono finite, la domanda sullo sforzo e il passo successivo. */
function htmlDopoSerie(bozza, i, diario) {
  const x = bozza.esercizi[i];
  const secondi = x.unita === 'secondi';
  if (completo(x)) {
    return `
      <div class="fatto-esercizio" data-fatto>
        ${secondi ? '' : `
          <p id="rir-titolo"><strong>Quante ripetizioni avevi ancora, all'ultima serie?</strong></p>
          <div class="segmenti" role="group" aria-labelledby="rir-titolo">
            ${[0, 1, 2, 3, 4].map((n) => `<button type="button" data-rir="${n}" aria-pressed="${x.rirFatto === n}">${n === 4 ? '4+' : n}</button>`).join('')}
          </div>`}
        ${htmlAvanti(bozza, i)}
      </div>`;
  }
  if (secondi) {
    const is = x.serie.findIndex((r) => !finita(r));
    const s = x.serie[is].rip || obiettivoSerie(diario, x, is, null, bozza.scarico);
    return `<button type="button" class="btn btn--primario btn--grande btn--blocco" data-tieni="${s}">${ICONE.play}Conta ${s} secondi</button>
      <p class="campo__aiuto">Mettiti in posizione e tocca: alla fine la serie si segna da sola. Se smetti prima, scrivi i secondi e tocca ✓.</p>`;
  }
  const e = esercizio(x.id);
  const passo = REGOLE.allenamento.progressione.passoMinimoKg[e ? attrezzoDiCarico(e) : null];
  return `
    <p class="campo__aiuto">Il numero in grigio è l'obiettivo: se l'hai fatto, tocca solo ✓.</p>
    ${passo ? `<div class="riga-pulsanti riga-pulsanti--piccoli">
      <button type="button" class="btn" data-kg="${-passo}" aria-label="Togli ${kg(passo)} chili alle serie che restano">−${kg(passo)} kg</button>
      <button type="button" class="btn" data-kg="${passo}" aria-label="Aggiungi ${kg(passo)} chili alle serie che restano">+${kg(passo)} kg</button>
    </div>` : ''}`;
}

/** Pulsante principale: il prossimo esercizio ancora da finire, oppure "Termina". */
function htmlAvanti(bozza, i) {
  const n = bozza.esercizi.length;
  const prossimo = Array.from({ length: n - 1 }, (_, k) => (i + 1 + k) % n).find((k) => !completo(bozza.esercizi[k]));
  return prossimo === undefined
    ? `<button type="button" class="btn btn--primario btn--grande btn--blocco" data-azione="salva">${ICONE.fatto}${bozza.modificaId ? 'Salva modifiche' : 'Termina e salva'}</button>`
    : `<button type="button" class="btn btn--primario btn--grande btn--blocco" data-vai="${prossimo}"><span class="taglia">${esc(esercizio(bozza.esercizi[prossimo].id)?.nome ?? 'Prossimo')}</span>${ICONE.freccia}</button>`;
}

function htmlEsercizioAttivo(bozza, i, dati) {
  const x = bozza.esercizi[i];
  const e = esercizio(x.id);
  const diario = diarioPrimaDi(bozza);
  const s = suggerimento(diario, { ...x, serie: x.serie.length }, { scarico: bozza.scarico });
  const ultima = storicoEsercizio(diario, x.id)[0];
  const secondi = x.unita === 'secondi';
  const attrezzo = e ? attrezzoDiCarico(e) : null;
  const barra = dati.impostazioni?.barraKg ?? REGOLE.allenamento.bilanciere.pesiBarraKg[0];
  const nota = dati.impostazioni?.noteEsercizi?.[x.id] ?? '';
  const zone = (e?.articolazioni ?? []).filter((z) => (dati.profilo?.dolori ?? []).includes(z));
  return `
    <section class="card esercizio-diario">
      <div class="esercizio-diario__testa">
        <span class="esercizio__numero esercizio__numero--principale">${i + 1}</span>
        <h3>${esc(e?.nome ?? x.id)}</h3>
      </div>
      <div class="chips">
        <span class="chip chip--primario">${x.serie.length} × ${x.ripMin}–${x.ripMax} ${secondi ? 's' : 'rip.'}</span>
        ${secondi ? '' : `<span class="chip">RIR ${x.rir}</span>`}
        <span class="chip">${ICONE.orologio}${x.recupero} s</span>
      </div>
      ${zone.length ? `<p class="msg msg--errore">Questo esercizio carica una zona che hai segnalato come dolorante (${esc(zone.join(', '))}). Cambialo, qui sotto in "Altro".</p>` : ''}
      <p class="msg ${s.tipo === 'aumenta' ? 'msg--ok' : 'msg--neutro'} suggerimento">${s.tipo === 'aumenta' ? ICONE.su : s.tipo === 'ripetizioni' ? ICONE.piu : ICONE.info}<span>${esc(s.testo)}</span></p>
      ${ultima ? `<p class="campo__aiuto"><strong>L'ultima volta</strong> (${dataIT(ultima.data).slice(0, 5)}): ${esc(testoSerie(ultima))}</p>` : ''}
      ${nota ? `<p class="campo__aiuto"><strong>La tua nota:</strong> ${esc(nota)}</p>` : ''}

      ${htmlRiscaldamento(bozza, i, barra)}
      <div class="serie ${secondi ? 'serie--secondi' : ''}">
        <div class="serie-intestazione"><span>Serie</span>${secondi ? '' : '<span>kg</span>'}<span>${secondi ? 'Secondi' : 'Ripet.'}</span><span>Fatta</span></div>
        ${x.serie.map((r, is) => htmlSerie(x, r, is, diario, bozza.scarico)).join('')}
      </div>
      ${htmlDopoSerie(bozza, i, diario)}
      ${attrezzo === 'bilanciere' ? `
        <div class="dischi">
          <span data-dischi>${htmlDischi(x, e, barra)}</span>
          <select data-barra aria-label="Peso del bilanciere">${REGOLE.allenamento.bilanciere.pesiBarraKg.map((b) => `<option value="${b}" ${b === barra ? 'selected' : ''}>barra ${kg(b)} kg</option>`).join('')}</select>
        </div>` : ''}

      <details class="perche perche--libro"><summary>${ICONE.libro}Come si esegue</summary>${htmlEsecuzione(x.id)}</details>
      <details class="perche perche--libro" data-altro ${bozza.altroAperto ? 'open' : ''}><summary>${ICONE.piu}Altro: cambia esercizio, serie, note</summary>
        <div class="riga-pulsanti riga-pulsanti--piccoli">
          <button type="button" class="btn" data-azione="cambia">${ICONE.scambia}Cambia esercizio</button>
          <button type="button" class="btn" data-timer="${x.recupero}">${ICONE.orologio}Recupero ${x.recupero} s</button>
          <button type="button" class="btn" data-azione="togli-serie" ${x.serie.length <= 1 ? 'disabled' : ''}>− serie</button>
          <button type="button" class="btn" data-azione="aggiungi-serie">+ serie</button>
        </div>
        <div class="campo">
          <label for="nota">Nota per la prossima volta</label>
          <input id="nota" type="text" maxlength="200" data-campo="nota" placeholder="es. sedile al 4, presa larga" value="${esc(nota)}">
        </div>
        <p class="campo__aiuto">Il recupero suona solo se l'app è aperta sullo schermo: con il telefono bloccato il browser la mette in pausa.</p>
      </details>
    </section>`;
}

/** Disegna la schermata. "alTermine" viene chiamata quando l'allenamento è salvato o annullato. */
export function disegnaAllenamento(contenitore, bozza, alTermine) {
  const dati = leggi();
  completaSpunte(bozza);
  bozzaViva = bozza;
  const i = Math.min(bozza.attuale ?? 0, bozza.esercizi.length - 1);
  const totale = bozza.esercizi.reduce((t, x) => t + x.serie.length, 0);
  const fatte = bozza.esercizi.reduce((t, x) => t + x.serie.filter(finita).length, 0);
  const ultimo = i === bozza.esercizi.length - 1;
  const giaPronto = completo(bozza.esercizi[i]); // il pulsante per proseguire è già sotto le serie

  contenitore.innerHTML = `
    <div class="allenamento-testa">
      <div class="allenamento-testa__riga">
        <strong>${bozza.modificaId ? 'Modifica: ' : ''}${esc(nomeGiorno(bozza.nomeGiorno))}${bozza.scarico ? ' <span class="chip chip--avviso">scarico</span>' : ''}</strong>
        <span class="campo__aiuto"><span data-orologio></span> · ${fatte}/${totale} serie</span>
      </div>
      <div class="passi__barra" role="progressbar" aria-label="Serie completate" aria-valuemin="0" aria-valuemax="${totale}" aria-valuenow="${fatte}"><span style="width:${totale ? (100 * fatte) / totale : 0}%"></span></div>
      <div class="tappe" role="group" aria-label="Esercizi dell'allenamento">
        ${bozza.esercizi.map((x, k) => `<button type="button" class="tappa ${completo(x) ? 'tappa--fatta' : ''}" data-vai="${k}" ${k === i ? 'aria-current="step"' : ''}
          aria-label="${esc(esercizio(x.id)?.nome ?? x.id)}${completo(x) ? ', completato' : ''}">${completo(x) ? ICONE.fatto : k + 1}</button>`).join('')}
      </div>
    </div>
    ${bozza.modificaId ? `<div class="campo"><label for="b-data">Data dell'allenamento</label><input id="b-data" type="date" data-campo="data" value="${bozza.data}" max="${oggiISO()}"></div>` : ''}
    ${htmlEsercizioAttivo(bozza, i, dati)}
    <div class="riga-pulsanti">
      ${i > 0 ? `<button type="button" class="btn btn--grande" data-vai="${i - 1}" aria-label="Esercizio precedente">${ICONE.indietro}</button>` : ''}
      ${ultimo || giaPronto ? '' : `<button type="button" class="btn btn--grande btn--largo" data-vai="${i + 1}"><span class="taglia">${esc(esercizio(bozza.esercizi[i + 1].id)?.nome ?? 'Prossimo')}</span>${ICONE.freccia}</button>`}
    </div>
    <div class="riga-pulsanti riga-pulsanti--piccoli">
      <button type="button" class="btn btn--pericolo" data-azione="annulla">${bozza.modificaId ? 'Annulla modifiche' : 'Annulla allenamento'}</button>
      ${giaPronto && bozza.esercizi.every(completo) ? '' : `<button type="button" class="btn" data-azione="salva">${bozza.modificaId ? 'Salva modifiche' : 'Termina adesso'}</button>`}
    </div>`;

  collega(contenitore, bozza, i, alTermine);
  avviaOrologio(contenitore, bozza);
  contenitore.querySelector('.tappa[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---------- Comportamento ----------

function collega(contenitore, bozza, i, alTermine) {
  const x = bozza.esercizi[i];
  const ridisegna = (fuoco) => {
    salvaBozza(bozza);
    disegnaAllenamento(contenitore, bozza, alTermine);
    if (fuoco) contenitore.querySelector(fuoco)?.focus({ preventScroll: true });
  };
  const suClic = (selettore, azione) => {
    for (const b of contenitore.querySelectorAll(selettore)) b.addEventListener('click', () => azione(b));
  };
  const aggiornaDischi = () => {
    const el = contenitore.querySelector('[data-dischi]');
    const barra = Number(contenitore.querySelector('[data-barra]')?.value ?? 0);
    if (el) el.innerHTML = htmlDischi(x, esercizio(x.id), barra);
    const leggere = contenitore.querySelector('[data-riscaldamento]');
    if (leggere) leggere.innerHTML = htmlSerieLeggere(x, barra);
  };

  // Durante la scrittura si salva senza ridisegnare (altrimenti la tastiera del telefono si chiuderebbe).
  // oninput/onchange sostituiscono il gestore precedente: niente doppioni a ogni ridisegno.
  contenitore.oninput = (ev) => {
    const { campo, serie } = ev.target.dataset;
    if (campo === 'kg') {
      const is = Number(serie);
      const prima = x.serie[is].kg;
      const nuovo = numeroDaTesto(ev.target.value);
      x.serie[is].kg = nuovo;
      // le serie successive non ancora fatte, che avevano lo stesso carico, seguono il nuovo
      x.serie.forEach((r, k) => {
        if (k <= is || finita(r) || r.kg !== prima) return;
        r.kg = nuovo;
        contenitore.querySelector(`[data-campo="kg"][data-serie="${k}"]`).value = nuovo === null ? '' : String(nuovo).replace('.', ',');
      });
      aggiornaDischi();
    } else if (campo === 'rip') {
      const r = x.serie[Number(serie)];
      const n = numeroDaTesto(ev.target.value);
      r.rip = n === null ? null : Math.round(n);
      r.auto = false;
      // cancellare le ripetizioni di una serie fatta le toglie la spunta (senza ridisegnare: la tastiera resta aperta)
      if (!(r.rip > 0) && r.fatta) {
        r.fatta = false;
        const riga = ev.target.closest('.serie-riga');
        riga.classList.remove('serie-riga--fatta');
        riga.querySelector('.spunta').setAttribute('aria-pressed', 'false');
      }
    } else if (campo === 'data') {
      if (ev.target.value) bozza.data = ev.target.value;
    } else if (campo === 'nota') {
      const testo = ev.target.value.trim();
      aggiorna((d) => {
        const note = { ...d.impostazioni?.noteEsercizi };
        if (testo) note[x.id] = testo; else delete note[x.id];
        d.impostazioni = { ...d.impostazioni, noteEsercizi: note };
      });
      return;
    } else return;
    salvaBozza(bozza);
  };
  contenitore.onchange = (ev) => {
    if (!ev.target.matches('[data-barra]')) return;
    aggiorna((d) => { d.impostazioni = { ...d.impostazioni, barraKg: Number(ev.target.value) }; });
    aggiornaDischi();
  };

  /** Segna una serie come fatta e fa partire il recupero (solo se l'allenamento è di adesso). */
  const segnaFatta = (is) => {
    x.serie[is].fatta = true;
    if (!bozza.iniziataIl || bozza.esercizi.every(completo)) fermaTimer();
    else avviaTimer(x.recupero);
    ridisegna(`[data-spunta="${is}"]`);
    if (completo(x)) contenitore.querySelector('[data-fatto]')?.scrollIntoView({ block: 'nearest' });
  };

  suClic('[data-spunta]', async (b) => {
    const is = Number(b.dataset.spunta);
    const r = x.serie[is];
    if (finita(r)) {
      r.fatta = false;
      if (r.auto) r.rip = null; // il numero l'aveva messo l'app: si toglie
      fermaTimer();
      ridisegna(`[data-spunta="${is}"]`);
      return;
    }
    const e = esercizio(x.id);
    if (r.kg === null && e && attrezzoDiCarico(e)) {
      const campo = contenitore.querySelector(`[data-campo="kg"][data-serie="${is}"]`);
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
      avviso('Con quanti chili? Scrivi 0 se non usi pesi');
      return;
    }
    const diario = diarioPrimaDi(bozza);
    const rip = r.rip > 0 ? r.rip : obiettivoSerie(diario, x, is, r.kg, bozza.scarico);
    // un peso già confermato oggi non si richiede a ogni serie
    const giaDetto = x.serie.some((s) => finita(s) && s.kg === r.kg && s.rip >= rip);
    const dubbio = !giaDetto && serieSospetta(diario, x, { kg: r.kg, rip });
    if (dubbio && !await conferma('Controlla i numeri', dubbio, { ok: 'Sì, è giusto' })) return;
    if (!(r.rip > 0)) { r.rip = rip; r.auto = true; }
    segnaFatta(is);
  });

  suClic('[data-tieni]', (b) => {
    const is = x.serie.findIndex((r) => !finita(r));
    const secondi = Number(b.dataset.tieni);
    avviaTimer(secondi, () => {
      // nel frattempo si può aver cambiato esercizio o sezione: si scrive nella bozza attuale, non in quella di prima
      const viva = bozzaViva;
      const y = viva.esercizi[i];
      if (y?.id !== x.id || !y.serie[is]) return;
      Object.assign(y.serie[is], { rip: secondi, fatta: true, auto: true });
      salvaBozza(viva);
      disegnaAllenamento(contenitore, viva, alTermine);
      if (viva.iniziataIl && !viva.esercizi.every(completo)) avviaTimer(y.recupero);
    });
  });
  suClic('[data-rir]', (b) => {
    const n = Number(b.dataset.rir);
    x.rirFatto = x.rirFatto === n ? null : n;
    ridisegna(`[data-rir="${n}"]`);
  });
  contenitore.querySelector('[data-altro]').addEventListener('toggle', (ev) => { bozza.altroAperto = ev.target.open; });

  suClic('[data-vai]', (b) => {
    bozza.attuale = Number(b.dataset.vai);
    bozza.altroAperto = false;
    ridisegna();
    window.scrollTo(0, 0);
  });
  suClic('[data-timer]', (b) => avviaTimer(Number(b.dataset.timer)));
  suClic('[data-kg]', (b) => {
    const passo = Number(b.dataset.kg);
    for (const r of x.serie) if (!finita(r)) r.kg = Math.max(0, (r.kg ?? 0) + passo) || null;
    ridisegna(`[data-kg="${b.dataset.kg}"]`);
  });
  suClic('[data-azione="aggiungi-serie"]', () => {
    x.serie.push({ kg: x.serie[x.serie.length - 1]?.kg ?? null, rip: null, fatta: false });
    ridisegna('[data-azione="aggiungi-serie"]');
  });
  suClic('[data-azione="togli-serie"]', async () => {
    if (x.serie[x.serie.length - 1].rip > 0
      && !await conferma('Togliere la serie?', 'L\'ultima serie ha già dei dati: andranno persi.', { ok: 'Togli', pericolo: true })) return;
    x.serie.pop();
    ridisegna('[data-azione="togli-serie"]');
  });
  suClic('[data-azione="cambia"]', () => cambiaEsercizio(bozza, i, ridisegna));

  suClic('[data-azione="annulla"]', async () => {
    const domanda = bozza.modificaId
      ? ['Annullare le modifiche?', 'L\'allenamento resta com\'era prima.', 'Annulla modifiche']
      : ['Annullare l\'allenamento?', 'I dati inseriti in questo allenamento andranno persi.', 'Annulla allenamento'];
    if (!await conferma(domanda[0], domanda[1], { ok: domanda[2], pericolo: true })) return;
    eliminaBozza();
    chiudi(contenitore, alTermine);
  });

  suClic('[data-azione="salva"]', () => concludi(bozza, () => chiudi(contenitore, alTermine)));
}

export function eliminaBozza() {
  aggiorna((d) => { d.impostazioni = { ...d.impostazioni }; delete d.impostazioni.bozzaDiario; });
}

async function cambiaEsercizio(bozza, i, ridisegna) {
  const profilo = leggi().profilo;
  const x = bozza.esercizi[i];
  if (x.serie.some(finita)) {
    avviso('Hai già fatto delle serie di questo esercizio');
    return;
  }
  const alternative = profilo ? sostituti(x.id, profilo, bozza.esercizi.map((y) => y.id)) : [];
  if (!alternative.length) {
    avviso('Nessuna alternativa adatta ai tuoi attrezzi e dolori');
    return;
  }
  const scelto = await finestra(`
    <h3>Cambia esercizio</h3>
    <p class="campo__aiuto">Solo per oggi: la scheda non cambia. Alternative per lo stesso muscolo, le più simili per prime.</p>
    <div class="scelte">${alternative.map((e) => `<button class="btn btn--elenco" value="${e.id}">${esc(e.nome)}</button>`).join('')}</div>
    <div class="riga-pulsanti"><button class="btn" value="">Indietro</button></div>`, 'Cambia esercizio');
  const nuovo = esercizio(scelto);
  if (!nuovo) return;
  // i parametri cambiano con l'esercizio (es. il plank si conta in secondi); resta il margine extra dello scarico
  const { regole, rir, ...p } = parametri(x.ruolo ?? 'complementare', profilo, nuovo);
  const voce = { ...x, ...p, id: nuovo.id, rir: rir + (bozza.scarico ? REGOLE.allenamento.scarico.rirExtra : 0), rirFatto: null };
  const s = suggerimento(diarioPrimaDi(bozza), { ...voce, serie: x.serie.length }, { scarico: bozza.scarico });
  voce.serie = x.serie.map(() => ({ kg: s.kg ?? null, rip: null, fatta: false }));
  bozza.altroAperto = false;
  bozza.esercizi[i] = voce;
  ridisegna();
}

function chiudi(contenitore, alTermine) {
  clearInterval(orologio);
  bloccoSchermo?.release?.().catch(() => {});
  bloccoSchermo = null;
  contenitore.oninput = null;
  contenitore.onchange = null;
  fermaTimer();
  alTermine();
  window.scrollTo(0, 0);
}

/**
 * Controlla cosa manca, salva l'allenamento nel diario e mostra il riepilogo.
 * "dopo" viene chiamata appena salvato, prima del riepilogo.
 */
export async function concludi(bozza, dopo) {
  completaSpunte(bozza);
  const serie = bozza.esercizi.flatMap((x) => x.serie);
  const scritte = serie.filter((r) => !finita(r) && r.rip > 0);
  let conta = false;
  if (scritte.length) {
    const risposta = await finestra(`
      <h3>${scritte.length === 1 ? 'Una serie scritta ma non spuntata' : `${scritte.length} serie scritte ma non spuntate`}</h3>
      <p>Hai scritto le ripetizioni senza toccare ✓. ${scritte.length === 1 ? 'La conto' : 'Le conto'} come ${scritte.length === 1 ? 'fatta' : 'fatte'}?</p>
      <div class="riga-pulsanti">
        <button class="btn btn--primario" value="si">Sì, ${scritte.length === 1 ? 'contala' : 'contale'}</button>
        <button class="btn" value="no">No, ${scritte.length === 1 ? 'lasciala' : 'lasciale'} fuori</button>
        <button class="btn" value="">Torna indietro</button>
      </div>`, 'Serie non spuntate');
    if (!risposta) return;
    conta = risposta === 'si';
  }
  const vale = (r) => finita(r) || (conta && r.rip > 0);
  if (!serie.some(vale)) {
    avviso('Segna almeno una serie prima di salvare');
    return;
  }
  const mancano = serie.filter((r) => !vale(r)).length;
  if (mancano && !scritte.length && !bozza.modificaId && !rimastoAperto(bozza)
    && !await conferma('Terminare l\'allenamento?', `${mancano === 1 ? 'Manca ancora 1 serie' : `Mancano ancora ${mancano} serie`}: puoi salvare lo stesso quello che hai fatto.`, { ok: 'Termina e salva' })) return;

  const adesso = Date.now();
  // questi campi servono solo durante l'allenamento: nel diario non vanno
  const { attuale, iniziataIl, modificaId, altroAperto, ...resto } = bozza;
  const seduta = {
    ...resto,
    id: modificaId ?? `s${adesso}`,
    creataIl: modificaId ? resto.creataIl : adesso,
    esercizi: bozza.esercizi.map((x) => ({ ...x, serie: x.serie.map((r) => ({ kg: r.kg, rip: vale(r) ? r.rip : null })) })),
  };
  const minuti = iniziataIl ? Math.round((adesso - iniziataIl) / 60000) : 0;
  if (minuti >= 1 && minuti <= DURATA_MASSIMA_MIN) seduta.durataMin = minuti;
  const prima = diarioPrimaDi(bozza); // i record si confrontano solo con le sedute precedenti
  let salvato = true;
  const suErrore = () => { salvato = false; };
  window.addEventListener('palestra-errore-salvataggio', suErrore, { once: true });
  aggiorna((d) => {
    d.diario = [...(d.diario ?? []).filter((s) => s.id !== seduta.id), seduta];
    d.impostazioni = { ...d.impostazioni };
    delete d.impostazioni.bozzaDiario;
  });
  window.removeEventListener('palestra-errore-salvataggio', suErrore);
  if (!salvato) return; // la bozza è ancora lì: app.js ha già avvisato

  dopo();
  if (modificaId) {
    avviso('Allenamento corretto');
    return;
  }
  const t = riassuntoSeduta(seduta);
  const record = recordBattuti(seduta, prima);
  const testoRecord = {
    carico: (r) => `${kg(r.kg)} kg × ${r.rip} (prima ${kg(r.prima)} kg)`,
    ripetizioni: (r) => `${r.rip} ripetizioni con ${kg(r.kg)} kg (prima ${r.prima})`,
    massimale: (r) => `massimale stimato ${kg(r.kg)} kg (prima ${kg(r.prima)})`,
  };
  await finestra(`
    <div class="festa" aria-hidden="true">${record.length ? ICONE.coppa : ICONE.fatto}</div>
    <h3 class="centrato">Allenamento salvato</h3>
    <div class="stat-griglia">
      <div class="stat"><span class="stat__etichetta">Durata</span><span class="stat__valore">${seduta.durataMin ?? '—'}<small>${seduta.durataMin ? 'min' : ''}</small></span></div>
      <div class="stat"><span class="stat__etichetta">Serie</span><span class="stat__valore">${t.serie}</span></div>
      <div class="stat"><span class="stat__etichetta">Sollevati</span><span class="stat__valore">${num(t.chili)}<small>kg</small></span></div>
    </div>
    ${record.length ? `<p><strong>${record.length === 1 ? 'Nuovo record!' : `${record.length} nuovi record!`}</strong></p>
      <ul class="lista-record">${record.map((r) => `<li><strong>${esc(esercizio(r.id)?.nome ?? r.id)}</strong><span class="campo__aiuto">${testoRecord[r.tipo](r)}</span></li>`).join('')}</ul>`
      : '<p class="campo__aiuto centrato">Un altro allenamento nel diario: la costanza è quello che conta.</p>'}
    <div class="riga-pulsanti"><button class="btn btn--primario btn--grande" value="ok">Chiudi</button></div>`, 'Allenamento salvato');
}
