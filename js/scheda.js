// scheda.js — pagina "Scheda": mostra la scheda salvata, permette di rigenerarla e sostituire esercizi.
// Ogni scelta ha il suo "Perché?" con la regola e la fonte (dalla knowledge base).

import { leggi, aggiorna, VERSIONE_MOTORE } from './storage.js';
import { esc, oggiISO, avviso, num, conferma, nomeGiorno } from './util.js';
import {
  generaScheda, sostituti, parametri, settimanaDelCiclo, eScarico, eserciziScarico, MUSCOLI_PRINCIPALI, durataSeduta, volumeSettimanale,
} from './motore-scheda.js';
import { esercizio, MUSCOLI, ESERCIZI_EQUILIBRIO } from './data/esercizi.js';
import { bloccoSicurezza } from './sicurezza.js';
import { htmlPerche } from './perche.js';
import { htmlEsecuzione } from './catalogo.js';
import { prossimoGiorno } from './progressione.js';
import { iniziaAllenamento } from './allenamento.js';
import { ICONE } from './icone.js';

/** Crea e salva una scheda nuova per il profilo (se lo screening di sicurezza lo permette). */
export function creaESalvaScheda(profilo) {
  const scheda = { ...generaScheda(profilo, { oggi: oggiISO() }), profiloAggiornatoIl: profilo.aggiornatoIl ?? null };
  if (scheda.bloccata) return scheda;
  aggiorna((d) => { d.scheda = scheda; });
  return scheda;
}

function testoRipetizioni(x) {
  const unita = x.unita === 'secondi' ? 's' : 'rip.';
  return `${x.serie} × ${x.ripMin}–${x.ripMax} ${unita}`;
}

function htmlEsercizio(x, indiceGiorno, indice, profilo) {
  const e = esercizio(x.id);
  if (!e) return '';
  // le schede create prima della v2 non hanno l'elenco delle regole: lo si ricalcola
  const regole = x.regole ?? parametri(x.ruolo, profilo, e).regole;
  return `
    <details class="esercizio">
      <summary>
        <span class="esercizio__numero${x.ruolo === 'fondamentale' ? ' esercizio__numero--principale' : ''}">${indice + 1}</span>
        <span class="esercizio__testo">
          <span class="esercizio__nome">${esc(e.nome)}${x.ruolo === 'fondamentale' ? '<span class="etichetta-ruolo">principale</span>' : ''}</span>
          <span class="chips">
            <span class="chip chip--primario">${testoRipetizioni(x)}</span>
            <span class="chip">RIR ${x.rir}</span>
            <span class="chip">${ICONE.orologio}${num(x.recupero)} s</span>
          </span>
        </span>
      </summary>
      <div class="esercizio__dettagli">
        ${htmlEsecuzione(x.id)}
        <p class="campo__aiuto">RIR ${x.rir} = fermati quando senti di poter fare ancora circa ${x.rir} ripetizioni ben eseguite.</p>
        ${htmlPerche(regole, 'Perché queste serie, ripetizioni e recuperi?')}
        <div class="riga-pulsanti">
          <button type="button" class="btn" data-sostituisci="${indiceGiorno}:${indice}">Sostituisci esercizio</button>
        </div>
        <div data-scelte-sostituto="${indiceGiorno}:${indice}"></div>
      </div>
    </details>`;
}

function htmlBlocco(motivi) {
  return `
    <div class="msg msg--errore">
      <p><strong>Per sicurezza l'app non prepara una scheda.</strong></p>
      <p>Nel questionario hai risposto "sì" a:</p>
      <ul>${motivi.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
      <p>Parlane con il tuo medico (o un medico dello sport) prima di iniziare. Quando avrai il via libera, aggiorna le risposte nel profilo.</p>
      <a class="btn btn--blocco" href="#profilo">Vai al profilo</a>
    </div>
    <p class="campo__aiuto">Il controllo è ispirato al questionario internazionale
      <a href="https://eparmedx.com/" target="_blank" rel="noopener">PAR-Q+</a>: con questi segnali serve una valutazione medica prima di iniziare un programma di esercizio.</p>`;
}

