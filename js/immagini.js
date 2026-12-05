// immagini.js — immagini degli esercizi:
// 1) mappaMuscoli(e): sagoma del corpo (davanti e dietro) con i muscoli lavorati colorati, generata dai dati;
// 2) fotoEsercizio(id): immagine del movimento, solo dove ne esiste una con licenza libera (vedi data/immagini.js).

import { esc } from './util.js';
import { MUSCOLI } from './data/esercizi.js';
import { IMMAGINI } from './data/immagini.js';

// Forme dei muscoli sulla sagoma (coordinate in un riquadro 300×200; davanti a sinistra, dietro a destra)
const FORME = {
  petto: ['<ellipse cx="62" cy="52" rx="9" ry="8"/>', '<ellipse cx="78" cy="52" rx="9" ry="8"/>'],
  spalle: ['<circle cx="44" cy="45" r="6"/>', '<circle cx="96" cy="45" r="6"/>', '<circle cx="194" cy="45" r="6"/>', '<circle cx="246" cy="45" r="6"/>'],
  bicipiti: ['<ellipse cx="43" cy="64" rx="5" ry="11"/>', '<ellipse cx="97" cy="64" rx="5" ry="11"/>'],
  addome: ['<rect x="63" y="64" width="14" height="30" rx="4"/>'],
  quadricipiti: ['<ellipse cx="61" cy="122" rx="6" ry="19"/>', '<ellipse cx="79" cy="122" rx="6" ry="19"/>'],
  dorsali: ['<path d="M204 48 L218 52 L218 82 L208 78 Z"/>', '<path d="M236 48 L222 52 L222 82 L232 78 Z"/>'],
  tricipiti: ['<ellipse cx="193" cy="64" rx="5" ry="11"/>', '<ellipse cx="247" cy="64" rx="5" ry="11"/>'],
  glutei: ['<ellipse cx="212" cy="100" rx="9" ry="8"/>', '<ellipse cx="228" cy="100" rx="9" ry="8"/>'],
  femorali: ['<ellipse cx="211" cy="127" rx="6" ry="16"/>', '<ellipse cx="229" cy="127" rx="6" ry="16"/>'],
  polpacci: ['<ellipse cx="211" cy="158" rx="5" ry="12"/>', '<ellipse cx="229" cy="158" rx="5" ry="12"/>'],
};

const CORPO = `
  <circle cx="70" cy="22" r="12"/><rect x="52" y="37" width="36" height="62" rx="9"/>
  <rect x="37" y="40" width="13" height="58" rx="6"/><rect x="90" y="40" width="13" height="58" rx="6"/>
  <rect x="54" y="99" width="14" height="80" rx="6"/><rect x="72" y="99" width="14" height="80" rx="6"/>
  <circle cx="220" cy="22" r="12"/><rect x="202" y="37" width="36" height="62" rx="9"/>
  <rect x="187" y="40" width="13" height="58" rx="6"/><rect x="240" y="40" width="13" height="58" rx="6"/>
  <rect x="204" y="99" width="14" height="80" rx="6"/><rect x="222" y="99" width="14" height="80" rx="6"/>`;

const nome = (id) => MUSCOLI.find((m) => m.id === id)?.nome ?? id;

/** SVG con i muscoli dell'esercizio colorati (principali pieni, secondari chiari) e legenda testuale. */
export function mappaMuscoli(e) {
  const descr = `Muscoli principali: ${e.primari.map(nome).join(', ')}${e.secondari.length ? `; secondari: ${e.secondari.map(nome).join(', ')}` : ''}`;
  const forme = (ids) => ids.flatMap((m) => FORME[m] ?? []).join('');
  return `
    <figure class="mappa">
      <svg viewBox="0 0 300 200" role="img" aria-label="${esc(descr)}">
        <g class="mappa__corpo">${CORPO}</g>
        <g class="mappa__secondario">${forme(e.secondari)}</g>
        <g class="mappa__primario">${forme(e.primari)}</g>
        <text x="70" y="196" text-anchor="middle" class="mappa__testo">davanti</text>
        <text x="220" y="196" text-anchor="middle" class="mappa__testo">dietro</text>
      </svg>
      <figcaption class="mappa__legenda">
        <span><i class="mappa__punto mappa__punto--primario"></i>Principali: ${esc(e.primari.map(nome).join(', '))}</span>
        ${e.secondari.length ? `<span><i class="mappa__punto mappa__punto--secondario"></i>Secondari: ${esc(e.secondari.map(nome).join(', '))}</span>` : ''}
      </figcaption>
    </figure>`;
}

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
