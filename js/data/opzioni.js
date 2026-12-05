// opzioni.js — elenchi di scelte usati dal questionario, dalla scheda e dalla dieta.
// Gli "id" (es. 'manubri') sono quelli salvati nei dati: non cambiarli, o servirà una migrazione.

export const OBIETTIVI = [
  { id: 'ipertrofia', nome: 'Massa (ipertrofia)', descr: 'Aumentare la massa muscolare' },
  { id: 'forza', nome: 'Forza', descr: 'Sollevare carichi più pesanti' },
  { id: 'dimagrimento', nome: 'Dimagrimento', descr: 'Ridurre il grasso corporeo' },
  { id: 'ricomposizione', nome: 'Ricomposizione', descr: 'Meno grasso e più muscolo, peso circa stabile' },
  { id: 'salute', nome: 'Salute', descr: 'Stare bene: forza per la vita quotidiana, cuore e ossa in forma, abitudine sostenibile' },
];

export const ESPERIENZE = [
  { id: 'principiante', nome: 'Principiante', descr: 'Meno di 1 anno di allenamento costante con i pesi' },
  { id: 'intermedio', nome: 'Intermedio', descr: 'Da 1 a 3 anni di allenamento costante' },
  { id: 'avanzato', nome: 'Avanzato', descr: 'Più di 3 anni di allenamento costante' },
];

export const ATTIVITA = [
  { id: 'sedentario', nome: 'Sedentaria', descr: 'Lavoro seduto, pochi spostamenti a piedi' },
  { id: 'leggero', nome: 'Leggera', descr: 'Lavoro seduto ma cammini ogni giorno (circa 30 min)' },
  { id: 'moderato', nome: 'Moderata', descr: 'Lavoro in piedi o molto movimento durante il giorno' },
  { id: 'molto', nome: 'Elevata', descr: 'Lavoro fisico pesante' },
];

export const DURATE = [30, 45, 60, 75, 90];
export const GIORNI = [2, 3, 4, 5, 6];
export const PASTI = [3, 4, 5];

export const ATTREZZI = [
  { id: 'corpo_libero', nome: 'Corpo libero', descr: 'Sempre disponibile' },
  { id: 'manubri', nome: 'Manubri' },
  { id: 'bilanciere', nome: 'Bilanciere con rack e dischi' },
  { id: 'panca', nome: 'Panca regolabile' },
  { id: 'macchine', nome: 'Macchine', descr: 'Leg press, lat machine, chest press…' },
  { id: 'cavi', nome: 'Cavi / pulley' },
  { id: 'sbarra', nome: 'Sbarra per trazioni' },
  { id: 'elastici', nome: 'Elastici' },
  { id: 'kettlebell', nome: 'Kettlebell' },
];

export const ZONE_DOLORE = [
  { id: 'collo', nome: 'Collo' },
  { id: 'spalla', nome: 'Spalla' },
  { id: 'gomito', nome: 'Gomito' },
  { id: 'polso', nome: 'Polso / mano' },
  { id: 'schiena', nome: 'Schiena (zona lombare)' },
  { id: 'anca', nome: 'Anca' },
  { id: 'ginocchio', nome: 'Ginocchio' },
  { id: 'caviglia', nome: 'Caviglia / piede' },
];

// Domande di salute ispirate alle 7 domande generali del PAR-Q+ (Warburton et al., 2011; versione 2023),
// più gravidanza e disturbi alimentari, rilevanti per allenamento e dieta.
export const DOMANDE_SALUTE = [
  { id: 'cuore', testo: 'Un medico ti ha mai detto che hai un problema al cuore o la pressione alta?' },
  { id: 'petto', testo: 'Senti dolore al petto a riposo, nelle attività quotidiane o durante l\'attività fisica?' },
  { id: 'vertigini', testo: 'Negli ultimi 12 mesi hai perso l\'equilibrio per capogiri o hai perso conoscenza?' },
  { id: 'cronica', testo: 'Ti è stata diagnosticata un\'altra malattia cronica (es. diabete, asma, malattie renali)?' },
  { id: 'farmaci', testo: 'Prendi farmaci prescritti per una malattia cronica?' },
  { id: 'ossa', testo: 'Hai (o hai avuto negli ultimi 12 mesi) un problema a ossa, articolazioni o muscoli che potrebbe peggiorare con l\'attività fisica?' },
  { id: 'supervisione', testo: 'Un medico ti ha detto di fare attività fisica solo sotto controllo medico?' },
  { id: 'gravidanza', testo: 'Sei in gravidanza o hai partorito negli ultimi 6 mesi?', soloSesso: 'F' },
  { id: 'dca', testo: 'Soffri o hai sofferto di disturbi del comportamento alimentare (anoressia, bulimia, abbuffate)?' },
];

export const DIETE = [
  { id: 'onnivoro', nome: 'Onnivora', descr: 'Mangio di tutto' },
  { id: 'vegetariano', nome: 'Vegetariana', descr: 'Niente carne e pesce; sì uova e latticini' },
  { id: 'vegano', nome: 'Vegana', descr: 'Nessun prodotto di origine animale' },
];

export const INTOLLERANZE = [
  { id: 'lattosio', nome: 'Lattosio' },
  { id: 'glutine', nome: 'Glutine (celiachia o sensibilità)' },
];

// I 14 allergeni da dichiarare per legge (Regolamento UE 1169/2011, Allegato II)
export const ALLERGENI = [
  { id: 'glutine', nome: 'Cereali con glutine' },
  { id: 'crostacei', nome: 'Crostacei' },
  { id: 'uova', nome: 'Uova' },
  { id: 'pesce', nome: 'Pesce' },
  { id: 'arachidi', nome: 'Arachidi' },
  { id: 'soia', nome: 'Soia' },
  { id: 'latte', nome: 'Latte' },
  { id: 'frutta_guscio', nome: 'Frutta a guscio (noci, mandorle…)' },
  { id: 'sedano', nome: 'Sedano' },
  { id: 'senape', nome: 'Senape' },
  { id: 'sesamo', nome: 'Sesamo' },
  { id: 'solfiti', nome: 'Solfiti' },
  { id: 'lupini', nome: 'Lupini' },
  { id: 'molluschi', nome: 'Molluschi' },
];

/** Trova il nome leggibile di un id in un elenco. */
export function nomeDi(elenco, id) {
  return elenco.find((x) => x.id === id)?.nome ?? id;
}
