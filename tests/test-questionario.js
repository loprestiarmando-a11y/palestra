import { test, uguale, vero } from './mini-test.js';
import { validaPasso, validaProfilo, avvisiSalute, serveMedico, elencoDaTesto, domandeSalutePer } from '../js/questionario.js';

const valido = {
  eta: 30, sesso: 'M', peso: 80, altezza: 180,
  obiettivo: 'ipertrofia', esperienza: 'principiante', attivita: 'leggero',
  giorni: 3, durata: 60, attrezzi: ['corpo_libero', 'manubri'],
  dolori: [], salute: { cuore: false, petto: false, vertigini: false, cronica: false, farmaci: false, ossa: false, supervisione: false, dca: false },
  dieta: 'onnivoro', intolleranze: [], allergie: [], esclusi: [], pasti: 4,
};

test('un profilo completo e plausibile non ha errori', () => {
  uguale(validaProfilo(valido), {});
});

test('età 15 viene bloccata con spiegazione', () => {
  const e = validaPasso('corpo', { ...valido, eta: 15 });
  vero(e.eta && e.eta.includes('16'), e.eta);
});

test('età 91 e età con decimali vengono bloccate', () => {
  vero(validaPasso('corpo', { ...valido, eta: 91 }).eta);
  vero(validaPasso('corpo', { ...valido, eta: 30.5 }).eta);
});

test('peso 500 kg e altezza 50 cm vengono bloccati', () => {
  const e = validaPasso('corpo', { ...valido, peso: 500, altezza: 50 });
  vero(e.peso && e.altezza);
});

test('campi vuoti danno un messaggio', () => {
  const e = validaPasso('corpo', {});
  vero(e.eta && e.peso && e.altezza && e.sesso);
});

test('domande di salute senza risposta sono un errore', () => {
  const e = validaPasso('salute', { ...valido, salute: {} });
  vero(e.salute_cuore && e.salute_petto);
});

test('la domanda sulla gravidanza compare solo per il sesso femminile', () => {
  vero(!domandeSalutePer({ sesso: 'M' }).some((d) => d.id === 'gravidanza'));
  vero(domandeSalutePer({ sesso: 'F' }).some((d) => d.id === 'gravidanza'));
});

test('nessun sì → nessun invito dal medico', () => {
  vero(!serveMedico(valido));
});

test('problema al cuore → invito a consultare il medico', () => {
  vero(serveMedico({ ...valido, salute: { ...valido.salute, cuore: true } }));
});

test('dolore al petto → avviso specifico', () => {
  const a = avvisiSalute({ ...valido, salute: { ...valido.salute, petto: true } });
  vero(a.some((x) => x.testo.includes('petto')));
});

test('gravidanza → invito al medico', () => {
  vero(serveMedico({ ...valido, sesso: 'F', salute: { ...valido.salute, gravidanza: true } }));
});

test('dolori segnalati → avviso di esclusione esercizi', () => {
  const a = avvisiSalute({ ...valido, dolori: ['schiena'] });
  vero(a.some((x) => x.testo.includes('esclusi')));
});

test('testo dei cibi esclusi diviso correttamente', () => {
  uguale(elencoDaTesto(' Funghi, peperoni ,, tonno;'), ['funghi', 'peperoni', 'tonno']);
});
