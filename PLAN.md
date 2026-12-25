# PLAN.md — Fasi di sviluppo

Ogni fase è piccola e ha una **verifica**: si passa alla successiva solo quando la verifica è superata.
Alla fine di ogni fase: commit git e `[x]` qui sotto.

---

## Fase 0 — Preparazione  [x]
- Inizializzare git nella cartella, impostare nome/email per i commit.
- Creare `.gitignore`, `index.html` minimo ("Ciao palestra"), configurazione per l'anteprima nel browser.
- **Verifica:** `http://localhost:8000` mostra la pagina; `git log` mostra il primo commit.

## Fase 1 — Scheletro dell'interfaccia  [x]
- Tema scuro, variabili CSS, barra di navigazione in basso con 5 sezioni (vuote).
- Avviso medico visibile.
- **Verifica:** in vista telefono (375 px) le 5 sezioni si aprono toccando la barra; nessuno scorrimento orizzontale; su computer il layout è centrato e leggibile.

## Fase 2 — Memoria e backup  [x]
- `storage.js`: salva/legge con versione e `try/catch`; pulsanti **Esporta** e **Importa** backup.
- Pagina `tests/test.html` con i primi test.
- **Verifica:** test verdi; dato salvato → ricarico la pagina → c'è ancora; esporto un file, cancello i dati, importo → tutto torna.

## Fase 3 — Questionario  [x]
- Form a passi (un argomento per schermata): dati fisici, obiettivo (ipertrofia/forza/dimagrimento/ricomposizione), livello, giorni e durata, attrezzi, infortuni e condizioni mediche (screening ispirato al PAR-Q+), alimentazione (onnivoro/vegetariano/vegano, intolleranze, allergie, cibi esclusi, numero pasti).
- Validazione (es. età 16–90, valori plausibili) con messaggi chiari.
- **Verifica:** compilo tutto dal telefono → riapro → i dati sono precompilati; un valore impossibile viene bloccato con spiegazione; una condizione medica seria mostra l'invito a consultare il medico.

## Fase 4 — Fonti e regole  [x]
- `docs/FONTI.md`: tabella regole → valore → fonte. Contenuto minimo:
  - volume settimanale per gruppo muscolare, frequenza, range di ripetizioni e intensità per forza/ipertrofia, recuperi, progressione, RIR/RPE, deload;
  - fabbisogno basale (Mifflin-St Jeor), livelli di attività, deficit/surplus, velocità massima di dimagrimento, proteine, grassi minimi, fibre, acqua.
- Oggetto `REGOLE` in JS con gli stessi valori.
- **Verifica:** ogni valore in `REGOLE` compare in `FONTI.md` con fonte citata (autore, anno, rivista/ente); ti mostro la tabella e la approvi.

## Fase 5 — Database esercizi  [x]
- ~60 esercizi: nome italiano, muscoli, multiarticolare/monoarticolare, attrezzi richiesti, articolazioni sollecitate (per escluderli con gli infortuni), alternative, breve descrizione e errori comuni.
- **Verifica:** test: ogni esercizio ha tutti i campi; per ogni gruppo muscolare esiste almeno un'alternativa a corpo libero o con manubri.

## Fase 6 — Motore della scheda  [x]
- Sceglie la divisione in base ai giorni (es. 2–3 gg full body, 4 gg upper/lower, 5–6 gg push/pull/legs o ibridi).
- Sceglie esercizi compatibili con attrezzi e infortuni; serie/ripetizioni/recuperi/RIR secondo obiettivo e livello; rispetta la durata della seduta.
- Ciclo di 4–6 settimane con settimana di scarico.
- **Verifica:** test automatici su profili di esempio (principiante 3 gg solo manubri; avanzato 5 gg forza; mal di schiena → niente stacchi da terra, ecc.): volume settimanale per muscolo dentro i limiti di `REGOLE`.

## Fase 7 — Pagina Scheda  [x]
- Mostra la settimana giorno per giorno; tocco su un esercizio → spiegazione; pulsante "Rigenera" e "Sostituisci esercizio".
- **Verifica:** dal telefono vedo la mia scheda, leggibile senza zoom; dopo il ricaricamento la scheda è la stessa (salvata).

