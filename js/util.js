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

/** Chili all'italiana, con i decimali solo se servono: 20 → "20", 22.5 → "22,5", 21.25 → "21,25". */
export function kg(valore) {
  return Number(valore).toLocaleString('it-IT', { maximumFractionDigits: 2 });
}

/** Nome del giorno di scheda senza il prefisso: "Giorno 2 — Parte bassa A" → "Parte bassa A". */
export function nomeGiorno(nome) {
  return String(nome ?? '').replace(/^Giorno \d+\s*[—-]\s*/, '');
}

/** Numero scritto dall'utente ("80,5" o "80.5"); null se vuoto o non valido. */
export function numeroDaTesto(testo) {
  const t = String(testo ?? '').replace(',', '.').trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Apre una finestra sopra la pagina. Restituisce una promessa con il valore del pulsante premuto ('' se chiusa). */
export function finestra(html, etichetta) {
  return new Promise((ok) => {
    const d = document.createElement('dialog');
    d.className = 'finestra';
    d.setAttribute('aria-label', etichetta);
    d.innerHTML = `<form method="dialog">${html}</form>`;
    d.addEventListener('close', () => { ok(d.returnValue); d.remove(); });
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(''); }); // tocco fuori = chiudi
    document.body.append(d);
    d.showModal();
    // il browser metterebbe a fuoco il primo pulsante, scorrendo in fondo alle finestre lunghe: si parte dall'alto
    d.tabIndex = -1;
    d.focus();
    d.scrollTop = 0;
  });
}

/** Chiede conferma prima di un'azione. true solo se l'utente preme il pulsante di conferma. */
export async function conferma(titolo, testo, { ok = 'Conferma', pericolo = false } = {}) {
  const risposta = await finestra(`
    <h3>${esc(titolo)}</h3>
    <p>${esc(testo)}</p>
    <div class="riga-pulsanti">
      <button class="btn" value="">Indietro</button>
      <button class="btn ${pericolo ? 'btn--pericolo' : 'btn--primario'}" value="si">${esc(ok)}</button>
    </div>`, titolo);
  return risposta === 'si';
}
