# FONTI.md — Regole numeriche e loro fonti

Ogni numero che influenza la scheda o la dieta sta nell'oggetto `REGOLE` in [`js/regole.js`](../js/regole.js)
ed è spiegato qui, con la stessa **chiave**. Un test automatico controlla che ogni valore del codice compaia in questa tabella.

> **Approvato dall'utente il 30/11/2026**, compresi i punti ⚠️ così come proposti.

**Legenda affidabilità**
- ✅ **Diretta**: il valore è scritto esplicitamente nella fonte.
- 🟡 **Scelta nell'intervallo**: la fonte dà un intervallo; l'app sceglie un punto dentro quell'intervallo.
- ⚠️ **Da confermare / evidenza debole**: la fonte è debole (sondaggi, consenso di esperti), oppure non ho potuto verificarla sul testo originale, oppure è una scelta prudente dell'app. **Richiede la tua approvazione.**

> Nota: alcuni numeri (es. passi dei pesi, stima della durata) non sono "scientifici" ma pratici: sono indicati come tali.

---

## Allenamento

| § | Chiave `REGOLE.` | Valore nell'app | Fonte | Affidabilità e note |
|---|---|---|---|---|
| A1 | `allenamento.frequenzaMinimaMuscolo` | 2 volte/settimana per muscolo | Schoenfeld, Ogborn, Krieger 2016 (Sports Med) [R3]; ACSM 2009 [R1] | ✅ Allenare un muscolo ≥2 volte/sett. dà più ipertrofia di 1 volta. |
| A2 | `allenamento.divisioni` | 2–3 giorni: fullbody · 4: upperlower · 5: ibrida (upper/lower + push/pull/legs) · 6: ppl | ACSM 2009 [R1] | 🟡 ACSM: principianti corpo intero 2–3 gg; intermedi 3 gg corpo intero o 4 gg upper/lower; avanzati 4–6 gg con split. La "ibrida" a 5 giorni è una scelta dell'app per mantenere ogni muscolo ≥2 volte/sett. |
| A3 | `allenamento.volumeSettimanale.principiante` | 10–12 serie/sett. per muscolo | Schoenfeld, Ogborn, Krieger 2017 (J Sports Sci) [R4]; Baz-Valle et al. 2022 (J Hum Kinet) [R5] | 🟡 ≥10 serie/sett. danno più crescita di <5 [R4]; 12–20 indicato come intervallo ottimale in soggetti allenati [R5]. L'app usa la parte bassa per chi inizia. |
| A3 | `allenamento.volumeSettimanale.intermedio` | 12–16 serie/sett. | come sopra | 🟡 Centro dell'intervallo 12–20 [R5]. |
| A3 | `allenamento.volumeSettimanale.avanzato` | 14–20 serie/sett. | come sopra | 🟡 Parte alta dell'intervallo 12–20 [R5]. |
| A3 | `allenamento.volumeMinimo` / `allenamento.volumeMassimo` | 10 / 20 serie/sett. | [R4], [R5] | ✅ Limiti usati dai test della scheda. |
| A3 | `allenamento.contaSecondario` | una serie vale 1 per il muscolo principale, 0,5 per i secondari | metodo "frazionario" usato nelle meta-analisi recenti sul volume | ⚠️ Convenzione di conteggio dell'app (non una raccomandazione). Serve solo per contare il volume. |
| A4 | `allenamento.seriePerEsercizio` | principiante 2–3 · intermedio 2–4 · avanzato 3–5 | ACSM 2009 [R1] | 🟡 ACSM: 1–3 serie per esercizio (principianti/intermedi), 3–6 (avanzati). ⚠️ Il "4" per gli intermedi è un ponte tra le due indicazioni. |
| A5 | `allenamento.ripetizioni.ipertrofia.principiante` | fondamentali 8–12 · complementari 10–15 | ACSM 2009 [R1]; Schoenfeld et al. 2017 (J Strength Cond Res) [R6] | ✅ ACSM: 8–12 ripetizioni (70–85% 1RM) per principianti e intermedi. 🟡 Complementari fino a 15: carichi più leggeri danno ipertrofia simile se si arriva vicino al cedimento [R6]. |
| A5 | `allenamento.ripetizioni.ipertrofia.intermedio` | fondamentali 8–12 · complementari 10–15 | ACSM 2009 [R1]; [R6] | ✅ / 🟡 come per i principianti (ACSM: stesse indicazioni per principianti e intermedi). |
| A5 | `allenamento.ripetizioni.ipertrofia.avanzato` | fondamentali 6–10 · complementari 10–15 | ACSM 2009 [R1]; [R6] | 🟡 ACSM avanzati: 1–12 ripetizioni con prevalenza 6–12. |
| A5 | `allenamento.ripetizioni.forza.principiante` | fondamentali 8–12 · complementari 8–12 | ACSM 2009 [R1] | ✅ ACSM: per i principianti carichi da 8–12 RM anche per la forza. |
| A5 | `allenamento.ripetizioni.forza.intermedio` | fondamentali 4–6 · complementari 8–12 | ACSM 2009 [R1] | 🟡 ACSM intermedi/avanzati: 1–12 RM a periodi, con enfasi sui carichi pesanti 1–6 RM. |
| A5 | `allenamento.ripetizioni.forza.avanzato` | fondamentali 3–5 · complementari 6–10 | ACSM 2009 [R1] | 🟡 come sopra; 3–5 RM superiori a 9–11 RM per la forza massima (studio citato da ACSM). |
| A6 | `allenamento.recupero.forza` | fondamentali 180 s · complementari 90 s | ACSM 2009 [R1]; Grgic et al. 2018 (Sports Med) [R7] | ✅ ACSM: almeno 2–3 min (fino a 3–5) per esercizi fondamentali pesanti; 1–2 min per i complementari. |
| A6 | `allenamento.recupero.ipertrofia` | fondamentali 120 s · complementari 90 s | ACSM 2009 [R1]; Singer et al. 2024 (Front Sports Act Living) [R8] | ✅ ACSM: 1–2 min (2–3 per i fondamentali pesanti). Singer 2024: piccolo vantaggio sopra i 60 s, nessuna differenza rilevante oltre i 90 s. |
| A7 | `allenamento.rir.principiante` | fondamentali 3 · complementari 2 | Refalo et al. 2023 (Sports Med) [R9]; Helms et al. 2016 (Strength Cond J) [R10] | 🟡 Non serve arrivare al cedimento: fermarsi vicino (1–3 RIR) dà risultati simili [R9]. Chi inizia stima peggio il RIR [R10], quindi margine più ampio. |
| A7 | `allenamento.rir.intermedio` | fondamentali 2 · complementari 1 | [R9], [R10] | 🟡 |
| A7 | `allenamento.rir.avanzato` | fondamentali 2 · complementari 1 | [R9], [R10] | 🟡 |
| A8 | `allenamento.progressione.incrementoPiccoli` | +2,5% (0,025) | ACSM 2009 [R1] | 🟡 ACSM: aumentare il carico del 2–10% (percentuale minore per muscoli piccoli). |
| A8 | `allenamento.progressione.incrementoGrandi` | +5% (0,05) | ACSM 2009 [R1] | 🟡 Percentuale maggiore per esercizi con grandi masse muscolari. |
| A8 | `allenamento.progressione.sedutePerConferma` | 2 sedute di fila | ACSM 2009 [R1] | ✅ "quando si eseguono 1–2 ripetizioni oltre l'obiettivo in due sedute consecutive". |
| A8 | `allenamento.progressione.passoMinimoKg` | manubri 1 · bilanciere 2,5 · macchine 2,5 · cavi 2,5 · kettlebell 4 kg | — | Dato pratico (pesi disponibili di solito in palestra), non scientifico. L'aumento viene arrotondato a questi passi. |
| A9 | `allenamento.scarico.ogniSettimane` | 1 settimana di scarico ogni 5 (4 di carico + 1) | Rogerson et al. 2024 (Sports Med Open) [R11] | ⚠️ **Evidenza debole**: sondaggio su 246 atleti (scarico circa ogni 5,6 ± 2,3 settimane, durata circa 1 settimana). Non ci sono studi controllati che indichino la frequenza ottimale. |
| A9 | `allenamento.scarico.fattoreSerie` | serie × 0,5 (dimezzate) | [R11] | ⚠️ **Evidenza debole**: gli atleti riducono serie e ripetizioni, mantengono la frequenza. Il valore 0,5 è una scelta dell'app. |
| A9 | `allenamento.scarico.rirExtra` | RIR +2 durante lo scarico | [R11] | ⚠️ **Evidenza debole**: gli atleti riducono lo sforzo aumentando il RIR; il +2 è una scelta dell'app. |
| A10 | `allenamento.durata.secondiPerSerie` | 40 s per serie (esecuzione) | — | Stima pratica dell'app per far stare la seduta nel tempo scelto. |
| A10 | `allenamento.durata.minutiRiscaldamento` | 8 minuti | — | Stima pratica dell'app. |
| A11 | `allenamento.muscoliAccessori` | polpacci, addome | — | Scelta pratica dell'app: per questi muscoli il volume minimo non viene imposto. Ricevono 1 esercizio quando c'è tempo e sono i primi a essere tolti se la seduta è troppo lunga (l'addome lavora anche negli esercizi multiarticolari). |
| A11 | `allenamento.isometricoSecondi` | 20–45 secondi per serie (es. plank) | — | Dato pratico per gli esercizi di tenuta, al posto delle ripetizioni. |

## Nutrizione

| § | Chiave `REGOLE.` | Valore nell'app | Fonte | Affidabilità e note |
|---|---|---|---|---|
| N1 | `nutrizione.mifflin` | MB = 10 × peso + 6,25 × altezza − 5 × età + 5 (uomo) / -161 (donna) | Mifflin et al. 1990 (Am J Clin Nutr) [R12]; Frankenfield et al. 2005 (J Am Diet Assoc) [R13] | ✅ Equazione originale; la revisione sistematica [R13] la indica come la più accurata negli adulti sani, normopeso e obesi. |
| N2 | `nutrizione.pal` | sedentario 1,4 · leggero 1,55 · moderato 1,75 · molto 2,05 | FAO/WHO/UNU 2004 [R14] | 🟡 Categorie FAO: sedentario/leggero 1,40–1,69; attivo/moderato 1,70–1,99; vigoroso 2,00–2,40. L'app sceglie punti prudenti dentro ogni categoria. Le sedute in palestra sono aggiunte a parte (N3). |
| N3 | `nutrizione.metPesi` | 3,5 MET | Ainsworth et al. 2011, Compendium of Physical Activities (Med Sci Sports Exerc), codice 02054 [R15] | ✅ "allenamento con pesi, più esercizi, 8–15 ripetizioni": 3,5 MET (stesso valore nel Compendium 2024). Calorie della seduta = (MET − 1) × peso × ore. |
| N4 | `nutrizione.kcalPerKg` | 7700 kcal per kg | Hall 2008 (Int J Obes) [R16] | ⚠️ È un'approssimazione classica: Hall mostra che il valore reale varia con la composizione corporea. Accettabile per stimare il deficit, non per previsioni precise. |
| N5 | `nutrizione.perditaSettimanale.obiettivo` | 0,5% del peso a settimana (0,005) | Helms, Aragon, Fitschen 2014 (J Int Soc Sports Nutr) [R17]; Garthe et al. 2011 (Int J Sport Nutr Exerc Metab) [R18] | ✅ Helms: perdite di circa 0,5–1%/settimana per conservare la massa muscolare. L'app usa il valore più prudente. |
| N5 | `nutrizione.perditaSettimanale.massimo` | 1% del peso a settimana (0,01) | [R17] | ✅ L'app non propone mai perdite più rapide. |
| N6 | `nutrizione.surplus.ipertrofia` | +10% sul mantenimento (0,1) | Iraki et al. 2019 (Sports) [R19] | 🟡 Iraki: surplus di circa 10–20%, con aumento di peso di circa 0,25–0,5%/settimana; più conservativo per chi è avanzato. L'app usa il 10%. |
| N6 | `nutrizione.surplus.forza` | 0 (mantenimento) | — | ⚠️ **Scelta prudente dell'app**: per la forza un surplus non è necessario. Se preferisci, si può usare lo stesso +10% dell'ipertrofia. |
| N6 | `nutrizione.surplus.ricomposizione` | 0 (mantenimento) | Barakat et al. 2020 (Strength Cond J) [R20] | ⚠️ La revisione descrive la ricomposizione con calorie al mantenimento o in leggero deficit e proteine alte; non fissa un numero. **Non ho potuto leggere il testo completo.** |
| N7 | `nutrizione.minimoKcal` | uomo 1500 · donna 1200 kcal/giorno, e mai sotto il metabolismo basale | NHLBI 1998, Clinical Guidelines on Overweight and Obesity [R21] | ⚠️ **Da confermare**: sono le soglie prudenti comunemente usate, derivate dalle diete ipocaloriche delle linee guida NHLBI (circa 1000–1200 kcal donne, 1200–1600 uomini). **Non ho potuto verificare la cifra esatta sul testo originale.** L'app usa valori più alti del minimo per sicurezza. |
| N8 | `nutrizione.proteine.normale` | 1,6 g/kg/giorno | Morton et al. 2018 (Br J Sports Med) [R22]; Jäger et al. 2017, posizione ISSN [R23] | ✅ Meta-analisi: beneficio sulla massa magra fino a circa 1,6 g/kg (intervallo di confidenza fino a 2,2). ISSN: 1,4–2,0 g/kg. |
| N8 | `nutrizione.proteine.deficit` | 2 g/kg/giorno (dimagrimento e ricomposizione) | [R23]; Helms et al. 2014 [R17] | 🟡 Parte alta ISSN; Helms indica 2,3–3,1 g/kg di **massa magra** in deficit, che corrisponde a circa 2 g/kg di peso totale. |
| N8 | `nutrizione.bmiSogliaProteine` / `nutrizione.bmiRiferimentoProteine` | oltre BMI 30, proteine calcolate sul peso a BMI 25 | — | ⚠️ **Scelta dell'app**: con molto grasso corporeo, i g/kg di peso totale sovrastimano il fabbisogno (le fonti ragionano su massa magra). Correttivo semplice, senza una fonte che fissi questi numeri. |
| N8 | `nutrizione.proteinePerPasto` | 0,4 g/kg per pasto | Schoenfeld & Aragon 2018 (J Int Soc Sports Nutr) [R24] | ✅ 0,4 g/kg a pasto su almeno 4 pasti. Usato per i consigli di distribuzione. |
| N9 | `nutrizione.grassi.quota` | 25% delle calorie (0,25) | LARN, V revisione (SINU 2024) [R25] | 🟡 Intervallo di riferimento per gli adulti: 20–35% dell'energia. |
| N9 | `nutrizione.grassi.minimo` / `nutrizione.grassi.massimo` | 20% / 35% (0,2 / 0,35) | [R25] | ✅ |
| N9 | `nutrizione.saturiMassimo` | grassi saturi < 10% (0,1) | [R25]; OMS | ✅ |
| N10 | `nutrizione.fibre.per1000kcal` | 14 g ogni 1000 kcal | LARN [R25] | 🟡 LARN adulti: 12,6–16,7 g/1000 kcal. |
| N10 | `nutrizione.fibre.minimo` | almeno 25 g/giorno | LARN [R25]; EFSA 2010 | ✅ |
| N11 | `nutrizione.acqua` | uomo 2,5 L · donna 2 L al giorno (da bevande e cibi) | EFSA 2010, Dietary Reference Values for water [R26] | ✅ Assunzioni adeguate di acqua totale. Con l'allenamento serve bere di più (evitare cali di peso > 2% per sudore). |
| N12 | `nutrizione.kcalPerGrammo` | proteine 4 · carboidrati 4 · grassi 9 · fibre 2 kcal/g | Regolamento UE 1169/2011, Allegato XIV [R27] | ✅ Coefficienti di legge per le etichette. |
| N13 | (database `js/data/alimenti.js`) | valori nutrizionali per 100 g di circa 80 alimenti | Tabelle di composizione degli alimenti CREA [R29] | ⚠️ **Valori arrotondati basati sulle tabelle CREA, non verificati uno per uno sul sito ufficiale.** Adatti a giornate *di esempio* (tolleranza ±10%), non a etichette o diete cliniche. Porzioni minime/massime: dato pratico, adattato alle calorie del piano. |

## Salute

| § | Chiave `REGOLE.` | Valore nell'app | Fonte | Affidabilità e note |
|---|---|---|---|---|
| S1 | `salute.attivitaAerobica` | 150–300 minuti/settimana di attività moderata | Bull et al. 2020, Linee guida OMS (Br J Sports Med) [R28] | ✅ Più rafforzamento muscolare almeno 2 giorni/settimana. Mostrato come consiglio. |

## Regole non numeriche (sicurezza)

- **Screening salute**: domande ispirate al PAR-Q+ (Warburton et al. 2011, Health Fit J Can; versione 2023). Un "sì" → invito a consultare il medico prima di iniziare.
- **Gravidanza/post-parto** → nessun piano calorico; rimando a ginecologo/ostetrica.
- **Disturbi alimentari** → nessuna dieta ipocalorica; rimando a un professionista.
- **Dolori/infortuni** → esclusi gli esercizi che sollecitano la zona (regola dell'app, prudenziale).
- **Allergeni**: i 14 del Regolamento UE 1169/2011, Allegato II.

---

## Bibliografia

- **[R1]** American College of Sports Medicine (Ratamess NA et al.). Progression models in resistance training for healthy adults. *Med Sci Sports Exerc*. 2009;41(3):687–708. *(Testo completo verificato.)* — Nel 2026 l'ACSM ha pubblicato un aggiornamento (Currier et al., *Med Sci Sports Exerc* 2026;58(4)): dai riassunti consultati conferma ≥2 sedute/sett., ≥10 serie/sett. per muscolo per l'ipertrofia e allenamento vicino al cedimento (circa 2–3 RIR). ⚠️ Testo originale non letto.
- **[R3]** Schoenfeld BJ, Ogborn D, Krieger JW. Effects of resistance training frequency on measures of muscle hypertrophy: a systematic review and meta-analysis. *Sports Med*. 2016;46(11):1689–1697.
- **[R4]** Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. *J Sports Sci*. 2017;35(11):1073–1082.
- **[R5]** Baz-Valle E, Balsalobre-Fernández C, Alix-Fages C, Santos-Concejero J. A systematic review of the effects of different resistance training volumes on muscle hypertrophy. *J Hum Kinet*. 2022;81:199–210.
- **[R6]** Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and hypertrophy adaptations between low- vs. high-load resistance training: a systematic review and meta-analysis. *J Strength Cond Res*. 2017;31(12):3508–3523.
- **[R7]** Grgic J, Schoenfeld BJ, Skrepnik M, Davies TB, Mikulic P. Effects of rest interval duration in resistance training on measures of muscular strength: a systematic review. *Sports Med*. 2018;48(1):137–151.
- **[R8]** Singer A, Wolf M, Generoso L, et al. Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy. *Front Sports Act Living*. 2024;6:1429789.
- **[R9]** Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. *Sports Med*. 2023;53(3):649–665.
- **[R10]** Helms ER, Cronin J, Storey A, Zourdos MC. Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training. *Strength Cond J*. 2016;38(4):42–49.
- **[R11]** Rogerson D, Nolan D, Korakakis PA, et al. Deloading practices in strength and physique sports: a cross-sectional survey. *Sports Med Open*. 2024;10:26.
- **[R12]** Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. *Am J Clin Nutr*. 1990;51(2):241–247.
- **[R13]** Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. *J Am Diet Assoc*. 2005;105(5):775–789.
- **[R14]** FAO/WHO/UNU. *Human energy requirements*. Report of a Joint FAO/WHO/UNU Expert Consultation. Roma, 2004.
- **[R15]** Ainsworth BE et al. 2011 Compendium of Physical Activities: a second update of codes and MET values. *Med Sci Sports Exerc*. 2011;43(8):1575–1581.
- **[R16]** Hall KD. What is the required energy deficit per unit weight loss? *Int J Obes*. 2008;32(3):573–576.
- **[R17]** Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. *J Int Soc Sports Nutr*. 2014;11:20.
- **[R18]** Garthe I, Raastad T, Refsnes PE, Koivisto A, Sundgot-Borgen J. Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes. *Int J Sport Nutr Exerc Metab*. 2011;21(2):97–104.
- **[R19]** Iraki J, Fitschen P, Espinar S, Helms E. Nutrition recommendations for bodybuilders in the off-season: a narrative review. *Sports (Basel)*. 2019;7(7):154.
- **[R20]** Barakat C, Pearson J, Escalante G, Campbell B, De Souza EO. Body recomposition: can trained individuals build muscle and lose fat at the same time? *Strength Cond J*. 2020;42(5):7–21. ⚠️ Testo completo non letto.
- **[R21]** National Heart, Lung, and Blood Institute. *Clinical Guidelines on the Identification, Evaluation, and Treatment of Overweight and Obesity in Adults: The Evidence Report*. NIH, 1998. ⚠️ Cifra esatta non verificata sul testo.
- **[R22]** Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. *Br J Sports Med*. 2018;52(6):376–384.
- **[R23]** Jäger R, Kerksick CM, Campbell BI, et al. International Society of Sports Nutrition Position Stand: protein and exercise. *J Int Soc Sports Nutr*. 2017;14:20.
- **[R24]** Schoenfeld BJ, Aragon AA. How much protein can the body use in a single meal for muscle-building? Implications for daily protein distribution. *J Int Soc Sports Nutr*. 2018;15:10.
- **[R25]** SINU — Società Italiana di Nutrizione Umana. *LARN — Livelli di Assunzione di Riferimento di Nutrienti ed energia per la popolazione italiana*, V revisione, 2024.
- **[R26]** EFSA Panel on Dietetic Products, Nutrition and Allergies. Scientific Opinion on Dietary Reference Values for water. *EFSA Journal*. 2010;8(3):1459.
- **[R27]** Regolamento (UE) n. 1169/2011 relativo alla fornitura di informazioni sugli alimenti ai consumatori, Allegati II e XIV.
- **[R28]** Bull FC, Al-Ansari SS, Biddle S, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. *Br J Sports Med*. 2020;54(24):1451–1462.
- **[R29]** CREA — Centro di ricerca Alimenti e Nutrizione. *Tabelle di composizione degli alimenti* (alimentinutrizione.it). ⚠️ Valori riportati in modo approssimato.
