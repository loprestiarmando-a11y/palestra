// diario.js — sezione Diario: avvio di un allenamento e storico.
// Le regole di progressione sono in progressione.js, la schermata dell'allenamento in corso in allenamento.js.

import { leggi, aggiorna } from './storage.js';
import { esc, kg, num, oggiISO, dataIT, avviso, conferma, nomeGiorno } from './util.js';
import { esercizio } from './data/esercizi.js';
import { prossimoGiorno, dallaPiuRecente } from './progressione.js';
import { disegnaAllenamento, iniziaAllenamento } from './allenamento.js';
import { serieFatte, riassuntoSeduta } from './statistiche.js';
import { ICONE } from './icone.js';

const SEDUTE_PER_PAGINA = 10;
let visibili = SEDUTE_PER_PAGINA;

function htmlStorico(diario) {
  if (!diario.length) return '<p class="vuoto">Nessun allenamento registrato.</p>';
  const ordinati = dallaPiuRecente(diario);
  return `${ordinati.slice(0, visibili).map((s) => {
    const fatti = s.esercizi.filter((x) => serieFatte(x).length);
    const t = riassuntoSeduta(s);
    return `
    <details class="card">
      <summary><span class="storico__testa"><span class="storico__data">${dataIT(s.data)}</span>
        <strong>${esc(nomeGiorno(s.nomeGiorno))}</strong>
        <span class="chips"><span class="chip">${fatti.length} ${fatti.length === 1 ? 'esercizio' : 'esercizi'}</span><span class="chip">${t.serie} serie</span>${t.chili ? `<span class="chip">${num(t.chili)} kg</span>` : ''}${s.durataMin ? `<span class="chip">${s.durataMin} min</span>` : ''}${s.scarico ? '<span class="chip chip--avviso">scarico</span>' : ''}</span></span></summary>
      ${fatti.map((x) => `<div class="storico__riga"><strong>${esc(esercizio(x.id)?.nome ?? x.id)}</strong>
          <span class="campo__aiuto">${serieFatte(x).map((r) => `${r.kg ? `${kg(r.kg)} kg × ` : ''}${r.rip}${x.unita === 'secondi' ? ' s' : ''}`).join(' · ')}</span></div>`).join('')}
      <button type="button" class="btn btn--pericolo" data-elimina="${esc(s.id)}">Elimina questo allenamento</button>
    </details>`;
  }).join('')}
  ${ordinati.length > visibili ? `<button type="button" class="btn btn--blocco" data-altri>Mostra altri (${ordinati.length - visibili})</button>` : ''}`;
}

export function disegnaDiario(contenitore) {
  const dati = leggi();
  const scheda = dati.scheda;
  const bozza = dati.impostazioni?.bozzaDiario;

  if (bozza) {
    disegnaAllenamento(contenitore, bozza, () => disegnaDiario(contenitore));
    return;
  }

  const diario = dati.diario ?? [];
  contenitore.innerHTML = `
    ${scheda ? `
    <form class="card card--evidenza" data-nuova>
      <span class="sopratitolo">Nuovo allenamento</span>
      <div class="campo">
        <label for="d-giorno">Quale giorno della scheda?</label>
        <select id="d-giorno" name="giorno">
          ${scheda.giorni.map((g, i) => `<option value="${i}" ${i === prossimoGiorno(diario, scheda.giorni.length) ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}
        </select>
      </div>
      <div class="campo">
        <label for="d-data">Data</label>
        <input id="d-data" name="data" type="date" value="${oggiISO()}" max="${oggiISO()}">
      </div>
      <button type="submit" class="btn btn--primario btn--grande btn--blocco">${ICONE.play}Inizia</button>
    </form>` : `
    <div class="card">
      <p>Per registrare un allenamento serve una scheda.</p>
      <a class="btn btn--primario btn--blocco" href="#scheda">Vai alla scheda</a>
    </div>`}
    <div class="titolo-sezione"><h3>Storico</h3>${diario.length ? `<span class="chip">${diario.length} ${diario.length === 1 ? 'allenamento' : 'allenamenti'}</span>` : ''}</div>
    ${htmlStorico(diario)}`;

  contenitore.querySelector('[data-nuova]')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target.elements;
    iniziaAllenamento(Number(f.giorno.value), f.data.value || oggiISO());
    disegnaDiario(contenitore);
    window.scrollTo(0, 0);
  });

  contenitore.querySelector('[data-altri]')?.addEventListener('click', () => {
    visibili += SEDUTE_PER_PAGINA;
    disegnaDiario(contenitore);
  });

  for (const b of contenitore.querySelectorAll('[data-elimina]')) {
    b.addEventListener('click', async () => {
      if (!await conferma('Eliminare l\'allenamento?', 'Verrà tolto dal diario e dai grafici.', { ok: 'Elimina', pericolo: true })) return;
      aggiorna((d) => { d.diario = d.diario.filter((s) => s.id !== b.dataset.elimina); });
      avviso('Allenamento eliminato');
      disegnaDiario(contenitore);
    });
  }
}
