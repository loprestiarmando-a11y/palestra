// questionario.js — form del profilo, un argomento per schermata.
// In alto: funzioni "pure" di controllo (testabili). In basso: l'interfaccia.

import { leggi, aggiorna } from './storage.js';
import { esc, avviso } from './util.js';
import { riconosciEsclusi } from './nutrizione.js';
import { domandeSalutePer, bloccoSicurezza, eMinorenne, DOMANDE_BLOCCANTI } from './sicurezza.js';

export { domandeSalutePer, bloccoSicurezza, eMinorenne, DOMANDE_BLOCCANTI };
import {
  OBIETTIVI, ESPERIENZE, ATTIVITA, DURATE, GIORNI, PASTI, ATTREZZI, ZONE_DOLORE,
  DOMANDE_SALUTE, DIETE, INTOLLERANZE, ALLERGENI, nomeDi,
} from './data/opzioni.js';

// Limiti di plausibilità dei dati inseriti (controllo errori di battitura, non regole scientifiche)
export const LIMITI = {
  eta: { min: 16, max: 90, unita: 'anni' },
  peso: { min: 35, max: 250, unita: 'kg' },
  altezza: { min: 130, max: 220, unita: 'cm' },
};

export const PASSI = [
  { id: 'corpo', titolo: 'Dati fisici' },
  { id: 'obiettivo', titolo: 'Obiettivo' },
  { id: 'livello', titolo: 'Esperienza e attività' },
  { id: 'tempo', titolo: 'Giorni e durata' },
  { id: 'attrezzi', titolo: 'Attrezzi disponibili' },
  { id: 'salute', titolo: 'Salute e dolori' },
  { id: 'alimentazione', titolo: 'Alimentazione' },
  { id: 'riepilogo', titolo: 'Riepilogo' },
];


function controllaNumero(valore, nome, etichetta, errori) {
  const l = LIMITI[nome];
  if (valore === undefined || valore === null || Number.isNaN(valore)) {
    errori[nome] = `Inserisci ${etichetta}.`;
  } else if (valore < l.min || valore > l.max) {
    errori[nome] = `${etichetta[0].toUpperCase() + etichetta.slice(1)} deve essere tra ${l.min} e ${l.max} ${l.unita}.`;
  }
}

/** Controlla i campi di un passo. Restituisce { campo: 'messaggio' } (vuoto se tutto ok). */
export function validaPasso(idPasso, p) {
  const e = {};
  switch (idPasso) {
    case 'corpo':
      controllaNumero(p.eta, 'eta', "l'età", e);
      if (p.eta !== undefined && !Number.isInteger(p.eta) && !e.eta) e.eta = "L'età deve essere un numero intero.";
      if (!['M', 'F'].includes(p.sesso)) e.sesso = 'Scegli il sesso (serve per il calcolo delle calorie).';
      controllaNumero(p.peso, 'peso', 'il peso', e);
      controllaNumero(p.altezza, 'altezza', "l'altezza", e);
      break;
    case 'obiettivo':
      if (!OBIETTIVI.some((o) => o.id === p.obiettivo)) e.obiettivo = 'Scegli un obiettivo.';
      break;
    case 'livello':
      if (!ESPERIENZE.some((o) => o.id === p.esperienza)) e.esperienza = 'Scegli la tua esperienza.';
      if (!ATTIVITA.some((o) => o.id === p.attivita)) e.attivita = 'Scegli la tua attività quotidiana.';
      break;
    case 'tempo':
      if (!GIORNI.includes(p.giorni)) e.giorni = 'Scegli quanti giorni a settimana.';
      if (!DURATE.includes(p.durata)) e.durata = 'Scegli la durata di una seduta.';
      break;
    case 'attrezzi':
      if (!Array.isArray(p.attrezzi) || !p.attrezzi.includes('corpo_libero')) e.attrezzi = 'Il corpo libero è sempre incluso.';
      break;
    case 'salute':
      for (const d of domandeSalutePer(p)) {
        if (typeof p.salute?.[d.id] !== 'boolean') e[`salute_${d.id}`] = 'Rispondi sì o no.';
      }
      break;
    case 'alimentazione':
      if (!DIETE.some((o) => o.id === p.dieta)) e.dieta = 'Scegli il tipo di alimentazione.';
      if (!PASTI.includes(p.pasti)) e.pasti = 'Scegli quanti pasti al giorno.';
      break;
    default:
      break;
  }
  return e;
}

