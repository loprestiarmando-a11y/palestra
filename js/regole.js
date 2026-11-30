// regole.js — TUTTI i numeri che influenzano scheda e dieta, in un unico punto.
// Ogni valore è spiegato, con la sua fonte, in docs/FONTI.md (stessa chiave, es. `allenamento.volumeSettimanale.principiante`).
// Un test (tests/test-regole.js) controlla che nessun valore manchi da FONTI.md.

export const REGOLE = Object.freeze({
  allenamento: {
    // Allenare ogni muscolo almeno 2 volte a settimana (FONTI.md §A1)
    frequenzaMinimaMuscolo: 2,
    // Divisione in base ai giorni disponibili (FONTI.md §A2)
    divisioni: { 2: 'fullbody', 3: 'fullbody', 4: 'upperlower', 5: 'ibrida', 6: 'ppl' },
    // Serie settimanali per gruppo muscolare: [minimo, massimo] (FONTI.md §A3)
    volumeSettimanale: { principiante: [10, 12], intermedio: [12, 16], avanzato: [14, 20] },
    volumeMinimo: 10,
    volumeMassimo: 20,
    // Una serie conta 1 per il muscolo principale e 0,5 per i muscoli secondari (FONTI.md §A3)
    contaSecondario: 0.5,
    // Serie per esercizio in una seduta (FONTI.md §A4)
    seriePerEsercizio: { principiante: [2, 3], intermedio: [2, 4], avanzato: [3, 5] },
    // Ripetizioni [min, max] per obiettivo e livello (FONTI.md §A5).
    // Dimagrimento e ricomposizione usano lo schema "ipertrofia".
    ripetizioni: {
      ipertrofia: {
        principiante: { fondamentale: [8, 12], complementare: [10, 15] },
        intermedio: { fondamentale: [8, 12], complementare: [10, 15] },
        avanzato: { fondamentale: [6, 10], complementare: [10, 15] },
      },
      forza: {
        principiante: { fondamentale: [8, 12], complementare: [8, 12] },
        intermedio: { fondamentale: [4, 6], complementare: [8, 12] },
        avanzato: { fondamentale: [3, 5], complementare: [6, 10] },
      },
    },
    // Recupero tra le serie, in secondi (FONTI.md §A6)
    recupero: {
      forza: { fondamentale: 180, complementare: 90 },
      ipertrofia: { fondamentale: 120, complementare: 90 },
    },
    // Ripetizioni lasciate "in riserva" a fine serie (RIR) (FONTI.md §A7)
    rir: {
      principiante: { fondamentale: 3, complementare: 2 },
      intermedio: { fondamentale: 2, complementare: 1 },
      avanzato: { fondamentale: 2, complementare: 1 },
    },
    // Progressione del carico (FONTI.md §A8)
    progressione: {
      incrementoPiccoli: 0.025,   // +2,5% esercizi per muscoli piccoli / monoarticolari
      incrementoGrandi: 0.05,     // +5% esercizi multiarticolari per muscoli grandi
      sedutePerConferma: 2,       // massimo delle ripetizioni raggiunto in 2 sedute di fila
      passoMinimoKg: { manubri: 1, bilanciere: 2.5, macchine: 2.5, cavi: 2.5, kettlebell: 4 },
    },
    // Settimana di scarico (FONTI.md §A9)
    scarico: { ogniSettimane: 5, fattoreSerie: 0.5, rirExtra: 2 },
    // Stima della durata di una seduta (FONTI.md §A10)
    durata: { secondiPerSerie: 40, minutiRiscaldamento: 8 },
    // Muscoli senza volume minimo imposto, e durata delle serie "di tenuta" (FONTI.md §A11)
    muscoliAccessori: ['polpacci', 'addome'],
    isometricoSecondi: [20, 45],
  },

  nutrizione: {
    // Metabolismo basale, equazione di Mifflin-St Jeor (FONTI.md §N1)
    // MB = 10·peso(kg) + 6,25·altezza(cm) − 5·età + (5 uomo | −161 donna)
    mifflin: { peso: 10, altezza: 6.25, eta: 5, costanteM: 5, costanteF: -161 },
    // Livello di attività fisica (PAL) per l'attività quotidiana (FONTI.md §N2)
    pal: { sedentario: 1.4, leggero: 1.55, moderato: 1.75, molto: 2.05 },
    // MET dell'allenamento con i pesi, per stimare le calorie delle sedute (FONTI.md §N3)
    metPesi: 3.5,
    // kcal per kg di peso corporeo perso o guadagnato (approssimazione) (FONTI.md §N4)
    kcalPerKg: 7700,
    // Velocità di dimagrimento, frazione del peso a settimana (FONTI.md §N5)
    perditaSettimanale: { obiettivo: 0.005, massimo: 0.01 },
    // Surplus calorico rispetto al mantenimento (FONTI.md §N6)
    surplus: { ipertrofia: 0.1, forza: 0, ricomposizione: 0 },
    // Soglia minima di sicurezza (kcal/giorno); mai sotto anche il metabolismo basale (FONTI.md §N7)
    minimoKcal: { M: 1500, F: 1200 },
    // Proteine in g per kg di peso corporeo (FONTI.md §N8)
    proteine: { normale: 1.6, deficit: 2 },
    // Oltre BMI 30 le proteine si calcolano sul peso che corrisponde a BMI 25 (FONTI.md §N8)
    bmiSogliaProteine: 30,
    bmiRiferimentoProteine: 25,
    proteinePerPasto: 0.4,
    // Grassi come quota delle calorie (FONTI.md §N9)
    grassi: { quota: 0.25, minimo: 0.2, massimo: 0.35 },
    saturiMassimo: 0.1,
    // Fibre (FONTI.md §N10)
    fibre: { per1000kcal: 14, minimo: 25 },
    // Acqua totale al giorno in litri, da bevande + cibi (FONTI.md §N11)
    acqua: { M: 2.5, F: 2 },
    // Energia per grammo (FONTI.md §N12)
    kcalPerGrammo: { proteine: 4, carboidrati: 4, grassi: 9, fibre: 2 },
  },

  salute: {
    // Attività aerobica consigliata in minuti/settimana di intensità moderata (FONTI.md §S1)
    attivitaAerobica: [150, 300],
  },
});
