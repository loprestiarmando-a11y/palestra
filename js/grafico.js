// grafico.js — grafici a linea disegnati a mano in SVG (nessuna libreria) e pagina "Progressi".

import { leggi, aggiorna } from './storage.js';
import { esc, num, oggiISO, dataIT, avviso } from './util.js';
import { esercizio } from './data/esercizi.js';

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

export function graficoSVG(dati, { unita = 'kg', titolo = '' } = {}) {
  const misure = { larghezza: 340, altezza: 200, sx: 40, dx: 12, su: 12, giu: 28 };
  const { larghezza, altezza, sx, dx, su, giu } = misure;
  if (!dati.length) return '<p class="vuoto">Ancora nessun dato da mostrare.</p>';
  const { punti, scala } = calcolaPunti(dati, misure);
  const yDi = (v) => su + (altezza - su - giu) * (1 - (v - scala.min) / (scala.max - scala.min));
  const tacche = [0, 0.5, 1].map((f) => scala.min + f * (scala.max - scala.min));
  const linea = punti.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const primo = punti[0];
  const ultimo = punti[punti.length - 1];
  const descrizione = `${titolo}: ${punti.length} misure, da ${num(primo.valore, 1)} a ${num(ultimo.valore, 1)} ${unita}`;
  return `
    <svg class="grafico" viewBox="0 0 ${larghezza} ${altezza}" role="img" aria-label="${esc(descrizione)}">
      ${tacche.map((v) => `
        <line x1="${sx}" x2="${larghezza - dx}" y1="${yDi(v).toFixed(1)}" y2="${yDi(v).toFixed(1)}" class="grafico__griglia"/>
        <text x="${sx - 6}" y="${(yDi(v) + 4).toFixed(1)}" text-anchor="end" class="grafico__testo">${num(v, v % 1 ? 1 : 0)}</text>`).join('')}
      <text x="${sx}" y="${altezza - 8}" class="grafico__testo">${dataIT(primo.data).slice(0, 5)}</text>
      ${punti.length > 1 ? `<text x="${larghezza - dx}" y="${altezza - 8}" text-anchor="end" class="grafico__testo">${dataIT(ultimo.data).slice(0, 5)}</text>` : ''}
      ${punti.length > 1 ? `<path d="${linea} L${ultimo.x.toFixed(1)},${altezza - giu} L${primo.x.toFixed(1)},${altezza - giu} Z" class="grafico__area"/>` : ''}
      <path d="${linea}" class="grafico__linea"/>
      ${punti.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" class="grafico__punto"><title>${dataIT(p.data)}: ${num(p.valore, p.valore % 1 ? 1 : 0)} ${unita}</title></circle>`).join('')}
    </svg>
    <div class="stat-griglia">
      <div class="stat"><span class="stat__etichetta">Ultimo</span><span class="stat__valore">${num(ultimo.valore, ultimo.valore % 1 ? 1 : 0)}<small>${unita}</small></span><span class="stat__nota">${dataIT(ultimo.data).slice(0, 5)}</span></div>
      <div class="stat"><span class="stat__etichetta">Variazione</span><span class="stat__valore">${punti.length > 1 ? `${ultimo.valore - primo.valore > 0 ? '+' : ''}${num(ultimo.valore - primo.valore, 1)}` : '—'}<small>${punti.length > 1 ? unita : ''}</small></span><span class="stat__nota">dal ${dataIT(primo.data).slice(0, 5)}</span></div>
      <div class="stat"><span class="stat__etichetta">Misure</span><span class="stat__valore">${punti.length}</span><span class="stat__nota">in totale</span></div>
    </div>`;
}

// =====================================================================
// Pagina Progressi
// =====================================================================

let esercizioScelto = null;

export function disegnaProgressi(contenitore) {
  const dati = leggi();
  const pesi = dati.pesi ?? [];
  const diario = dati.diario ?? [];
  const conCarico = eserciziConCarico(diario);
  if (!conCarico.includes(esercizioScelto)) esercizioScelto = conCarico[0] ?? null;

  contenitore.innerHTML = `
    <section class="card">
      <span class="sopratitolo">Andamento</span>
      <h3>Peso corporeo</h3>
      <form class="griglia-2" data-peso>
        <div class="campo">
          <label for="p-data">Data</label>
          <input id="p-data" name="data" type="date" value="${oggiISO()}" max="${oggiISO()}">
        </div>
        <div class="campo">
          <label for="p-kg">Peso (kg)</label>
          <input id="p-kg" name="kg" type="text" inputmode="decimal" placeholder="es. 75,5">
        </div>
        <span class="errore-campo" data-errore-peso style="grid-column:1/-1"></span>
        <button type="submit" class="btn btn--primario" style="grid-column:1/-1">Registra peso</button>
      </form>
      <p class="campo__aiuto">Consiglio: pesati alla stessa ora (es. al mattino, a digiuno) e guarda l'andamento di più settimane, non il singolo giorno.</p>
      ${graficoSVG(pesi.map((p) => ({ data: p.data, valore: p.kg })), { titolo: 'Peso corporeo' })}
      ${pesi.length ? `<details><summary class="campo__aiuto">Tutte le misure (${pesi.length})</summary>
        <ul class="lista-alimenti">${[...pesi].reverse().map((p) => `<li><span>${dataIT(p.data)}</span><span><strong>${num(p.kg, 1)} kg</strong>
          <button type="button" class="btn btn--piccolo" data-elimina-peso="${p.data}" aria-label="Elimina il peso del ${dataIT(p.data)}">✕</button></span></li>`).join('')}</ul>
      </details>` : ''}
    </section>

    <section class="card">
      <span class="sopratitolo">Forza</span>
      <h3>Carichi</h3>
      ${conCarico.length ? `
        <div class="campo">
          <label for="p-esercizio">Esercizio</label>
          <select id="p-esercizio">${conCarico.map((id) => `<option value="${id}" ${id === esercizioScelto ? 'selected' : ''}>${esc(esercizio(id)?.nome ?? id)}</option>`).join('')}</select>
        </div>
        ${graficoSVG(caricoMassimoPerSeduta(diario, esercizioScelto), { titolo: `Carico massimo ${esercizio(esercizioScelto)?.nome ?? ''}` })}`
        : '<p class="vuoto">Registra qualche allenamento nel diario per vedere i carichi.</p>'}
    </section>`;

  contenitore.querySelector('[data-peso]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const kg = Number(String(f.elements.kg.value).replace(',', '.'));
    const errore = contenitore.querySelector('[data-errore-peso]');
    if (!Number.isFinite(kg) || kg < 30 || kg > 300) {
      errore.textContent = 'Inserisci un peso tra 30 e 300 kg.';
      return;
    }
    aggiorna((d) => { d.pesi = registraPeso(d.pesi ?? [], f.elements.data.value || oggiISO(), Math.round(kg * 10) / 10); });
    avviso('Peso registrato');
    disegnaProgressi(contenitore);
  });

  contenitore.querySelector('#p-esercizio')?.addEventListener('change', (ev) => {
    esercizioScelto = ev.target.value;
    disegnaProgressi(contenitore);
  });

  for (const b of contenitore.querySelectorAll('[data-elimina-peso]')) {
    b.addEventListener('click', () => {
      if (!confirm(`Eliminare il peso del ${dataIT(b.dataset.eliminaPeso)}?`)) return;
      aggiorna((d) => { d.pesi = (d.pesi ?? []).filter((p) => p.data !== b.dataset.eliminaPeso); });
      disegnaProgressi(contenitore);
    });
  }
}