/** Controlla l'intero profilo. */
export function validaProfilo(p) {
  return PASSI.reduce((tutti, passo) => ({ ...tutti, ...validaPasso(passo.id, p) }), {});
}

/** Messaggi di salute da mostrare. "medico: true" significa: consulta un medico prima di iniziare. */
// Scelte rapide per gli attrezzi
export const PRESET_ATTREZZI = {
  palestra: 'tutti',
  casa: ['manubri', 'elastici'],
  elastici: ['elastici'],
};

export function avvisiSalute(p) {
  const s = p?.salute ?? {};
  const avvisi = [];
  if (bloccoSicurezza(p).bloccato) {
    avvisi.push({ medico: true, testo: 'Hai risposto "sì" ad almeno una domanda sulla salute: per sicurezza l\'app non prepara scheda né piano alimentare. Parlane prima con il tuo medico (o un medico dello sport); quando avrai il suo via libera potrai aggiornare le risposte.' });
  }
  if (s.petto === true) {
    avvisi.push({ medico: true, testo: 'Il dolore al petto va sempre valutato da un medico. Se compare durante lo sforzo, fermati subito.' });
  }
  if (s.gravidanza === true) {
    avvisi.push({ medico: true, testo: 'In gravidanza o nel post-parto l\'allenamento e l\'alimentazione vanno concordati con ginecologo/ostetrica. Il piano calorico dell\'app non è adatto a questa fase.' });
  }
  if (s.dca === true) {
    avvisi.push({ medico: true, testo: 'Con una storia di disturbi alimentari è importante farsi seguire da un professionista. L\'app non proporrà diete ipocaloriche.' });
  }
  if (s.ossa === true || (p?.dolori?.length ?? 0) > 0) {
    avvisi.push({ medico: s.ossa === true, testo: 'Gli esercizi che sollecitano le zone doloranti verranno esclusi o sostituiti. Se il dolore aumenta durante un esercizio, interrompilo e chiedi a un fisioterapista.' });
  }
  if (eMinorenne(p)) {
    avvisi.push({ medico: false, testo: 'Sotto i 18 anni è consigliabile allenarsi con la supervisione di un istruttore qualificato. L\'app non calcola calorie né propone integratori: per l\'alimentazione parlane con il medico o un nutrizionista.' });
  }
  return avvisi;
}

export function serveMedico(p) {
  return avvisiSalute(p).some((a) => a.medico);
}

