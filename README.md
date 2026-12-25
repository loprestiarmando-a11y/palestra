# Palestra

App web personale per la palestra, in italiano, che funziona anche offline.

- **Oggi**: la schermata iniziale con il prossimo allenamento, la settimana, i pasti e il peso.
- **Profilo**: questionario su dati fisici, obiettivo, esperienza, giorni e durata, attrezzi, dolori e salute (ispirato al PAR-Q+), alimentazione e allergie.
- **Scheda**: allenamento settimanale generato da regole basate su linee guida (ACSM 2026, OMS 2020) e meta-analisi, con passaggi di esecuzione, disegni del movimento (dove disponibili) e settimana di scarico ogni 5.
- **Alimentazione**: calorie (Mifflin-St Jeor), macronutrienti e proteine secondo ISSN, 3 giornate di esempio con grammature e sostituti, pasti da spuntare, lista della spesa, integratori con prove solide.
- **Diario**: un esercizio alla volta, con spunta delle serie, carico suggerito, dischi da montare e note.
- **Catalogo esercizi** con ricerca e filtri.
- **Timer** di recupero tra le serie.
- **Progressi**: peso con media e tendenza, carichi, massimali stimati, record, costanza e serie per muscolo.
- **Backup**: esporta/importa tutti i dati in un file `.json`.

> ⚠️ L'app dà indicazioni generali e **non sostituisce medico, nutrizionista o personal trainer**.

Ogni numero usato per scheda e dieta sta nella knowledge base [data/linee-guida.json](data/linee-guida.json) con la sua fonte scientifica (riassunto leggibile in [docs/FONTI.md](docs/FONTI.md)); nell'app ogni scelta ha un riquadro **"Perché?"**. Le novità sono in [CHANGELOG.md](CHANGELOG.md).

## Privacy

Nessun server, nessun account, nessuna chiamata di rete per i dati: tutto resta nella memoria del browser (`localStorage`) del tuo dispositivo.

Indirizzo: https://loprestiarmando-a11y.github.io/palestra/

## Provarla sul computer

Serve Python. Nella cartella del progetto:

```
python -m http.server 8000
```

poi apri `http://localhost:8000`. I test della logica sono su `http://localhost:8000/tests/test.html`.

## Tecnologia

HTML, CSS e JavaScript puri (moduli ES), senza librerie né framework. Grafici disegnati a mano in SVG. Installabile sul telefono (manifest + service worker).
