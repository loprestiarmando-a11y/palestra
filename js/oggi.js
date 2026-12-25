// oggi.js — la schermata iniziale: cosa fare oggi, in un colpo d'occhio.

import { leggi, aggiorna } from './storage.js';
import { esc, num, kg, oggiISO, dataIT, avviso, nomeGiorno, numeroDaTesto } from './util.js';
import { bloccoSicurezza } from './sicurezza.js';
import { settimanaDelCiclo, eScarico, eserciziScarico, durataSeduta } from './motore-scheda.js';
import { prossimoGiorno } from './progressione.js';
import { iniziaAllenamento } from './allenamento.js';
import { creaESalvaScheda } from './scheda.js';
import { settimanaCorrente, settimaneDiFila, riassuntoSeduta } from './statistiche.js';
import { pianoCalorico, generaGiornate, pastiDiOggi, mangiatoOggi } from './nutrizione.js';
import { registraPeso, LIMITI_PESO } from './grafico.js';
import { ICONE } from './icone.js';

// Dopo quanti giorni (o allenamenti, se non è mai stato fatto) si ricorda di esportare il backup
const GIORNI_BACKUP = 30;
const SEDUTE_SENZA_BACKUP = 3;

function htmlBenvenuto(iniziato) {
  const punti = [
    [ICONE.serie, 'Una scheda su misura', 'In base a obiettivo, giorni, attrezzi e dolori.'],
    [ICONE.cibo, 'Un piano alimentare', 'Calorie, proteine e giornate di esempio con le grammature.'],
    [ICONE.fatto, 'Un diario che ti guida', 'Ti dice quando aumentare il carico e quanto recuperare.'],
    [ICONE.libro, 'Tutto spiegato', 'Ogni numero ha il suo "Perché?" con la fonte scientifica.'],
  ];
  return `
    <section class="card card--evidenza benvenuto">
      <p class="titolo-grande">Il tuo allenamento, spiegato bene.</p>
      <ul class="punti">${punti.map(([i, t, d]) => `<li>${i}<span><strong>${t}</strong><small>${d}</small></span></li>`).join('')}</ul>
      <a class="btn btn--primario btn--grande btn--blocco" href="#profilo">${iniziato ? 'Continua il questionario' : 'Inizia: bastano 3 minuti'}${ICONE.freccia}</a>
      <p class="campo__aiuto centrato">Le risposte restano solo su questo dispositivo.</p>
    </section>`;
}

function htmlAllenamento(scheda, dati, oggi) {
  const bozza = dati.impostazioni?.bozzaDiario;
  const diOggi = (dati.diario ?? []).filter((s) => s.data === oggi);
  const ig = bozza ? bozza.giorno : prossimoGiorno(dati.diario ?? [], scheda.giorni.length);
  const g = scheda.giorni[ig];
  if (!g) return '';
  if (diOggi.length && !bozza) {
    const t = riassuntoSeduta(diOggi[diOggi.length - 1]);
    return `
      <section class="card card--evidenza">
        <span class="sopratitolo">Allenamento di oggi</span>
        <p class="titolo-grande">Fatto! ${esc(nomeGiorno(diOggi[diOggi.length - 1].nomeGiorno))}</p>
        <div class="chips"><span class="chip">${t.serie} serie</span>${t.chili ? `<span class="chip">${num(t.chili)} kg sollevati</span>` : ''}</div>
        <p class="campo__aiuto">La prossima volta: ${esc(nomeGiorno(g.nome))}.</p>
        <a class="btn btn--blocco" href="#progressi">Guarda i progressi</a>
      </section>`;
  }
  const scarico = bozza ? bozza.scarico : eScarico(settimanaDelCiclo(scheda.inizioCiclo, oggi));
  const esercizi = bozza ? bozza.esercizi.map((x) => ({ ...x, serie: x.serie.length })) : scarico ? eserciziScarico(g.esercizi) : g.esercizi;
  return `
    <section class="card card--evidenza">
      <span class="sopratitolo">${bozza ? 'Allenamento in corso' : 'Prossimo allenamento'}</span>
      <p class="titolo-grande">${esc(nomeGiorno(g.nome))}</p>
      <div class="chips">
        <span class="chip">${ICONE.orologio}circa ${Math.round(durataSeduta(esercizi))} min</span>
        <span class="chip">${ICONE.lista}${esercizi.length} esercizi</span>
        ${scarico ? '<span class="chip chip--avviso">scarico</span>' : ''}
      </div>
      <div class="riga-pulsanti">
        <button type="button" class="btn btn--primario btn--grande btn--blocco" data-inizia="${ig}">${ICONE.play}${bozza ? 'Continua' : 'Inizia allenamento'}</button>
      </div>
    </section>`;
}

