// alimentazione.js — pagina "Alimentazione": piano calorico, macronutrienti, giornate di esempio e consigli.
// Il piano si ricalcola dal profilo ogni volta che la pagina si apre (così segue le modifiche del profilo).

import { leggi } from './storage.js';
import { esc, num } from './util.js';
import { pianoCalorico, generaGiornate, avvisiGiornate } from './nutrizione.js';
import { REGOLE } from './regole.js';
import { serveMedico } from './questionario.js';

const NOMI_OBIETTIVO = {
  ipertrofia: 'leggero surplus per aumentare la massa muscolare',
  forza: 'calorie di mantenimento',
  dimagrimento: 'deficit moderato per perdere grasso',
  ricomposizione: 'calorie di mantenimento con proteine alte',
};

function barraMacro(nome, grammi, kcalPerGrammo, totaleKcal, classe) {
  const percento = Math.round((grammi * kcalPerGrammo * 100) / totaleKcal);
  return `
    <div class="macro">
      <div class="macro__testa"><span>${nome}</span><strong>${num(grammi)} g</strong></div>
      <div class="macro__barra"><span class="${classe}" style="width:${Math.min(100, percento)}%"></span></div>
      <span class="campo__aiuto">${percento}% delle calorie</span>
    </div>`;
}

function htmlGiornata(g, aperta) {
  return `
    <details class="card giornata" ${aperta ? 'open' : ''}>
      <summary><strong>${esc(g.nome)}</strong><span class="campo__aiuto">${num(g.totali.kcal)} kcal · ${num(g.totali.proteine)} g proteine</span></summary>
      ${g.pasti.map((pasto) => `
        <h4>${esc(pasto.nome)}</h4>
        <ul class="lista-alimenti">
          ${pasto.alimenti.map((a) => `<li><span>${esc(a.nome)}</span><strong>${num(a.g)} g</strong></li>`).join('')}
        </ul>`).join('')}
      <p class="campo__aiuto">Totale: ${num(g.totali.kcal)} kcal · proteine ${num(g.totali.proteine)} g · carboidrati ${num(g.totali.carboidrati)} g · grassi ${num(g.totali.grassi)} g · fibre ${num(g.totali.fibre)} g.
      Pesi a crudo per pasta, riso e cereali; legumi già cotti.</p>
    </details>`;
}

export function disegnaAlimentazione(contenitore) {
  const profilo = leggi().profilo;
  if (!profilo?.completo) {
    contenitore.innerHTML = `
      <div class="card">
        <p>Per calcolare il piano alimentare compila prima il tuo profilo.</p>
        <a class="btn btn--primario btn--blocco" href="#profilo">Compila il profilo</a>
      </div>`;
    return;
  }

  const piano = pianoCalorico(profilo);
  if (!piano.disponibile) {
    contenitore.innerHTML = `<p class="msg msg--errore">${esc(piano.motivo)}</p>`;
    return;
  }

  const giornate = generaGiornate(profilo, piano);
  const avvisi = [...piano.avvisi, ...avvisiGiornate(giornate, piano)];
  const variazione = piano.variazioneSettimanaleKg;
  const [aerMin, aerMax] = REGOLE.salute.attivitaAerobica;

  contenitore.innerHTML = `
    ${serveMedico(profilo) ? '<p class="msg msg--errore">Hai segnalato condizioni di salute importanti: prima di cambiare alimentazione parlane con il tuo medico o con un nutrizionista.</p>' : ''}
    <div class="card piano">
      <p class="piano__kcal"><strong>${num(piano.kcal)}</strong> kcal al giorno</p>
      <p class="campo__aiuto">Obiettivo: ${esc(NOMI_OBIETTIVO[piano.obiettivo] ?? piano.obiettivo)}.
        ${variazione < 0 ? `Perdita attesa circa ${num(-variazione, 1)} kg a settimana.` : variazione > 0 ? `Aumento atteso circa ${num(variazione, 2)} kg a settimana.` : 'Peso circa stabile.'}</p>
      ${barraMacro('Proteine', piano.proteine, 4, piano.kcal, 'macro--proteine')}
      ${barraMacro('Carboidrati', piano.carboidrati, 4, piano.kcal, 'macro--carboidrati')}
      ${barraMacro('Grassi', piano.grassi, 9, piano.kcal, 'macro--grassi')}
      <details>
        <summary class="campo__aiuto">Come è stato calcolato</summary>
        <p class="campo__aiuto">Metabolismo basale (formula di Mifflin-St Jeor): ${num(piano.mb)} kcal.
        Consumo giornaliero stimato, attività e allenamenti compresi: ${num(piano.tdee)} kcal.
        Sono stime: se in 2–3 settimane il peso non va nella direzione attesa, aggiusta di 100–200 kcal. Fonti in docs/FONTI.md.</p>
      </details>
    </div>
    ${avvisi.map((a) => `<p class="msg msg--avviso">${esc(a)}</p>`).join('')}

    <h3>Giornate di esempio</h3>
    <p class="campo__aiuto">Esempi per orientarti, non un menù obbligatorio: puoi scambiare alimenti simili tra loro.</p>
    ${giornate.map((g, i) => htmlGiornata(g, i === 0)).join('')}

    <div class="card">
      <h3>Consigli generali</h3>
      <ul class="consigli">
        <li><strong>Acqua:</strong> circa ${num(piano.acqua, 1)} litri al giorno in tutto (bevande e cibi); di più nei giorni di allenamento e quando fa caldo.</li>
        <li><strong>Fibre:</strong> almeno ${num(piano.fibre)} g al giorno: verdura, frutta, legumi e cereali integrali.</li>
        <li><strong>Proteine nei pasti:</strong> distribuiscile in più pasti, circa ${num(piano.proteinePerPasto[0])}–${num(piano.proteinePerPasto[1])} g per pasto, ogni 3–4 ore.</li>
        <li><strong>Grassi saturi:</strong> meno di ${num(piano.saturiMaxG)} g al giorno; preferisci olio extravergine, frutta secca e pesce.</li>
        <li><strong>Movimento:</strong> oltre ai pesi, l'OMS consiglia ${aerMin}–${aerMax} minuti a settimana di attività aerobica moderata (es. camminata veloce).</li>
      </ul>
    </div>`;
}
