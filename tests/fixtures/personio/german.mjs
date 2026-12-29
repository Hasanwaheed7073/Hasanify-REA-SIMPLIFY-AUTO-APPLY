import { personio, person } from './_form.mjs';

const GERMAN = {
  required: '(erforderlich)', optional: 'Optional', select: 'Bitte auswählen', documents: 'Dokumente', docHint: 'Sende uns deinen Lebenslauf und deine Referenzen - wir sind gespannt!', add: 'Datei hinzufügen',
  send: 'Bewerbung senden', language: 'Deutsch', heading: 'Deine Bewerbung', intro: 'Deine Bewerbung - Deine persönlichen Daten:', back: 'Zurück zur Stelle', missing: 'Dieses Feld ist erforderlich.',
};
const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
const names = [{ name: 'first_name', label: 'Vorname', required: true }, { name: 'last_name', label: 'Nachname', required: true }, { name: 'email', label: 'E-Mail', required: true }];
const me = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' };

const main = {
  name: 'Personio — German form',
  url: 'https://acme-medien.jobs.personio.de/job/1766929/apply?language=de',
  page: personio({
    lang: 'de', t: GERMAN, title: 'Datenanalyst (m/w/d)',
    fields: [
      ...names,
      { name: 'phone', label: 'Telefon', required: true },
      { name: 'custom_attribute_169972', key: 'xing', label: 'XING' },
      { name: 'custom_attribute_169971', key: 'linkedin', label: 'LinkedIn' },
      { name: 'location', label: 'Ort', required: true },
      { name: 'available_from', label: 'Verfügbar ab' },
      { name: 'salary_expectations', label: 'Gehaltsvorstellung' },
      { name: 'birthday', label: 'Geburtsdatum', required: true, type: 'date' },
      { name: 'gender', label: 'Geschlecht', type: 'option', options: { male: 'Männlich', female: 'Weiblich', diverse: 'Divers', undefined: 'Unbestimmt' } },
      { name: 'custom_attribute_179259', key: 'source', label: 'Wie bist Du auf uns aufmerksam geworden?', required: true },
      { name: 'custom_attribute_179260', key: 'notice', label: 'Kündigungsfrist', required: true },
    ],
    documents: [{ name: 'cv', label: 'Lebenslauf', required: true }, { name: 'other', label: 'Andere' }, { name: 'work-sample', key: 'sample', label: 'Arbeitsprobe' }],
  }),
  expect: {
    ...me, phone: callable, linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', location: /^Austin/,
    available_from: /2027-03-15|15\.0?3\.2027|15\. ?März 2027|2 (weeks|Wochen)/i, salary_expectations: /110[.,]?000/, gender: 'female',
    source: /LinkedIn/i, notice: /2 (weeks|Wochen)/i, cv: 'Jordan_Testwell_Resume.pdf',
  },
  blank: ['xing', 'birthday', 'other', 'sample', 'language_menu'],
  async human(page) {
    await person(page, {
      ...me, phone: '+1 512 555 0143', custom_attribute_169971: 'https://www.linkedin.com/in/jordan-testwell-example', location: 'Austin', available_from: '15.03.2027', salary_expectations: '110.000 USD',
      gender: 'female', custom_attribute_179259: 'LinkedIn', custom_attribute_179260: '2 Wochen',
    });
  },
};

const learned = (question, answer) => ({ question, answer, isRegex: false, source: 'learned', kind: 'text', learnedFrom: 'acme-medien.jobs.personio.de', updatedAt: 1766900000000,
  key: question.replace(/[^a-zA-Z0-9]+/g, ' ').toLowerCase().trim() });

/** Answers the user typed on earlier German applications must not be reused for a different question. */
const reuse = {
  name: 'Personio — German questions that differ in one word from an answer learned earlier',
  url: 'https://acme-medien.jobs.personio.de/job/1766930/apply?language=de',
  profile: { customAnswers: [
    learned('Wie gut sind deine Englischkenntnisse in Wort und Schrift?', 'Muttersprache'),
    learned('Wie viele Jahre Erfahrung hast du mit SQL?', '8 Jahre'),
    learned('Warum möchtest du bei uns arbeiten?', 'Weil mich Daten im Handel begeistern.'),
  ] },
  page: personio({
    lang: 'de', t: GERMAN, title: 'Datenanalyst (m/w/d)', documents: [],
    fields: [
      ...names,
      { name: 'custom_attribute_501', key: 'english', label: 'Wie gut sind deine Englischkenntnisse in Wort und Schrift?', required: true },
      { name: 'custom_attribute_502', key: 'german', label: 'Wie gut sind deine Deutschkenntnisse in Wort und Schrift?', required: true },
      { name: 'custom_attribute_503', key: 'years_sql', label: 'Wie viele Jahre Erfahrung hast du mit SQL?', required: true },
      { name: 'custom_attribute_504', key: 'years_java', label: 'Wie viele Jahre Erfahrung hast du mit Java?', required: true },
      { name: 'custom_attribute_505', key: 'why_us', label: 'Warum möchtest du bei uns arbeiten?', required: true },
      { name: 'custom_attribute_506', key: 'why_leave', label: 'Warum möchtest du nicht mehr bei deinem Arbeitgeber arbeiten?' },
    ],
  }),
  expect: { ...me, english: 'Muttersprache', years_sql: '8 Jahre', why_us: 'Weil mich Daten im Handel begeistern.' },
  blank: ['german', 'years_java', 'why_leave'],
  async human(page) {
    for (const [name, value] of Object.entries({ ...me, custom_attribute_501: 'Muttersprache', custom_attribute_503: '8 Jahre', custom_attribute_505: 'Weil mich Daten im Handel begeistern.' })) await page.type(`#field-${name}`, value);
  },
};

export default [main, reuse];
