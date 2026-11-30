# Palestra

App web personale per la palestra, in italiano, che funziona anche offline.

- **Profilo**: questionario su dati fisici, obiettivo, esperienza, giorni e durata, attrezzi, dolori e salute (ispirato al PAR-Q+), alimentazione e allergie.
- **Scheda**: allenamento settimanale generato da regole basate su linee guida e meta-analisi (ACSM e altre), con settimana di scarico ogni 5.
- **Alimentazione**: calorie (Mifflin-St Jeor), macronutrienti e 3 giornate di esempio con grammature.
- **Diario**: carichi e ripetizioni di ogni serie, con suggerimento di progressione del carico.
- **Timer** di recupero tra le serie.
- **Progressi**: grafici del peso corporeo e dei carichi.
- **Backup**: esporta/importa tutti i dati in un file `.json`.

> ⚠️ L'app dà indicazioni generali e **non sostituisce medico, nutrizionista o personal trainer**.

Ogni numero usato per scheda e dieta è spiegato, con la sua fonte scientifica, in [docs/FONTI.md](docs/FONTI.md).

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
