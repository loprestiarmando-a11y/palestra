// Controlla che ogni valore di REGOLE compaia in docs/FONTI.md, nella riga della sua chiave, con una fonte.
import { test, vero } from './mini-test.js';
import { REGOLE } from '../js/regole.js';

const fonti = await (await fetch('../docs/FONTI.md')).text();
const righe = fonti.split('\n').filter((r) => r.startsWith('|'));

/** Elenca le "foglie" di REGOLE: [percorso, valore] (gli array di numeri sono foglie). */
function foglie(oggetto, prefisso = '') {
  const out = [];
  for (const [k, v] of Object.entries(oggetto)) {
    const percorso = prefisso ? `${prefisso}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...foglie(v, percorso));
    else out.push([percorso, v]);
  }
  return out;
}

/** Riga di FONTI.md con la chiave più specifica che corrisponde al percorso (o a un suo "genitore"). */
function rigaPer(percorso) {
  const parti = percorso.split('.');
  for (let n = parti.length; n > 0; n -= 1) {
    const chiave = `\`${parti.slice(0, n).join('.')}\``;
    const riga = righe.find((r) => r.includes(chiave));
    if (riga) return riga;
  }
  return null;
}

function contieneNumero(riga, n) {
  return riga.includes(String(n)) || riga.includes(String(n).replace('.', ','));
}

for (const [percorso, valore] of foglie(REGOLE)) {
  test(`${percorso} è in FONTI.md con il suo valore`, () => {
    const riga = rigaPer(percorso);
    vero(riga, `nessuna riga per ${percorso}`);
    const valori = Array.isArray(valore) ? valore : [valore];
    for (const v of valori) {
      if (typeof v === 'number') vero(contieneNumero(riga, v), `il valore ${v} non compare nella riga`);
      else vero(riga.includes(String(v)), `"${v}" non compare nella riga`);
    }
    // ogni riga deve avere una fonte [Rn] oppure dichiarare che è un dato pratico/scelta dell'app
    vero(/\[R\d+\]|pratic|Scelta|scelta|metodo/.test(riga), 'manca la fonte nella riga');
  });
}

test('REGOLE non si può modificare per sbaglio', () => {
  vero(Object.isFrozen(REGOLE));
});
