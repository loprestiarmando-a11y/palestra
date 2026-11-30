// backup.js — riquadro "I tuoi dati": esporta, importa, cancella.
// La logica (controllo del file, versioni) sta in storage.js; qui c'è solo l'interfaccia.

import { leggi, salva, esportaJSON, importaJSON, nomeFileBackup, cancellaTutto } from './storage.js';
import { avviso } from './util.js';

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
    avviso('Backup esportato');
  });

  contenitore.querySelector('[data-azione="importa"]').addEventListener('click', () => inputFile.click());

  inputFile.addEventListener('change', async () => {
    const file = inputFile.files[0];
    inputFile.value = '';
    if (!file) return;
    try {
      const dati = importaJSON(await file.text());
      if (!confirm('Importare questo backup? I dati attuali verranno sostituiti.')) return;
      salva(dati);
      avviso('Backup importato');
      dopoCambio?.();
    } catch (errore) {
      alert(`Importazione non riuscita: ${errore.message}`);
    }
  });

  contenitore.querySelector('[data-azione="cancella"]').addEventListener('click', () => {
    if (!confirm('Cancellare TUTTI i dati (profilo, scheda, diario, pesi)? Non si può annullare: esporta prima un backup se ti serve.')) return;
    cancellaTutto();
    avviso('Dati cancellati');
    dopoCambio?.();
  });
}
