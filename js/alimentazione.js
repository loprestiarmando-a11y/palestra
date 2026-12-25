// alimentazione.js — pagina "Alimentazione": piano calorico, macronutrienti, giornate di esempio con sostituti,
// integratori e consigli. Il piano si ricalcola dal profilo ogni volta che la pagina si apre.
// Ogni numero ha il suo "Perché?" con la regola e la fonte (knowledge base).

import { leggi, aggiorna } from './storage.js';
import { esc, num, kg, oggiISO, finestra, avviso } from './util.js';
import { htmlAvanzamento } from './oggi.js';
import { ICONE } from './icone.js';
import { pianoCalorico, generaGiornate, avvisiGiornate, integratori, sostitutiAlimento, baseSostituzione, listaSpesa, pastiDiOggi, mangiatoOggi } from './nutrizione.js';
import { REGOLE } from './regole.js';
import { bloccoSicurezza } from './sicurezza.js';
import { pesoDaAggiornare } from './statistiche.js';
import { htmlPerche } from './perche.js';

const NOMI_OBIETTIVO = {
  ipertrofia: 'leggero surplus per aumentare la massa muscolare',
  forza: 'calorie di mantenimento',
  dimagrimento: 'deficit moderato per perdere grasso',
  ricomposizione: 'calorie di mantenimento con proteine alte',
  salute: 'calorie di mantenimento e alimentazione varia',
};

// Spiegazione del ruolo di ogni pasto (testi dell'app)
const SPIEGAZIONE_PASTO = {
  colazione: 'Carboidrati per iniziare la giornata con energia, una parte proteica e un po\' di grassi buoni che aiutano la sazietà.',
  pranzo: 'Il primo (carboidrati) dà energia per il pomeriggio e l\'allenamento; il secondo porta le proteine; verdura e olio completano fibre e grassi.',
  cena: 'Una buona quota di proteine, verdura per le fibre e una porzione di carboidrati per recuperare dagli allenamenti.',
  spuntino: 'Uno spuntino con proteine e frutta aiuta a distribuire le proteine nella giornata e a non arrivare affamati al pasto.',
};

function barraMacro(nome, grammi, kcalPerGrammo, totaleKcal, classe) {
  const percento = Math.round((grammi * kcalPerGrammo * 100) / totaleKcal);
  return `
    <div class="macro ${classe}">
      <span class="macro__nome">${nome}</span>
      <span class="macro__valore">${num(grammi)}<small> g</small></span>
      <div class="macro__barra" aria-hidden="true"><span style="width:${Math.min(100, percento)}%"></span></div>
      <span class="macro__percento">${percento}% kcal</span>
    </div>`;
}

function htmlAlimento(a, profilo) {
  const sostituti = sostitutiAlimento(a.id, a.ruolo, a.g, profilo);
  const base = baseSostituzione(a.ruolo);
  return `
    <li class="alimento">
      <details>
        <summary><span>${esc(a.nome)}</span><strong>${num(a.g)} g</strong></summary>
        <p class="campo__aiuto">${num(a.kcal)} kcal · ${num(a.proteine, a.proteine % 1 ? 1 : 0)} g proteine</p>
        ${sostituti.length ? `
          <p class="campo__aiuto">Puoi sostituirlo con (stesse ${base === 'proteine' ? 'proteine' : 'calorie'}, circa):</p>
          <ul class="sostituti">${sostituti.map((s) => `<li><span>${esc(s.nome)}</span><span>${num(s.g)} g · ${num(s.kcal)} kcal · ${num(s.proteine, s.proteine % 1 ? 1 : 0)} g prot.</span></li>`).join('')}</ul>`
        : '<p class="campo__aiuto">Nessun sostituto compatibile con le tue preferenze.</p>'}
      </details>
    </li>`;
}

