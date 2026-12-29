import { withoutExtension } from '../ashby/_form.mjs';
import { DE_SOURCE, fill, onlyfy } from './_form.mjs';

const fields = [
  { sec: 'person', name: 'salutation', wire: 'personal_details[salutation]', label: 'Anrede', type: 'list', options: [['m', 'Herr'], ['f', 'Frau'], ['d', 'Divers']], placeholder: 'Anrede wählen...', required: true },
  { sec: 'person', name: 'first', wire: 'personal_details[first_name]', label: 'Vorname', required: true },
  { sec: 'person', name: 'last', wire: 'personal_details[last_name]', label: 'Nachname', required: true },
  { sec: 'person', name: 'birthday', wire: 'personal_details[birthday]', label: 'Geburtsdatum', type: 'date', required: true },
  { sec: 'person', name: 'street', wire: 'personal_details[street]', label: 'Straße und Hausnummer', required: true },
  { sec: 'person', name: 'zip', wire: 'personal_details[zip_code]', label: 'Postleitzahl', required: true },
  { sec: 'person', name: 'city', wire: 'personal_details[city]', label: 'Wohnort', required: true },
  { sec: 'person', name: 'email', wire: 'personal_details[email]', label: 'E-Mail Adresse', type: 'email', required: true },
  { sec: 'person', name: 'phone', wire: 'personal_details[phone]', label: 'Telefonnummer', type: 'tel', required: true },
  { sec: 'cv', name: 'cv', wire: 'cv[cv]', label: 'Lebenslauf', type: 'file', required: true },
  { sec: 'more', name: 'papers', wire: 'questions[cf_17990]', label: 'Zeugnisse', type: 'file', accept: '.pdf' },
  { sec: 'more', name: 'branch', wire: 'questions[cf_638687]', label: 'In welcher Filiale (Standort)? ', required: true },
  { sec: 'more', name: 'site', wire: 'questions[cf_526363]', label: 'Für welchen Standort bewerben Sie sich?', type: 'list', options: [['1', 'Hamburg'], ['2', 'Kiel']], placeholder: 'Bitte auswählen', required: true },
  { sec: 'finish', name: 'source', wire: 'finish[application_source]', label: 'Wie hast Du von diesem Job erfahren?', type: 'list', options: DE_SOURCE, placeholder: 'Bitte auswählen', required: true },
  { sec: 'finish', name: 'keep', wire: 'finish[extended_data_retention]', label: 'Hiermit willige ich ein, dass meine Daten zum Zweck der weiteren Berücksichtigung bis zum 29.12.2027 gespeichert werden.', type: 'tick' },
];
const mine = { first: 'Jordan', last: 'Testwell', street: '1200 Barton Springs Rd, Apt 4B', zip: '78704', city: 'Austin', email: 'jordan.testwell@example.com', phone: '+15125550143', source: 'LinkedIn', cv: '' };
const expect = { ...mine, street: /^1200 Barton Springs Rd/, source: '80594', cv: 'Jordan_Testwell_Resume.pdf', cv_files: 1, salutation: (v) => !v || v === 'f' };
const blank = ['birthday', 'papers', 'branch', 'keep', 'language_menu'];

export default [{
  name: 'onlyfy — German form: contact details, empty lists, phone number the site accepts',
  url: 'https://alpenblick-logistik.onlyfy.jobs/application/de/apply/q7xk2m9v4tb8w1zc5h3n6p0r7y2d4f1',
  page: onlyfy({ fields }),
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== 'Datenanalyst (m/w/d)' || !/^Alpenblick Logistik(?: GmbH)?$/.test(info.company) || info.ats !== 'onlyfy') problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
    // A required list without an answer has to be on the assistant's list, whatever stands in it ("Anrede wählen...").
    const { salutation } = await tab.answers(), { report } = await tab.summary();
    if (!salutation && !report.some((r) => r.label === 'Anrede' && !r.answered)) problems.push(`assistant: the required list "Anrede" is empty and not listed; listed: ${JSON.stringify(report.map((r) => r.label.slice(0, 40)))}`);
  },
  expect, blank: [...blank, 'site'],
  human: (page) => fill(page, fields, mine),
}, {
  name: 'onlyfy — the form is filled without pressing the button',
  url: 'https://alpenblick-logistik.onlyfy.jobs/application/de/apply/q7xk2m9v4tb8w1zc5h3n6p0r7y2d4f1',
  page: onlyfy({ fields: fields.filter((f) => ['first', 'last', 'email', 'source'].includes(f.name)) }), auto: true,
  expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', source: '80594' },
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, fields, { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', source: 'LinkedIn' }); },
}];
