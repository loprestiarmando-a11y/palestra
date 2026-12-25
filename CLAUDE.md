# CLAUDE.md — App Palestra

Regole del progetto per Claude Code. Leggile prima di ogni modifica.

## Chi è l'utente
- Non programma e sta imparando. **Spiega ogni scelta in italiano semplice**: cosa fai, perché, e come verificarlo.
- Prima di ogni fase: di' in 2-3 righe cosa farai. Dopo: di' cosa è cambiato e come provarlo.
- Niente gergo senza spiegazione (es. "localStorage = memoria del browser").

## Cos'è l'app
App web personale (un solo utente) per la palestra:
1. **Questionario**: età, sesso, peso, altezza, obiettivo (ipertrofia / forza / dimagrimento / ricomposizione), livello, giorni disponibili, durata seduta, attrezzi, infortuni/dolori, preferenze alimentari e allergie.
2. **Scheda di allenamento settimanale** generata da regole basate su evidenze.
3. **Piano alimentare** di supporto: calorie, macronutrienti, giornate di esempio con grammature.
4. **Diario allenamenti** con suggerimento di progressione del carico.
5. **Timer di recupero** tra le serie.
6. **Grafico progressi** (peso corporeo e carichi).
7. **Backup**: esporta/importa tutti i dati in un file `.json`.

## Vincoli tecnici (non negoziabili)
- Solo **HTML, CSS, JavaScript puri**. Nessun framework, nessuna libreria esterna, nessun CDN, nessun `npm`.
  - **Unica eccezione decisa dall'utente (dicembre 2026): MediaPipe Pose** per la sezione Analisi video.
    I file stanno **dentro il repository** in `vendor/mediapipe/` (versione 0.10.14 di `@mediapipe/tasks-vision`
    + modello `pose_landmarker_lite.task`, licenza Apache 2.0): niente CDN, il video non lascia mai il telefono.
    Si caricano solo quando l'utente preme "Analizza" (import dinamico in `js/video.js`). Non aggiungere altre librerie.
- **Nessun server, nessuna chiave API, nessuna chiamata di rete** per i dati. L'app funziona offline.
- Dati salvati **solo in `localStorage`**, mai inviati altrove.
- Pubblicazione su **GitHub Pages** (repository pubblico, gratuito). Quindi: percorsi **relativi** (`./css/style.css`, mai `/css/style.css`).
- Interfaccia **in italiano**, unità metriche (kg, cm, kcal, g).

## Design
- **Mobile-first**: si progetta per uno schermo di 375 px di larghezza, poi si allarga per il computer.
- **Tema sempre scuro** (niente modalità chiara).
- Pulsanti e campi grandi (minimo 44×44 px), testo minimo 16 px nei campi (evita lo zoom automatico su iPhone).
- Navigazione con barra in basso: Oggi · Scheda · Diario · Cibo · Progressi (su computer la barra è a sinistra).
  Il Profilo si apre dal pulsante in alto a destra; Catalogo esercizi e Analisi video dalla schermata Oggi.
- Colori e misure definiti come variabili CSS in `:root`, non ripetuti a mano.

## Struttura dei file
```
index.html            pagina unica dell'app
css/style.css         tutto lo stile
js/app.js             avvio e navigazione tra le sezioni
js/storage.js         lettura/scrittura localStorage + backup
js/questionario.js    form del profilo
js/motore-scheda.js   regole che generano la scheda (logica pura, niente DOM)
js/nutrizione.js      calcolo calorie/macro e giornate esempio (logica pura)
js/oggi.js            schermata iniziale: cosa fare oggi
js/diario.js          sezione Diario: avvio di un allenamento e storico
js/allenamento.js     schermata dell'allenamento in corso (serie, spunte, recupero, riepilogo)
js/progressione.js    regole di progressione del carico (logica pura)
js/statistiche.js     record, massimali stimati, settimane, volume fatto, tendenza del peso (logica pura)
js/catalogo.js        catalogo esercizi e blocco "come si esegue"
js/timer.js           timer di recupero
js/grafico.js         grafici disegnati a mano (SVG) e pagina Progressi
js/video.js           sezione Analisi video (carica il video, usa MediaPipe, mostra il risultato)
js/analisi-curl.js    valutazione del curl dai punti del corpo (logica pura)
vendor/mediapipe/     MediaPipe Pose salvato nel repository (vedi eccezione sopra)
js/data/esercizi.js   database esercizi
js/data/alimenti.js   database alimenti (valori per 100 g)
tests/test.html       pagina che esegue i test della logica
data/linee-guida.json knowledge base: TUTTE le regole numeriche con fonti (v2)
js/regole.js          legge la knowledge base (REGOLE, regola(), fonte())
js/sicurezza.js       screening di sicurezza (logica pura)
js/perche.js          riquadro "Perché?" con regole e fonti
js/icone.js           piccole icone SVG disegnate a mano
docs/FONTI.md         generato da linee-guida.json (python tools/genera-fonti.py)
manifest.json, sw.js  installazione su telefono e funzionamento offline
tools/aggiorna-versione.py  scrive in sw.js l'impronta dei file: senza, i telefoni non ricevono la versione nuova
```
- JavaScript con **moduli ES** (`import`/`export`). Per questo l'app si prova con un server locale (`python -m http.server`), non aprendo il file con doppio clic.
- **Logica separata dall'interfaccia**: i calcoli (scheda, nutrizione, progressione) sono funzioni pure che ricevono dati e restituiscono dati, così si possono testare.

