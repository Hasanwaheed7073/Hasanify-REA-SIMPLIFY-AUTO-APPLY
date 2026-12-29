import { withoutExtension } from '../ashby/_form.mjs';
import { callable, COUNTRIES, date, file, fill, group, list, rexx, text, URL_FORM } from './_form.mjs';

const SOURCES = ['Agentur für Arbeit', 'Xing', 'AUBI-plus', 'durch eine frühere Tätigkeit bei Falkenberg', 'Flyer mit QR Code', 'Instagram', 'Homepage', 'Indeed', 'LinkedIn', 'Lokalzeitung', 'Messe', 'persönliche Empfehlung', 'Stepstone', 'andere Jobbörse'];
const groups = [
  group('Stammdaten', list('gender', 'Anrede', ['Herr', 'Frau']), list('titel', 'Anredetitel', ['Dr.', 'Prof.']), text('vorname', 'Vorname', { need: true }), text('nachname', 'Nachname', { need: true }), text('strasse', 'Straße', { need: true }), text('plz', 'PLZ', { need: true, max: 20 }),
    text('ort', 'Ort', { need: true }), list('country', 'Land', COUNTRIES, { need: true }), date('geburtsdatum', 'Geburtsdatum'), text('telefon', 'Telefon', { need: true, max: 20 }), text('handy', 'Mobil', { max: 20 }), text('mail', 'E-Mail', { need: true }),
    list('vordef_bew_feld_161', 'Aktuell Falkenberg-Mitarbeiter (m/w)?', ['Ja', 'Nein'], { need: true, tip: 'Arbeiten Sie zur Zeit bei der Falkenberg Gruppe als Arbeitnehmer (m/w)?' })),
  group('Rahmendaten', text('freifeld2_txt', 'Skype Name', { max: 255 })),
  group('Schule, Ausbildung, Beruf', list('schulabschluss', 'Schulabschluss', ['Kein Abschluss', 'Hauptschule', 'Realschule', 'Fachhochschulreife', 'Allg. Hochschulreife']), list('erfahrung_pref_inJ', 'Berufserfahrung', ['Keine', '1-2 Jahre', '3-5 Jahre', '6-10 Jahren', '&gt;10 Jahre'])),
  group('Sonstiges', date('eintrittsdatum', 'Frühester Eintritt', { need: true }), text('gehaltswunsch', 'Gehaltswunsch pro Monat (nur Zahl)', { need: true }), text('freifeld1_txt', 'Wurden Sie geworben?', { tip: 'Wenn Sie durch einen Mitarbeiter geworben wurden, dann geben Sie bitte hier dessen Namen an.', max: 255 }),
    list('wie_gefunden', 'Wie sind Sie auf uns aufmerksam geworden?', SOURCES, { need: true }), list('vordef_bew_feld_104', 'Schwerbehinderung vorhanden?', ['Ja', 'Nein'])),
  group('Anlagen', file('foto', 'Foto'), file('anschreiben', 'Anschreiben / Komplette Unterlagen', { need: true }), file('lebenslauf', 'Lebenslauf'), file('anlage1', 'letztes Arbeitgeberzeugnis'), file('anlage5', 'Zeugnisse')),
];
const mine = { vorname: 'Jordan', nachname: 'Testwell', strasse: '1200 Barton Springs Rd, Apt 4B', plz: '78704', ort: 'Austin', country: 'Vereinigte Staaten von Amerika', telefon: '+1 512 555 0143', mail: 'jordan.testwell@example.com',
  vordef_bew_feld_161: 'Nein', erfahrung_pref_inJ: '6-10 Jahren', eintrittsdatum: '15.03.2027', gehaltswunsch: '9167', wie_gefunden: 'LinkedIn', vordef_bew_feld_104: 'Nein', lebenslauf: '' };
const shown = (...ids) => Object.fromEntries(ids.map((id) => [`shown_${id}`, mine[id]]));

export default [{
  name: 'rexx — German form: drawn lists, dates, documents',
  url: URL_FORM, page: rexx({ groups }),
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== 'Datenanalyst (m/w/d)' || info.company !== 'Falkenberg Gruppe') problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
  },
  expect: { ...mine, strasse: /^1200 Barton Springs Rd/, telefon: callable, handy: (v) => !v || callable(v), gender: (v) => !v || v === 'Frau', schulabschluss: (v) => !v || v === 'Allg. Hochschulreife', gehaltswunsch: /^(?:9[.,]?16[67](?:[.,]\d+)?)?$/, lebenslauf: 'Jordan_Testwell_Resume.pdf',
    anschreiben: (v) => !v || /cover|anschreiben/i.test(v), ...shown('country', 'wie_gefunden') },
  blank: ['geburtsdatum', 'titel', 'freifeld1_txt', 'freifeld2_txt', 'foto', 'anlage1', 'anlage5', 'cv_lebenslauf', 'agbs_check', 'website'],
  human: (page) => fill(page, mine),
}, {
  name: 'rexx — another choice in a drawn list counts, and is what gets sent',
  url: URL_FORM, page: rexx({ groups, reader: false }),
  async steps(tab, { check }) {
    await fill(tab.page, { country: 'Österreich', wie_gefunden: 'Messe', vorname: 'Jo', gehaltswunsch: '' });
    const now = { country: 'Österreich', shown_country: 'Österreich', wie_gefunden: 'Messe', shown_wie_gefunden: 'Messe', vorname: 'Jo', gehaltswunsch: '' };
    await tab.settle({ quiet: 2500 });
    await check({ expect: now }, 'chosen by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: now }, 'filled again');
  },
  human: (page) => fill(page, mine),
}, {
  name: 'rexx — the form is filled without pressing the button',
  url: URL_FORM, page: rexx({ groups, reader: false }), auto: true,
  expect: { vorname: 'Jordan', nachname: 'Testwell', mail: 'jordan.testwell@example.com' },
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, { vorname: 'Jordan', nachname: 'Testwell', mail: 'jordan.testwell@example.com' }); },
}];