function htmlAerobica(scheda) {
  const a = scheda.aerobica;
  if (!a) return '';
  return `
    <section class="card">
      <h3>Attività aerobica</h3>
      <p>Oltre ai pesi: <strong>${a.moderata[0]}–${a.moderata[1]} minuti a settimana</strong> di attività moderata (camminata veloce, bici, nuoto tranquillo),
        oppure ${a.vigorosa[0]}–${a.vigorosa[1]} minuti di attività vigorosa (corsa, bici in salita).</p>
      ${scheda.giorniSenzaPesi > 0
        ? `<p class="campo__aiuto">Hai indicato ${scheda.giorniPesi + scheda.giorniSenzaPesi} giorni: ${scheda.giorniPesi} con i pesi e ${scheda.giorniSenzaPesi} da dedicare all'attività aerobica o al recupero.</p>`
        : '<p class="campo__aiuto">Puoi farla nei giorni senza pesi o dopo la seduta.</p>'}
      ${htmlPerche(scheda.perche?.aerobica)}
    </section>`;
}

function htmlEquilibrio(scheda) {
  const eq = scheda.equilibrio;
  if (!eq) return '';
  return `
    <section class="card">
      <h3>Equilibrio</h3>
      <p>Almeno <strong>${eq.giorni} giorni a settimana</strong>, anche a casa (5–10 minuti). Tieniti sempre vicino a un appoggio sicuro.</p>
      ${ESERCIZI_EQUILIBRIO.filter((e) => eq.esercizi.includes(e.id)).map((e, i) => `
        <details class="esercizio">
          <summary><span class="esercizio__numero">${i + 1}</span><span class="esercizio__testo"><span class="esercizio__nome">${esc(e.nome)}</span><span class="esercizio__dati">${esc(e.durata)}</span></span></summary>
          <ol class="passi-esecuzione">${e.passi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
        </details>`).join('')}
      ${htmlPerche(scheda.perche?.equilibrio)}
    </section>`;
}

/** Card in evidenza con il prossimo allenamento (quello dopo l'ultimo registrato nel diario). */
function htmlProssimo(scheda, dati, scarico) {
  const bozza = dati.impostazioni?.bozzaDiario;
  const ig = bozza ? bozza.giorno : prossimoGiorno(dati.diario ?? [], scheda.giorni.length);
  const g = scheda.giorni[ig];
  if (!g) return '';
  const esercizi = scarico ? eserciziScarico(g.esercizi) : g.esercizi;
  return `
    <section class="card card--evidenza">
      <span class="sopratitolo">${bozza ? 'Allenamento in corso' : 'Prossimo allenamento'}</span>
      <p class="titolo-grande">${esc(nomeGiorno(g.nome))}</p>
      <div class="chips">
        <span class="chip">${ICONE.orologio}circa ${Math.round(durataSeduta(esercizi))} min</span>
        <span class="chip">${ICONE.lista}${esercizi.length} esercizi</span>
        <span class="chip">${ICONE.serie}${esercizi.reduce((t, x) => t + x.serie, 0)} serie</span>
        ${scarico ? '<span class="chip chip--avviso">scarico</span>' : ''}
      </div>
      <div class="riga-pulsanti">
        <button type="button" class="btn btn--primario btn--grande btn--blocco" data-azione="inizia" data-giorno="${ig}">
          ${ICONE.play}${bozza ? 'Continua allenamento' : 'Inizia allenamento'}
        </button>
      </div>
      <p class="campo__aiuto" style="margin:8px 0 0"><a href="#giorno-${ig}" data-azione="vedi">Vedi gli esercizi</a></p>
    </section>`;
}

export function disegnaScheda(contenitore) {
  const dati = leggi();
  const profilo = dati.profilo;

  if (!profilo?.completo) {
    contenitore.innerHTML = `
      <div class="card">
        <p>Per creare la scheda compila prima il tuo profilo.</p>
        <a class="btn btn--primario btn--blocco" href="#profilo">Compila il profilo</a>
      </div>`;
    return;
  }

  // Screening di sicurezza: nessuna scheda con segnali di rischio
  const blocco = bloccoSicurezza(profilo);
  if (blocco.bloccato) {
    contenitore.innerHTML = htmlBlocco(blocco.motivi);
    return;
  }

  let scheda = dati.scheda;
  if (!scheda) scheda = creaESalvaScheda(profilo);

  const profiloCambiato = (scheda.profiloAggiornatoIl ?? null) !== (profilo.aggiornatoIl ?? null);
  const motoreVecchio = (scheda.versioneMotore ?? 1) < VERSIONE_MOTORE;
  const settimana = settimanaDelCiclo(scheda.inizioCiclo, oggiISO());
  const scarico = eScarico(settimana);
  const perche = scheda.perche ?? {};

  contenitore.innerHTML = `
    ${motoreVecchio || profiloCambiato ? `<div class="msg msg--avviso">
        ${motoreVecchio
          ? 'L\'app ora sceglie meglio gli esercizi: se hai pesi o macchine, come principali usa quelli a cui puoi aggiungere carico un po\' alla volta. Il diario resta.'
          : 'Hai modificato il profilo dopo aver creato questa scheda.'}
        <div class="riga-pulsanti"><button type="button" class="btn btn--primario" data-azione="rigenera-subito">Aggiorna la scheda</button></div></div>` : ''}
    ${htmlProssimo(scheda, dati, scarico)}
    <div class="card">
      <span class="sopratitolo">Ciclo di ${scheda.ciclo.settimane} settimane</span>
      <p class="riepilogo-scheda"><strong>Settimana ${settimana} di ${scheda.ciclo.settimane}</strong>${scarico ? ' — <span class="testo-avviso">settimana di scarico</span>' : ''}</p>
      <div class="ciclo" aria-hidden="true">${Array.from({ length: scheda.ciclo.settimane }, (_, i) => {
        const n = i + 1;
        const classi = [n < settimana ? 'fatta' : '', n === settimana ? 'attuale' : '', eScarico(n) ? 'scarico' : ''].filter(Boolean).join(' ');
        return `<span class="${classi}"></span>`;
      }).join('')}</div>
      <p class="campo__aiuto">${scheda.giorni.length} allenamenti con i pesi a settimana · fino a ${scheda.durataMax} minuti.
        ${scarico
          ? 'Questa settimana le serie sono ridotte e ti fermi più lontano dal cedimento, per recuperare. Dalla prossima si riparte con la scheda normale.'
          : `Ogni ${scheda.ciclo.settimane} settimane c'è una settimana di scarico (più leggera) per recuperare.`}</p>
      ${scheda.avvisi.map((a) => `<p class="msg msg--avviso">${esc(a)}</p>`).join('')}
      ${htmlPerche([...(perche.divisione ?? []), ...(perche.frequenza ?? [])], 'Perché questa divisione dei giorni?')}
      ${htmlPerche([...(perche.progressione ?? []), ...(perche.scarico ?? [])], 'Come si progredisce e perché lo scarico?')}
    </div>
    ${scheda.giorni.map((g, ig) => {
      const esercizi = scarico ? eserciziScarico(g.esercizi) : g.esercizi;
      return `
      <section class="card giorno" id="giorno-${ig}">
        <span class="sopratitolo">Giorno ${ig + 1}</span>
        <h3>${esc(nomeGiorno(g.nome))}</h3>
        <div class="chips">
          <span class="chip">${ICONE.orologio}circa ${Math.round(durataSeduta(esercizi))} min</span>
          <span class="chip">${ICONE.lista}${esercizi.length} esercizi</span>
          <span class="chip">${ICONE.serie}${esercizi.reduce((t, x) => t + x.serie, 0)} serie</span>
        </div>
        <p class="campo__aiuto">Riscaldamento compreso: durante l'allenamento trovi le serie leggere da fare prima. Tocca un esercizio per vedere come si fa.</p>
        ${htmlPerche(['allenamento.riscaldamento.serie', 'allenamento.riscaldamento.quando'], 'Come ci si scalda e perché')}
        ${esercizi.map((x, ie) => htmlEsercizio(x, ig, ie, profilo)).join('')}
      </section>`;
    }).join('')}
    ${htmlAerobica(scheda)}
    ${htmlEquilibrio(scheda)}
    <details class="card">
      <summary><strong>Serie a settimana per muscolo</strong></summary>
      <p class="campo__aiuto">Obiettivo: ${(scheda.volumeObiettivo ?? [10, 20]).join('–')} serie a settimana per i muscoli principali (i muscoli secondari contano la metà).</p>
      ${MUSCOLI.map((m) => `<div class="riepilogo__riga"><span>${esc(m.nome)}</span><strong>${num(scheda.volume[m.id], scheda.volume[m.id] % 1 ? 1 : 0)}${MUSCOLI_PRINCIPALI.includes(m.id) ? '' : ' (facoltativo)'}</strong></div>`).join('')}
      ${htmlPerche(perche.volume)}
    </details>
    <div class="riga-pulsanti">
      <button type="button" class="btn" data-azione="rigenera">Rigenera la scheda</button>
      <a class="btn" href="#esercizi">Catalogo esercizi</a>
    </div>`;

  const rigenera = () => {
    creaESalvaScheda(profilo);
    avviso('Nuova scheda creata');
    disegnaScheda(contenitore);
  };
  contenitore.querySelector('[data-azione="rigenera-subito"]')?.addEventListener('click', rigenera);
  contenitore.querySelector('[data-azione="inizia"]')?.addEventListener('click', (ev) => {
    iniziaAllenamento(Number(ev.currentTarget.dataset.giorno));
    location.hash = '#diario';
  });
  contenitore.querySelector('[data-azione="vedi"]')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    contenitore.querySelector(ev.currentTarget.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  contenitore.querySelector('[data-azione="rigenera"]').addEventListener('click', async () => {
    if (await conferma('Creare una nuova scheda?', 'Le sostituzioni fatte a mano andranno perse; il diario resta.', { ok: 'Crea nuova' })) rigenera();
  });

  for (const b of contenitore.querySelectorAll('[data-sostituisci]')) {
    b.addEventListener('click', () => {
      const [ig, ie] = b.dataset.sostituisci.split(':').map(Number);
      const box = contenitore.querySelector(`[data-scelte-sostituto="${ig}:${ie}"]`);
      const giorno = scheda.giorni[ig];
      const attuale = giorno.esercizi[ie];
      const alternative = sostituti(attuale.id, profilo, giorno.esercizi.map((x) => x.id));
      if (!alternative.length) {
        box.innerHTML = '<p class="campo__aiuto">Nessuna alternativa adatta ai tuoi attrezzi e dolori.</p>';
        return;
      }
      box.innerHTML = `
        <label class="etichetta" for="sost-${ig}-${ie}">Scegli con cosa sostituirlo</label>
        <select id="sost-${ig}-${ie}">${alternative.map((e) => `<option value="${e.id}">${esc(e.nome)}</option>`).join('')}</select>
        <div class="riga-pulsanti"><button type="button" class="btn btn--primario">Conferma</button></div>`;
      box.querySelector('button').addEventListener('click', () => {
        const nuovo = esercizio(box.querySelector('select').value);
        aggiorna((d) => {
          const x = d.scheda.giorni[ig].esercizi[ie];
          d.scheda.giorni[ig].esercizi[ie] = { ...x, id: nuovo.id, ...parametri(x.ruolo, profilo, nuovo) };
          // il volume va ricalcolato: il nuovo esercizio può lavorare muscoli secondari diversi
          d.scheda.volume = volumeSettimanale(d.scheda.giorni);
          d.scheda.giorni[ig].durataStimata = Math.round(durataSeduta(d.scheda.giorni[ig].esercizi));
        });
        avviso(`Sostituito con ${nuovo.nome}`);
        disegnaScheda(contenitore);
      });
    });
  }
}
