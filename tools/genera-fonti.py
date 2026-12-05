"""Genera docs/FONTI.md a partire dalla knowledge base data/linee-guida.json.

Uso (nella cartella del progetto):  python tools/genera-fonti.py
Non modificare FONTI.md a mano: modifica linee-guida.json e rilancia questo script.
"""
import json
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
KB = json.loads((RADICE / 'data' / 'linee-guida.json').read_text(encoding='utf-8'))

SIMBOLI = {'verificato': '✅ verificato', 'scelta': '🟡 scelta', 'debole': '⚠️ debole', 'pratico': '🔧 pratico'}
SEZIONI = {'allenamento': 'Allenamento', 'nutrizione': 'Nutrizione', 'salute': 'Salute'}


def valore_leggibile(v):
    if isinstance(v, list):
        return '–'.join(str(x).replace('.', ',') for x in v)
    if isinstance(v, dict):
        return ' · '.join(f'{k}: {valore_leggibile(x)}' for k, x in v.items())
    return str(v).replace('.', ',')


def cella(testo):
    return str(testo).replace('|', '\\|').replace('\n', ' ')


righe = [
    '# FONTI.md — Regole numeriche e loro fonti',
    '',
    f'> File generato automaticamente da `data/linee-guida.json` (versione {KB["versione"]}, aggiornata il {KB["aggiornato"]}) '
    'con `python tools/genera-fonti.py`. **Non modificarlo a mano.**',
    '',
    'Ogni numero che influenza scheda e dieta sta nella knowledge base `data/linee-guida.json`; il codice lo legge da lì '
    '(`js/regole.js`). La verifica sulle fonti originali è descritta in [verifica-fonti-v2.md](verifica-fonti-v2.md).',
    '',
    'Legenda: ✅ verificato = scritto nella fonte · 🟡 scelta = l\'app sceglie un punto dentro quanto dice la fonte · '
    '⚠️ debole = evidenza debole o non verificata sul testo originale · 🔧 pratico = dato pratico, non scientifico.',
    '',
]

for chiave, titolo in SEZIONI.items():
    regole = [r for r in KB['regole'] if r['id'].split('.')[0] == chiave]
    righe += [f'## {titolo}', '', '| Regola | Valore | Unità | A chi si applica | Affidabilità | Fonti | Spiegazione |', '|---|---|---|---|---|---|---|']
    for r in regole:
        fonti = ', '.join(f'[{f}](#{f.lower()})' for f in r['fonti']) or '—'
        righe.append(f'| `{r["id"]}` | {cella(valore_leggibile(r["valore"]))} | {cella(r["unita"])} | {cella(r["siApplicaA"])} | '
                     f'{SIMBOLI[r["affidabilita"]]} | {fonti} | {cella(r["spiegazione"])} |')
    righe.append('')

righe += ['## Bibliografia', '']
for chiave, f in KB['fonti'].items():
    doi = f' doi:{f["doi"]}' if f.get('doi') else ''
    righe.append(f'- <a id="{chiave.lower()}"></a>**{chiave}** — {f["autori"]}. {f["titolo"]}. *{f["rivista"]}*, {f["anno"]}.{doi} {f.get("link", "")}')

righe += ['', '## Regole non numeriche (sicurezza)', '',
          '- **Screening di salute** ispirato al PAR-Q+: con segnali di rischio (cuore, dolore al petto, svenimenti o capogiri, '
          'gravidanza, malattie croniche, farmaci per malattie croniche, indicazione medica di attività solo sotto controllo) '
          "l'app **non genera** scheda né dieta e invita a sentire un medico.",
          "- **Disturbi alimentari**: nessuna dieta ipocalorica; invito a un professionista.",
          "- **Sotto i 18 anni**: nessun piano con calorie e nessun integratore, solo consigli generali.",
          "- **Dolori o infortuni**: esclusi gli esercizi che caricano la zona (regola prudenziale dell'app).",
          '- **Allergeni**: i 14 del Regolamento UE 1169/2011, Allegato II.',
          "- **Alimenti**: valori per 100 g approssimati dalle tabelle CREA (⚠️ non verificati uno per uno).", '']

(RADICE / 'docs' / 'FONTI.md').write_text('\n'.join(righe), encoding='utf-8', newline='\n')
print(f'FONTI.md generato: {len(KB["regole"])} regole, {len(KB["fonti"])} fonti')
