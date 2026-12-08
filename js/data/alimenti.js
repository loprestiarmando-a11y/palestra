// alimenti.js — database alimenti. Valori per 100 g di parte edibile.
// ⚠️ Valori arrotondati basati sulle Tabelle di composizione degli alimenti CREA (vedi docs/FONTI.md §N13):
// non verificati uno per uno sul sito ufficiale. TUTTI i pesi sono a crudo (pasta, riso, cereali, carne, pesce, legumi secchi).
// Legumi secchi e patate: valori CREA letti sul sito il 08/12/2026 (codici 004000 ceci, 004500 lenticchie, 004120 borlotti, 006500 patate crude).
// Porzione [min, max]: grammi per singolo pasto. Il massimo è una porzione abbondante ma realistica (scelta pratica, non da fonte):
// se servono più calorie o proteine, il piano aggiunge un secondo alimento invece di superarlo.
//
// Campi: id, nome, kcal, proteine, carboidrati, grassi, fibre (g/100 g),
//        categoria, ruoli (dove può comparire nei pasti), porzione [min, max] in grammi,
//        allergeni (id di data/opzioni.js), lattosio, glutine, vegetariano, vegano.
//
// Ruoli nei pasti:
//   colazione_p / colazione_c / colazione_g   parte proteica / carboidrati / grassi della colazione
//   principale_p    secondo piatto di pranzo e cena        principale_c   primo piatto o contorno amidaceo
//   spuntino_p      spuntino proteico                      verdura, frutta, condimento

function a(id, nome, [kcal, proteine, carboidrati, grassi, fibre], categoria, ruoli, porzione, allergeni = [], extra = {}) {
  const animale = ['carne', 'pesce'].includes(categoria);
  const derivatoAnimale = ['latticino', 'uova', 'miele'].includes(categoria);
  return {
    id, nome, kcal, proteine, carboidrati, grassi, fibre, categoria, ruoli, porzione, allergeni,
    lattosio: extra.lattosio ?? false,
    glutine: allergeni.includes('glutine'),
    vegetariano: !animale,
    vegano: !animale && !derivatoAnimale,
  };
}

const L = { lattosio: true };

