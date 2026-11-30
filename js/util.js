// util.js — piccole funzioni di aiuto per l'interfaccia.

/** Rende sicuro un testo prima di inserirlo nell'HTML (evita che venga interpretato come codice). */
export function esc(valore) {
  return String(valore ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Formatta un numero all'italiana (virgola per i decimali). */
export function num(valore, decimali = 0) {
  return Number(valore).toLocaleString('it-IT', { minimumFractionDigits: decimali, maximumFractionDigits: decimali });
}

/** Data di oggi come "AAAA-MM-GG" (ora locale). */
export function oggiISO(data = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`;
}

/** "2026-11-30" → "30/11/2026" */
export function dataIT(iso) {
  const [a, m, g] = String(iso).split('-');
  return g && m && a ? `${g}/${m}/${a}` : String(iso);
}

/** Mostra un breve messaggio in basso che sparisce da solo. */
export function avviso(testo) {
  let box = document.getElementById('toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast';
    box.className = 'toast';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  box.textContent = testo;
  box.classList.add('toast--visibile');
  clearTimeout(box._timer);
  box._timer = setTimeout(() => box.classList.remove('toast--visibile'), 3000);
}
