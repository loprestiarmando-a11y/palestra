// mini-test.js — un piccolissimo sistema di test fatto a mano (nessuna libreria esterna).
// test('descrizione', () => { uguale(a, b) })  → riga verde se passa, rossa se fallisce.

const risultati = [];

export function test(nome, funzione) {
  try {
    funzione();
    risultati.push({ nome, ok: true });
  } catch (errore) {
    risultati.push({ nome, ok: false, errore: errore.message });
  }
}

export function vero(condizione, messaggio = 'atteso vero') {
  if (!condizione) throw new Error(messaggio);
}

export function uguale(ottenuto, atteso, messaggio = '') {
  const a = JSON.stringify(ottenuto);
  const b = JSON.stringify(atteso);
  if (a !== b) throw new Error(`${messaggio} atteso ${b}, ottenuto ${a}`.trim());
}

export function circa(ottenuto, atteso, tolleranza, messaggio = '') {
  if (typeof ottenuto !== 'number' || Math.abs(ottenuto - atteso) > tolleranza) {
    throw new Error(`${messaggio} atteso ${atteso} ±${tolleranza}, ottenuto ${ottenuto}`.trim());
  }
}

export function lancia(funzione, messaggio = 'attesa un errore') {
  try { funzione(); } catch { return; }
  throw new Error(messaggio);
}

/** Memoria finta che si comporta come localStorage (per non toccare i dati veri). */
export function memoriaFinta(iniziale = {}) {
  const m = new Map(Object.entries(iniziale));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

export function mostraRisultati(gruppo, contenitore) {
  const sezione = document.createElement('section');
  const titolo = document.createElement('h2');
  titolo.textContent = gruppo;
  sezione.append(titolo);
  for (const r of risultati.splice(0)) {
    const riga = document.createElement('div');
    riga.className = r.ok ? 'ok' : 'ko';
    riga.textContent = `${r.ok ? '✔' : '✘'} ${r.nome}${r.ok ? '' : ' — ' + r.errore}`;
    sezione.append(riga);
  }
  contenitore.append(sezione);
}
