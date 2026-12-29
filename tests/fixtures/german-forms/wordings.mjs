/**
 * German labels that say the same as ones the assistant knows, in the words most forms use. A plain form on a company's own
 * site, from memory: "Lebenslauf hier hochladen" was seen at HR4YOU in December 2026, the others are everyday German.
 *   • document boxes called "… hochladen"
 *   • the house number in a box of its own, a second nationality
 *   • the same form in English: "Form of address" is Mr or Ms, not where somebody lives
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const URL_FORM = 'https://www.beispielwerk-kassel.de/karriere/datenanalyst/bewerbung';
const box = (id, label, type = 'text') => `<p><label for="${id}">${label}</label><br><input id="${id}" name="${id}" type="${type}"></p>`;
const list = (id, label, options) => `<p><label for="${id}">${label}</label><br><select id="${id}" name="${id}"><option value="">Bitte wählen</option>${options.map((t) => `<option>${t}</option>`).join('')}</select></p>`;
const page = (fields) => htmlPage(`<main><h1>Datenanalyst (m/w/d)</h1><form id="bewerbung" enctype="multipart/form-data">${box('vorname', 'Vorname *')}${box('nachname', 'Nachname *')}${fields}<p><button type="submit">Bewerbung absenden</button></p></form></main>
<script>document.getElementById('bewerbung').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });</script>`, { title: 'Bewerbung als Datenanalyst (m/w/d) | Beispielwerk Kassel' }).replace('<html lang="en">', '<html lang="de">');
const LANDS = ['Deutschland', 'Österreich', 'Schweiz', 'Vereinigte Staaten von Amerika', 'Vereinigtes Königreich'];

const who = { vorname: 'Jordan', nachname: 'Testwell' };
const byHand = (values) => async (p) => {
  for (const [id, value] of Object.entries({ ...who, ...values })) {
    const el = await p.$(`#${id}`), kind = await el.evaluate((e) => (e.type === 'file' ? 'file' : e.localName));
    if (kind === 'file') {
      const cv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
      fs.writeFileSync(cv, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      const [dialog] = await Promise.all([p.waitForFileChooser(), el.click()]);
      await dialog.accept([cv]);
    } else if (kind === 'select') {
      const steps = await el.evaluate((e, v) => [...e.options].findIndex((o) => o.text === v) - e.selectedIndex, value);
      await el.focus();
      for (let i = 0; i < steps; i++) await p.keyboard.press('ArrowDown');
    } else { await el.click(); await p.keyboard.type(value); }
  }
};
const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
const uploads = (name, cv, letter) => ({
  name: `German labels — ${name}`,
  url: URL_FORM, page: page(box('anschreiben', letter, 'file') + box('lebenslauf', cv, 'file') + box('zeugnisse', 'Zeugnisse hochladen', 'file')),
  expect: { ...who, lebenslauf: RESUME.fileName, anschreiben: (v) => !v || /cover|anschreiben/i.test(v) }, blank: ['zeugnisse'],
  human: byHand({ lebenslauf: '' }),
});

export default [
  uploads('"Lebenslauf hochladen"', 'Lebenslauf hochladen *', 'Anschreiben hochladen'),
  uploads('"Dein Lebenslauf"', 'Dein Lebenslauf (PDF, max. 5 MB) *', 'Dein Anschreiben (PDF, max. 5 MB)'),
  {
    name: 'German labels — house number in a box of its own, second nationality',
    url: URL_FORM, page: page(box('strasse', 'Straße *') + box('hausnummer', 'Hausnummer *') + box('zusatz', 'Adresszusatz') + box('plz', 'PLZ *') + box('ort', 'Ort *') + list('land', 'Land *', LANDS) + box('mobil', 'Mobiltelefon *', 'tel') + list('nation', 'Staatsangehörigkeit *', LANDS) + list('nation2', '2. Staatsangehörigkeit', LANDS)),
    expect: { ...who, strasse: /Barton Springs Rd/, hausnummer: '1200', plz: '78704', ort: 'Austin', land: 'Vereinigte Staaten von Amerika', mobil: callable, nation: 'Vereinigte Staaten von Amerika' }, blank: ['nation2'],
    human: byHand({ strasse: 'Barton Springs Rd', hausnummer: '1200', plz: '78704', ort: 'Austin', land: 'Vereinigte Staaten von Amerika', mobil: '+15125550143', nation: 'Vereinigte Staaten von Amerika' }),
  },
  {
    name: 'German form in English — "Form of address" is Mr or Ms, not a street',
    url: `${URL_FORM}?lang=en`, page: page(box('anrede', 'Form of address *') + box('titel', 'Academic title') + box('strasse', 'Street and house number *') + box('plz', 'Postcode *') + box('ort', 'Town *')),
    expect: { ...who, anrede: (v) => !v || /^(ms|mx)\.?$/i.test(v), strasse: /1200 Barton Springs Rd/, plz: '78704', ort: 'Austin' }, blank: ['titel'],
    human: byHand({ anrede: 'Ms', strasse: '1200 Barton Springs Rd', plz: '78704', ort: 'Austin' }),
  },
];
