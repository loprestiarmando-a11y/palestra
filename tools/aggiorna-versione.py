"""Scrive in sw.js l'impronta (hash) dei file dell'app: serve ai telefoni per capire che c'è una versione nuova.

Uso (nella cartella del progetto), prima di ogni commit che cambia l'app:  python tools/aggiorna-versione.py
Se lo dimentichi, il test "l'impronta della versione è aggiornata" in tests/test.html diventa rosso.
"""
import hashlib
import re
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
SW = RADICE / 'sw.js'
testo = SW.read_text(encoding='utf-8')
elenco = testo[testo.index('const FILE = ['):testo.index('];')]
somma = hashlib.sha256()
for nome in re.findall(r"'\./([^']+)'", elenco):
    somma.update((RADICE / nome).read_bytes())
impronta = somma.hexdigest()[:12]
SW.write_text(re.sub(r"const IMPRONTA = '[^']*';", f"const IMPRONTA = '{impronta}';", testo), encoding='utf-8', newline='\n')
print(f'Impronta della versione: {impronta}')
