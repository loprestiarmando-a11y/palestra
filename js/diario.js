// diario.js — diario degli allenamenti e suggerimento di progressione del carico.
// In alto: funzioni pure (testabili). In basso: l'interfaccia.

import { leggi, aggiorna } from './storage.js';
import { esc, num, oggiISO, dataIT, avviso } from './util.js';
import { REGOLE } from './regole.js';
import { esercizio, attrezzoDiCarico } from './data/esercizi.js';
import { settimanaDelCiclo, eScarico, eserciziScarico } from './motore-scheda.js';
import { avviaTimer } from './timer.js';
import { ICONE } from './icone.js';

const P = REGOLE.allenamento.progressione;
const MUSCOLI_GRANDI = ['petto', 'dorsali', 'quadricipiti', 'femorali', 'glutei'];

// =====================================================================
// Logica pura
// =====================================================================

/** Percentuale di aumento: maggiore per i multiarticolari dei muscoli grandi (FONTI.md §A8). */
export function incrementoPer(e) {
  return e.tipo === 'multi' && e.primari.some((m) => MUSCOLI_GRANDI.includes(m)) ? P.incrementoGrandi : P.incrementoPiccoli;
}

/** Arrotonda un carico al passo dell'attrezzo (es. 2,5 kg per il bilanciere), almeno un passo in più. */
export function caricoSuccessivo(kg, e) {
  const passo = P.passoMinimoKg[attrezzoDiCarico(e)] ?? 1;
  const obiettivo = kg * (1 + incrementoPer(e));
  const arrotondato = Math.round(obiettivo / passo) * passo;
  return Math.max(arrotondato, kg + passo);
}

/** Le sedute (dalla più recente) in cui compare l'esercizio, con almeno una serie registrata. */
export function storicoEsercizio(diario, idEsercizio) {
  return [...diario]
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : (b.creataIl ?? 0) - (a.creataIl ?? 0)))
    .map((s) => ({ data: s.data, ...s.esercizi.find((x) => x.id === idEsercizio) }))
    .filter((x) => x.serie?.some((r) => r.rip > 0));
}

function caricoSeduta(x) {
  return Math.max(0, ...x.serie.map((r) => r.kg || 0));
}

/** In questa seduta tutte le serie sono arrivate al massimo delle ripetizioni senza superare lo sforzo previsto? */
function alMassimo(x, numeroSerie) {
  const fatte = x.serie.filter((r) => r.rip > 0);
  const tutteFatte = fatte.length >= Math.min(numeroSerie ?? fatte.length, x.serie.length);
  const ripOk = fatte.every((r) => r.rip >= x.ripMax);
  const rirOk = x.rirFatto === undefined || x.rirFatto === null || x.rirFatto >= x.rir;
  return tutteFatte && ripOk && rirOk;
}

/**
 * Suggerimento per la prossima seduta di un esercizio.
 * @returns {{ tipo: 'primo'|'aumenta'|'mantieni'|'ripetizioni'|'difficolta', kg?: number, testo: string }}
 */
