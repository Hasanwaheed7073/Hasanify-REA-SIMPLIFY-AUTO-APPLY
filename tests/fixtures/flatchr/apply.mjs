import { readAs } from '../jobylon/_tools.mjs';
import { LETTER, ME, cv, flatchr, person } from './_form.mjs';

const all = { ...ME, cv: 'Jordan_Testwell_Resume.pdf', comment: LETTER };
const human = async (p) => { await person(p); await cv(p); };

export default [{
  name: 'Flatchr — French form: placeholders only, CV in a drop zone, required cover letter',
  url: 'https://careers.flatchr.io/vacancy/k7r2m9qx4bn1zyda-data-analyst/apply/?partner=67', page: flatchr(), expect: all, human,
}, {
  name: 'Flatchr — the phone box starts with France',
  url: 'https://careers.flatchr.io/vacancy/p3v8w1tz6hc5zyda-data-analyst/apply/?partner=19', page: flatchr({ home: 'FR' }), expect: all, human,
}, {
  // The drop zone changes its words when a file is there: it is still the same question.
  name: 'Flatchr — the CV is listed once',
  url: 'https://careers.flatchr.io/vacancy/b5n1j8sd2gk7zyda-data-analyst/apply/?partner=67', page: flatchr(), expect: { cv: 'Jordan_Testwell_Resume.pdf' }, human,
  async steps(tab, { problems }) {
    const files = (await tab.summary()).uploads.filter((u) => u.isFile).map((u) => u.label);
    if (files.length !== 1) problems.push(`assistant: one file box on the page, listed as ${JSON.stringify(files)}`);
  },
}, {
  name: 'Flatchr — company, job title and job board',
  url: 'https://careers.flatchr.io/fr/company/atelierbrumaire/vacancy/t4c6y0fe9ua3zyda-charge-d-etudes-statistiques/apply/', page: flatchr({ job: "Chargé d'études statistiques" }), expect: { firstname: 'Jordan' }, human,
  steps: (tab, { problems }) => readAs(tab, problems, { title: "Chargé d'études statistiques", company: /^(?:Atelier ?brumaire)?$/i, ats: true }),
}];
