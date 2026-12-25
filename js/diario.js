// diario.js — sezione Diario: avvio di un allenamento e storico.
// Le regole di progressione sono in progressione.js, la schermata dell'allenamento in corso in allenamento.js.

import { leggi, aggiorna } from './storage.js';
import { esc, kg, num, oggiISO, dataIT, avviso, conferma, nomeGiorno } from './util.js';
import { esercizio } from './data/esercizi.js';
import { prossimoGiorno, dallaPiuRecente } from './progressione.js';
import {
  disegnaAllenamento, iniziaAllenamento, modificaAllenamento, motivoBlocco, rimastoAperto, continuaOggi, concludi, eliminaBozza,
} from './allenamento.js';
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
      <div class="riga-pulsanti">
        <button type="button" class="btn" data-modifica="${esc(s.id)}">Correggi</button>
        <button type="button" class="btn btn--pericolo" data-elimina="${esc(s.id)}">Elimina</button>
      </div>
    </details>`;
  }).join('')}
  ${ordinati.length > visibili ? `<button type="button" class="btn btn--blocco" data-altri>Mostra altri (${ordinati.length - visibili})</button>` : ''}`;
}

const HTML_BLOCCO = {
  salute: `
    <div class="msg msg--errore">
      <p><strong>Per sicurezza non puoi iniziare un allenamento.</strong></p>
      <p>Dalle tue risposte sulla salute serve prima il parere di un medico. Quando avrai il via libera, aggiorna le risposte nel profilo. Il diario resta qui sotto.</p>
      <a class="btn btn--blocco" href="#profilo">Vai al profilo</a>
    </div>`,
  dolori: `
    <div class="msg msg--avviso">
      <p><strong>La scheda va aggiornata prima di allenarti.</strong></p>
      <p>Hai segnalato un dolore dopo averla creata: contiene ancora esercizi che caricano quella zona.</p>
      <a class="btn btn--primario btn--blocco" href="#scheda">Aggiorna la scheda</a>
    </div>`,
};

/** Allenamento a metà che non si può (o non conviene) riprendere così com'è: si decide cosa farne. */
function disegnaBozzaFerma(contenitore, bozza, bloccato) {
  const fatte = bozza.esercizi.reduce((t, x) => t + serieFatte(x).length, 0);
  contenitore.innerHTML = `
    ${bloccato ? HTML_BLOCCO.salute : ''}
    <section class="card card--evidenza">
      <span class="sopratitolo">Allenamento del ${dataIT(bozza.data)}</span>
      <p class="titolo-grande">${esc(nomeGiorno(bozza.nomeGiorno))}: rimasto aperto</p>
      <p>${fatte === 0 ? 'Non c\'è nessuna serie segnata.' : `Serie segnate: ${fatte}.`}</p>
      <div class="riga-pulsanti">
        ${fatte ? `<button type="button" class="btn btn--primario" data-ferma="salva">Salva com'era</button>` : ''}
        ${bloccato ? '' : '<button type="button" class="btn" data-ferma="continua">Continua oggi</button>'}
        <button type="button" class="btn btn--pericolo" data-ferma="elimina">Elimina</button>
      </div>
    </section>`;
  const poi = () => disegnaDiario(contenitore);
  const azioni = {
    salva: () => concludi(bozza, poi),
    continua: () => { continuaOggi(bozza); poi(); },
    elimina: async () => {
      if (fatte && !await conferma('Eliminare questo allenamento?', 'Le serie segnate andranno perse.', { ok: 'Elimina', pericolo: true })) return;
      eliminaBozza();
      poi();
    },
  };
  for (const b of contenitore.querySelectorAll('[data-ferma]')) b.addEventListener('click', () => azioni[b.dataset.ferma]());
}

export function disegnaDiario(contenitore) {
  const dati = leggi();
  const scheda = dati.scheda;
  const bozza = dati.impostazioni?.bozzaDiario;

  const blocco = motivoBlocco(dati);
  // chi corregge un allenamento già fatto non si sta allenando: il blocco non serve
  if (bozza && !bozza.modificaId && (blocco === 'salute' || rimastoAperto(bozza))) {
    disegnaBozzaFerma(contenitore, bozza, blocco === 'salute');
    return;
  }
  if (bozza) {
    disegnaAllenamento(contenitore, bozza, () => disegnaDiario(contenitore));
    return;
  }

  const diario = dati.diario ?? [];
  contenitore.innerHTML = `
    ${blocco ? HTML_BLOCCO[blocco] : scheda ? `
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

  for (const b of contenitore.querySelectorAll('[data-modifica]')) {
    b.addEventListener('click', () => {
      modificaAllenamento(b.dataset.modifica);
      disegnaDiario(contenitore);
      window.scrollTo(0, 0);
    });
  }

  for (const b of contenitore.querySelectorAll('[data-elimina]')) {
    b.addEventListener('click', async () => {
      if (!await conferma('Eliminare l\'allenamento?', 'Verrà tolto dal diario e dai grafici.', { ok: 'Elimina', pericolo: true })) return;
      aggiorna((d) => { d.diario = d.diario.filter((s) => s.id !== b.dataset.elimina); });
      avviso('Allenamento eliminato');
      disegnaDiario(contenitore);
    });
  }
}