export function suggerimento(diario, voceScheda) {
  const e = esercizio(voceScheda.id);
  const storico = storicoEsercizio(diario, voceScheda.id);
  const unita = voceScheda.unita === 'secondi' ? 'secondi' : 'ripetizioni';
  if (!storico.length) {
    return { tipo: 'primo', testo: `Prima volta: scegli un carico con cui arrivi a ${voceScheda.ripMin}–${voceScheda.ripMax} ${unita} lasciandone circa ${voceScheda.rir} in riserva.` };
  }
  const ultima = storico[0];
  const kg = caricoSeduta(ultima);
  const recenti = storico.slice(0, P.sedutePerConferma);
  const confermato = recenti.length >= P.sedutePerConferma
    && recenti.every((x) => alMassimo(x, voceScheda.serie) && caricoSeduta(x) === kg);

  if (confermato) {
    if (!attrezzoDiCarico(e) || kg === 0) {
      return { tipo: 'difficolta', testo: `Hai raggiunto ${voceScheda.ripMax} ${unita} in tutte le serie per ${P.sedutePerConferma} sedute: passa a una variante più difficile (o aggiungi un carico).` };
    }
    const nuovo = caricoSuccessivo(kg, e);
    return { tipo: 'aumenta', kg: nuovo, testo: `Ottimo! Massimo raggiunto per ${P.sedutePerConferma} sedute di fila: aumenta a ${num(nuovo, nuovo % 1 ? 1 : 0)} kg e riparti da ${voceScheda.ripMin} ${unita}.` };
  }
  if (alMassimo(ultima, voceScheda.serie)) {
    return { tipo: 'mantieni', kg, testo: `Massimo raggiunto: conferma ${num(kg, kg % 1 ? 1 : 0)} kg anche questa volta; se ci riesci di nuovo, la prossima volta si aumenta.` };
  }
  const fatte = ultima.serie.filter((r) => r.rip > 0);
  if (fatte.some((r) => r.rip < ultima.ripMin)) {
    return { tipo: 'mantieni', kg, testo: `L'ultima volta alcune serie sono rimaste sotto ${ultima.ripMin} ${unita}: mantieni ${num(kg, kg % 1 ? 1 : 0)} kg. Se succede ancora, riduci un po' il carico.` };
  }
  if (ultima.rirFatto !== undefined && ultima.rirFatto !== null && ultima.rirFatto < ultima.rir && fatte.every((r) => r.rip >= ultima.ripMax)) {
    return { tipo: 'mantieni', kg, testo: `Hai fatto tutte le ripetizioni ma più vicino al cedimento del previsto: ripeti ${num(kg, kg % 1 ? 1 : 0)} kg.` };
  }
  return { tipo: 'ripetizioni', kg, testo: `Stesso carico (${num(kg, kg % 1 ? 1 : 0)} kg): prova ad aggiungere 1 ripetizione per serie, fino a ${voceScheda.ripMax}.` };
}

/** Indice del giorno di scheda da proporre: quello dopo l'ultimo allenamento registrato. */
export function prossimoGiorno(diario, numeroGiorni) {
  if (!diario.length || !numeroGiorni) return 0;
  const ultima = [...diario].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : (b.creataIl ?? 0) - (a.creataIl ?? 0)))[0];
  return ((ultima.giorno ?? -1) + 1) % numeroGiorni;
}

/** Crea una seduta vuota dal giorno di scheda. */
export function nuovaSeduta(scheda, indiceGiorno, data, diario = []) {
  const giorno = scheda.giorni[indiceGiorno];
  const scarico = eScarico(settimanaDelCiclo(scheda.inizioCiclo, data));
  const voci = scarico ? eserciziScarico(giorno.esercizi) : giorno.esercizi;
  return {
    data,
    giorno: indiceGiorno,
    nomeGiorno: giorno.nome,
    scarico,
    esercizi: voci.map((x) => {
      const s = suggerimento(diario, x);
      return {
        id: x.id,
        ripMin: x.ripMin,
        ripMax: x.ripMax,
        unita: x.unita,
        rir: x.rir,
        recupero: x.recupero,
        rirFatto: null,
        serie: Array.from({ length: x.serie }, () => ({ kg: s.kg ?? null, rip: null })),
      };
    }),
  };
}

// =====================================================================
// Interfaccia
// =====================================================================

function salvaBozza(bozza) {
  aggiorna((d) => { d.impostazioni = { ...d.impostazioni, bozzaDiario: bozza }; });
}

/** Prepara l'allenamento di oggi per il giorno di scheda indicato (se non ce n'è già uno in corso). */
export function iniziaAllenamento(indiceGiorno, data = oggiISO()) {
  const d = leggi();
  if (!d.scheda || d.impostazioni?.bozzaDiario) return;
  salvaBozza(nuovaSeduta(d.scheda, indiceGiorno, data, d.diario ?? []));
}

