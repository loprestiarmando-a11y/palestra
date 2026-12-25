// allenamento.js — la schermata dell'allenamento in corso (dentro la sezione Diario).
// Un esercizio alla volta: si scrivono chili e ripetizioni, si spunta la serie e parte il recupero.
// Ogni modifica finisce subito nella "bozza" salvata, così non si perde nulla cambiando sezione o chiudendo l'app.

import { leggi, aggiorna } from './storage.js';
import { esc, kg, dataIT, oggiISO, avviso, conferma, finestra, nomeGiorno, numeroDaTesto, num } from './util.js';
import { REGOLE } from './regole.js';
import { esercizio, attrezzoDiCarico } from './data/esercizi.js';
import { suggerimento, storicoEsercizio, obiettivoSerie, nuovaSeduta } from './progressione.js';
import { sostituti, parametri } from './motore-scheda.js';
import { serieFatte, riassuntoSeduta, recordBattuti, dischiPerLato } from './statistiche.js';
import { avviaTimer, fermaTimer } from './timer.js';
import { htmlEsecuzione } from './catalogo.js';
import { ICONE } from './icone.js';

// Oltre questo tempo la seduta è stata quasi certamente dimenticata aperta: la durata non si registra.
const DURATA_MASSIMA_MIN = 240;

let orologio = null;
let bloccoSchermo = null;

function salvaBozza(bozza) {
  aggiorna((d) => { d.impostazioni = { ...d.impostazioni, bozzaDiario: bozza }; });
}