/** Giornata scelta per oggi: si cambia con i pulsanti 1-2-3 e ogni pasto si può segnare come mangiato. */
function htmlGiornata(giornate, segnati, piano, profilo) {
  const g = giornate[segnati.giornata];
  const t = mangiatoOggi(g, segnati.fatti);
  return `
    <section class="card giornata">
      <div class="segmenti" role="group" aria-label="Scegli la giornata di esempio">
        ${giornate.map((x, i) => `<button type="button" data-giornata="${i}" aria-pressed="${i === segnati.giornata}">${esc(x.nome)}</button>`).join('')}
      </div>
      ${htmlAvanzamento('Calorie mangiate', t.kcal, piano.kcal, 'kcal', '')}
      ${htmlAvanzamento('Proteine mangiate', t.proteine, piano.proteine, 'g', 'macro--proteine')}
      ${g.pasti.map((pasto, i) => `
        <div class="pasto ${segnati.fatti.includes(i) ? 'pasto--fatto' : ''}">
          <div class="pasto__testa">
            <h4>${esc(pasto.nome)}<span class="campo__aiuto">${num(pasto.totali.kcal)} kcal · ${num(pasto.totali.proteine)} g proteine</span></h4>
            <button type="button" class="spunta" data-pasto="${i}" aria-pressed="${segnati.fatti.includes(i)}" aria-label="${esc(pasto.nome)}: mangiato">${ICONE.fatto}</button>
          </div>
          <ul class="lista-alimenti">${pasto.alimenti.map((a) => htmlAlimento(a, profilo)).join('')}</ul>
          <p class="campo__aiuto">${esc(SPIEGAZIONE_PASTO[pasto.tipo] ?? '')}</p>
        </div>`).join('')}
      <p class="campo__aiuto">Totale della giornata: ${num(g.totali.kcal)} kcal · proteine ${num(g.totali.proteine)} g · carboidrati ${num(g.totali.carboidrati)} g · grassi ${num(g.totali.grassi)} g · fibre ${num(g.totali.fibre)} g.
      Tutti i pesi sono a crudo (pasta, riso, carne, pesce e legumi secchi), prima della cottura. Tocca un alimento per vedere i sostituti.</p>
      <button type="button" class="btn btn--blocco" data-spesa>${ICONE.lista}Lista della spesa</button>
    </section>`;
}

const NOMI_CATEGORIE = {
  cereali: 'Cereali e pane', tuberi: 'Patate', legumi: 'Legumi e derivati', carne: 'Carne', pesce: 'Pesce', uova: 'Uova',
  latticino: 'Latte e derivati', verdura: 'Verdura', frutta: 'Frutta', frutta_secca: 'Frutta secca', semi: 'Semi', grassi: 'Condimenti',
};

function quantita(g) {
  return g >= 1000 ? `${num(g / 1000, 1)} kg` : `${num(g)} g`;
}

const GIORNI_SPESA = [3, 5, 7];

/** Lista della spesa: giorni e spunte restano salvati, così si può chiudere e riaprire mentre si gira tra gli scaffali. */
async function mostraSpesa(giornate) {
  const salva = (spesa) => aggiorna((d) => { d.impostazioni = { ...d.impostazioni, spesa }; });
  const spesa = { giorni: 7, presi: [], ...leggi().impostazioni?.spesa };
  const gruppi = listaSpesa(giornate, spesa.giorni);
  const promessa = finestra(`
    <h3>Lista della spesa</h3>
    <div class="segmenti" role="group" aria-label="Per quanti giorni">
      ${GIORNI_SPESA.map((n) => `<button value="${n}" aria-pressed="${n === spesa.giorni}">${n} giorni</button>`).join('')}
    </div>
    <p class="campo__aiuto">Le ${giornate.length} giornate di esempio ripetute per ${spesa.giorni} giorni, per una persona. Pesi a crudo e senza scarti: compra un po' di più di verdura e frutta da sbucciare.</p>
    ${gruppi.map((g) => `<h4>${NOMI_CATEGORIE[g.categoria] ?? esc(g.categoria)}</h4>
      <div class="spesa">${g.voci.map((v) => `<label><input type="checkbox" value="${v.id}" ${spesa.presi.includes(v.id) ? 'checked' : ''}><span>${esc(v.nome)}</span><strong>${quantita(v.g)}</strong></label>`).join('')}</div>`).join('')}
    <div class="riga-pulsanti riga-pulsanti--fissa"><button class="btn" value="azzera">Ricomincia</button><button class="btn btn--primario" value="">Chiudi</button></div>`, 'Lista della spesa');
  const box = document.querySelector('dialog[open]');
  box.addEventListener('change', () => {
    spesa.presi = [...box.querySelectorAll('.spesa :checked')].map((c) => c.value);
    salva(spesa);
  });
  const scelta = await promessa;
  if (!scelta) return;
  salva(scelta === 'azzera' ? { ...spesa, presi: [] } : { ...spesa, giorni: Number(scelta) });
  await mostraSpesa(giornate);
}

