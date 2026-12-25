// catalogo.js — catalogo di tutti gli esercizi, con ricerca e filtro per muscolo,
// e il blocco "come si esegue" usato anche dalla scheda e dall'allenamento.

import { leggi } from './storage.js';
import { esc } from './util.js';
import { ESERCIZI, MUSCOLI, esercizio } from './data/esercizi.js';
import { PASSI } from './data/passi-esercizi.js';
import { ATTREZZI, ZONE_DOLORE, nomeDi } from './data/opzioni.js';
import { esercizioAdatto } from './motore-scheda.js';
import { fotoEsercizio } from './immagini.js';

/** Disegni, passaggi ed errori da evitare di un esercizio. */
export function htmlEsecuzione(id) {
  const e = esercizio(id);
  if (!e) return '';
  return `
    ${fotoEsercizio(id)}
    <p><strong>Come si esegue</strong></p>
    <ol class="passi-esecuzione">${(PASSI[id] ?? [e.descrizione]).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <p><strong>Errori da evitare</strong></p>
    <ul>${e.errori.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
}

/** Toglie accenti e maiuscole, così "Più" e "piu" si trovano a vicenda. */
function semplice(testo) {
  return testo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Esercizi che contengono tutte le parole cercate (nome, muscoli o attrezzi) e lavorano il muscolo scelto. */
export function cercaEsercizi({ testo = '', muscolo = '', profilo = null } = {}) {
  const parole = semplice(testo).split(/\s+/).filter(Boolean);
  return ESERCIZI.filter((e) => {
    if (muscolo && !e.primari.includes(muscolo)) return false;
    if (profilo && !esercizioAdatto(e, profilo)) return false;
    const dove = semplice([e.nome, ...e.primari, ...e.attrezzi.map((a) => nomeDi(ATTREZZI, a))].join(' '));
    return parole.every((p) => dove.includes(p));
  });
}

const filtro = { testo: '', muscolo: '', soloAdatti: false };

function htmlVoce(e) {
  const nomi = (ids) => ids.map((m) => nomeDi(MUSCOLI, m)).join(', ');
  return `
    <details class="esercizio" data-id="${e.id}">
      <summary>
        <span class="esercizio__testo">
          <span class="esercizio__nome">${esc(e.nome)}</span>
          <span class="chips"><span class="chip chip--primario">${esc(nomi(e.primari))}</span>
            <span class="chip">${esc(e.attrezzi.map((a) => nomeDi(ATTREZZI, a)).join(' + '))}</span></span>
        </span>
      </summary>
      <div class="esercizio__dettagli" data-dettagli></div>
    </details>`;
}

function htmlDettagli(e) {
  const nomi = (ids) => ids.map((m) => nomeDi(MUSCOLI, m)).join(', ');
  return `
    ${htmlEsecuzione(e.id)}
    ${e.secondari.length ? `<p class="campo__aiuto"><strong>Lavorano anche:</strong> ${esc(nomi(e.secondari))}</p>` : ''}
    ${e.articolazioni.length ? `<p class="campo__aiuto"><strong>Zone sollecitate:</strong> ${esc(e.articolazioni.map((z) => nomeDi(ZONE_DOLORE, z)).join(', '))}. Con un dolore qui l'app lo esclude dalla scheda.</p>` : ''}
    ${e.alternative.length ? `<p class="campo__aiuto"><strong>Simili:</strong> ${esc(e.alternative.map((a) => esercizio(a).nome).join(', '))}</p>` : ''}`;
}

export function disegnaCatalogo(contenitore) {
  const profilo = leggi().profilo;
  contenitore.innerHTML = `
    <div class="card">
      <div class="campo">
        <label for="c-testo">Cerca</label>
        <input id="c-testo" type="search" placeholder="es. panca, manubri, glutei" value="${esc(filtro.testo)}" autocomplete="off">
      </div>
      <div class="campo">
        <label for="c-muscolo">Muscolo</label>
        <select id="c-muscolo"><option value="">Tutti</option>
          ${MUSCOLI.map((m) => `<option value="${m.id}" ${filtro.muscolo === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select>
      </div>
      ${profilo?.completo ? `<label class="scelta"><input type="checkbox" id="c-adatti" ${filtro.soloAdatti ? 'checked' : ''}><span>Solo adatti a me<small>Con i miei attrezzi e senza le zone doloranti</small></span></label>` : ''}
    </div>
    <p class="campo__aiuto" role="status" data-quanti></p>
    <div class="card" data-elenco></div>`;

  const elenco = contenitore.querySelector('[data-elenco]');
  const aggiornaElenco = () => {
    const trovati = cercaEsercizi({ ...filtro, profilo: filtro.soloAdatti && profilo?.completo ? profilo : null });
    contenitore.querySelector('[data-quanti]').textContent = `${trovati.length} ${trovati.length === 1 ? 'esercizio' : 'esercizi'}`;
    elenco.innerHTML = trovati.map(htmlVoce).join('') || '<p class="vuoto">Nessun esercizio trovato: prova con meno parole.</p>';
  };
  // i dettagli (con i disegni) si creano solo quando si apre l'esercizio: la pagina resta leggera
  elenco.addEventListener('toggle', (ev) => {
    const box = ev.target.querySelector?.('[data-dettagli]');
    if (ev.target.open && box && !box.innerHTML) box.innerHTML = htmlDettagli(esercizio(ev.target.dataset.id));
  }, true);
  contenitore.querySelector('#c-testo').addEventListener('input', (ev) => { filtro.testo = ev.target.value; aggiornaElenco(); });
  contenitore.querySelector('#c-muscolo').addEventListener('change', (ev) => { filtro.muscolo = ev.target.value; aggiornaElenco(); });
  contenitore.querySelector('#c-adatti')?.addEventListener('change', (ev) => { filtro.soloAdatti = ev.target.checked; aggiornaElenco(); });
  aggiornaElenco();
}