/** Prepara l'allenamento per il giorno di scheda indicato (se non ce n'è già uno in corso). */
export function iniziaAllenamento(indiceGiorno, data = oggiISO()) {
  const d = leggi();
  if (!d.scheda || d.impostazioni?.bozzaDiario) return;
  const bozza = nuovaSeduta(d.scheda, indiceGiorno, data, d.diario ?? []);
  // l'orologio ha senso solo se l'allenamento è di oggi (non se se ne registra uno passato)
  if (data === oggiISO()) bozza.iniziataIl = Date.now();
  salvaBozza(bozza);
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

const finita = (r) => r.fatta || (r.fatta === undefined && r.rip > 0);
const completo = (x) => x.serie.length > 0 && x.serie.every(finita);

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

function htmlEsercizioAttivo(bozza, i, dati) {
  const x = bozza.esercizi[i];
  const e = esercizio(x.id);
  const diario = dati.diario ?? [];
  const voce = { ...x, serie: x.serie.length };
  const s = suggerimento(diario, voce);
  const ultima = storicoEsercizio(diario, x.id)[0];
  const secondi = x.unita === 'secondi';
  const attrezzo = e ? attrezzoDiCarico(e) : null;
  const passo = REGOLE.allenamento.progressione.passoMinimoKg[attrezzo];
  const barra = dati.impostazioni?.barraKg ?? REGOLE.allenamento.bilanciere.pesiBarraKg[0];
  return `
    <section class="card esercizio-diario">
      <div class="esercizio-diario__testa">
        <span class="esercizio__numero esercizio__numero--principale">${i + 1}</span>
        <h3>${esc(e?.nome ?? x.id)}</h3>
      </div>
      <div class="chips">
        <span class="chip chip--primario">${x.serie.length} × ${x.ripMin}–${x.ripMax} ${secondi ? 's' : 'rip.'}</span>
        <span class="chip">RIR ${x.rir}</span>
        <span class="chip">${ICONE.orologio}${x.recupero} s</span>
      </div>
      <p class="msg ${s.tipo === 'aumenta' ? 'msg--ok' : 'msg--neutro'} suggerimento">${s.tipo === 'aumenta' ? ICONE.su : s.tipo === 'ripetizioni' ? ICONE.piu : ICONE.info}<span>${esc(s.testo)}</span></p>
      ${ultima ? `<p class="campo__aiuto"><strong>L'ultima volta</strong> (${dataIT(ultima.data).slice(0, 5)}): ${esc(testoSerie(ultima))}</p>` : ''}

      <div class="serie-intestazione"><span>Serie</span><span>kg</span><span>${secondi ? 'Secondi' : 'Ripet.'}</span><span>Fatta</span></div>
      ${x.serie.map((r, is) => `
        <div class="serie-riga ${finita(r) ? 'serie-riga--fatta' : ''}">
          <span class="serie-numero">${is + 1}</span>
          <input type="text" inputmode="decimal" autocomplete="off" aria-label="Serie ${is + 1}: chili" data-campo="kg" data-serie="${is}" value="${r.kg === null ? '' : String(r.kg).replace('.', ',')}" placeholder="kg">
          <input type="text" inputmode="numeric" autocomplete="off" aria-label="Serie ${is + 1}: ${secondi ? 'secondi' : 'ripetizioni'}" data-campo="rip" data-serie="${is}" value="${r.rip ?? ''}" placeholder="${obiettivoSerie(diario, x, is, r.kg)}">
          <button type="button" class="spunta" data-spunta="${is}" aria-pressed="${finita(r)}" aria-label="Serie ${is + 1} fatta">${ICONE.fatto}</button>
        </div>`).join('')}
      <p class="campo__aiuto">Il numero in grigio è l'obiettivo: se l'hai fatto, tocca solo ✓. Parte anche il recupero.</p>

      <div class="riga-pulsanti riga-pulsanti--piccoli">
        ${passo ? `<button type="button" class="btn" data-kg="${-passo}" aria-label="Togli ${kg(passo)} chili alle serie che restano">−${kg(passo)} kg</button>
        <button type="button" class="btn" data-kg="${passo}" aria-label="Aggiungi ${kg(passo)} chili alle serie che restano">+${kg(passo)} kg</button>` : ''}
        <button type="button" class="btn" data-azione="togli-serie" ${x.serie.length <= 1 ? 'disabled' : ''}>− serie</button>
        <button type="button" class="btn" data-azione="aggiungi-serie">+ serie</button>
      </div>
      ${attrezzo === 'bilanciere' ? `
        <div class="dischi">
          <span data-dischi>${htmlDischi(x, e, barra)}</span>
          <select data-barra aria-label="Peso del bilanciere">${REGOLE.allenamento.bilanciere.pesiBarraKg.map((b) => `<option value="${b}" ${b === barra ? 'selected' : ''}>barra ${kg(b)} kg</option>`).join('')}</select>
        </div>` : ''}

      <div class="campo">
        <label for="rir">Ultima serie: quante ripetizioni avevi ancora "in riserva"?</label>
        <select id="rir" data-campo="rirFatto">
          <option value="">Non indicato</option>
          ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${x.rirFatto === n ? 'selected' : ''}>${n === 4 ? '4 o più' : n}${n === 0 ? ' (cedimento)' : ''}</option>`).join('')}
        </select>
      </div>
      <div class="campo">
        <label for="nota">Nota per la prossima volta</label>
        <input id="nota" type="text" maxlength="200" data-campo="nota" placeholder="es. sedile al 4, presa larga" value="${esc(dati.impostazioni?.noteEsercizi?.[x.id] ?? '')}">
      </div>
      <details class="perche perche--libro"><summary>${ICONE.libro}Come si esegue</summary>${htmlEsecuzione(x.id)}</details>
      <div class="riga-pulsanti riga-pulsanti--piccoli">
        <button type="button" class="btn" data-timer="${x.recupero}">${ICONE.orologio}Recupero ${x.recupero} s</button>
        <button type="button" class="btn" data-azione="cambia">${ICONE.scambia}Cambia esercizio</button>
      </div>
    </section>`;
}

/** Disegna la schermata. "alTermine" viene chiamata quando l'allenamento è salvato o annullato. */
export function disegnaAllenamento(contenitore, bozza, alTermine) {
  const dati = leggi();
  const i = Math.min(bozza.attuale ?? 0, bozza.esercizi.length - 1);
  const totale = bozza.esercizi.reduce((t, x) => t + x.serie.length, 0);
  const fatte = bozza.esercizi.reduce((t, x) => t + x.serie.filter(finita).length, 0);
  const ultimo = i === bozza.esercizi.length - 1;

  contenitore.innerHTML = `
    <div class="allenamento-testa">
      <div class="allenamento-testa__riga">
        <strong>${esc(nomeGiorno(bozza.nomeGiorno))}${bozza.scarico ? ' <span class="chip chip--avviso">scarico</span>' : ''}</strong>
        <span class="campo__aiuto"><span data-orologio></span> · ${fatte}/${totale} serie</span>
      </div>
      <div class="passi__barra" role="progressbar" aria-label="Serie completate" aria-valuemin="0" aria-valuemax="${totale}" aria-valuenow="${fatte}"><span style="width:${totale ? (100 * fatte) / totale : 0}%"></span></div>
      <div class="tappe" role="group" aria-label="Esercizi dell'allenamento">
        ${bozza.esercizi.map((x, k) => `<button type="button" class="tappa ${completo(x) ? 'tappa--fatta' : ''}" data-vai="${k}" ${k === i ? 'aria-current="step"' : ''}
          aria-label="${esc(esercizio(x.id)?.nome ?? x.id)}${completo(x) ? ', completato' : ''}">${completo(x) ? ICONE.fatto : k + 1}</button>`).join('')}
      </div>
    </div>
    ${htmlEsercizioAttivo(bozza, i, dati)}
    <div class="riga-pulsanti">
      ${i > 0 ? `<button type="button" class="btn btn--grande" data-vai="${i - 1}" aria-label="Esercizio precedente">${ICONE.indietro}</button>` : ''}
      ${ultimo
        ? `<button type="button" class="btn btn--primario btn--grande btn--largo" data-azione="salva">${ICONE.fatto}Termina e salva</button>`
        : `<button type="button" class="btn ${completo(bozza.esercizi[i]) ? 'btn--primario' : ''} btn--grande btn--largo" data-vai="${i + 1}"><span class="taglia">${esc(esercizio(bozza.esercizi[i + 1].id)?.nome ?? 'Prossimo')}</span>${ICONE.freccia}</button>`}
    </div>
    <div class="riga-pulsanti riga-pulsanti--piccoli">
      <button type="button" class="btn btn--pericolo" data-azione="annulla">Annulla allenamento</button>
      ${ultimo ? '' : '<button type="button" class="btn" data-azione="salva">Termina adesso</button>'}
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
    if (el) el.innerHTML = htmlDischi(x, esercizio(x.id), Number(contenitore.querySelector('[data-barra]').value));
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
      if (r.fatta === undefined) r.fatta = false; // scritta a mano ma non ancora spuntata
    } else if (campo === 'rirFatto') {
      x.rirFatto = ev.target.value === '' ? null : Number(ev.target.value);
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

  suClic('[data-spunta]', (b) => {
    const is = Number(b.dataset.spunta);
    const r = x.serie[is];
    if (finita(r)) {
      r.fatta = false;
      if (r.auto) r.rip = null; // il numero l'aveva messo l'app: si toglie
      fermaTimer();
    } else {
      if (!(r.rip > 0)) { r.rip = obiettivoSerie(leggi().diario ?? [], x, is, r.kg); r.auto = true; }
      r.fatta = true;
      if (bozza.esercizi.every(completo)) fermaTimer();
      else avviaTimer(x.recupero);
    }
    ridisegna(`[data-spunta="${is}"]`);
  });

  suClic('[data-vai]', (b) => {
    bozza.attuale = Number(b.dataset.vai);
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
    x.serie.push({ kg: x.serie[x.serie.length - 1]?.kg ?? null, rip: null });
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
    if (!await conferma('Annullare l\'allenamento?', 'I dati inseriti in questo allenamento andranno persi.', { ok: 'Annulla allenamento', pericolo: true })) return;
    aggiorna((d) => { delete d.impostazioni.bozzaDiario; });
    chiudi(contenitore, alTermine);
  });

  suClic('[data-azione="salva"]', async () => {
    if (!bozza.esercizi.some((y) => serieFatte(y).length)) {
      avviso('Segna almeno una serie prima di salvare');
      return;
    }
    const mancano = bozza.esercizi.reduce((t, y) => t + y.serie.filter((r) => !(r.rip > 0)).length, 0);
    if (mancano && !await conferma('Terminare l\'allenamento?', `${mancano === 1 ? 'Manca ancora 1 serie' : `Mancano ancora ${mancano} serie`}: puoi salvare lo stesso quello che hai fatto.`, { ok: 'Termina e salva' })) return;
    termina(contenitore, bozza, alTermine);
  });
}

async function cambiaEsercizio(bozza, i, ridisegna) {
  const profilo = leggi().profilo;
  const x = bozza.esercizi[i];
  if (serieFatte(x).length) {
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
  const s = suggerimento(leggi().diario ?? [], { ...voce, serie: x.serie.length });
  voce.serie = x.serie.map(() => ({ kg: s.kg ?? null, rip: null }));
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

async function termina(contenitore, bozza, alTermine) {
  const adesso = Date.now();
  const { attuale, iniziataIl, ...resto } = bozza;
  const seduta = {
    ...resto,
    id: `s${adesso}`,
    creataIl: adesso,
    // "fatta" e "auto" servono solo durante l'allenamento
    esercizi: bozza.esercizi.map((x) => ({ ...x, serie: x.serie.map((r) => ({ kg: r.kg, rip: r.rip })) })),
  };
  const minuti = iniziataIl ? Math.round((adesso - iniziataIl) / 60000) : 0;
  if (minuti >= 1 && minuti <= DURATA_MASSIMA_MIN) seduta.durataMin = minuti;
  // i record si confrontano solo con le sedute precedenti (si può registrare anche un allenamento passato)
  const prima = (leggi().diario ?? []).filter((s) => s.data <= seduta.data);
  let salvato = true;
  const suErrore = () => { salvato = false; };
  window.addEventListener('palestra-errore-salvataggio', suErrore, { once: true });
  aggiorna((d) => {
    d.diario = [...(d.diario ?? []), seduta];
    delete d.impostazioni.bozzaDiario;
  });
  window.removeEventListener('palestra-errore-salvataggio', suErrore);
  if (!salvato) return; // la bozza è ancora lì: app.js ha già avvisato

  chiudi(contenitore, alTermine);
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
