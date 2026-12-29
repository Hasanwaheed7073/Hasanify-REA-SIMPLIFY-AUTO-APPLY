import { readAs } from '../jobylon/_tools.mjs';
import { LEVEL, ME, YEARS, answer, block, fromMenu, person, pick, taleez, upload } from './_form.mjs';

const url = 'https://taleez.com/apply/data-analyst-f-h-nantes-valdor-materiaux-cdi-3/applying';
const CV = { key: 'cv', label: 'CV', type: 'file' }, LETTER = { key: 'letter', label: 'Texte de motivation', type: 'file', required: false };
const GENDER = { key: 'gender', label: 'Identité de genre', type: 'radio', options: ['Femme', 'Homme', 'Ne souhaite pas répondre'] };
const ZONE = { key: 'zone', label: 'Zone de résidence et zone de mobilité', type: 'many', required: false, options: ['Auvergne-Rhône-Alpes', 'Bretagne', 'Île-de-France', 'Pays de la Loire'] };
const letter = 'Dear Hiring Team,';

export default [{
  name: 'Taleez — name, e-mail and an American phone number on a French form',
  url, page: taleez({ questions: [ZONE, CV, LETTER] }),
  expect: ME, blank: ['zone', 'tracking'],
  human: person,
}, {
  name: 'Taleez — the CV goes into the box under the caption "CV"',
  url, page: taleez({ questions: [CV, LETTER] }),
  expect: { cv: 'Jordan_Testwell_Resume.pdf' }, blank: ['letter'],
  human: async (page) => { await person(page); await upload(page, 'CV'); },
}, {
  name: 'Taleez — "Identité de genre": Femme / Homme',
  url, page: taleez({ questions: [GENDER, CV] }),
  expect: { gender: 'Femme' }, blank: ['tracking'],
  human: async (page) => { await person(page); await pick(page, 'Identité de genre', 'Femme'); },
}, {
  // The same questions in the same order as on a real form of December 2026.
  name: 'Taleez — motivation text, availability, and lists for education and years of experience',
  url, page: taleez({ questions: [{ key: 'motivation', label: 'Texte de motivation', type: 'textarea' }, CV, { key: 'start', label: 'Disponibilité', type: 'date' }, LEVEL, YEARS] }),
  expect: { motivation: (v) => (v ?? '').startsWith(letter), start: '2027-03-15', level: LEVEL.options[6], years: "8 ans d'expérience" }, blank: ['tracking'],
  async human(page) {
    await person(page);
    const box = await (await block(page, 'Texte de motivation')).$('textarea'); await box.type(letter);
    await answer(page, 'Disponibilité', '15/03/2027');
    await fromMenu(page, LEVEL.label, LEVEL.options[6]); await fromMenu(page, YEARS.label, YEARS.options[8]);
  },
}, {
  // Captions of Taleez' own standard questions, from its public translation file. That they are plain boxes is an assumption.
  name: 'Taleez — "Vos disponibilités", "Salaire souhaité" on a job in France',
  url, page: taleez({ questions: [{ key: 'start', label: 'Vos disponibilités' }, { key: 'salary', label: 'Salaire souhaité', required: false }] }),
  // The applicant's wish is in dollars: blank, or with the currency written next to it.
  expect: { start: /^(?:2 (?:weeks|semaines)|(?:15 (?:mars|March) 2027|2027-03-15|March 15, 2027|15[./]0?3[./]2027))\b/i, salary: (v) => !v || /USD|\$/.test(v) },
  async human(page) { await person(page); await answer(page, 'Vos disponibilités', '15/03/2027'); await answer(page, 'Salaire souhaité', '110000 USD'); },
}, {
  name: 'Taleez — company, job title and job board',
  url, page: taleez({}), expect: { firstName: 'Jordan' },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Data analyst F/H', company: 'VALDOR MATERIAUX', ats: true }),
  human: person,
}];
