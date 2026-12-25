// storage.js — lettura/scrittura dei dati nella memoria del browser (localStorage) e backup.
// Tutti i dati stanno sotto UNA chiave ("palestra-app") come oggetto JSON con un campo "versione".
// Le funzioni accettano una "memoria" opzionale: nell'app è localStorage, nei test un finto oggetto.

export const CHIAVE = 'palestra-app';
/** Copia di sicurezza dei dati illeggibili: così un salvataggio successivo non li cancella per sempre. */
export const CHIAVE_ROVINATI = 'palestra-app-rovinati';
/** Copia dei dati di prima dell'ultima importazione: permette di tornare indietro. */
export const CHIAVE_PRIMA_IMPORT = 'palestra-app-prima-import';
export const VERSIONE = 2;

/** Versione del motore che genera la scheda: se la scheda salvata è più vecchia, l'app propone di aggiornarla. */
export const VERSIONE_MOTORE = 3;

/** Dati di partenza per un utente nuovo. */
export function datiVuoti() {
  return {
    versione: VERSIONE,
    profilo: null,        // risposte del questionario
    scheda: null,         // scheda di allenamento generata
    diario: [],           // sedute registrate
    pesi: [],             // registro del peso corporeo { data, kg }
    impostazioni: {},
  };
}

/**
 * Migrazioni: per ogni versione vecchia, una funzione che porta i dati alla versione successiva.
 * Non si perde mai nulla: profilo, diario, pesi e impostazioni restano com'erano.
 */
const MIGRAZIONI = {
  // v1 → v2 (app versione 2): la scheda salvata viene marcata come generata dal motore vecchio,
  // così l'app propone di aggiornarla con le regole nuove (il diario resta intatto).
  1: (d) => ({
    ...d,
    versione: 2,
    scheda: d.scheda ? { ...d.scheda, versioneMotore: d.scheda.versioneMotore ?? 1 } : d.scheda,
  }),
};

/** Porta dati di qualunque versione nota alla versione attuale, completando i campi mancanti. */
export function migra(dati) {
  if (!dati || typeof dati !== 'object' || Array.isArray(dati)) {
    throw new Error('Il contenuto non è un oggetto di dati valido.');
  }
  let d = { ...dati };
  if (typeof d.versione !== 'number') d.versione = 1;
  if (d.versione > VERSIONE) {
    throw new Error(`Questi dati vengono da una versione più nuova dell'app (${d.versione}). Aggiorna l'app.`);
  }
  while (d.versione < VERSIONE) {
    const passo = MIGRAZIONI[d.versione];
    if (!passo) throw new Error(`Manca la migrazione dalla versione ${d.versione}.`);
    d = passo(d);
  }
  // completa i campi mancanti senza toccare quelli presenti
  const base = datiVuoti();
  for (const k of Object.keys(base)) {
    if (d[k] === undefined) d[k] = base[k];
  }
  if (!Array.isArray(d.diario)) d.diario = [];
  if (!Array.isArray(d.pesi)) d.pesi = [];
  return d;
}

function memoriaPredefinita() {
  try { return globalThis.localStorage; } catch { return null; }
}

/** Legge i dati. Se mancano o sono rovinati restituisce dati vuoti (l'app non si blocca mai). */
export function leggi(memoria = memoriaPredefinita()) {
  let testo = null;
  try {
    testo = memoria?.getItem(CHIAVE);
    if (!testo) return datiVuoti();
    return migra(JSON.parse(testo));
  } catch (errore) {
    console.warn('Dati salvati illeggibili, uso dati vuoti:', errore);
    try { if (testo) memoria.setItem(CHIAVE_ROVINATI, testo); } catch { /* memoria piena */ }
    return datiVuoti();
  }
}

/** Salva i dati. Restituisce true se è andato a buon fine. */
export function salva(dati, memoria = memoriaPredefinita()) {
  try {
    memoria.setItem(CHIAVE, JSON.stringify({ ...dati, versione: VERSIONE }));
    return true;
  } catch (errore) {
    console.error('Impossibile salvare:', errore);
    // l'interfaccia (app.js) ascolta questo evento e avvisa l'utente: un errore qui non deve passare inosservato
    globalThis.dispatchEvent?.(new Event('palestra-errore-salvataggio'));
    return false;
  }
}