function htmlBozza(bozza, scheda, diario) {
  const vociScheda = scheda.giorni[bozza.giorno]?.esercizi ?? [];
  return `
    <div class="card card--evidenza">
      <span class="sopratitolo">Allenamento in corso</span>
      <p class="titolo-grande">${esc(bozza.nomeGiorno.replace(/^Giorno \d+\s*[—-]\s*/, ''))}</p>
      <div class="chips">
        <span class="chip">${ICONE.calendario}${dataIT(bozza.data)}</span>
        <span class="chip">${ICONE.lista}${bozza.esercizi.length} esercizi</span>
        ${bozza.scarico ? '<span class="chip chip--avviso">settimana di scarico</span>' : ''}
      </div>
      <p class="campo__aiuto" style="margin:8px 0 0">Scrivi chili e ripetizioni di ogni serie: si salva tutto da solo mentre scrivi.</p>
    </div>
    ${bozza.esercizi.map((x, ie) => {
      const e = esercizio(x.id);
      const voce = { ...(vociScheda.find((v) => v.id === x.id) ?? x), ...x, serie: x.serie.length };
      const s = suggerimento(diario, voce);
      const unita = x.unita === 'secondi' ? 's' : 'rip.';
      return `
      <section class="card esercizio-diario" data-esercizio="${ie}">
        <div class="esercizio-diario__testa">
          <span class="esercizio__numero esercizio__numero--principale">${ie + 1}</span>
          <h3>${esc(e?.nome ?? x.id)}</h3>
        </div>
        <div class="chips">
          <span class="chip chip--primario">${x.serie.length} × ${x.ripMin}–${x.ripMax} ${unita}</span>
          <span class="chip">RIR ${x.rir}</span>
          <span class="chip">${ICONE.orologio}${x.recupero} s</span>
        </div>
        <p class="msg ${s.tipo === 'aumenta' ? 'msg--ok' : 'msg--avviso'} suggerimento">${s.tipo === 'aumenta' ? ICONE.su : s.tipo === 'ripetizioni' ? ICONE.piu : ICONE.info}<span>${esc(s.testo)}</span></p>
        <div class="serie-intestazione"><span>Serie</span><span>kg</span><span>${x.unita === 'secondi' ? 'Secondi' : 'Ripetizioni'}</span></div>
        ${x.serie.map((r, is) => `
          <div class="serie-riga">
            <span class="serie-numero">${is + 1}</span>
            <input type="text" inputmode="decimal" aria-label="Serie ${is + 1}: chili" data-campo="kg" data-serie="${is}" value="${r.kg ?? ''}" placeholder="kg">
            <input type="text" inputmode="numeric" aria-label="Serie ${is + 1}: ${x.unita === 'secondi' ? 'secondi' : 'ripetizioni'}" data-campo="rip" data-serie="${is}" value="${r.rip ?? ''}" placeholder="${x.ripMin}–${x.ripMax}">
          </div>`).join('')}
        <div class="campo">
          <label for="rir-${ie}">Ultima serie: quante ripetizioni avevi ancora "in riserva"?</label>
          <select id="rir-${ie}" data-campo="rirFatto">
            <option value="">Non indicato</option>
            ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${x.rirFatto === n ? 'selected' : ''}>${n === 4 ? '4 o più' : n}${n === 0 ? ' (cedimento)' : ''}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn--blocco" data-timer="${x.recupero}">${ICONE.orologio}Avvia recupero (${x.recupero} s)</button>
      </section>`;
    }).join('')}
    <div class="riga-pulsanti">
      <button type="button" class="btn btn--pericolo" data-azione="annulla">Annulla</button>
      <button type="button" class="btn btn--primario" data-azione="salva">Salva allenamento</button>
    </div>`;
}

function numero(testo) {
  const t = String(testo ?? '').replace(',', '.').trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function htmlStorico(diario) {
  if (!diario.length) return '<p class="vuoto">Nessun allenamento registrato.</p>';
  const ordinati = [...diario].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : (b.creataIl ?? 0) - (a.creataIl ?? 0)));
  return ordinati.map((s) => {
    const fatti = s.esercizi.filter((x) => x.serie.some((r) => r.rip > 0));
    const serie = fatti.reduce((t, x) => t + x.serie.filter((r) => r.rip > 0).length, 0);
    return `
    <details class="card">
      <summary><span class="storico__testa"><span class="storico__data">${dataIT(s.data)}</span>
        <strong>${esc((s.nomeGiorno ?? '').replace(/^Giorno \d+\s*[—-]\s*/, ''))}</strong>
        <span class="chips"><span class="chip">${fatti.length} ${fatti.length === 1 ? 'esercizio' : 'esercizi'}</span><span class="chip">${serie} serie</span>${s.scarico ? '<span class="chip chip--avviso">scarico</span>' : ''}</span></span></summary>
      ${fatti.map((x) => {
        const fatte = x.serie.filter((r) => r.rip > 0);
        return `<div class="storico__riga"><strong>${esc(esercizio(x.id)?.nome ?? x.id)}</strong>
          <span class="campo__aiuto">${fatte.map((r) => `${r.kg ? `${num(r.kg, r.kg % 1 ? 1 : 0)} kg × ` : ''}${r.rip}`).join(' · ')}</span></div>`;
      }).join('')}
      <button type="button" class="btn btn--pericolo" data-elimina="${esc(s.id)}">Elimina questo allenamento</button>
    </details>`;
  }).join('');
}

