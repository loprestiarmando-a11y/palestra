// backup.js — riquadro "I tuoi dati": esporta, importa, cancella.
// La logica (controllo del file, versioni) sta in storage.js; qui c'è solo l'interfaccia.

import { leggi, salva, aggiorna, esportaJSON, importaJSON, nomeFileBackup, cancellaTutto } from './storage.js';
import { avviso, conferma, oggiISO } from './util.js';

export function disegnaBackup(contenitore, dopoCambio) {
  contenitore.innerHTML = `
    <div class="card">
      <h3>I tuoi dati</h3>
      <p class="campo__aiuto">I dati restano solo su questo dispositivo. Esporta un backup ogni tanto
      (ad esempio su Drive o via email a te stesso) per non perderli se cambi telefono o svuoti il browser.</p>
      <div class="riga-pulsanti">
        <button type="button" class="btn" data-azione="esporta">Esporta backup</button>
        <button type="button" class="btn" data-azione="importa">Importa backup</button>
      </div>
      <input type="file" accept="application/json,.json" hidden data-file>
      <div class="riga-pulsanti">
        <button type="button" class="btn btn--pericolo btn--blocco" data-azione="cancella">Cancella tutti i dati</button>
      </div>
    </div>`;

  const inputFile = contenitore.querySelector('[data-file]');

  contenitore.querySelector('[data-azione="esporta"]').addEventListener('click', () => {
    const blob = new Blob([esportaJSON(leggi())], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = nomeFileBackup();
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    aggiorna((d) => { d.impostazioni = { ...d.impostazioni, ultimoBackup: oggiISO() }; });
    avviso('Backup esportato');
  });

  contenitore.querySelector('[data-azione="importa"]').addEventListener('click', () => inputFile.click());

  inputFile.addEventListener('change', async () => {
    const file = inputFile.files[0];
    inputFile.value = '';
    if (!file) return;
    try {
      const dati = importaJSON(await file.text());
      if (!await conferma('Importare questo backup?', 'I dati attuali verranno sostituiti con quelli del file.', { ok: 'Importa' })) return;
      if (salva(dati)) avviso('Backup importato');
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
