// statistiche.js — numeri ricavati dal diario e dal peso: massimali stimati, record, settimane, volume fatto, tendenza.
// Logica pura: riceve dati, restituisce dati. Niente DOM, niente localStorage.

import { REGOLE } from './regole.js';
import { esercizio, MUSCOLI } from './data/esercizi.js';

const M = REGOLE.allenamento.massimale;
const PESO = REGOLE.nutrizione.andamentoPeso;
const GIORNO = 86400000;

const arrotonda = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

/** Sposta una data "AAAA-MM-GG" di n giorni (si lavora in UTC: l'ora legale non crea errori). */
export function spostaData(iso, giorni) {
  return new Date(Date.parse(iso) + giorni * GIORNO).toISOString().slice(0, 10);
}

/** Il lunedì della settimana che contiene la data. */
export function lunediDi(iso) {
  return spostaData(iso, -((new Date(Date.parse(iso)).getUTCDay() + 6) % 7));
}

/** Una serie conta solo se ha almeno una ripetizione. */
export function serieFatte(voce) {
  return voce.serie.filter((r) => r.rip > 0);
}

/** Massimale stimato (1RM) da una serie; null se la serie non è adatta alla formula. */
export function massimaleStimato(kg, rip) {
  if (!(kg > 0) || !(rip > 0) || rip > M.ripetizioniMassime) return null;
  return rip === 1 ? kg : arrotonda(kg * (1 + rip / M.divisore));
}

/** Riassunto di una seduta: serie, ripetizioni e chili sollevati in totale (kg × ripetizioni). */
export function riassuntoSeduta(seduta) {
  let serie = 0; let ripetizioni = 0; let chili = 0;
  for (const x of seduta.esercizi) {
    for (const r of serieFatte(x)) {
      serie += 1;
      if (x.unita === 'secondi') continue;
      ripetizioni += r.rip;
      chili += (r.kg || 0) * r.rip;
    }
  }
  return { serie, ripetizioni, chili: Math.round(chili) };
}

/** Per ogni esercizio con carico: la serie più pesante e il massimale stimato più alto, con la data. */
export function recordPersonali(diario) {
  const record = new Map();
  for (const s of [...diario].sort((a, b) => (a.data < b.data ? -1 : 1))) {
    for (const x of s.esercizi) {
      if (x.unita === 'secondi') continue;
      for (const { kg, rip } of serieFatte(x)) {
        if (!(kg > 0)) continue;
        const r = record.get(x.id) ?? { id: x.id, kg: 0, rip: 0, data: s.data, massimale: null, dataMassimale: null };
        if (kg > r.kg || (kg === r.kg && rip > r.rip)) Object.assign(r, { kg, rip, data: s.data });
        const m = massimaleStimato(kg, rip);
        if (m !== null && m > (r.massimale ?? 0)) Object.assign(r, { massimale: m, dataMassimale: s.data });
        record.set(x.id, r);
      }
    }
  }
  return [...record.values()].sort((a, b) => (b.massimale ?? b.kg) - (a.massimale ?? a.kg));
}

/** Record battuti in una seduta rispetto al diario precedente (la prima volta di un esercizio non conta). */
export function recordBattuti(seduta, diarioPrima) {
  const prima = new Map(recordPersonali(diarioPrima).map((r) => [r.id, r]));
  return recordPersonali([seduta]).flatMap((r) => {
    const v = prima.get(r.id);
    if (!v) return [];
    if (r.kg > v.kg) return [{ id: r.id, tipo: 'carico', kg: r.kg, rip: r.rip, prima: v.kg }];
    if (r.kg === v.kg && r.rip > v.rip) return [{ id: r.id, tipo: 'ripetizioni', kg: r.kg, rip: r.rip, prima: v.rip }];
    if (r.massimale && v.massimale && r.massimale > v.massimale) return [{ id: r.id, tipo: 'massimale', kg: r.massimale, prima: v.massimale }];
    return [];
  });
}

/** Massimale stimato migliore di ogni seduta, per il grafico: [{ data, valore }]. */
export function massimalePerSeduta(diario, id) {
  const perData = new Map();
  for (const s of diario) {
    for (const x of s.esercizi.filter((e) => e.id === id && e.unita !== 'secondi')) {
      const valori = serieFatte(x).map((r) => massimaleStimato(r.kg, r.rip)).filter((v) => v !== null);
      if (valori.length) perData.set(s.data, Math.max(perData.get(s.data) ?? 0, ...valori));
    }
  }
  return [...perData].map(([data, valore]) => ({ data, valore })).sort((a, b) => (a.data < b.data ? -1 : 1));
}

/** I 7 giorni della settimana di oggi, con le sedute fatte. */
export function settimanaCorrente(diario, oggi) {
  const lunedi = lunediDi(oggi);
  const date = new Set(diario.map((s) => s.data));
  return Array.from({ length: 7 }, (_, i) => {
    const data = spostaData(lunedi, i);
    return { data, fatto: date.has(data), oggi: data === oggi, futuro: data > oggi };
  });
}