/** Legge, applica una modifica e salva. Esempio: aggiorna(d => { d.profilo = p; }) */
export function aggiorna(modifica, memoria = memoriaPredefinita()) {
  const dati = leggi(memoria);
  const risultato = modifica(dati);
  const nuovi = risultato && typeof risultato === 'object' ? risultato : dati;
  salva(nuovi, memoria);
  return nuovi;
}

/** Cancella tutti i dati dell'app. */
export function cancellaTutto(memoria = memoriaPredefinita()) {
  try { for (const k of [CHIAVE, CHIAVE_ROVINATI, CHIAVE_PRIMA_IMPORT]) memoria.removeItem(k); } catch { /* niente da fare */ }
}

// ---------- Backup ----------

/** Trasforma i dati in testo JSON leggibile, con data di esportazione. */
export function esportaJSON(dati) {
  return JSON.stringify({ app: 'palestra', esportatoIl: new Date().toISOString(), ...dati }, null, 2);
}

/** Controlla e converte il testo di un file di backup. Lancia un errore con messaggio chiaro se non va bene. */
export function importaJSON(testo) {
  let grezzo;
  try {
    grezzo = JSON.parse(testo);
  } catch {
    throw new Error('Il file non è un backup valido (non è JSON leggibile).');
  }
  if (!grezzo || typeof grezzo !== 'object' || grezzo.app !== 'palestra') {
    throw new Error('Il file non sembra un backup di questa app.');
  }
  const { app, esportatoIl, ...dati } = grezzo;
  if (!dati.profilo && !dati.scheda && !dati.diario?.length && !dati.pesi?.length) {
    throw new Error('Il backup è vuoto: i dati attuali non sono stati toccati.');
  }
  return controlla(migra(dati));
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const oggetto = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const sedutaValida = (s) => oggetto(s) && DATA.test(s.data) && Array.isArray(s.esercizi)
  && s.esercizi.every((x) => oggetto(x) && typeof x.id === 'string' && Array.isArray(x.serie) && x.serie.every(oggetto));

/** Un file danneggiato non deve sostituire dati buoni: se qualcosa non torna, l'importazione si ferma. */
function controlla(d) {
  const problemi = [];
  if (d.profilo && !oggetto(d.profilo)) problemi.push('il profilo');
  if (d.scheda && !(Array.isArray(d.scheda.giorni) && d.scheda.giorni.every((g) => oggetto(g) && Array.isArray(g.esercizi)))) problemi.push('la scheda');
  if (!d.diario.every(sedutaValida)) problemi.push('il diario');
  if (!d.pesi.every((p) => oggetto(p) && DATA.test(p.data) && Number.isFinite(p.kg))) problemi.push('i pesi');
  if (!oggetto(d.impostazioni)) problemi.push('le impostazioni');
  if (problemi.length) throw new Error(`Il file è danneggiato (${problemi.join(', ')}): i dati attuali non sono stati toccati.`);
  return d;
}

/** Riassunto leggibile dei dati, per confrontarli prima di importare. */
export function riassuntoDati(d) {
  const ultima = d.diario.map((s) => s.data).sort().pop();
  return { allenamenti: d.diario.length, pesi: d.pesi.length, profilo: Boolean(d.profilo?.completo), ultima: ultima ?? null };
}

/** Sostituisce i dati con quelli importati, tenendo una copia di quelli di prima. */
export function sostituisciDati(nuovi, memoria = memoriaPredefinita()) {
  try {
    memoria.setItem(CHIAVE_PRIMA_IMPORT, memoria.getItem(CHIAVE) ?? '');
  } catch { return false; } // senza la copia di sicurezza non si sostituisce niente
  return salva(nuovi, memoria);
}

/** Torna ai dati di prima dell'importazione. */
export function annullaImportazione(memoria = memoriaPredefinita()) {
  const prima = leggiCopia(CHIAVE_PRIMA_IMPORT, memoria);
  if (!prima) return false;
  memoria.setItem(CHIAVE, prima);
  memoria.removeItem(CHIAVE_PRIMA_IMPORT);
  return true;
}

/** Testo di una copia di sicurezza, o null se non c'è. */
export function leggiCopia(chiave, memoria = memoriaPredefinita()) {
  try { return memoria.getItem(chiave) || null; } catch { return null; }
}

/** Nome del file di backup, es. "palestra-backup-2026-11-30.json". */
export function nomeFileBackup(data = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  const g = `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`; // giorno locale, non UTC
  return `palestra-backup-${g}.json`;
}
