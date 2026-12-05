// perche.js — il riquadro "Perché?": spiega una scelta con le regole della knowledge base e le loro fonti.
// Il testo viene dai dati (data/linee-guida.json): nessuna intelligenza artificiale decide o scrive i numeri.

import { regola, fonte, LINEE_GUIDA, ETICHETTE_AFFIDABILITA } from './regole.js';
import { esc } from './util.js';

const SIMBOLO = { verificato: '✅', scelta: '🟡', debole: '⚠️', pratico: '🔧' };

function valoreLeggibile(v) {
  if (Array.isArray(v)) return v.map((x) => String(x).replace('.', ',')).join('–');
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}: ${valoreLeggibile(x)}`).join(' · ');
  return String(v).replace('.', ',');
}

function htmlFonte(chiave) {
  const f = fonte(chiave);
  if (!f) return '';
  const testo = `${esc(f.autori.split(',')[0])} (${f.anno}). ${esc(f.titolo)}. ${esc(f.rivista)}.`;
  const link = f.link || (f.doi ? `https://doi.org/${f.doi}` : '');
  return `<li>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${testo}</a>` : testo}</li>`;
}

/** Una regola spiegata: testo, valore, affidabilità e fonti. */
export function htmlRegola(r, { conValore = false } = {}) {
  if (!r) return '';
  return `
    <div class="regola">
      <p>${esc(r.spiegazione)}</p>
      ${conValore ? `<p class="campo__aiuto"><strong>Valore:</strong> ${esc(valoreLeggibile(r.valore))} ${esc(r.unita)} · <strong>Per:</strong> ${esc(r.siApplicaA)}</p>` : ''}
      <p class="campo__aiuto">${SIMBOLO[r.affidabilita]} ${esc(ETICHETTE_AFFIDABILITA[r.affidabilita])}</p>
      ${r.fonti.length ? `<ul class="fonti">${r.fonti.map(htmlFonte).join('')}</ul>` : ''}
    </div>`;
}

/** Riquadro apribile "Perché?" con le regole indicate (senza doppioni). */
export function htmlPerche(ids, titolo = 'Perché?') {
  const regole = [...new Map((ids ?? []).map((id) => regola(id)).filter(Boolean).map((r) => [r.id, r])).values()];
  if (!regole.length) return '';
  return `
    <details class="perche">
      <summary>${esc(titolo)}</summary>
      ${regole.map((r) => htmlRegola(r)).join('')}
    </details>`;
}

/** Elenco completo delle regole e delle fonti (pagina "Regole e fonti"). */
export function htmlTutteLeRegole() {
  const gruppi = { allenamento: 'Allenamento', nutrizione: 'Nutrizione', salute: 'Salute' };
  return `
    <p class="campo__aiuto">Tutti i numeri usati dall'app, con la fonte. Versione ${esc(LINEE_GUIDA.versione)}, aggiornata il ${esc(LINEE_GUIDA.aggiornato)}.
      Legenda: ✅ confermato dalla fonte · 🟡 scelta dentro le indicazioni della fonte · ⚠️ evidenza debole · 🔧 dato pratico.</p>
    ${Object.entries(gruppi).map(([chiave, nome]) => `
      <h4>${nome}</h4>
      ${LINEE_GUIDA.regole.filter((r) => r.id.startsWith(`${chiave}.`)).map((r) => `
        <details class="perche">
          <summary>${SIMBOLO[r.affidabilita]} <code>${esc(r.id.split('.').slice(1).join(' › '))}</code></summary>
          ${htmlRegola(r, { conValore: true })}
        </details>`).join('')}`).join('')}`;
}
