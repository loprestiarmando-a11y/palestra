// grafico.js — grafici a linea disegnati a mano in SVG (nessuna libreria) e pagina "Progressi".

import { leggi, aggiorna } from './storage.js';
import { esc, num, kg, oggiISO, dataIT, avviso, conferma, numeroDaTesto } from './util.js';
import { esercizio, MUSCOLI } from './data/esercizi.js';
import { REGOLE } from './regole.js';
import { MUSCOLI_PRINCIPALI } from './motore-scheda.js';
import { pianoCalorico } from './nutrizione.js';
import { htmlPerche } from './perche.js';
import {
  calendario, lunediDi, massimalePerSeduta, mediaMobile, recordPersonali, settimaneDiFila, spostaData, tendenzaPeso, volumeFatto,
} from './statistiche.js';

// Limiti di plausibilità del peso (controllo errori di battitura, non regola scientifica)
export const LIMITI_PESO = { min: 30, max: 300 };

// =====================================================================
// Logica pura
// =====================================================================

const GIORNO = 86400000;

/** Valori "tondi" per l'asse verticale, con un po' di margine sopra e sotto. */
export function scalaY(valori) {
  if (!valori.length) return { min: 0, max: 1 };
  let min = Math.min(...valori);
  let max = Math.max(...valori);
  if (min === max) { min -= 1; max += 1; }
  const margine = (max - min) * 0.1;
  return { min: Math.floor(min - margine), max: Math.ceil(max + margine) };
}

/**
 * Converte i dati [{ data: 'AAAA-MM-GG', valore }] in coordinate dentro un riquadro.
 * L'asse orizzontale è proporzionale ai giorni passati (non al numero di misure).
 */
export function calcolaPunti(dati, { larghezza, altezza, sx, dx, su, giu }) {
  const ordinati = [...dati].sort((a, b) => (a.data < b.data ? -1 : 1));
  if (!ordinati.length) return { punti: [], scala: scalaY([]) };
  const t = ordinati.map((d) => Date.parse(d.data));
  const t0 = t[0];
  const durata = Math.max(GIORNO, t[t.length - 1] - t0);
  const scala = scalaY(ordinati.map((d) => d.valore));
  const w = larghezza - sx - dx;
  const h = altezza - su - giu;
  const punti = ordinati.map((d, i) => ({
    ...d,
    x: ordinati.length === 1 ? sx + w / 2 : sx + ((t[i] - t0) / durata) * w,
    y: su + h - ((d.valore - scala.min) / (scala.max - scala.min)) * h,
  }));
  return { punti, scala };
}

/** Carico massimo sollevato in ogni seduta per un esercizio: [{ data, valore }]. */
export function caricoMassimoPerSeduta(diario, idEsercizio) {
  const perData = new Map();
  for (const s of diario) {
    const x = s.esercizi.find((e) => e.id === idEsercizio);
    if (!x) continue;
    const kg = Math.max(0, ...x.serie.filter((r) => r.rip > 0).map((r) => r.kg || 0));
    if (kg > 0) perData.set(s.data, Math.max(perData.get(s.data) ?? 0, kg));
  }
  return [...perData].map(([data, valore]) => ({ data, valore })).sort((a, b) => (a.data < b.data ? -1 : 1));
}

/** Esercizi presenti nel diario con almeno un carico registrato. */
export function eserciziConCarico(diario) {
  const ids = new Set();
  for (const s of diario) for (const x of s.esercizi) if (x.serie.some((r) => r.rip > 0 && r.kg > 0)) ids.add(x.id);
  return [...ids];
}

/** Aggiunge o sostituisce il peso di una data (una misura al giorno). */
export function registraPeso(pesi, data, kg) {
  return [...pesi.filter((p) => p.data !== data), { data, kg }].sort((a, b) => (a.data < b.data ? -1 : 1));
}

// =====================================================================
// Disegno SVG
// =====================================================================

/**
 * Grafico a linea. Con "media" (stesse date dei dati) la linea piena è la media e le misure restano punti chiari.
 * Toccando il grafico si legge il valore più vicino (vedi collegaGrafici).
 */
