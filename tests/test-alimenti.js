import { riconosciEsclusi } from '../js/nutrizione.js';
import { test, vero, uguale } from './mini-test.js';
import { ALIMENTI, alimento } from '../js/data/alimenti.js';
import { ALLERGENI } from '../js/data/opzioni.js';
import { pianoCalorico, generaGiornate, alimentoPermesso, avvisiGiornate } from '../js/nutrizione.js';

const idAllergeni = ALLERGENI.map((x) => x.id);
const base = { eta: 30, sesso: 'M', peso: 80, altezza: 180, attivita: 'leggero', giorni: 3, durata: 60, obiettivo: 'ipertrofia', salute: {}, dieta: 'onnivoro', intolleranze: [], allergie: [], esclusi: [], pasti: 4 };

const PROFILI = {
  'uomo ipertrofia 4 pasti': base,
  'uomo dimagrimento 3 pasti': { ...base, obiettivo: 'dimagrimento', pasti: 3 },
  'donna dimagrimento 5 pasti': { ...base, sesso: 'F', peso: 62, altezza: 165, obiettivo: 'dimagrimento', pasti: 5 },
  'donna minima 1200 kcal': { ...base, sesso: 'F', peso: 48, altezza: 155, eta: 55, attivita: 'sedentario', giorni: 2, durata: 30, obiettivo: 'dimagrimento' },
  'vegetariano ricomposizione': { ...base, dieta: 'vegetariano', obiettivo: 'ricomposizione' },
  'vegano ipertrofia': { ...base, dieta: 'vegano' },
  'vegano dimagrimento': { ...base, dieta: 'vegano', obiettivo: 'dimagrimento', sesso: 'F', peso: 65, altezza: 168 },
  'celiaco senza lattosio': { ...base, intolleranze: ['glutine', 'lattosio'] },
  'allergico a frutta a guscio e pesce': { ...base, allergie: ['frutta_guscio', 'pesce'], esclusi: ['funghi'] },
  'uomo grande 100 kg forza 5 pasti': { ...base, peso: 100, altezza: 190, obiettivo: 'forza', giorni: 5, durata: 75, attivita: 'moderato', pasti: 5 },
};

test('circa 80 alimenti con valori completi e plausibili', () => {
  vero(ALIMENTI.length >= 75, `${ALIMENTI.length}`);
  for (const c of ALIMENTI) {
    for (const k of ['kcal', 'proteine', 'carboidrati', 'grassi', 'fibre']) vero(typeof c[k] === 'number' && c[k] >= 0, `${c.id}.${k}`);
    // le calorie devono tornare con i macronutrienti (entro il 15% o 15 kcal: fibre e arrotondamenti)
    const stima = c.proteine * 4 + c.carboidrati * 4 + c.grassi * 9 + c.fibre * 2;
    vero(Math.abs(stima - c.kcal) <= Math.max(15, c.kcal * 0.15), `${c.id}: ${c.kcal} kcal ma i macro danno ${Math.round(stima)}`);
    vero(c.porzione[0] > 0 && c.porzione[1] >= c.porzione[0], `${c.id}: porzione`);
    for (const x of c.allergeni) vero(idAllergeni.includes(x), `${c.id}: allergene ${x}`);
  }
});

test('id degli alimenti tutti diversi', () => {
  uguale(new Set(ALIMENTI.map((c) => c.id)).size, ALIMENTI.length);
});

for (const [nome, p] of Object.entries(PROFILI)) {
  test(`${nome}: 3 giornate entro ±10% di calorie e proteine`, () => {
    const piano = pianoCalorico(p);
    const giornate = generaGiornate(p, piano);
    uguale(giornate.length, 3);
    for (const g of giornate) {
      vero(Math.abs(g.totali.kcal - piano.kcal) <= piano.kcal * 0.1, `${g.nome}: ${g.totali.kcal} kcal invece di ${piano.kcal}`);
      vero(Math.abs(g.totali.proteine - piano.proteine) <= piano.proteine * 0.1, `${g.nome}: ${g.totali.proteine} g proteine invece di ${piano.proteine}`);
    }
  });
  test(`${nome}: ogni alimento proposto rispetta preferenze ed esclusioni`, () => {
    const giornate = generaGiornate(p, pianoCalorico(p));
    for (const g of giornate) {
      for (const pasto of g.pasti) {
        vero(pasto.alimenti.length > 0, `${g.nome} ${pasto.nome} vuoto`);
        for (const x of pasto.alimenti) vero(alimentoPermesso(ALIMENTI.find((c) => c.id === x.id), p), x.id);
      }
    }
  });
}