export function disegnaDiario(contenitore) {
  const dati = leggi();
  const scheda = dati.scheda;
  if (!scheda) {
    contenitore.innerHTML = `
      <div class="card">
        <p>Per usare il diario serve una scheda.</p>
        <a class="btn btn--primario btn--blocco" href="#scheda">Vai alla scheda</a>
      </div>`;
    return;
  }
  const diario = dati.diario ?? [];
  const bozza = dati.impostazioni?.bozzaDiario;

  if (bozza) {
    contenitore.innerHTML = htmlBozza(bozza, scheda, diario);
    collegaBozza(contenitore, bozza);
    return;
  }

  const proposto = prossimoGiorno(diario, scheda.giorni.length);
  contenitore.innerHTML = `
    <form class="card card--evidenza" data-nuova>
      <span class="sopratitolo">Nuovo allenamento</span>
      <p class="titolo-grande">Pronto ad allenarti?</p>
      <div class="campo">
        <label for="d-giorno">Quale giorno della scheda?</label>
        <select id="d-giorno" name="giorno">
          ${scheda.giorni.map((g, i) => `<option value="${i}" ${i === proposto ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}
        </select>
      </div>
      <div class="campo">
        <label for="d-data">Data</label>
        <input id="d-data" name="data" type="date" value="${oggiISO()}" max="${oggiISO()}">
      </div>
      <button type="submit" class="btn btn--primario btn--grande btn--blocco">${ICONE.play}Inizia</button>
    </form>
    <div class="titolo-sezione"><h3>Storico</h3>${diario.length ? `<span class="chip">${diario.length} ${diario.length === 1 ? 'allenamento' : 'allenamenti'}</span>` : ''}</div>
    ${htmlStorico(diario)}`;

  contenitore.querySelector('[data-nuova]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const data = f.elements.data.value || oggiISO();
    salvaBozza(nuovaSeduta(scheda, Number(f.elements.giorno.value), data, diario));
    disegnaDiario(contenitore);
    contenitore.scrollIntoView();
  });

  for (const b of contenitore.querySelectorAll('[data-elimina]')) {
    b.addEventListener('click', () => {
      if (!confirm('Eliminare questo allenamento dal diario?')) return;
      aggiorna((d) => { d.diario = d.diario.filter((s) => s.id !== b.dataset.elimina); });
      avviso('Allenamento eliminato');
      disegnaDiario(contenitore);
    });
  }
}

function collegaBozza(contenitore, bozza) {
  // ogni modifica viene salvata subito nella bozza (così non si perde cambiando sezione)
  // (oninput sostituisce l'eventuale gestore precedente: niente doppioni a ogni ridisegno)
  contenitore.oninput = (ev) => {
    const box = ev.target.closest('[data-esercizio]');
    if (!box) return;
    const x = bozza.esercizi[Number(box.dataset.esercizio)];
    const campo = ev.target.dataset.campo;
    if (campo === 'kg' || campo === 'rip') {
      x.serie[Number(ev.target.dataset.serie)][campo] = numero(ev.target.value);
    } else if (campo === 'rirFatto') {
      x.rirFatto = ev.target.value === '' ? null : Number(ev.target.value);
    }
    salvaBozza(bozza);
  };

  for (const b of contenitore.querySelectorAll('[data-timer]')) {
    b.addEventListener('click', () => avviaTimer(Number(b.dataset.timer)));
  }

  contenitore.querySelector('[data-azione="annulla"]').addEventListener('click', () => {
    if (!confirm('Annullare questo allenamento? I dati inseriti andranno persi.')) return;
    aggiorna((d) => { delete d.impostazioni.bozzaDiario; });
    disegnaDiario(contenitore);
  });

  contenitore.querySelector('[data-azione="salva"]').addEventListener('click', () => {
    const registrate = bozza.esercizi.some((x) => x.serie.some((r) => r.rip > 0));
    if (!registrate) {
      alert('Inserisci almeno una serie (ripetizioni) prima di salvare.');
      return;
    }
    aggiorna((d) => {
      const seduta = { ...bozza, id: `s${Date.now()}`, creataIl: Date.now() };
      d.diario = [...(d.diario ?? []), seduta];
      delete d.impostazioni.bozzaDiario;
    });
    avviso('Allenamento salvato');
    disegnaDiario(contenitore);
    contenitore.scrollIntoView();
  });
}
