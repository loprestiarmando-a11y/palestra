// icone.js — piccole icone SVG disegnate a mano (linee semplici, prendono il colore del testo).
// Nessuna libreria esterna: ogni icona è una stringa di HTML pronta da inserire.

const svg = (corpo) => `<svg class="icona" aria-hidden="true" viewBox="0 0 24 24">${corpo}</svg>`;

export const ICONE = {
  orologio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  lista: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  serie: svg('<path d="M4 18V9M10 18V5M16 18v-6M22 18H2"/>'),
  play: svg('<path d="M7 5v14l12-7z"/>'),
  freccia: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  su: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  uguale: svg('<path d="M5 9h14M5 15h14"/>'),
  piu: svg('<path d="M12 5v14M5 12h14"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>'),
  calendario: svg('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  bilancia: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 10a4 4 0 0 1 6 0l-2 2"/>'),
  fuoco: svg('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 2 3 4"/>'),
  fatto: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  meno: svg('<path d="M5 12h14"/>'),
  indietro: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  pausa: svg('<path d="M8 5v14M16 5v14"/>'),
  chiudi: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  scambia: svg('<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>'),
  coppa: svg('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8"/>'),
  libro: svg('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>'),
  video: svg('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/>'),
  cibo: svg('<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 2-3 6s1 5 3 5v7"/>'),
  salva: svg('<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>'),
};