/** Settimane di fila con almeno un allenamento. Quella in corso, se è ancora vuota, non interrompe la serie. */
export function settimaneDiFila(diario, oggi) {
  const settimane = new Set(diario.map((s) => lunediDi(s.data)));
  let lunedi = lunediDi(oggi);
  if (!settimane.has(lunedi)) lunedi = spostaData(lunedi, -7);
  let n = 0;
  while (settimane.has(lunedi)) { n += 1; lunedi = spostaData(lunedi, -7); }
  return n;
}

/** Calendario delle ultime settimane: elenco di settimane, ognuna con 7 giorni { data, sedute, futuro }. */
export function calendario(diario, oggi, quante = 12) {
  const perData = new Map();
  for (const s of diario) perData.set(s.data, (perData.get(s.data) ?? 0) + 1);
  const inizio = spostaData(lunediDi(oggi), -7 * (quante - 1));
  return Array.from({ length: quante }, (_, w) => Array.from({ length: 7 }, (_g, g) => {
    const data = spostaData(inizio, w * 7 + g);
    return { data, sedute: perData.get(data) ?? 0, futuro: data > oggi };
  }));
}

/** Serie fatte davvero nella settimana che inizia dal lunedì dato, per muscolo (i secondari contano la metà). */
export function volumeFatto(diario, lunedi) {
  const fine = spostaData(lunedi, 7);
  const v = Object.fromEntries(MUSCOLI.map((m) => [m.id, 0]));
  for (const s of diario) {
    if (s.data < lunedi || s.data >= fine) continue;
    for (const x of s.esercizi) {
      const e = esercizio(x.id);
      if (!e) continue;
      const n = serieFatte(x).length;
      for (const m of e.primari) v[m] += n;
      for (const m of e.secondari) v[m] += n * REGOLE.allenamento.contaSecondario;
    }
  }
  return v;
}

/** Media del peso negli ultimi giorni, calcolata per ogni misura: toglie gli alti e bassi quotidiani. */
export function mediaMobile(pesi) {
  const ordinati = [...pesi].sort((a, b) => (a.data < b.data ? -1 : 1));
  return ordinati.map((p) => {
    const da = spostaData(p.data, -(PESO.giorniMedia - 1));
    const finestra = ordinati.filter((x) => x.data >= da && x.data <= p.data);
    return { data: p.data, valore: arrotonda(finestra.reduce((t, x) => t + x.kg, 0) / finestra.length, 2) };
  });
}

/** Tendenza del peso in kg a settimana (retta che passa meglio tra le misure); null se i dati sono pochi. */
export function tendenzaPeso(pesi, oggi) {
  const da = spostaData(oggi, -PESO.giorniTendenza);
  const usati = pesi.filter((p) => p.data >= da && p.data <= oggi);
  if (usati.length < PESO.misureMinime) return null;
  const x = usati.map((p) => Date.parse(p.data) / GIORNO);
  if (Math.max(...x) - Math.min(...x) < PESO.giorniMinimi) return null;
  const mx = x.reduce((a, b) => a + b, 0) / x.length;
  const my = usati.reduce((a, p) => a + p.kg, 0) / x.length;
  const sopra = usati.reduce((t, p, i) => t + (x[i] - mx) * (p.kg - my), 0);
  const sotto = x.reduce((t, xi) => t + (xi - mx) ** 2, 0);
  return arrotonda((sopra / sotto) * 7, 2);
}

/** Peso medio recente da proporre per il piano se è lontano da quello del profilo; altrimenti null. */
export function pesoDaAggiornare(profilo, pesi, oggi) {
  const media = mediaMobile(pesi).pop();
  if (!media || media.data < spostaData(oggi, -PESO.giorniTendenza)) return null; // misura troppo vecchia
  if (profilo.aggiornatoIl && String(profilo.aggiornatoIl).slice(0, 10) > media.data) return null; // profilo più recente
  const kg = arrotonda(media.valore);
  return Math.abs(kg - profilo.peso) >= REGOLE.nutrizione.aggiornaPeso ? kg : null;
}

/** Dischi da mettere su OGNI lato del bilanciere. "resto" = chili per lato che non si possono comporre. */
export function dischiPerLato(kg, barra = REGOLE.allenamento.bilanciere.pesiBarraKg[0]) {
  if (!(kg >= barra)) return null;
  let manca = (kg - barra) / 2;
  const dischi = [];
  for (const d of REGOLE.allenamento.bilanciere.dischiKg) {
    while (manca >= d - 1e-9) { dischi.push(d); manca -= d; }
  }
  return { dischi, resto: arrotonda(manca, 3) };
}