function htmlIntegratori(lista) {
  if (!lista.length) return '';
  return `
    <section class="card">
      <h3>Integratori</h3>
      <p class="campo__aiuto">Non sono obbligatori: prima vengono alimentazione, allenamento e sonno. Qui solo quelli con prove solide secondo l'ISSN.</p>
      ${lista.map((i) => `
        <details class="integratore">
          <summary><strong>${esc(i.nome)}</strong></summary>
          <p><strong>Dose:</strong> ${esc(i.dose)}.</p>
          <p><strong>Attenzione:</strong></p>
          <ul>${i.avvertenze.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          ${htmlPerche(i.regole)}
        </details>`).join('')}
      <details class="integratore">
        <summary><strong>Omega-3 e HMB</strong> <span class="campo__aiuto">(non consigliati di base)</span></summary>
        <p>Le posizioni ISSN del 2025 riportano possibili benefici degli omega-3 su indolenzimento, sonno e salute del cuore, ma <strong>non</strong> sull'aumento della massa muscolare nei giovani;
          per l'HMB i risultati nelle persone allenate sono contrastanti. Per questo l'app non li propone.</p>
        <ul class="fonti">
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11737053/" target="_blank" rel="noopener">Jäger et al. (2025). ISSN Position Stand: Long-Chain Omega-3 Polyunsaturated Fatty Acids.</a></li>
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11740297/" target="_blank" rel="noopener">Rathmacher et al. (2025). ISSN position stand: β-hydroxy-β-methylbutyrate (HMB).</a></li>
        </ul>
      </details>
    </section>`;
}

function htmlConsigliGenerali() {
  const [aerMin, aerMax] = REGOLE.salute.attivitaAerobica;
  return `
    <ul class="consigli">
      <li><strong>Varietà:</strong> ogni giorno verdura, frutta, cereali (meglio integrali), legumi, e fonti proteiche come latte e yogurt, uova, pesce, carne magra o tofu.</li>
      <li><strong>Proteine:</strong> distribuiscile nei pasti principali invece di concentrarle in uno.</li>
      <li><strong>Acqua:</strong> bevi regolarmente durante la giornata, di più quando ti alleni o fa caldo.</li>
      <li><strong>Grassi:</strong> preferisci olio extravergine, frutta secca e pesce; limita fritti e snack confezionati.</li>
      <li><strong>Movimento:</strong> l'OMS consiglia agli adulti ${aerMin}–${aerMax} minuti a settimana di attività aerobica moderata, oltre ai pesi.</li>
    </ul>`;
}

export function disegnaAlimentazione(contenitore) {
  const dati = leggi();
  const { profilo } = dati;
  if (!profilo?.completo) {
    contenitore.innerHTML = `
      <div class="card">
        <p>Per calcolare il piano alimentare compila prima il tuo profilo.</p>
        <a class="btn btn--primario btn--blocco" href="#profilo">Compila il profilo</a>
      </div>`;
    return;
  }

  const piano = pianoCalorico(profilo);

  // Segnali di rischio: nessun piano
  if (piano.bloccato) {
    const motivi = bloccoSicurezza(profilo).motivi;
    contenitore.innerHTML = `
      <div class="msg msg--errore">
        <p><strong>${esc(piano.motivo)}</strong></p>
        <ul>${motivi.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
        <a class="btn btn--blocco" href="#profilo">Vai al profilo</a>
      </div>`;
    return;
  }

  // Sotto i 18 anni: solo consigli generali, niente calorie né integratori
  if (piano.minorenne) {
    contenitore.innerHTML = `
      <p class="msg msg--avviso">${esc(piano.motivo)}</p>
      <div class="card">
        <h3>Consigli generali</h3>
        <ul class="consigli">
          <li><strong>Pasti regolari:</strong> colazione, pranzo, cena ed eventuali spuntini, senza saltare pasti.</li>
          <li><strong>Varietà:</strong> verdura, frutta, cereali, legumi e una fonte proteica (latte e yogurt, uova, pesce, carne, tofu) a ogni pasto principale.</li>
          <li><strong>Niente diete fai-da-te</strong> e niente integratori: durante la crescita servono energia e nutrienti a sufficienza.</li>
          <li><strong>Acqua</strong> durante la giornata e in allenamento.</li>
          <li><strong>Movimento:</strong> l'OMS consiglia in media ${REGOLE.salute.attivitaGiovani} minuti al giorno di attività moderata-vigorosa.</li>
        </ul>
        ${htmlPerche(['salute.etaMinimaPianoCalorico', 'salute.attivitaGiovani'])}
      </div>`;
    return;
  }

  const giornate = generaGiornate(profilo, piano);
  const segnati = pastiDiOggi(dati.impostazioni?.pastiOggi, oggiISO(), giornate.length);
  const avvisi = [...piano.avvisi, ...avvisiGiornate(giornate, piano)];
  const variazione = piano.variazioneSettimanaleKg;
  const pesoNuovo = pesoDaAggiornare(profilo, dati.pesi ?? [], oggiISO());
  const perche = piano.perche;

  contenitore.innerHTML = `
    ${pesoNuovo ? `<div class="msg msg--avviso">
      <p>Il tuo peso medio è <strong>${kg(pesoNuovo)} kg</strong>, ma il piano è calcolato su ${kg(profilo.peso)} kg.</p>
      <button type="button" class="btn btn--primario btn--blocco" data-peso-nuovo>Ricalcola con ${kg(pesoNuovo)} kg</button>
      ${htmlPerche(['nutrizione.aggiornaPeso'])}
    </div>` : ''}
    <div class="card card--evidenza piano">
      <span class="sopratitolo">Il tuo obiettivo giornaliero</span>
      <p class="piano__kcal"><strong>${num(piano.kcal)}</strong> kcal al giorno</p>
      <p class="campo__aiuto">Obiettivo: ${esc(NOMI_OBIETTIVO[piano.obiettivo] ?? piano.obiettivo)}.
        ${variazione < 0 ? `Perdita attesa circa ${num(-variazione, 1)} kg a settimana.` : variazione > 0 ? `Aumento atteso circa ${num(variazione, 2)} kg a settimana.` : 'Peso circa stabile.'}</p>
      <div class="macro-griglia">
        ${barraMacro('Proteine', piano.proteine, 4, piano.kcal, 'macro--proteine')}
        ${barraMacro('Carboidrati', piano.carboidrati, 4, piano.kcal, 'macro--carboidrati')}
        ${barraMacro('Grassi', piano.grassi, 9, piano.kcal, 'macro--grassi')}
      </div>
      <details class="perche">
        <summary>Come sono state calcolate le calorie?</summary>
        <p>1. <strong>Metabolismo basale</strong> (le calorie che consumi a riposo): ${num(piano.mb)} kcal, con la formula di Mifflin-St Jeor.</p>
        <p>2. <strong>Consumo giornaliero</strong>: metabolismo basale × livello di attività, più le calorie degli allenamenti = ${num(piano.tdee)} kcal.</p>
        <p>3. <strong>Obiettivo</strong>: ${num(piano.kcal)} kcal (${piano.kcal >= piano.tdee ? '+' : ''}${num(piano.kcal - piano.tdee)} kcal rispetto al consumo), mai sotto la soglia di sicurezza né sotto il metabolismo basale.</p>
        <p class="campo__aiuto">Sono stime: se in 2–3 settimane il peso non va nella direzione attesa, aggiusta di 100–200 kcal.</p>
        ${htmlPerche([...perche.metabolismo, ...perche.dispendio, ...perche.calorie], 'Regole e fonti usate')}
      </details>
      ${htmlPerche([...perche.proteine, ...perche.proteinePerPasto], 'Perché queste proteine?')}
      ${htmlPerche(perche.grassi, 'Perché questi grassi?')}
    </div>
    ${avvisi.map((a) => `<p class="msg msg--avviso">${esc(a)}</p>`).join('')}

    <div class="titolo-sezione"><h3>Cosa mangiare oggi</h3></div>
    <p class="campo__aiuto">Esempi per orientarti, non un menù obbligatorio: ogni alimento si può scambiare con uno dei sostituti proposti.</p>
    ${giornate.length ? htmlGiornata(giornate, segnati, piano, profilo) : ''}

    ${htmlIntegratori(integratori(profilo, piano))}

    <div class="card">
      <h3>Consigli generali</h3>
      <ul class="consigli">
        <li><strong>Acqua:</strong> circa ${num(piano.acqua, 1)} litri al giorno in tutto (bevande e cibi); di più nei giorni di allenamento e quando fa caldo.</li>
        <li><strong>Fibre:</strong> almeno ${num(piano.fibre)} g al giorno: verdura, frutta, legumi e cereali integrali.</li>
        <li><strong>Proteine nei pasti:</strong> ${num(piano.proteinePerPasto[0])}–${num(piano.proteinePerPasto[1])} g per pasto, ogni 3–4 ore.</li>
        <li><strong>Grassi saturi:</strong> meno di ${num(piano.saturiMaxG)} g al giorno; preferisci olio extravergine, frutta secca e pesce.</li>
      </ul>
      ${htmlConsigliGenerali()}
      ${htmlPerche([...perche.fibre, ...perche.acqua, 'salute.attivitaAerobica'])}
    </div>`;

  // Cambiare giornata azzera le spunte: i pasti sono altri
  const segna = (nuovi, fuoco) => {
    aggiorna((d) => { d.impostazioni = { ...d.impostazioni, pastiOggi: nuovi }; });
    disegnaAlimentazione(contenitore);
    contenitore.querySelector(fuoco)?.focus({ preventScroll: true });
  };
  for (const b of contenitore.querySelectorAll('[data-giornata]')) {
    b.addEventListener('click', () => {
      const giornata = Number(b.dataset.giornata);
      if (giornata !== segnati.giornata) segna({ ...segnati, giornata, fatti: [] }, `[data-giornata="${giornata}"]`);
    });
  }
  for (const b of contenitore.querySelectorAll('[data-pasto]')) {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.pasto);
      const fatti = segnati.fatti.includes(i) ? segnati.fatti.filter((x) => x !== i) : [...segnati.fatti, i];
      segna({ ...segnati, fatti }, `[data-pasto="${i}"]`);
    });
  }
  contenitore.querySelector('[data-peso-nuovo]')?.addEventListener('click', () => {
    // la scheda non dipende dal peso: "aggiornatoIl" non cambia, così non viene proposta di rifarla
    aggiorna((d) => { d.profilo = { ...d.profilo, peso: pesoNuovo }; });
    avviso('Piano ricalcolato');
    disegnaAlimentazione(contenitore);
  });
  contenitore.querySelector('[data-spesa]')?.addEventListener('click', () => mostraSpesa(giornate));
}