test('vegano: nessun prodotto di origine animale', () => {
  const p = PROFILI['vegano ipertrofia'];
  const ids = generaGiornate(p, pianoCalorico(p)).flatMap((g) => g.pasti.flatMap((x) => x.alimenti.map((a) => a.id)));
  for (const id of ids) vero(ALIMENTI.find((c) => c.id === id).vegano, id);
  vero(!ids.some((id) => ['latte', 'uova', 'pollo', 'tonno', 'yogurt_greco', 'miele'].includes(id)));
});

test('allergia: l\'alimento non compare mai', () => {
  for (const allergene of ['latte', 'uova', 'pesce', 'soia', 'glutine', 'frutta_guscio']) {
    const p = { ...base, allergie: [allergene] };
    const ids = generaGiornate(p, pianoCalorico(p)).flatMap((g) => g.pasti.flatMap((x) => x.alimenti.map((a) => a.id)));
    for (const id of ids) vero(!ALIMENTI.find((c) => c.id === id).allergeni.includes(allergene), `${allergene}: ${id}`);
  }
});

test('cibi esclusi a mano non compaiono', () => {
  const p = { ...base, esclusi: ['pollo', 'riso'] };
  const ids = generaGiornate(p, pianoCalorico(p)).flatMap((g) => g.pasti.flatMap((x) => x.alimenti.map((a) => a.id)));
  vero(!ids.some((id) => id.includes('pollo') || id.includes('riso')), ids.join(','));
});

test('le tre giornate non sono identiche', () => {
  const g = generaGiornate(base, pianoCalorico(base));
  const firma = (x) => x.pasti.flatMap((y) => y.alimenti.map((a) => a.id)).join(',');
  vero(firma(g[0]) !== firma(g[1]) && firma(g[1]) !== firma(g[2]));
});

test('nessun alimento ripetuto due volte nello stesso giorno (frutta, verdura, proteine)', () => {
  for (const p of Object.values(PROFILI)) {
    for (const g of generaGiornate(p, pianoCalorico(p))) {
      const ids = g.pasti.flatMap((x) => x.alimenti.map((a) => a.id)).filter((id) => id !== 'olio');
      const doppi = ids.filter((id, i) => ids.indexOf(id) !== i);
      vero(doppi.length === 0, `${p.dieta} ${g.nome}: ${doppi.join(',')}`);
    }
  }
});

test('nessuna porzione supera il massimo realistico dell’alimento', () => {
  for (const p of Object.values(PROFILI)) {
    for (const g of generaGiornate(p, pianoCalorico(p))) {
      for (const x of g.pasti.flatMap((y) => y.alimenti)) {
        const max = ALIMENTI.find((c) => c.id === x.id).porzione[1];
        vero(x.g <= max, `${p.dieta} ${g.nome}: ${x.id} ${x.g} g > ${max} g`);
      }
    }
  }
});

test('fabbisogno molto alto → avviso se le giornate restano sotto le calorie', () => {
  const piano = { kcal: 4000, proteine: 150 };
  const giornate = [{ totali: { kcal: 3400, proteine: 160 } }];
  vero(avvisiGiornate(giornate, piano).some((t) => t.includes('fabbisogno è molto alto')));
  vero(avvisiGiornate([{ totali: { kcal: 3950, proteine: 160 } }], piano).length === 0);
});

test('grammature in multipli di 5', () => {
  for (const g of generaGiornate(base, pianoCalorico(base))) {
    for (const x of g.pasti.flatMap((y) => y.alimenti)) vero(x.g % 5 === 0, `${x.id}: ${x.g}`);
  }
});

test('cibi esclusi: gruppi, singolare e plurale', () => {
  const tolti = (testo) => riconosciEsclusi([testo]).trovati[0]?.nomi ?? [];
  uguale(tolti('Pesce').length, 5);
  vero(tolti('uova').includes('Albume d\'uovo') && tolti('uovo').includes('Uova'));
  uguale(tolti('zucchina'), ['Zucchine']);
  uguale(tolti('broccolo'), ['Broccoli']);
  uguale(tolti('fungo'), ['Funghi champignon']);
  uguale(tolti('pesca'), ['Pesca']);
  uguale(tolti('mela'), ['Mela']); // non le melanzane
  vero(tolti('latticini').includes('Skyr') && tolti('frutta secca').includes('Noci') && !tolti('frutta').includes('Noci'));
  uguale(riconosciEsclusi(['lumache']).ignoti, ['lumache']);
});

test('con "pesce, latticini, carne" non ne compare nessuno nelle giornate', () => {
  const p = { ...base, esclusi: ['pesce', 'latticini', 'carne'] };
  const categorie = generaGiornate(p, pianoCalorico(p)).flatMap((g) => g.pasti.flatMap((x) => x.alimenti.map((a) => alimento(a.id).categoria)));
  vero(categorie.length > 0 && !categorie.some((c) => ['pesce', 'latticino', 'carne'].includes(c)), categorie.join(','));
});