## Regole scientifiche
- Ogni numero che influenza scheda o dieta (serie, ripetizioni, recuperi, frequenza, calorie, proteine…) deve stare nella **knowledge base `data/linee-guida.json`** con valore, unità, a chi si applica, **fonte** (titolo, anno, DOI o link), affidabilità e spiegazione. Dopo ogni modifica: `python tools/genera-fonti.py` per rigenerare `docs/FONTI.md`.
- Fonti preferite: ACSM, ISSN, OMS/WHO, LARN (SINU), Linee guida CREA, meta-analisi su riviste indicizzate (es. Sports Medicine, J Strength Cond Res, BJSM).
- Non inventare valori. Se una fonte non è certa, segnalarlo all'utente invece di indovinare.
- Il codice non contiene numeri scritti a mano: li legge da `REGOLE` (costruito da `js/regole.js` a partire dalla knowledge base). Il motore è deterministico (niente valori casuali); nessuna AI decide i numeri.
- Ogni scheda e piano mostra un "Perché?" con la regola e la fonte usata.

## Sicurezza e salute
- Avviso ben visibile: l'app **non sostituisce medico, nutrizionista o personal trainer**.
- Il questionario chiede infortuni/dolori e condizioni mediche: gli esercizi a rischio vengono **esclusi o sostituiti**.
- Se l'utente segnala condizioni importanti (cardiopatie, dolore al petto, gravidanza, ecc.) l'app consiglia di **consultare un medico** prima di iniziare.
- Mai scendere sotto soglie caloriche sicure né sotto il metabolismo basale; mai proporre perdite di peso più rapide di quanto indicato nella knowledge base.
- Con segnali di rischio (screening PAR-Q+) l'app **non genera** scheda né dieta; sotto i 18 anni niente calorie né integratori.

## Dati (localStorage)
- Una sola chiave: `palestra-app`, che contiene un oggetto con un campo `versione`.
  (Se i dati sono illeggibili se ne salva una copia in `palestra-app-rovinati`, per non perderli. Prima di un'importazione i dati di prima vanno in `palestra-app-prima-import`, per poter tornare indietro.)
- Se cambia la struttura dei dati, si scrive una **migrazione** dalla versione vecchia: i dati dell'utente non si perdono mai.
- Leggere sempre con `try/catch`: dati rovinati non devono bloccare l'app.

## Come si lavora
- Si segue `PLAN.md` **una fase alla volta**. Una fase è finita solo quando la sua verifica è superata.
- Dopo ogni fase: test in `tests/test.html` verdi (se la fase ha logica) + prova nel browser in vista telefono (375 px).
- Dopo ogni modifica all'app e prima del commit: `python tools/aggiorna-versione.py` (se lo dimentichi un test diventa rosso).
- Alla fine di ogni fase: un **commit git** con messaggio in italiano che descrive la fase.
- Segna in `PLAN.md` le fasi completate (`[x]`).
- Modifiche piccole e mirate: non riscrivere file interi senza motivo.

## Comandi utili
- Avviare l'app in locale: `python -m http.server 8000` nella cartella del progetto, poi aprire `http://localhost:8000`.
- Test: aprire `http://localhost:8000/tests/test.html`.