export function graficoSVG(dati, { unita = 'kg', titolo = '', media = null } = {}) {
  const misure = { larghezza: 340, altezza: 200, sx: 40, dx: 12, su: 12, giu: 28 };
  const { larghezza, altezza, sx, dx, su, giu } = misure;
  if (!dati.length) return '<p class="vuoto">Ancora nessun dato da mostrare.</p>';
  const { punti, scala } = calcolaPunti(dati, misure);
  const yDi = (v) => su + (altezza - su - giu) * (1 - (v - scala.min) / (scala.max - scala.min));
  const tacche = [0, 0.5, 1].map((f) => scala.min + f * (scala.max - scala.min));
  const valoreMedia = new Map((media ?? []).map((m) => [m.data, m.valore]));
  const linea = punti.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${yDi(valoreMedia.get(p.data) ?? p.valore).toFixed(1)}`).join(' ');
  // strisce invisibili larghe fino a metà strada tra un punto e l'altro: si toccano facilmente col dito
  const bordo = (i) => (i <= 0 ? 0 : i >= punti.length ? larghezza : (punti[i - 1].x + punti[i].x) / 2);
  const lettura = (p) => `${dataIT(p.data)}: ${kg(p.valore)} ${unita}${valoreMedia.has(p.data) ? ` (media ${num(valoreMedia.get(p.data), 1)})` : ''}`;
  const primo = punti[0];
  const ultimo = punti[punti.length - 1];
  const descrizione = `${titolo}: ${punti.length} misure, da ${num(primo.valore, 1)} a ${num(ultimo.valore, 1)} ${unita}`;
  return `
    <p class="grafico__lettura" data-lettura>${media ? 'Linea: media di ' + REGOLE.nutrizione.andamentoPeso.giorniMedia + ' giorni · punti: misure' : 'Tocca il grafico per leggere i valori'}</p>
    <svg class="grafico ${media ? 'grafico--media' : ''}" viewBox="0 0 ${larghezza} ${altezza}" role="img" aria-label="${esc(descrizione)}">
      ${tacche.map((v) => `
        <line x1="${sx}" x2="${larghezza - dx}" y1="${yDi(v).toFixed(1)}" y2="${yDi(v).toFixed(1)}" class="grafico__griglia"/>
        <text x="${sx - 6}" y="${(yDi(v) + 4).toFixed(1)}" text-anchor="end" class="grafico__testo">${num(v, v % 1 ? 1 : 0)}</text>`).join('')}
      <text x="${sx}" y="${altezza - 8}" class="grafico__testo">${dataIT(primo.data).slice(0, 5)}</text>
      ${punti.length > 1 ? `<text x="${larghezza - dx}" y="${altezza - 8}" text-anchor="end" class="grafico__testo">${dataIT(ultimo.data).slice(0, 5)}</text>` : ''}
      ${punti.length > 1 ? `<path d="${linea} L${ultimo.x.toFixed(1)},${altezza - giu} L${primo.x.toFixed(1)},${altezza - giu} Z" class="grafico__area"/>` : ''}
      <path d="${linea}" class="grafico__linea"/>
${punti.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${media ? 3 : 4}" class="grafico__punto"/>`).join('')}
      ${punti.map((p, i) => `<rect x="${bordo(i).toFixed(1)}" y="0" width="${(bordo(i + 1) - bordo(i)).toFixed(1)}" height="${altezza}" class="grafico__tocco" data-punto="${i}" data-testo="${esc(lettura(p))}"/>`).join('')}
    </svg>
    <div class="stat-griglia">
      <div class="stat"><span class="stat__etichetta">Ultimo</span><span class="stat__valore">${num(ultimo.valore, ultimo.valore % 1 ? 1 : 0)}<small>${unita}</small></span><span class="stat__nota">${dataIT(ultimo.data).slice(0, 5)}</span></div>
      <div class="stat"><span class="stat__etichetta">Variazione</span><span class="stat__valore">${punti.length > 1 ? `${ultimo.valore - primo.valore > 0 ? '+' : ''}${num(ultimo.valore - primo.valore, 1)}` : '—'}<small>${punti.length > 1 ? unita : ''}</small></span><span class="stat__nota">dal ${dataIT(primo.data).slice(0, 5)}</span></div>
      <div class="stat"><span class="stat__etichetta">Misure</span><span class="stat__valore">${punti.length}</span><span class="stat__nota">in totale</span></div>
    </div>`;
}

/** Un dito (o il mouse) sul grafico: mostra data e valore del punto più vicino. */
function collegaGrafici(contenitore) {
  const leggiPunto = (ev) => {
    const zona = ev.target.closest?.('[data-punto]');
    if (!zona) return;
    const svg = zona.closest('svg');
    svg.previousElementSibling.textContent = zona.dataset.testo;
    svg.querySelector('.grafico__punto--scelto')?.classList.remove('grafico__punto--scelto');
    svg.querySelectorAll('circle')[Number(zona.dataset.punto)].classList.add('grafico__punto--scelto');
  };
  for (const svg of contenitore.querySelectorAll('.grafico')) {
    svg.addEventListener('pointerdown', leggiPunto);
    svg.addEventListener('pointermove', leggiPunto);
  }
}

// =====================================================================
// Pagina Progressi
// =====================================================================

const PERIODI = [{ giorni: 30, nome: '1 mese' }, { giorni: 90, nome: '3 mesi' }, { giorni: 0, nome: 'Tutto' }];
let esercizioScelto = null;
let periodo = 90;
let misura = 'carico'; // 'carico' o 'massimale'

function htmlSegmenti(nome, voci, scelto, etichetta) {
  return `<div class="segmenti" role="group" aria-label="${etichetta}">${voci.map((v) => `<button type="button" data-${nome}="${v.id}" aria-pressed="${v.id === scelto}">${v.nome}</button>`).join('')}</div>`;
}

function htmlCostanza(diario, oggi) {
  const settimane = calendario(diario, oggi);
  const giorni = settimane.flat();
  const allenati = giorni.filter((g) => g.sedute).length;
  const fila = settimaneDiFila(diario, oggi);
  const questoMese = diario.filter((s) => s.data.slice(0, 7) === oggi.slice(0, 7)).length;
  return `
    <section class="card">
      <h3>Costanza</h3>
      <div class="stat-griglia">
        <div class="stat"><span class="stat__etichetta">In totale</span><span class="stat__valore">${diario.length}</span><span class="stat__nota">allenamenti</span></div>
        <div class="stat"><span class="stat__etichetta">Questo mese</span><span class="stat__valore">${questoMese}</span><span class="stat__nota">allenamenti</span></div>
        <div class="stat"><span class="stat__etichetta">Di fila</span><span class="stat__valore">${fila}</span><span class="stat__nota">${fila === 1 ? 'settimana' : 'settimane'}</span></div>
      </div>
      <div class="calendario" role="img" aria-label="Ultime ${settimane.length} settimane: ${allenati} giorni di allenamento">
        <div class="calendario__giorni">${[...'LMMGVSD'].map((g) => `<span>${g}</span>`).join('')}</div>
        ${settimane.map((s) => `<div>${s.map((g) => `<span class="${g.sedute ? 'fatto' : ''} ${g.data === oggi ? 'oggi' : ''} ${g.futuro ? 'futuro' : ''}" title="${dataIT(g.data)}"></span>`).join('')}</div>`).join('')}
      </div>
      <p class="campo__aiuto">Ultime ${settimane.length} settimane: ogni quadrato verde è un giorno di allenamento.</p>
    </section>`;
}

function htmlTendenza(dati, oggi) {
  const t = tendenzaPeso(dati.pesi ?? [], oggi);
  const A = REGOLE.nutrizione.andamentoPeso;
  if (t === null) {
    return `<p class="campo__aiuto">Per calcolare la tendenza servono almeno ${A.misureMinime} misure in ${A.giorniMinimi} giorni o più.</p>`;
  }
  const segno = (n) => `${n > 0 ? '+' : ''}${num(n, 2)}`;
  const piano = dati.profilo?.completo ? pianoCalorico(dati.profilo) : null;
  const peso = dati.pesi[dati.pesi.length - 1].kg;
  const troppo = -t > peso * REGOLE.nutrizione.perditaSettimanale.massimo;
  return `
    <p><strong>Tendenza: ${segno(t)} kg a settimana</strong>${piano?.disponibile ? ` · previsto dal piano: ${segno(piano.variazioneSettimanaleKg)}` : ''}</p>
    ${troppo ? `<p class="msg msg--avviso">Stai perdendo peso più in fretta del massimo consigliato (${num(REGOLE.nutrizione.perditaSettimanale.massimo * 100)}% del peso a settimana). Mangia un po' di più e, se continua, parlane con un medico o un nutrizionista.</p>` : ''}
    ${htmlPerche(['nutrizione.andamentoPeso', 'nutrizione.perditaSettimanale'], 'Come si legge questo numero?')}`;
}

function htmlVolume(diario, scheda, oggi) {
  const v = volumeFatto(diario, lunediDi(oggi));
  const obiettivo = scheda?.volumeObiettivo?.[0] ?? REGOLE.allenamento.volumeMinimo;
  const muscoli = MUSCOLI.filter((m) => MUSCOLI_PRINCIPALI.includes(m.id));
  return `
    <section class="card">
      <h3>Serie di questa settimana</h3>
      <p class="campo__aiuto">Quante serie hai fatto davvero per ogni muscolo, da lunedì. Obiettivo: ${obiettivo}.</p>
      ${muscoli.map((m) => `
        <div class="barra-muscolo"><span>${esc(m.nome)}</span>
          <div class="macro__barra" aria-hidden="true"><span style="width:${Math.min(100, (100 * v[m.id]) / obiettivo)}%"></span></div>
          <strong>${num(v[m.id], v[m.id] % 1 ? 1 : 0)}</strong></div>`).join('')}
      ${htmlPerche(['allenamento.volumeMinimo', 'allenamento.contaSecondario'])}
    </section>`;
}

function htmlRecord(diario) {
  const record = recordPersonali(diario);
  if (!record.length) return '';
  const riga = (r) => `<li><span><strong>${esc(esercizio(r.id)?.nome ?? r.id)}</strong><small>${dataIT(r.data)}</small></span>
    <span class="record__valore"><strong>${kg(r.kg)} kg × ${r.rip}</strong>${r.massimale ? `<small>1RM stimato ${kg(r.massimale)} kg</small>` : ''}</span></li>`;
  return `
    <section class="card">
      <h3>Record personali</h3>
      <ul class="record">${record.slice(0, 5).map(riga).join('')}</ul>
      ${record.length > 5 ? `<details class="perche"><summary>Tutti i record (${record.length})</summary><ul class="record">${record.slice(5).map(riga).join('')}</ul></details>` : ''}
      ${htmlPerche(['allenamento.massimale'], 'Cos\'è il massimale stimato (1RM)?')}
    </section>`;
}

export function disegnaProgressi(contenitore) {
  const dati = leggi();
  const oggi = oggiISO();
  const pesi = dati.pesi ?? [];
  const diario = dati.diario ?? [];
  const conCarico = eserciziConCarico(diario);
  if (!conCarico.includes(esercizioScelto)) esercizioScelto = conCarico[0] ?? null;
  const inizio = periodo ? spostaData(oggi, -periodo) : '';
  const nelPeriodo = (elenco) => elenco.filter((x) => x.data >= inizio);
  const carichi = nelPeriodo(misura === 'carico' ? caricoMassimoPerSeduta(diario, esercizioScelto) : massimalePerSeduta(diario, esercizioScelto));

  contenitore.innerHTML = `
    ${htmlSegmenti('periodo', PERIODI.map((p) => ({ id: p.giorni, nome: p.nome })), periodo, 'Periodo dei grafici')}
    <div class="colonne">
    <section class="card">
      <h3>Peso corporeo</h3>
      <form data-peso novalidate>
        <div class="griglia-2">
          <div class="campo">
            <label for="p-data">Data</label>
            <input id="p-data" name="data" type="date" value="${oggi}" max="${oggi}">
          </div>
          <div class="campo">
            <label for="p-kg">Peso (kg)</label>
            <input id="p-kg" name="kg" type="text" inputmode="decimal" autocomplete="off" aria-describedby="p-errore" placeholder="es. 75,5">
          </div>
        </div>
        <span class="errore-campo" id="p-errore" role="alert"></span>
        <button type="submit" class="btn btn--blocco">Registra peso</button>
      </form>
      ${graficoSVG(nelPeriodo(pesi).map((p) => ({ data: p.data, valore: p.kg })), { titolo: 'Peso corporeo', media: nelPeriodo(mediaMobile(pesi)) })}
      ${pesi.length ? htmlTendenza(dati, oggi) : '<p class="campo__aiuto">Pesati alla stessa ora (es. al mattino, a digiuno) e guarda l\'andamento di più settimane, non il singolo giorno.</p>'}
      ${pesi.length ? `<details class="perche perche--libro"><summary>Tutte le misure (${pesi.length})</summary>
        <ul class="lista-alimenti">${[...pesi].reverse().map((p) => `<li><span>${dataIT(p.data)}</span><span><strong>${num(p.kg, 1)} kg</strong>
          <button type="button" class="btn btn--piccolo" data-elimina-peso="${esc(p.data)}" aria-label="Elimina il peso del ${dataIT(p.data)}">✕</button></span></li>`).join('')}</ul>
      </details>` : ''}
    </section>

    <section class="card">
      <h3>Carichi</h3>
      ${conCarico.length ? `
        <div class="campo">
          <label for="p-esercizio">Esercizio</label>
          <select id="p-esercizio">${conCarico.map((id) => `<option value="${esc(id)}" ${id === esercizioScelto ? 'selected' : ''}>${esc(esercizio(id)?.nome ?? id)}</option>`).join('')}</select>
        </div>
        ${htmlSegmenti('misura', [{ id: 'carico', nome: 'Carico' }, { id: 'massimale', nome: 'Massimale stimato' }], misura, 'Cosa mostrare')}
        ${carichi.length ? graficoSVG(carichi, { titolo: `${misura === 'carico' ? 'Carico massimo' : 'Massimale stimato'} ${esercizio(esercizioScelto)?.nome ?? ''}` })
          : `<p class="vuoto">${misura === 'massimale' ? `Nessuna serie da ${REGOLE.allenamento.massimale.ripetizioniMassime} ripetizioni o meno: il massimale si stima solo da quelle.` : 'Nessun dato in questo periodo.'}</p>`}`
        : '<p class="vuoto">Registra qualche allenamento nel diario per vedere i carichi.</p>'}
    </section>
    ${htmlCostanza(diario, oggi)}
    ${htmlVolume(diario, dati.scheda, oggi)}
    ${htmlRecord(diario)}
    </div>`;

  collegaGrafici(contenitore);
  const alCambio = (nome, azione) => {
    for (const b of contenitore.querySelectorAll(`[data-${nome}]`)) {
      b.addEventListener('click', () => {
        azione(b.dataset[nome]);
        disegnaProgressi(contenitore);
        contenitore.querySelector(`[data-${nome}="${b.dataset[nome]}"]`)?.focus({ preventScroll: true });
      });
    }
  };
  alCambio('periodo', (v) => { periodo = Number(v); });
  alCambio('misura', (v) => { misura = v; });

  contenitore.querySelector('[data-peso]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const valore = numeroDaTesto(f.elements.kg.value);
    if (valore === null || valore < LIMITI_PESO.min || valore > LIMITI_PESO.max) {
      contenitore.querySelector('#p-errore').textContent = `Inserisci un peso tra ${LIMITI_PESO.min} e ${LIMITI_PESO.max} kg.`;
      return;
    }
    aggiorna((d) => { d.pesi = registraPeso(d.pesi ?? [], f.elements.data.value || oggi, Math.round(valore * 10) / 10); });
    avviso('Peso registrato');
    disegnaProgressi(contenitore);
  });

  contenitore.querySelector('#p-esercizio')?.addEventListener('change', (ev) => {
    esercizioScelto = ev.target.value;
    disegnaProgressi(contenitore);
  });

  for (const b of contenitore.querySelectorAll('[data-elimina-peso]')) {
    b.addEventListener('click', async () => {
      if (!await conferma('Eliminare la misura?', `Il peso del ${dataIT(b.dataset.eliminaPeso)} verrà tolto dal grafico.`, { ok: 'Elimina', pericolo: true })) return;
      aggiorna((d) => { d.pesi = (d.pesi ?? []).filter((p) => p.data !== b.dataset.eliminaPeso); });
      disegnaProgressi(contenitore);
    });
  }
}
