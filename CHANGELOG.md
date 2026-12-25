# Novità

## Versione 3.2 — dicembre 2026

- **Riscaldamento**: prima del primo esercizio di ogni gruppo muscolare l'app propone due serie leggere (40% e 80% del peso, 6 ripetizioni),
  con chili e dischi già calcolati. Fonti lette per intero: Ribeiro 2020 e Iversen 2021; regola segnata "debole" perché lo studio
  riguarda 40 uomini allenati e due esercizi.

## Versione 3.1 — dicembre 2026

Correzioni nate da una revisione critica della versione 3.

### Sicurezza
- Il **blocco medico vale anche nel Diario**: prima si poteva iniziare un allenamento da lì. Lo storico resta leggibile.
- Se segnali un dolore dopo aver creato la scheda, prima di allenarti va aggiornata.

### Dati che non si perdono
- **Aggiornamenti tutto-o-niente**: con poco segnale l'app poteva mescolare file vecchi e nuovi e restare vuota. Se non parte, ora lo dice e propone "Ricarica".
- **Allenamenti correggibili** dallo storico, data compresa; conferma sui numeri improbabili (425 kg invece di 42,5).
- **Importazione**: i file vuoti o danneggiati vengono rifiutati, si vede cosa contiene il file e si può tornare indietro.
- Avviso in Oggi se i dati salvati si sono rovinati, con la copia da scaricare.
- Le modifiche al profilo valgono solo dopo "Salva profilo".

### Allenamento
- Le **settimane di scarico** non dicono più "aumenta" e non falsano i consigli successivi.
- Conta solo ✓: le serie scritte ma non spuntate vengono chieste al salvataggio; se mancano i kg l'app li chiede (niente più "0 kg").
- A fine esercizio il pulsante per il prossimo è subito sotto le serie; il resto è in "Altro".
- Plank ed esercizi a tempo: niente kg, conto alla rovescia che segna la serie da solo.
- Il recupero finito resta visibile con il tempo in più. Un allenamento rimasto aperto si può salvare, continuare o eliminare.
- Chi ha i pesi non riceve più elastici o corpo libero come **esercizio principale** (le schede esistenti vanno aggiornate con il pulsante).

### Cibo
- **Cibi esclusi**: capisce gruppi ("pesce", "latticini"), singolare e plurale, e mostra subito cosa toglie e cosa non riconosce.
- Se il peso medio si allontana di 2 kg da quello del profilo, propone di ricalcolare il piano (`nutrizione.aggiornaPeso`, dato pratico).
- Le spunte della lista della spesa restano.

### Altro
- Guida "Mettila nella schermata Home"; sul telefono il backup si può condividere.

## Versione 3 — dicembre 2026

- **Nuova schermata "Oggi"**, la prima che si apre: prossimo allenamento, giorni allenati della settimana, pasti e peso da registrare al volo.
  La barra in basso passa a 5 voci (Oggi, Scheda, Diario, Cibo, Progressi); il Profilo è in alto a destra.
- **Allenamento dal vivo** rifatto: un esercizio alla volta, tocchi ✓ e il recupero parte da solo. L'app mostra cosa hai fatto l'ultima volta e
  l'obiettivo di ogni serie, calcola i dischi per lato del bilanciere, ricorda le tue note, permette di cambiare esercizio solo per oggi e di
  aggiungere o togliere serie. Lo schermo resta acceso (se il telefono lo permette). Alla fine c'è un riepilogo con i record battuti.
- **Progressi** ampliati: media del peso su 7 giorni e tendenza confrontata con il piano (con avviso se il peso scende troppo in fretta),
  massimale stimato, record personali, calendario di 12 settimane, serie fatte per muscolo. Toccando i grafici si leggono i valori.
- **Alimentazione**: scegli la giornata, spunti i pasti e vedi calorie e proteine mangiate; **lista della spesa** per 3, 5 o 7 giorni.
- **Catalogo** degli 81 esercizi con ricerca, filtro per muscolo e "solo adatti a me".
- **Timer** con −15 secondi; versione per **computer** con barra laterale e due colonne; finestre di conferma più chiare.
- Più veloce con poco segnale; i file dell'analisi video non si riscaricano a ogni aggiornamento.
- Nuove regole nella knowledge base: `allenamento.massimale` (Epley; fonte Mayhew 2008, segnata "debole" perché il testo completo non è stato letto),
  `allenamento.bilanciere` e `nutrizione.andamentoPeso` (dati pratici).

### Corretti
- Alcune sezioni si aprivano con il titolo nascosto sotto l'intestazione.
- Premere "+15 s" o "Pausa" appena finito il recupero causava un errore.
- Dopo aver sostituito un esercizio, le serie settimanali per muscolo non venivano ricalcolate.
- Dati salvati illeggibili venivano sovrascritti al salvataggio successivo: ora se ne tiene una copia.
- Se il salvataggio falliva (memoria piena) l'app non lo diceva.

## Versione 2.2 — dicembre 2026

