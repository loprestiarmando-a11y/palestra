// backup.js — riquadro "I tuoi dati": esporta, importa, cancella.
// La logica (controllo del file, versioni) sta in storage.js; qui c'è solo l'interfaccia.

import {
  leggi, aggiorna, esportaJSON, importaJSON, nomeFileBackup, cancellaTutto, riassuntoDati, sostituisciDati, annullaImportazione, leggiCopia,
  CHIAVE_ROVINATI, CHIAVE_PRIMA_IMPORT,
} from './storage.js';
import { avviso, conferma, dataIT, oggiISO } from './util.js';

/** Scarica un testo come file. */
function scarica(testo, nome) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Sul telefono apre "Condividi" (File, Drive, email…); altrove scarica il file. false se l'utente annulla. */
async function esporta(testo, nome) {
  const file = new File([testo], nome, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: nome });
      return true;
    } catch (errore) {
      if (errore.name === 'AbortError') return false;
    }
  }
  scarica(testo, nome);
  return true;
}

function descrivi(d) {
  const r = riassuntoDati(d);
  return `allenamenti ${r.allenamenti}${r.ultima ? ` (ultimo il ${dataIT(r.ultima)})` : ''}, misure del peso ${r.pesi}, profilo ${r.profilo ? 'completo' : 'da completare'}`;
}

export function disegnaBackup(contenitore, dopoCambio) {
  const rovinati = leggiCopia(CHIAVE_ROVINATI);
  const ultimo = leggi().impostazioni?.ultimoBackup;
  contenitore.innerHTML = `
    ${rovinati ? `<div class="msg msg--errore">
      <p><strong>I dati salvati si sono rovinati</strong> e l'app è ripartita da vuota. Se hai un backup, importalo qui sotto. Altrimenti scarica la copia: qualcuno potrebbe riuscire a recuperarla.</p>
      <div class="riga-pulsanti"><button type="button" class="btn" data-azione="scarica-copia">Scarica la copia</button>
        <button type="button" class="btn" data-azione="scarta-copia">Non mi serve</button></div></div>` : ''}
    <div class="card">
      <h3>I tuoi dati</h3>
      <p class="campo__aiuto">I dati restano solo su questo dispositivo. Esporta un backup ogni tanto
      (ad esempio su Drive o via email a te stesso) per non perderli se cambi telefono o svuoti il browser.</p>
      <p class="campo__aiuto">${ultimo ? `Ultimo backup: ${dataIT(ultimo)}.` : 'Non hai ancora fatto un backup.'}</p>
      <div class="riga-pulsanti">
        <button type="button" class="btn" data-azione="esporta">Esporta backup</button>
        <button type="button" class="btn" data-azione="importa">Importa backup</button>
      </div>
      ${leggiCopia(CHIAVE_PRIMA_IMPORT) ? '<button type="button" class="btn btn--blocco" data-azione="annulla-import" style="margin-top:8px">Torna ai dati di prima dell\'importazione</button>' : ''}
      <input type="file" accept="application/json,.json" hidden data-file>
      <div class="riga-pulsanti">
        <button type="button" class="btn btn--pericolo btn--blocco" data-azione="cancella">Cancella tutti i dati</button>
      </div>
    </div>`;

  const inputFile = contenitore.querySelector('[data-file]');

  const premi = (azione, funzione) => contenitore.querySelector(`[data-azione="${azione}"]`)?.addEventListener('click', funzione);

  premi('esporta', async () => {
    if (!await esporta(esportaJSON(leggi()), nomeFileBackup())) return;
    aggiorna((d) => { d.impostazioni = { ...d.impostazioni, ultimoBackup: oggiISO() }; });
    avviso('Backup esportato: controlla di trovare il file');
    disegnaBackup(contenitore, dopoCambio);
  });
  premi('scarica-copia', () => scarica(rovinati, 'palestra-dati-rovinati.txt'));
  premi('scarta-copia', async () => {
    if (!await conferma('Eliminare la copia?', 'I dati rovinati non si potranno più recuperare.', { ok: 'Elimina', pericolo: true })) return;
    localStorage.removeItem(CHIAVE_ROVINATI);
    disegnaBackup(contenitore, dopoCambio);
  });
  premi('annulla-import', async () => {
    if (!await conferma('Tornare ai dati di prima?', 'I dati importati, e quello che hai aggiunto dopo, verranno sostituiti.', { ok: 'Torna indietro' })) return;
    if (annullaImportazione()) avviso('Dati di prima ripristinati');
    dopoCambio?.();
  });

  contenitore.querySelector('[data-azione="importa"]').addEventListener('click', () => inputFile.click());

  inputFile.addEventListener('change', async () => {
    const file = inputFile.files[0];
    inputFile.value = '';
    if (!file) return;
    try {
      const dati = importaJSON(await file.text());
      if (!await conferma('Importare questo backup?', `Nel file: ${descrivi(dati)}. Adesso hai: ${descrivi(leggi())}. I dati attuali verranno sostituiti, ma potrai tornare indietro.`, { ok: 'Importa' })) return;
      avviso(sostituisciDati(dati) ? 'Backup importato' : 'Importazione non riuscita: memoria piena o bloccata');
      dopoCambio?.();
    } catch (errore) {
      avviso(`Importazione non riuscita: ${errore.message}`);
    }
  });

  contenitore.querySelector('[data-azione="cancella"]').addEventListener('click', async () => {
    if (!await conferma('Cancellare tutti i dati?', 'Profilo, scheda, diario e pesi spariranno e non si può annullare. Se ti servono, esporta prima un backup.', { ok: 'Cancella tutto', pericolo: true })) return;
    cancellaTutto();
    avviso('Dati cancellati');
    dopoCambio?.();
  });
}