/** Converte testo come "funghi, peperoni ,  " in ['funghi', 'peperoni'] */
export function elencoDaTesto(testo) {
  return String(testo ?? '')
    .split(/[,;\n]/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

/** Valori di partenza per un profilo nuovo. */
export function profiloIniziale() {
  return {
    attrezzi: ['corpo_libero'],
    dolori: [],
    salute: {},
    intolleranze: [],
    allergie: [],
    esclusi: [],
    completo: false,
  };
}

// =====================================================================
// Interfaccia
// =====================================================================

let passoAttuale = 0;
let inModifica = false;

function scelteRadio(nome, opzioni, valore) {
  return `<div class="scelte" role="radiogroup">${opzioni.map((o) => `
    <label class="scelta">
      <input type="radio" name="${nome}" value="${esc(o.id)}" ${String(valore) === String(o.id) ? 'checked' : ''}>
      <span>${esc(o.nome)}${o.descr ? `<small>${esc(o.descr)}</small>` : ''}</span>
    </label>`).join('')}</div>`;
}

function scelteCheck(nome, opzioni, valori = [], bloccati = []) {
  return `<div class="scelte">${opzioni.map((o) => `
    <label class="scelta">
      <input type="checkbox" name="${nome}" value="${esc(o.id)}" ${valori.includes(o.id) ? 'checked' : ''} ${bloccati.includes(o.id) ? 'disabled' : ''}>
      <span>${esc(o.nome)}${o.descr ? `<small>${esc(o.descr)}</small>` : ''}</span>
    </label>`).join('')}</div>`;
}

// Campo di testo con tastiera numerica: accetta sia "80,5" sia "80.5"
// (il campo type="number" del browser scarterebbe la virgola italiana).
function campoNumero(nome, etichetta, valore, unita, decimali = false) {
  const mostrato = valore === undefined || valore === null || Number.isNaN(valore) ? '' : String(valore).replace('.', ',');
  return `<div class="campo">
    <label for="q-${nome}">${etichetta} (${unita})</label>
    <input id="q-${nome}" name="${nome}" type="text" inputmode="${decimali ? 'decimal' : 'numeric'}" autocomplete="off" data-numero value="${mostrato}">
    <span class="errore-campo" data-errore="${nome}"></span>
  </div>`;
}

function gruppo(nome, legenda, contenuto, aiuto = '') {
  return `<fieldset>
    <legend>${legenda}</legend>
    ${aiuto ? `<span class="campo__aiuto" style="margin-bottom:8px">${aiuto}</span>` : ''}
    ${contenuto}
    <span class="errore-campo" data-errore="${nome}"></span>
  </fieldset>`;
}

function htmlAvvisi(p) {
  return avvisiSalute(p).map((a) => `<p class="msg ${a.medico ? 'msg--errore' : 'msg--avviso'}" role="alert">${esc(a.testo)}</p>`).join('');
}

/** Dice subito cosa verrà tolto dai menù e quali parole l'app non conosce. */
function htmlEsclusi(elenco) {
  const { trovati, ignoti } = riconosciEsclusi(elenco);
  return trovati.map((t) => `<span class="campo__aiuto">✓ <strong>${esc(t.testo)}</strong>: tolgo ${esc(t.nomi.join(', '))}</span>`).join('')
    + (ignoti.length ? `<span class="errore-campo">Non trovo: ${esc(ignoti.join(', '))}. Non è nei menù dell'app, oppure prova con un'altra parola.</span>` : '');
}

function htmlPasso(id, p) {
  const op = (arr) => arr.map((n) => ({ id: n, nome: String(n) }));
  switch (id) {
    case 'corpo':
      return `
        <div class="griglia-2">
          ${campoNumero('eta', 'Età', p.eta, 'anni')}
          ${campoNumero('altezza', 'Altezza', p.altezza, 'cm')}
        </div>
        ${campoNumero('peso', 'Peso', p.peso, 'kg', true)}
        ${gruppo('sesso', 'Sesso', scelteRadio('sesso', [{ id: 'M', nome: 'Maschio' }, { id: 'F', nome: 'Femmina' }], p.sesso), 'Serve per stimare il metabolismo.')}`;
    case 'obiettivo':
      return gruppo('obiettivo', 'Qual è il tuo obiettivo principale?', scelteRadio('obiettivo', OBIETTIVI, p.obiettivo));
    case 'livello':
      return gruppo('esperienza', 'Da quanto ti alleni con i pesi?', scelteRadio('esperienza', ESPERIENZE, p.esperienza))
        + gruppo('attivita', 'Attività quotidiana fuori dalla palestra', scelteRadio('attivita', ATTIVITA, p.attivita));
    case 'tempo':
      return gruppo('giorni', 'Quanti giorni a settimana puoi allenarti?', `<div class="scelte--riga">${scelteRadio('giorni', op(GIORNI), p.giorni)}</div>`)
        + gruppo('durata', 'Quanto dura al massimo una seduta? (minuti)', `<div class="scelte--riga">${scelteRadio('durata', op(DURATE), p.durata)}</div>`);
    case 'attrezzi':
      return `<div class="riga-pulsanti" style="margin-top:0;margin-bottom:16px">
          <button type="button" class="btn" data-preset="palestra">Palestra</button>
          <button type="button" class="btn" data-preset="casa">Casa (manubri)</button>
          <button type="button" class="btn" data-preset="elastici">Solo elastici</button>
        </div>`
        + gruppo('attrezzi', 'Cosa hai a disposizione?', scelteCheck('attrezzi', ATTREZZI, p.attrezzi, ['corpo_libero']));
    case 'salute':
      return gruppo('dolori', 'Hai dolori o infortuni in queste zone?', scelteCheck('dolori', ZONE_DOLORE, p.dolori), 'Lascia tutto vuoto se non hai dolori.')
        + `<h3 style="margin-top:24px">Domande sulla salute</h3>
           <p class="campo__aiuto">Ispirate al questionario internazionale PAR-Q+. Le risposte restano solo sul tuo dispositivo.</p>`
        + domandeSalutePer(p).map((d) => gruppo(`salute_${d.id}`, d.testo,
          `<div class="scelte--riga">${scelteRadio(`salute_${d.id}`, [{ id: 'si', nome: 'Sì' }, { id: 'no', nome: 'No' }],
            p.salute?.[d.id] === true ? 'si' : p.salute?.[d.id] === false ? 'no' : '')}</div>`)).join('')
        + `<div class="campo">
             <label for="q-noteSalute">Note per te (facoltative)</label>
             <textarea id="q-noteSalute" name="noteSalute" maxlength="500">${esc(p.noteSalute ?? '')}</textarea>
           </div>
           <div data-avvisi>${htmlAvvisi(p)}</div>`;
    case 'alimentazione':
      return gruppo('dieta', 'Tipo di alimentazione', scelteRadio('dieta', DIETE, p.dieta))
        + gruppo('intolleranze', 'Intolleranze', scelteCheck('intolleranze', INTOLLERANZE, p.intolleranze))
        + gruppo('allergie', 'Allergie', scelteCheck('allergie', ALLERGENI, p.allergie), 'Gli alimenti che contengono questi allergeni non compariranno mai.')
        + `<div class="campo">
             <label for="q-esclusi">Cibi che non vuoi mangiare</label>
             <input id="q-esclusi" name="esclusi" type="text" placeholder="es. funghi, tonno" value="${esc((p.esclusi ?? []).join(', '))}">
             <span class="campo__aiuto">Separali con una virgola. Vanno bene anche i gruppi: carne, pesce, latticini, formaggi…</span>
             <div data-esclusi role="status">${htmlEsclusi(p.esclusi ?? [])}</div>
           </div>`
        + gruppo('pasti', 'Quanti pasti al giorno preferisci?', `<div class="scelte--riga">${scelteRadio('pasti', op(PASTI), p.pasti)}</div>`);
    case 'riepilogo':
      return htmlRiepilogo(p);
    default:
      return '';
  }
}

function htmlRiepilogo(p) {
  const riga = (k, v) => `<div class="riepilogo__riga"><span>${k}</span><strong>${esc(v)}</strong></div>`;
  const lista = (elenco, ids) => (ids?.length ? ids.map((i) => nomeDi(elenco, i)).join(', ') : 'nessuno');
  return `${htmlAvvisi(p)}
    <div class="card card--evidenza">
      <span class="sopratitolo">Il tuo obiettivo</span>
      <p class="titolo-grande">${esc(nomeDi(OBIETTIVI, p.obiettivo))}</p>
      <div class="chips">
        <span class="chip chip--primario">${esc(nomeDi(ESPERIENZE, p.esperienza))}</span>
        <span class="chip">${p.giorni} giorni · ${p.durata} min</span>
      </div>
      <div class="stat-griglia" style="margin-bottom:0">
        <div class="stat"><span class="stat__etichetta">Età</span><span class="stat__valore">${p.eta}<small>anni</small></span></div>
        <div class="stat"><span class="stat__etichetta">Peso</span><span class="stat__valore">${String(p.peso).replace('.', ',')}<small>kg</small></span></div>
        <div class="stat"><span class="stat__etichetta">Altezza</span><span class="stat__valore">${p.altezza}<small>cm</small></span></div>
      </div>
    </div>
    <div class="card riepilogo">
      <span class="sopratitolo">Le tue risposte</span>
      ${riga('Sesso', p.sesso === 'M' ? 'Maschio' : 'Femmina')}
      ${riga('Attività quotidiana', nomeDi(ATTIVITA, p.attivita))}
      ${riga('Attrezzi', lista(ATTREZZI, p.attrezzi))}
      ${riga('Dolori', lista(ZONE_DOLORE, p.dolori))}
      ${riga('Alimentazione', `${nomeDi(DIETE, p.dieta)} · ${p.pasti} pasti`)}
      ${riga('Intolleranze', lista(INTOLLERANZE, p.intolleranze))}
      ${riga('Allergie', lista(ALLERGENI, p.allergie))}
      ${riga('Cibi esclusi', p.esclusi?.length ? p.esclusi.join(', ') : 'nessuno')}
    </div>`;
}

/** Legge i valori del passo visibile e li unisce al profilo. */
function leggiForm(form, idPasso, p) {
  const nuovo = { ...p, salute: { ...(p.salute ?? {}) } };
  const valore = (n) => form.querySelector(`[name="${n}"]:checked`)?.value;
  const numero = (n) => {
    const t = form.elements[n]?.value?.replace(',', '.').trim();
    return t === '' || t === undefined ? undefined : Number(t);
  };
  const spuntati = (n) => [...form.querySelectorAll(`[name="${n}"]:checked`)].map((x) => x.value);
  const numeroScelto = (n) => (valore(n) === undefined ? undefined : Number(valore(n)));

  switch (idPasso) {
    case 'corpo':
      nuovo.eta = numero('eta');
      nuovo.peso = numero('peso');
      nuovo.altezza = numero('altezza');
      nuovo.sesso = valore('sesso');
      if (nuovo.sesso !== 'F') delete nuovo.salute.gravidanza;
      break;
    case 'obiettivo':
      nuovo.obiettivo = valore('obiettivo');
      break;
    case 'livello':
      nuovo.esperienza = valore('esperienza');
      nuovo.attivita = valore('attivita');
      break;
    case 'tempo':
      nuovo.giorni = numeroScelto('giorni');
      nuovo.durata = numeroScelto('durata');
      break;
    case 'attrezzi':
      nuovo.attrezzi = ['corpo_libero', ...spuntati('attrezzi').filter((x) => x !== 'corpo_libero')];
      break;
    case 'salute':
      nuovo.dolori = spuntati('dolori');
      for (const d of domandeSalutePer(nuovo)) {
        const v = valore(`salute_${d.id}`);
        if (v === 'si') nuovo.salute[d.id] = true;
        else if (v === 'no') nuovo.salute[d.id] = false;
      }
      nuovo.noteSalute = form.elements.noteSalute?.value.trim() ?? '';
      break;
    case 'alimentazione':
      nuovo.dieta = valore('dieta');
      nuovo.intolleranze = spuntati('intolleranze');
      nuovo.allergie = spuntati('allergie');
      nuovo.esclusi = elencoDaTesto(form.elements.esclusi?.value);
      nuovo.pasti = numeroScelto('pasti');
      break;
    default:
      break;
  }
  return nuovo;
}

function mostraErrori(form, errori) {
  for (const span of form.querySelectorAll('[data-errore]')) {
    span.textContent = errori[span.dataset.errore] ?? '';
  }
  for (const input of form.querySelectorAll('input[data-numero]')) {
    input.setAttribute('aria-invalid', errori[input.name] ? 'true' : 'false');
  }
  const primo = form.querySelector('[data-errore]:not(:empty)');
  primo?.closest('.campo, fieldset')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Salva le risposte date finora. Se si sta modificando un profilo già completo si scrive a parte (bozzaProfilo):
 * il profilo vero, e quindi scheda e piano, cambiano solo con "Salva profilo".
 */
function salvaBozza(p) {
  aggiorna((d) => {
    if (d.profilo?.completo) d.impostazioni = { ...d.impostazioni, bozzaProfilo: p };
    else d.profilo = p;
  });
}

function salvaProfilo(p) {
  aggiorna((d) => {
    d.profilo = p;
    d.impostazioni = { ...d.impostazioni };
    delete d.impostazioni.bozzaProfilo;
  });
}

function scartaModifiche() {
  aggiorna((d) => { d.impostazioni = { ...d.impostazioni }; delete d.impostazioni.bozzaProfilo; });
  inModifica = false;
  passoAttuale = 0;
}

/** Disegna la sezione Profilo. */
export function disegnaQuestionario(contenitore, alSalvataggio) {
  const dati = leggi();
  const bozza = dati.profilo?.completo ? dati.impostazioni?.bozzaProfilo : null;
  if (!dati.profilo?.completo) inModifica = false; // es. dopo aver cancellato i dati
  const p = { ...profiloIniziale(), ...(dati.profilo ?? {}), ...(inModifica ? bozza : null) };

  if (p.completo && !inModifica) {
    contenitore.innerHTML = `
      ${bozza ? `<div class="msg msg--avviso">
        <p>Hai delle modifiche al profilo non ancora salvate: per ora valgono le risposte qui sotto.</p>
        <div class="riga-pulsanti"><button type="button" class="btn btn--primario" data-azione="modifica">Riprendi</button>
          <button type="button" class="btn" data-azione="scarta">Scarta</button></div></div>` : ''}
      ${htmlRiepilogo(p)}
      <div class="riga-pulsanti">
        <button type="button" class="btn" data-azione="modifica">Modifica profilo</button>
        <a class="btn btn--primario" href="#scheda">Vai alla scheda</a>
      </div>`;
    for (const b of contenitore.querySelectorAll('[data-azione="modifica"]')) {
      b.addEventListener('click', () => {
        inModifica = true;
        passoAttuale = 0;
        disegnaQuestionario(contenitore, alSalvataggio);
        window.scrollTo(0, 0);
      });
    }
    contenitore.querySelector('[data-azione="scarta"]')?.addEventListener('click', () => {
      scartaModifiche();
      disegnaQuestionario(contenitore, alSalvataggio);
    });
    return;
  }

  passoAttuale = Math.min(Math.max(passoAttuale, 0), PASSI.length - 1);
  const passo = PASSI[passoAttuale];
  const ultimo = passoAttuale === PASSI.length - 1;
  const percento = Math.round(((passoAttuale + 1) / PASSI.length) * 100);

  const benvenuto = !p.completo && passoAttuale === 0
    ? `<p class="campo__aiuto">Ciao! Rispondi a qualche domanda (circa 3 minuti): l'app preparerà la tua scheda di allenamento
       e un piano alimentare di esempio. Le risposte restano solo su questo dispositivo.</p>`
    : '';

  contenitore.innerHTML = `
    ${benvenuto}
    <form class="passi" novalidate>
      <p class="passi__indicatore">Passo ${passoAttuale + 1} di ${PASSI.length}</p>
      <div class="passi__barra" aria-hidden="true"><span style="width:${percento}%"></span></div>
      <h3>${passo.titolo}</h3>
      ${htmlPasso(passo.id, p)}
      <div class="riga-pulsanti">
        ${passoAttuale > 0 ? '<button type="button" class="btn" data-azione="indietro">Indietro</button>' : ''}
        <button type="submit" class="btn btn--primario">${ultimo ? 'Salva profilo' : 'Avanti'}</button>
      </div>
      ${inModifica ? '<button type="button" class="btn btn--blocco" data-azione="scarta" style="margin-top:8px">Lascia tutto com\'era</button>' : ''}
    </form>`;

  const form = contenitore.querySelector('form');

  // Scorciatoie per gli attrezzi
  for (const b of form.querySelectorAll('[data-preset]')) {
    b.addEventListener('click', () => {
      const scelti = PRESET_ATTREZZI[b.dataset.preset];
      for (const c of form.querySelectorAll('[name="attrezzi"]')) {
        if (c.value === 'corpo_libero') continue;
        c.checked = scelti === 'tutti' || scelti.includes(c.value);
      }
    });
  }

  // Avvisi di salute aggiornati mentre si risponde
  if (passo.id === 'salute') {
    form.addEventListener('change', () => {
      form.querySelector('[data-avvisi]').innerHTML = htmlAvvisi(leggiForm(form, 'salute', p));
    });
  }

  if (passo.id === 'alimentazione') {
    form.elements.esclusi.addEventListener('input', (ev) => {
      form.querySelector('[data-esclusi]').innerHTML = htmlEsclusi(elencoDaTesto(ev.target.value));
    });
  }
  form.querySelector('[data-azione="scarta"]')?.addEventListener('click', () => {
    scartaModifiche();
    disegnaQuestionario(contenitore, alSalvataggio);
    window.scrollTo(0, 0);
  });

  form.querySelector('[data-azione="indietro"]')?.addEventListener('click', () => {
    salvaBozza(leggiForm(form, passo.id, p));
    passoAttuale -= 1;
    disegnaQuestionario(contenitore, alSalvataggio);
    window.scrollTo(0, 0);
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const nuovo = leggiForm(form, passo.id, p);
    const errori = ultimo ? validaProfilo(nuovo) : validaPasso(passo.id, nuovo);
    if (Object.keys(errori).length) {
      if (ultimo) {
        // torna al primo passo con un errore
        passoAttuale = PASSI.findIndex((ps) => Object.keys(validaPasso(ps.id, nuovo)).length);
        salvaBozza(nuovo);
        disegnaQuestionario(contenitore, alSalvataggio);
        mostraErrori(contenitore.querySelector('form'), errori);
        return;
      }
      mostraErrori(form, errori);
      return;
    }
    if (ultimo) {
      salvaProfilo({ ...nuovo, completo: true, aggiornatoIl: new Date().toISOString() });
      inModifica = false;
      passoAttuale = 0;
      avviso('Profilo salvato');
      disegnaQuestionario(contenitore, alSalvataggio);
      window.scrollTo(0, 0);
      alSalvataggio?.();
      return;
    }
    salvaBozza(nuovo);
    passoAttuale += 1;
    disegnaQuestionario(contenitore, alSalvataggio);
    window.scrollTo(0, 0);
  });
}