export const ALIMENTI = Object.freeze([
  // ---------- Cereali, pane, tuberi ----------
  a('pasta', 'Pasta di semola', [353, 12.5, 72, 1.5, 3], 'cereali', ['principale_c'], [40, 150], ['glutine']),
  a('pasta_integrale', 'Pasta integrale', [340, 13, 66, 2.5, 8], 'cereali', ['principale_c'], [40, 150], ['glutine']),
  a('pasta_legumi', 'Pasta di lenticchie', [340, 25, 50, 2.5, 10], 'legumi', ['principale_p'], [40, 120]),
  a('riso', 'Riso', [335, 6.7, 80, 0.4, 1], 'cereali', ['principale_c'], [40, 150]),
  a('riso_integrale', 'Riso integrale', [337, 7.5, 77, 1.9, 3.5], 'cereali', ['principale_c'], [40, 150]),
  a('farro', 'Farro', [335, 15, 67, 2.5, 7], 'cereali', ['principale_c'], [40, 150], ['glutine']),
  a('orzo', 'Orzo perlato', [319, 10.4, 70.5, 1.4, 9], 'cereali', ['principale_c'], [40, 150], ['glutine']),
  a('quinoa', 'Quinoa', [368, 14, 64, 6, 7], 'cereali', ['principale_c'], [40, 150]),
  a('cous_cous', 'Cous cous', [360, 12, 75, 1.5, 4], 'cereali', ['principale_c'], [40, 150], ['glutine']),
  a('patate', 'Patate', [72, 2, 16, 0.1, 1.8], 'tuberi', ['principale_c'], [100, 400]),
  a('patate_dolci', 'Patate dolci', [86, 1.6, 20, 0.1, 3], 'tuberi', ['principale_c'], [100, 400]),
  a('pane', 'Pane comune', [275, 8.5, 58, 1, 3], 'cereali', ['principale_c', 'colazione_c'], [30, 150], ['glutine']),
  a('pane_integrale', 'Pane integrale', [240, 9, 48, 1.5, 6.5], 'cereali', ['principale_c', 'colazione_c'], [30, 150], ['glutine']),
  a('fette_biscottate', 'Fette biscottate', [410, 11, 79, 6, 3.5], 'cereali', ['colazione_c'], [15, 60], ['glutine']),
  a('avena', 'Fiocchi d\'avena', [370, 13, 62, 7, 9], 'cereali', ['colazione_c'], [20, 100], ['glutine']),
  a('gallette_riso', 'Gallette di riso', [380, 8, 81, 3, 3], 'cereali', ['colazione_c'], [15, 60]),
  a('corn_flakes', 'Fiocchi di mais', [370, 7, 84, 0.5, 3], 'cereali', ['colazione_c'], [20, 80], ['glutine']),

  // ---------- Carne, pesce, uova ----------
  a('pollo', 'Petto di pollo', [100, 23.3, 0, 0.8, 0], 'carne', ['principale_p'], [80, 250]),
  a('tacchino', 'Petto di tacchino', [107, 24, 0, 1.2, 0], 'carne', ['principale_p'], [80, 250]),
  a('manzo', 'Manzo magro (fesa)', [129, 21.5, 0, 4.5, 0], 'carne', ['principale_p'], [80, 250]),
  a('maiale', 'Lonza di maiale', [137, 21.3, 0, 5.7, 0], 'carne', ['principale_p'], [80, 250]),
  a('bresaola', 'Bresaola', [151, 32, 0, 2.6, 0], 'carne', ['principale_p'], [40, 100]),
  a('prosciutto_crudo', 'Prosciutto crudo sgrassato', [145, 28.5, 0, 3.4, 0], 'carne', ['principale_p'], [40, 100]),
  a('salmone', 'Salmone', [185, 18.4, 1, 12, 0], 'pesce', ['principale_p'], [80, 200], ['pesce']),
  a('merluzzo', 'Merluzzo', [71, 17, 0, 0.3, 0], 'pesce', ['principale_p'], [100, 300], ['pesce']),
  a('tonno', 'Tonno al naturale (sgocciolato)', [108, 25, 0, 1, 0], 'pesce', ['principale_p'], [50, 160], ['pesce']),
  a('gamberi', 'Gamberi', [71, 13.6, 2.9, 0.6, 0], 'pesce', ['principale_p'], [100, 250], ['crostacei']),
  a('cozze', 'Cozze (parte edibile)', [84, 11.7, 3.4, 2.7, 0], 'pesce', ['principale_p'], [100, 300], ['molluschi']),
  a('uova', 'Uova', [128, 12.4, 0, 8.7, 0], 'uova', ['principale_p', 'colazione_p'], [50, 200], ['uova']),
  a('albume', 'Albume d\'uovo', [43, 10.7, 0.8, 0, 0], 'uova', ['principale_p', 'colazione_p'], [60, 250], ['uova']),

  // ---------- Latte e derivati ----------
  a('latte', 'Latte parzialmente scremato', [46, 3.3, 5, 1.5, 0], 'latticino', ['colazione_p'], [100, 300], ['latte'], L),
  a('latte_senza_lattosio', 'Latte senza lattosio', [46, 3.3, 5, 1.5, 0], 'latticino', ['colazione_p'], [100, 300], ['latte']),
  a('yogurt_greco', 'Yogurt greco 0% grassi', [57, 10, 3.9, 0, 0], 'latticino', ['colazione_p', 'spuntino_p'], [100, 300], ['latte'], L),
  a('yogurt_magro', 'Yogurt magro bianco', [43, 3.5, 5.5, 0.9, 0], 'latticino', ['colazione_p', 'spuntino_p'], [100, 250], ['latte'], L),
  a('skyr', 'Skyr', [63, 11, 4, 0.2, 0], 'latticino', ['colazione_p', 'spuntino_p'], [100, 300], ['latte'], L),
  a('fiocchi_latte', 'Fiocchi di latte', [98, 12, 3, 4.3, 0], 'latticino', ['principale_p', 'spuntino_p'], [100, 250], ['latte'], L),
  a('ricotta', 'Ricotta di vacca', [146, 8.8, 3.5, 10.9, 0], 'latticino', ['principale_p'], [80, 200], ['latte'], L),
  a('mozzarella', 'Mozzarella', [253, 18.7, 0.7, 19.5, 0], 'latticino', ['principale_p'], [50, 125], ['latte'], L),
  a('parmigiano', 'Parmigiano Reggiano', [387, 33.5, 0, 28.1, 0], 'latticino', ['principale_p'], [20, 40], ['latte']),

  // ---------- Legumi e proteine vegetali ----------
  a('ceci', 'Ceci secchi', [343, 20.9, 46.9, 6.3, 13.6], 'legumi', ['principale_p'], [35, 120]),
  a('lenticchie', 'Lenticchie secche', [319, 22.7, 51.1, 1, 13.8], 'legumi', ['principale_p'], [35, 120]),
  a('fagioli', 'Fagioli borlotti secchi', [312, 20.2, 47.7, 2, 17.3], 'legumi', ['principale_p'], [35, 120]),
  a('piselli', 'Piselli', [70, 5.5, 9.3, 0.4, 5], 'legumi', ['principale_p', 'verdura'], [100, 250]),
  a('edamame', 'Edamame surgelati', [120, 11, 7, 5, 5], 'legumi', ['principale_p', 'spuntino_p'], [80, 200], ['soia']),
  a('tofu', 'Tofu', [125, 13, 1.5, 7.5, 1], 'legumi', ['principale_p'], [100, 250], ['soia']),
  a('tempeh', 'Tempeh', [192, 20.3, 4, 10.8, 3.5], 'legumi', ['principale_p'], [80, 200], ['soia']),
  a('seitan', 'Seitan', [125, 25, 4, 1.5, 0.5], 'legumi', ['principale_p'], [80, 200], ['glutine']),
  a('bevanda_soia', 'Bevanda di soia', [40, 3.3, 2, 1.9, 0.5], 'legumi', ['colazione_p'], [150, 300], ['soia']),
  a('yogurt_soia', 'Yogurt di soia bianco', [50, 4, 2.5, 2.5, 1], 'legumi', ['colazione_p', 'spuntino_p'], [125, 250], ['soia']),

  // ---------- Grassi e frutta secca ----------
  a('olio', 'Olio extravergine d\'oliva', [899, 0, 0, 99.9, 0], 'grassi', ['condimento'], [5, 30]),
  a('mandorle', 'Mandorle', [603, 22, 4.6, 55.3, 12.7], 'frutta_secca', ['colazione_g'], [10, 50], ['frutta_guscio']),
  a('noci', 'Noci', [689, 14.3, 5.1, 68.1, 6.2], 'frutta_secca', ['colazione_g'], [10, 40], ['frutta_guscio']),
  a('burro_arachidi', 'Burro di arachidi', [600, 25, 12, 50, 6], 'frutta_secca', ['colazione_g'], [10, 40], ['arachidi']),
  a('semi_chia', 'Semi di chia', [486, 17, 8, 31, 34], 'semi', ['colazione_g'], [10, 30]),
  a('avocado', 'Avocado', [160, 2, 1.8, 15, 6.7], 'frutta', ['condimento'], [30, 150]),

  // ---------- Verdure ----------
  a('zucchine', 'Zucchine', [11, 1.3, 1.4, 0.1, 1.2], 'verdura', ['verdura'], [100, 300]),
  a('spinaci', 'Spinaci', [31, 3.4, 2.9, 0.7, 1.9], 'verdura', ['verdura'], [100, 300]),
  a('broccoli', 'Broccoli', [27, 3, 3.1, 0.4, 3.1], 'verdura', ['verdura'], [100, 300]),
  a('lattuga', 'Insalata (lattuga)', [19, 1.8, 2.2, 0.4, 1.5], 'verdura', ['verdura'], [80, 200]),
  a('pomodori', 'Pomodori', [17, 1, 3.5, 0.2, 1], 'verdura', ['verdura'], [100, 300]),
  a('carote', 'Carote', [35, 1.1, 7.6, 0.2, 3.1], 'verdura', ['verdura'], [100, 250]),
  a('peperoni', 'Peperoni', [22, 0.9, 4.2, 0.3, 1.9], 'verdura', ['verdura'], [100, 300]),
  a('melanzane', 'Melanzane', [18, 1.1, 2.6, 0.4, 2.6], 'verdura', ['verdura'], [100, 300]),
  a('fagiolini', 'Fagiolini', [18, 2.1, 2.4, 0.1, 2.9], 'verdura', ['verdura'], [100, 300]),
  a('funghi', 'Funghi champignon', [20, 3.7, 0.8, 0.3, 2.3], 'verdura', ['verdura'], [100, 300]),
  a('cavolfiore', 'Cavolfiore', [25, 3.2, 2.7, 0.2, 2.4], 'verdura', ['verdura'], [100, 300]),
  a('finocchi', 'Finocchi', [9, 1.2, 1, 0, 2.2], 'verdura', ['verdura'], [100, 300]),
  a('sedano', 'Sedano', [20, 2.3, 2.4, 0.2, 1.6], 'verdura', ['verdura'], [100, 200], ['sedano']),

  // ---------- Frutta ----------
  a('mela', 'Mela', [53, 0.2, 13.7, 0.1, 2], 'frutta', ['frutta'], [100, 250]),
  a('banana', 'Banana', [76, 1.2, 15.4, 0.3, 1.8], 'frutta', ['frutta'], [100, 200]),
  a('arancia', 'Arancia', [34, 0.7, 7.8, 0.2, 1.6], 'frutta', ['frutta'], [100, 300]),
  a('pera', 'Pera', [35, 0.3, 8.8, 0.1, 3.8], 'frutta', ['frutta'], [100, 250]),
  a('kiwi', 'Kiwi', [44, 1.2, 9, 0.6, 2.2], 'frutta', ['frutta'], [100, 200]),
  a('fragole', 'Fragole', [27, 0.9, 5.3, 0.4, 1.6], 'frutta', ['frutta'], [100, 300]),
  a('mirtilli', 'Mirtilli', [25, 0.9, 5.1, 0.2, 3.1], 'frutta', ['frutta'], [100, 250]),
  a('uva', 'Uva', [61, 0.5, 15.6, 0.1, 1.5], 'frutta', ['frutta'], [100, 200]),
  a('pesca', 'Pesca', [27, 0.8, 6.1, 0.1, 1.6], 'frutta', ['frutta'], [100, 300]),
]);

export function alimento(id) {
  return ALIMENTI.find((x) => x.id === id);
}