- **Nuova sezione "Video"** (barra in basso): carichi il video di una serie di **curl per bicipiti** girato di lato e l'app
  conta le ripetizioni, misura l'angolo del gomito in basso e in alto, i tempi di salita e di discesa, lo slancio del busto
  e lo spostamento del gomito, poi dà un consiglio con la priorità. Lo scheletro disegnato sopra il video permette di rivedere ogni ripetizione.
- Usa **MediaPipe Pose** (Google, Apache 2.0) salvato dentro l'app in `vendor/mediapipe/`: il video non lascia mai il telefono.
  È l'unica libreria esterna dell'app (eccezione scritta in `CLAUDE.md`); si scarica solo la prima volta che si preme "Analizza".
- Nuove regole `allenamento.analisiVideo.*` nella knowledge base, con due fonti nuove (Schoenfeld 2015 sulla durata della
  ripetizione, Pallarés 2021 sull'ampiezza del movimento). Le soglie di busto e gomito sono valori pratici dell'app, segnalati come tali.

## Versione 2.1 — dicembre 2026

- **Nuova grafica** in tutte le sezioni (sempre tema scuro, solo CSS, nessuna libreria):
  - intestazione con logo e avviso medico compatto, sempre visibile, che si apre per leggere il testo intero;
  - Scheda: card "Prossimo allenamento" con pulsante **Inizia allenamento** che apre subito il diario, barra delle settimane del ciclo, esercizi numerati con etichette (serie × ripetizioni, RIR, recupero);
  - Diario: card dell'allenamento in corso, esercizi numerati, suggerimenti con icona, colonne kg/ripetizioni più leggibili, timer come card sopra la barra, storico con numero di esercizi e serie;
  - Alimentazione: calorie in grande e macronutrienti in tre riquadri;
  - Progressi: grafico con area colorata e riquadri con ultimo valore, variazione e numero di misure;
  - Profilo: riquadro con obiettivo, età, peso e altezza; questionario dentro una card.
- **Porzioni realistiche** nelle giornate di esempio: ogni alimento ha una porzione massima per pasto (es. patate 400 g, pasta e riso 150 g crudi, carne 250 g) che non viene più "gonfiata" per chi ha un fabbisogno alto. Se servono più calorie o proteine, pranzo e cena ricevono un secondo alimento (es. pane accanto alle patate). Prima, su profili con molte calorie, si arrivava a 1 kg di patate.
- Patate allineate ai valori CREA (72 kcal per 100 g crude).
- Con fabbisogni molto alti (oltre ~3800 kcal) l'app avvisa se le giornate restano sotto le calorie e suggerisce uno spuntino in più.
- **Tutte le grammature a crudo**: ceci, lenticchie e fagioli borlotti ora sono pesati **secchi**, con i valori delle tabelle CREA (letti sul sito ufficiale). Prima erano gli unici alimenti pesati cotti.
- Tolta la **sagoma dei muscoli** dalle schede degli esercizi, su richiesta: restano i passaggi di esecuzione, gli errori da evitare e i disegni del movimento (inizio e fine) dove disponibili.

## Versione 2 — dicembre 2026

Obiettivo: schede e piani alimentari basati sulle linee guida scientifiche, **mai generati a caso**.

### Architettura
- **Knowledge base** `data/linee-guida.json`: ogni numero usato dall'app (serie, ripetizioni, RIR, recuperi, calorie, proteine, integratori…) è una regola con valore, unità, a chi si applica, fonti (titolo, anno, DOI/link), affidabilità e spiegazione. Il codice legge i numeri **solo** da lì (`js/regole.js`).
- `docs/FONTI.md` è generato automaticamente dalla knowledge base (`python tools/genera-fonti.py`); la verifica delle fonti sul testo originale è in `docs/verifica-fonti-v2.md`.
- **Motore deterministico**: stesse risposte → stesso risultato. Nessun valore casuale e nessuna intelligenza artificiale che decide i numeri (un test lo verifica).
- Dati alla **versione 2** con migrazione automatica: profilo, diario, pesi e backup della v1 restano; la scheda vecchia viene proposta da aggiornare.

### Sicurezza
- **Screening** ispirato al PAR-Q+: con segnali di rischio (problemi al cuore, dolore al petto, capogiri o svenimenti, gravidanza, malattie croniche, farmaci per malattie croniche, indicazione medica) l'app **non genera** scheda né dieta e invita a sentire un medico.
- **Sotto i 18 anni**: nessuna caloria e nessun integratore, solo consigli generali.
- Avviso sempre visibile: l'app non sostituisce medico, nutrizionista o personal trainer.

### Allenamento
- Regole aggiornate alla **posizione ACSM 2026**: ogni gruppo muscolare ≥ 2 volte a settimana; ≥ 10 serie a settimana per l'ipertrofia (fino a ~20); almeno 2 serie per esercizio; **RIR minimo 2** (non serve il cedimento); forza con carichi ≥ 80% 1RM (principianti 6–8 ripetizioni).
- Nuovo obiettivo **Salute**: full body, al massimo 3 giorni con i pesi, 4–10 serie a settimana, RIR 3, più l'obiettivo OMS di 150–300 minuti di attività aerobica.
- Divisione scelta in base a **giorni ed esperienza**: i principianti fanno al massimo 4 giorni con i pesi, gli altri giorni sono per attività aerobica e recupero.
- **Dai 60 anni** RIR minimo 3 ed esercizi meno tecnici; **dai 65** una sezione di **equilibrio** (OMS: ≥ 3 giorni a settimana).
- 4 nuovi esercizi con elastici e scelta rapida **"Solo elastici"**.
- Progressione (+2,5–5% dopo 2 sedute al massimo delle ripetizioni) e settimane di scarico con regole esplicite.

### Nutrizione
- Proteine secondo ISSN: 1,6 g/kg (massa e forza), 2,0 g/kg in deficit, 1,4 g/kg per la salute; **20–40 g per pasto** (0,25–0,40 g/kg) ogni 3–4 ore.
- Perdita di peso tra 0,5% e massimo 1% a settimana; mai sotto il metabolismo basale né sotto la soglia minima.
- **Integratori** solo con prove solide (ISSN): creatina, caffeina (con i limiti di sicurezza EFSA), proteine in polvere, con dose calcolata sul peso e avvertenze. Omega-3 e HMB solo come informazione.
- **Sostituti** per ogni alimento delle giornate di esempio, con i grammi ricalcolati (stesse proteine o stesse calorie).
- Spiegazione di ogni pasto con i suoi totali e calcolo delle calorie spiegato passo per passo.

### Spiegazioni e immagini
- Riquadro **"Perché?"** su divisione, volume, serie, ripetizioni, recuperi, RIR, progressione, scarico, calorie, proteine, grassi, fibre, acqua e integratori, con la regola e le fonti (link).
- Pagina **"Regole e fonti"** (in fondo al Profilo) con tutte le regole.
- Ogni esercizio ha la **sagoma dei muscoli** lavorati (disegnata dall'app), **passaggi di esecuzione** dettagliati ed errori da evitare; per 41 esercizi anche i **disegni del movimento** (posizione iniziale e finale) di Everkinetic, licenza CC BY-SA 3.0 (crediti in `img/esercizi/CREDITI.md`).

### Test
- 14 **profili tipo** (principiante, esperto, donna, uomo, over 60, dimagrimento, massa, salute, solo elastici, 6 giorni, vegano, segnali di rischio, gravidanza, minorenne) verificano che serie, ripetizioni, RIR, volume, durata, calorie, proteine e dosi restino nei limiti della knowledge base. Tabella dei risultati in `tests/test.html`.

### Fonti usate
1. Currier BS et al. **ACSM Position Stand**. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults. *Med Sci Sports Exerc* 2026;58(4):851–872. doi:10.1249/MSS.0000000000003897
2. Ratamess NA et al. **ACSM Position Stand**. Progression models in resistance training for healthy adults. *Med Sci Sports Exerc* 2009;41(3):687–708.
3. Jäger R et al. **ISSN** Position Stand: protein and exercise. *J Int Soc Sports Nutr* 2017;14:20.
4. Kerksick CM et al. **ISSN** position stand: nutrient timing. *J Int Soc Sports Nutr* 2017;14:33.
5. Aragon AA et al. **ISSN** position stand: diets and body composition. *J Int Soc Sports Nutr* 2017;14:16.
6. Kreider RB et al. **ISSN** position stand: safety and efficacy of creatine supplementation. *J Int Soc Sports Nutr* 2017;14:18.
7. Guest NS et al. **ISSN** position stand: caffeine and exercise performance. *J Int Soc Sports Nutr* 2021;18:1.
8. Jäger R et al. **ISSN** Position Stand: Long-Chain Omega-3 Polyunsaturated Fatty Acids. *J Int Soc Sports Nutr* 2025;22(1).
9. Rathmacher JA et al. **ISSN** position stand: β-hydroxy-β-methylbutyrate (HMB). *J Int Soc Sports Nutr* 2025;22(1).
10. Mifflin MD et al. A new predictive equation for resting energy expenditure in healthy individuals. *Am J Clin Nutr* 1990;51(2):241–247.
11. Bull FC et al. **OMS** 2020 guidelines on physical activity and sedentary behaviour. *Br J Sports Med* 2020;54:1451–1462.
12. **EFSA** Scientific Opinion on the safety of caffeine. *EFSA Journal* 2015;13(5):4102.
13. Altre fonti già presenti dalla v1 (FAO/OMS 2004, Compendium 2011, Helms 2014, Iraki 2019, Morton 2018, Singer 2024, Rogerson 2024, Baz-Valle 2022, LARN, EFSA acqua, Reg. UE 1169/2011, PAR-Q+, tabelle CREA): elenco completo in `docs/FONTI.md`.

Le fonti sono state lette sul testo originale ad accesso libero (PubMed Central / Europe PMC). Nessun testo è stato copiato da siti a pagamento: i principi sono riscritti con parole nostre.

## Versione 1 — novembre 2026
Prima versione: questionario, scheda, alimentazione, diario con progressione, timer, grafici, backup, funzionamento offline.