## Fase 8 — Calcolo nutrizionale  [x]
- Metabolismo basale, dispendio giornaliero, calorie obiettivo, proteine/grassi/carboidrati, con limiti di sicurezza.
- **Verifica:** test con esempi calcolati a mano (es. uomo 30 anni, 80 kg, 180 cm) → risultati uguali entro 1 kcal; le calorie non scendono mai sotto la soglia di sicurezza.

## Fase 9 — Alimenti e giornate di esempio  [x]
- `alimenti.js`: ~80 alimenti comuni italiani con valori per 100 g (fonte: Tabelle di composizione CREA), con etichette (vegano, senza lattosio, senza glutine, allergeni).
- Generatore di 3 giornate di esempio che rispettano preferenze ed esclusioni.
- **Verifica:** test: ogni giornata è entro ±10% delle calorie e delle proteine obiettivo; con "vegano" non compare nessun prodotto animale; con un'allergia l'alimento non compare mai.

## Fase 10 — Pagina Alimentazione  [x]
- Calorie e macro in evidenza, giornate di esempio con grammature, consigli generali (idratazione, fibre, distribuzione proteine nei pasti).
- **Verifica:** dal telefono leggo il piano; cambio preferenza nel profilo → il piano si aggiorna.

## Fase 11 — Diario allenamenti  [x]
- Per ogni seduta: segno carico e ripetizioni di ogni serie; storico consultabile.
- Progressione "doppia": raggiunto il massimo delle ripetizioni a RIR corretto → suggerisce di aumentare il carico.
- **Verifica:** test sulla regola di progressione; registro due allenamenti finti → il secondo mostra il suggerimento giusto.

## Fase 12 — Timer di recupero  [x]
- Si avvia dal diario con il recupero previsto dall'esercizio; vibrazione/suono alla fine; funziona anche se cambio sezione.
- **Verifica:** sul telefono il timer parte, si mette in pausa, suona/vibra alla fine.

## Fase 13 — Grafico progressi  [x]
- Registro del peso corporeo; grafico SVG fatto a mano di peso e carico massimo per esercizio.
- **Verifica:** con dati di prova il grafico mostra i punti corretti; leggibile su telefono.

## Fase 14 — Installabile e offline  [x]
- `manifest.json`, icone, service worker: l'app si aggiunge alla schermata Home e funziona senza internet.
- **Verifica:** "Aggiungi a schermata Home" funziona; in modalità aereo l'app si apre e mostra i dati.

## Fase 15 — Rifinitura  [x]
- Revisione completa: accessibilità (contrasto, etichette), messaggi di errore, testi, prestazioni; revisione del codice.
- **Verifica:** giro completo da profilo nuovo a diario sul telefono senza intoppi; tutti i test verdi.

## Fase 16 — Pubblicazione su GitHub Pages  [x]
- Crei tu il repository su GitHub (ti guido); colleghiamo la cartella e carichiamo i file (l'accesso lo fai tu nel browser).
- Attiviamo GitHub Pages.
- **Verifica:** apro `https://<tuonome>.github.io/<repo>/` dal telefono, compilo il profilo, ricarico: tutto funziona.

## Fase 17 — Versione 3: Oggi, allenamento dal vivo, progressi  [x]
- Schermata iniziale, allenamento un esercizio alla volta, statistiche e record, pasti da spuntare e lista della spesa, catalogo esercizi, versione per computer.
- **Verifica:** test verdi; allenamento completo da "Inizia" al riepilogo in vista telefono; nessuno scorrimento orizzontale a 320, 375 e 768 px; l'app si apre senza internet.

## Fase 18 — Correzioni dopo la revisione critica  [x]
- Blocco medico nel Diario, aggiornamenti senza file mescolati, allenamenti correggibili, scarico e progressione, cibi esclusi, importazione sicura (elenco completo in `CHANGELOG.md`).
- **Verifica:** test verdi; provati nel browser i casi segnalati dal revisore; aggiornamento con segnale debole e senza rete.
- **Resta fuori:** prova su telefoni veri.

## Fase 19 — Riscaldamento  [x]
- Serie leggere prima del primo esercizio di ogni gruppo muscolare, con fonti lette per intero (Ribeiro 2020, Iversen 2021).
- **Verifica:** test verdi; in vista telefono i chili si aggiornano mentre si scrive e il riquadro sparisce dopo la prima ✓.