function htmlSettimana(diario, scheda, oggi) {
  const giorni = settimanaCorrente(diario, oggi);
  const fatti = giorni.filter((g) => g.fatto).length;
  const fila = settimaneDiFila(diario, oggi);
  return `
    <section class="card">
      <div class="card__testa"><h3>Questa settimana</h3><span class="chip ${fatti >= scheda.giorni.length ? 'chip--primario' : ''}">${fatti} di ${scheda.giorni.length} allenamenti</span></div>
      <ol class="settimana" aria-label="Giorni della settimana">${giorni.map((g, i) => `
        <li class="${g.fatto ? 'fatto' : ''} ${g.oggi ? 'oggi' : ''}"><span aria-hidden="true">${'LMMGVSD'[i]}</span>
          <span class="settimana__segno">${g.fatto ? ICONE.fatto : Number(g.data.slice(8))}</span>
          <span class="solo-voce">${dataIT(g.data)}${g.fatto ? ': allenamento fatto' : ''}</span></li>`).join('')}</ol>
      ${fila > 1 ? `<p class="campo__aiuto">${fila} settimane di fila con almeno un allenamento.</p>` : ''}
    </section>`;
}

/** Barra "fatto / obiettivo" usata per calorie e proteine. */
export function htmlAvanzamento(nome, valore, obiettivo, unita, classe) {
  const percento = Math.min(100, Math.round((100 * valore) / (obiettivo || 1)));
  return `
    <div class="avanzamento ${classe}">
      <div class="avanzamento__testa"><span>${nome}</span><span><strong>${num(valore)}</strong> / ${num(obiettivo)} ${unita}</span></div>
      <div class="macro__barra" role="progressbar" aria-label="${nome}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percento}"><span style="width:${percento}%"></span></div>
    </div>`;
}

function htmlCibo(profilo, dati, oggi) {
  const piano = pianoCalorico(profilo);
  if (!piano.disponibile) return '';
  const giornate = generaGiornate(profilo, piano);
  const segnati = pastiDiOggi(dati.impostazioni?.pastiOggi, oggi, giornate.length);
  const giornata = giornate[segnati.giornata];
  const t = mangiatoOggi(giornata, segnati.fatti);
  const prossimo = giornata?.pasti.find((_, i) => !segnati.fatti.includes(i));
  return `
    <section class="card">
      <div class="card__testa"><h3>Cibo</h3><span class="chip">${segnati.fatti.length} di ${giornata?.pasti.length ?? 0} pasti</span></div>
      ${htmlAvanzamento('Calorie', t.kcal, piano.kcal, 'kcal', '')}
      ${htmlAvanzamento('Proteine', t.proteine, piano.proteine, 'g', 'macro--proteine')}
      ${prossimo ? `<p class="campo__aiuto"><strong>${esc(prossimo.nome)}:</strong> ${esc(prossimo.alimenti.map((a) => `${a.nome} ${a.g} g`).join(', '))}</p>` : '<p class="campo__aiuto">Hai segnato tutti i pasti di oggi.</p>'}
      <a class="btn btn--blocco" href="#alimentazione">Apri il piano</a>
    </section>`;
}

