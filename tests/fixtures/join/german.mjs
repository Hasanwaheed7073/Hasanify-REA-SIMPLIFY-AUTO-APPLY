import { byHand, join, walk } from './_wizard.mjs';

/** Translations are ours (only the first page of the German site is public); the names of the boxes stay English. */
const t = {
  first: 'Vorname', last: 'Nachname', person: 'Persönliche Informationen', picture: 'Profilbild hochladen', pictureHint: 'PNG oder JPEG, mindestens 256 × 256 px, maximal 10 MB', country: 'Wohnsitzland', countryHint: 'Land auswählen', city: 'Stadt', cityHint: 'Stadt auswählen',
  cityError: 'Bitte wähle eine Stadt aus den Vorschlägen.', phone: 'Telefonnummer', number: 'Bitte gib eine Zahl an', back: 'Zurück', next: 'Weiter', send: 'Bestätigen & bewerben', review: 'Prüfe deine Bewerbung', keep: 'Diesen Lebenslauf für zukünftige Bewerbungen verwenden',
};
const steps = [
  { key: 'person', kind: 'person', path: 'personalInformation' },
  { key: 'notice', kind: 'text', label: 'Welche Kündigungsfrist hast du?' },
  { key: 'years', kind: 'integer', label: 'Wie viele Jahre Berufserfahrung hast du insgesamt?' },
  { key: 'source', kind: 'choice', label: 'Wie bist du auf uns aufmerksam geworden?', options: ['Google', 'LinkedIn', 'Empfehlung'].map((x) => ({ value: x, label: x })) },
  { key: 'review', kind: 'review', path: 'review' },
];
// The visitor's address is in Germany, so the phone box starts with "+49".
const plan = {
  person: { expect: { first: 'Jordan', last: 'Testwell', country: 'us', city: 'Austin', phone: '+15125550143' }, blank: ['picture'] },
  notice: { expect: { notice: /^(2|zwei) (Wochen|weeks)$/i } },
  years: { expect: { years: /^[78]$/ } },
  source: { expect: { source: 'LinkedIn' } },
};
const hand = { person: { first: 'Jordan', last: 'Testwell', country: 'Vereinigte Staaten', city: 'Austin', dial: 'Vereinigte Staaten', phone: '5125550143' }, notice: '2 Wochen', years: '8', source: 'LinkedIn' };

export default {
  name: 'JOIN — German application opened from Germany: phone starts with +49',
  url: 'https://join.com/companies/acmeoutdoor/16967914/apply/personalInformation',
  page: join({ lang: 'de', ip: 'de', title: 'Data Analyst (m/w/d)', t, steps }),
  expect: Object.assign({}, ...Object.values(plan).map((p) => p.expect)),
  blank: ['picture', 'default_cv'],
  steps: (tab, api) => walk(tab, api, plan, hand),
  human: (page) => byHand(page, hand),
};
