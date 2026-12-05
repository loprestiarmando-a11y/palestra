// immagini.js — disegni del movimento (inizio e fine) degli esercizi,
// solo dove ne esiste uno con licenza libera (vedi data/immagini.js).

import { esc } from './util.js';
import { IMMAGINI } from './data/immagini.js';

/** Percorso del file di un disegno (n = 1 inizio, 2 fine). */
export function fileImmagine(id, n) {
  return `img/esercizi/${id}-${n}.png`;
}

/** Disegni del movimento (inizio e fine) con autore e licenza, se disponibili. */
export function fotoEsercizio(id) {
  const info = IMMAGINI[id];
  if (!info) return '';
  return `
    <figure class="foto-esercizio">
      <div class="foto-esercizio__coppia">
        ${info.immagini.map((im, i) => `
          <div>
            <img src="./${fileImmagine(id, i + 1)}" alt="${esc(`${info.nome}: posizione di ${im.posizione}`)}" loading="lazy" width="${im.larghezza}" height="${im.altezza}">
            <span>${im.posizione === 'inizio' ? 'Inizio' : 'Fine'}</span>
          </div>`).join('')}
      </div>
      <figcaption class="campo__aiuto">Disegni: ${esc(info.autore)}, licenza
        <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.it" target="_blank" rel="noopener">${esc(info.licenza)}</a>
        (<a href="${esc(info.immagini[0].pagina)}" target="_blank" rel="noopener">originale</a>)</figcaption>
    </figure>`;
}