function htmlPeso(pesi, oggi) {
  const ultimo = pesi[pesi.length - 1];
  return `
    <section class="card">
      <h3>Peso</h3>
      <p class="campo__aiuto">${ultimo ? `Ultima misura: <strong>${kg(ultimo.kg)} kg</strong> ${ultimo.data === oggi ? 'oggi' : `il ${dataIT(ultimo.data)}`}.` : 'Pesati al mattino, a digiuno, un paio di volte a settimana.'}</p>
      <form class="riga-campo" data-peso novalidate>
        <input name="kg" type="text" inputmode="decimal" autocomplete="off" aria-label="Peso di oggi in chili" aria-describedby="o-errore" placeholder="${ultimo ? kg(ultimo.kg) : 'es. 75,5'}">
        <button type="submit" class="btn">Registra</button>
      </form>
      <span class="errore-campo" id="o-errore" role="alert"></span>
    </section>`;
}

function serveBackup(dati, oggi) {
  const n = (dati.diario ?? []).length;
  const ultimo = dati.impostazioni?.ultimoBackup;
  if (!ultimo) return n >= SEDUTE_SENZA_BACKUP;
  return n > 0 && (Date.parse(oggi) - Date.parse(ultimo)) / 86400000 >= GIORNI_BACKUP;
}

const VOCI_UTILI = `
  <nav class="utili" aria-label="Altre sezioni">
    <a href="#esercizi">${ICONE.libro}<span>Catalogo esercizi</span></a>
    <a href="#video">${ICONE.video}<span>Analisi video</span></a>
  </nav>`;

export function disegnaOggi(contenitore) {
  let dati = leggi();
  const oggi = oggiISO();
  const { profilo } = dati;
  const data = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const testa = `<p class="data-oggi">${esc(data)}</p>`;

  if (!profilo?.completo) {
    contenitore.innerHTML = htmlBenvenuto(Boolean(profilo)) + VOCI_UTILI;
    return;
  }
  if (bloccoSicurezza(profilo).bloccato) {
    contenitore.innerHTML = `${testa}
      <div class="msg msg--errore">
        <p><strong>Prima di iniziare serve il parere di un medico.</strong></p>
        <p>Dalle tue risposte sulla salute l'app non prepara scheda né dieta. Quando avrai il via libera, aggiorna le risposte nel profilo.</p>
        <a class="btn btn--blocco" href="#profilo">Vai al profilo</a>
      </div>${VOCI_UTILI}`;
    return;
  }
  if (!dati.scheda) { creaESalvaScheda(profilo); dati = leggi(); }
  const { scheda } = dati;
  const diario = dati.diario ?? [];
  const daAggiornare = (scheda.profiloAggiornatoIl ?? null) !== (profilo.aggiornatoIl ?? null);

  contenitore.innerHTML = `
    ${testa}
    ${daAggiornare ? '<p class="msg msg--avviso">Hai cambiato il profilo: <a href="#scheda">aggiorna la scheda</a> per usare le nuove risposte.</p>' : ''}
    <div class="colonne">
      ${htmlAllenamento(scheda, dati, oggi)}
      ${htmlSettimana(diario, scheda, oggi)}
      ${htmlCibo(profilo, dati, oggi)}
      ${htmlPeso(dati.pesi ?? [], oggi)}
    </div>
    ${serveBackup(dati, oggi) ? `<p class="msg msg--neutro">I tuoi dati stanno solo su questo dispositivo. <a href="#profilo">Esporta un backup</a> per non perderli.</p>` : ''}
    ${VOCI_UTILI}`;

  contenitore.querySelector('[data-inizia]')?.addEventListener('click', (ev) => {
    iniziaAllenamento(Number(ev.currentTarget.dataset.inizia));
    location.hash = '#diario';
  });
  contenitore.querySelector('[data-peso]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const valore = numeroDaTesto(ev.target.elements.kg.value);
    if (valore === null || valore < LIMITI_PESO.min || valore > LIMITI_PESO.max) {
      contenitore.querySelector('#o-errore').textContent = `Inserisci un peso tra ${LIMITI_PESO.min} e ${LIMITI_PESO.max} kg.`;
      return;
    }
    aggiorna((d) => { d.pesi = registraPeso(d.pesi ?? [], oggi, Math.round(valore * 10) / 10); });
    avviso('Peso registrato');
    disegnaOggi(contenitore);
  });
}
