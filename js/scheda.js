// scheda.js — pagina "Scheda": mostra la scheda salvata, permette di rigenerarla e sostituire esercizi.

import { leggi, aggiorna } from './storage.js';
import { esc, oggiISO, avviso, num } from './util.js';
import { generaScheda, sostituti, parametri, settimanaDelCiclo, eScarico, eserciziScarico, MUSCOLI_PRINCIPALI, durataSeduta } from './motore-scheda.js';
import { esercizio, MUSCOLI } from './data/esercizi.js';
import { serveMedico } from './questionario.js';
import { REGOLE } from './regole.js';

const nomeMuscolo = (id) => MUSCOLI.find((m) => m.id === id)?.nome ?? id;

/** Crea e salva una scheda nuova per il profilo. */
export function creaESalvaScheda(profilo) {
  const scheda = { ...generaScheda(profilo, { oggi: oggiISO() }), profiloAggiornatoIl: profilo.aggiornatoIl ?? null };
  aggiorna((d) => { d.scheda = scheda; });
  return scheda;
}

function testoRipetizioni(x) {
  const unita = x.unita === 'secondi' ? 's' : 'rip.';
  return `${x.serie} × ${x.ripMin}–${x.ripMax} ${unita}`;
}

function htmlEsercizio(x, indiceGiorno, indice) {
  const e = esercizio(x.id);
  if (!e) return '';
  const muscoli = [...e.primari.map(nomeMuscolo), ...e.secondari.map((m) => `${nomeMuscolo(m)} (secondario)`)].join(', ');
  return `
    <details class="esercizio">
      <summary>
        <span class="esercizio__nome">${esc(e.nome)}${x.ruolo === 'fondamentale' ? ' <span class="etichetta-ruolo">principale</span>' : ''}</span>
        <span class="esercizio__dati">${testoRipetizioni(x)} · RIR ${x.rir} · recupero ${num(x.recupero)} s</span>
      </summary>
      <div class="esercizio__dettagli">
        <p><strong>Muscoli:</strong> ${esc(muscoli)}</p>
        <p>${esc(e.descrizione)}</p>
        <p><strong>Errori da evitare:</strong></p>
        <ul>${e.errori.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="campo__aiuto">RIR ${x.rir} = fermati quando senti di poter fare ancora circa ${x.rir} ripetizioni ben eseguite.</p>
        <div class="riga-pulsanti">
          <button type="button" class="btn" data-sostituisci="${indiceGiorno}:${indice}">Sostituisci esercizio</button>
        </div>
        <div data-scelte-sostituto="${indiceGiorno}:${indice}"></div>
      </div>
    </details>`;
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

  let scheda = dati.scheda;
  if (!scheda) scheda = creaESalvaScheda(profilo);

  const profiloCambiato = (scheda.profiloAggiornatoIl ?? null) !== (profilo.aggiornatoIl ?? null);
  const settimana = settimanaDelCiclo(scheda.inizioCiclo, oggiISO());
  const scarico = eScarico(settimana);

  contenitore.innerHTML = `
    ${serveMedico(profilo) ? '<p class="msg msg--errore">Hai segnalato condizioni di salute importanti: prima di iniziare consulta il tuo medico e mostragli questa scheda.</p>' : ''}
    ${profiloCambiato ? `<div class="msg msg--avviso">Hai modificato il profilo dopo aver creato questa scheda.
        <div class="riga-pulsanti"><button type="button" class="btn btn--primario" data-azione="rigenera-subito">Aggiorna la scheda</button></div></div>` : ''}
    <div class="card">
      <p class="riepilogo-scheda">
        <strong>Settimana ${settimana} di ${scheda.ciclo.settimane}</strong>${scarico ? ' — <span class="testo-avviso">settimana di scarico</span>' : ''}<br>
        ${scheda.giorni.length} allenamenti a settimana · fino a ${scheda.durataMax} minuti
      </p>
      ${scarico
        ? `<p class="campo__aiuto">Questa settimana le serie sono ridotte e ti fermi più lontano dal cedimento, per recuperare. Dalla prossima si riparte con la scheda normale.</p>`
        : `<p class="campo__aiuto">Ogni ${scheda.ciclo.settimane} settimane c'è una settimana di scarico (più leggera) per recuperare.</p>`}
      ${scheda.avvisi.map((a) => `<p class="msg msg--avviso">${esc(a)}</p>`).join('')}
    </div>
    ${scheda.giorni.map((g, ig) => {
      const esercizi = scarico ? eserciziScarico(g.esercizi) : g.esercizi;
      return `
      <section class="card giorno">
        <h3>${esc(g.nome)}</h3>
        <p class="campo__aiuto">Circa ${Math.round(durataSeduta(esercizi))} minuti (riscaldamento compreso)</p>
        ${esercizi.map((x, ie) => htmlEsercizio(x, ig, ie)).join('')}
      </section>`;
    }).join('')}
    <details class="card">
      <summary><strong>Serie a settimana per muscolo</strong></summary>
      <p class="campo__aiuto">Le fonti indicano almeno ${REGOLE.allenamento.volumeMinimo} serie a settimana per i muscoli principali (i muscoli secondari contano la metà).</p>
      ${MUSCOLI.map((m) => `<div class="riepilogo__riga"><span>${esc(m.nome)}</span><strong>${num(scheda.volume[m.id], scheda.volume[m.id] % 1 ? 1 : 0)}${MUSCOLI_PRINCIPALI.includes(m.id) ? '' : ' (facoltativo)'}</strong></div>`).join('')}
    </details>
    <div class="riga-pulsanti">
      <button type="button" class="btn" data-azione="rigenera">Rigenera la scheda</button>
      <a class="btn btn--primario" href="#diario">Vai al diario</a>
    </div>`;

  const rigenera = () => {
    creaESalvaScheda(profilo);
    avviso('Nuova scheda creata');
    disegnaScheda(contenitore);
  };
  contenitore.querySelector('[data-azione="rigenera-subito"]')?.addEventListener('click', rigenera);
  contenitore.querySelector('[data-azione="rigenera"]').addEventListener('click', () => {
    if (confirm('Creare una nuova scheda? Le sostituzioni fatte a mano andranno perse; il diario resta.')) rigenera();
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
          d.scheda.giorni[ig].durataStimata = Math.round(durataSeduta(d.scheda.giorni[ig].esercizi));
        });
        avviso(`Sostituito con ${nuovo.nome}`);
        disegnaScheda(contenitore);
      });
    });
  }
}
