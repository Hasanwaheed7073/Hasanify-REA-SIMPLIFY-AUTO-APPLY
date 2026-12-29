import { answer, byHand, join, next, walk } from './_wizard.mjs';

const card = (...labels) => labels.map((x) => ({ value: x, label: x }));
const yesNo = [{ value: 'TRUE', label: 'Yes' }, { value: 'FALSE', label: 'No' }];
const saved = { cv: 'Jordan_Testwell_Resume.pdf', first: 'Jordan', last: 'Testwell', country: 'us', city: 'Austin', cityName: 'Austin', phone: '+15125550143' };

/** The company's own questions, one page each. */
const steps = [
  { key: 'authorized', kind: 'choice', required: true, label: 'Are you legally authorized to work in the United States?', options: yesNo },
  { key: 'years', kind: 'integer', required: true, label: 'How many years of professional experience do you have in total?' },
  { key: 'years_sales', kind: 'integer', label: 'How many years of experience do you have in B2B sales?' },
  { key: 'languages', kind: 'choice', multi: true, required: true, label: 'Which of these languages do you speak fluently?', options: card('German', 'English', 'French', 'Italian') },
  { key: 'degree', kind: 'choice', label: 'What is your highest level of education?', options: card('High school', "Bachelor's degree", "Master's degree", 'Doctorate') },
  { key: 'diploma', kind: 'upload', path: 'additionalDocument/DIPLOMA', label: 'Upload your diploma' },
  { key: 'start', kind: 'date', label: 'What is your earliest possible start date?' },
  { key: 'why', kind: 'text', label: 'Why do you want to work for us?' },
  { key: 'privacy', kind: 'choice', label: 'I have read the privacy policy and agree that my data is stored for future vacancies.', options: yesNo },
  { key: 'review', kind: 'review', path: 'review' },
];
const plan = {
  authorized: { expect: { authorized: 'TRUE' } },
  years: { expect: { years: /^[78]$/ } },
  years_sales: { blank: ['years_sales'] },
  languages: { expect: { languages: 'English' } },
  degree: { expect: { degree: "Master's degree" } },
  diploma: { blank: ['diploma', 'diploma_uploads'] },
  start: { expect: { start: '2027-03-15' } },
  why: { blank: ['why'] },
  privacy: { blank: ['privacy'] },
};
const hand = { authorized: 'Yes', years: '8', years_sales: undefined, languages: 'English', degree: "Master's degree", diploma: undefined, start: '2027-03-15', why: undefined, privacy: undefined };

const questions = {
  name: 'JOIN — screening questions: yes/no, choices, numbers, a calendar, documents',
  url: 'https://join.com/companies/acmeoutdoor/16967914/apply/screeningQuestion/90210',
  page: join({ steps, saved }),
  expect: Object.assign({}, ...Object.values(plan).map((p) => p.expect)),
  blank: ['years_sales', 'diploma', 'diploma_uploads', 'why', 'privacy', 'default_cv'],
  steps: (tab, api) => walk(tab, api, plan, hand),
  human: (page) => byHand(page, hand),
};

/** A saved answer with {company} in it must name the employer: the page title says "Acme Outdoor: Senior Data Analyst". */
const answerText = 'I have followed Acme Outdoor for years and would like to help its data team grow.';
const company = {
  name: 'JOIN — a saved answer with {company} names the employer, not the job board',
  url: 'https://join.com/companies/acmeoutdoor/16967914/apply/screeningQuestion/90210',
  page: join({ steps: [{ key: 'why', kind: 'text', label: 'Why do you want to work for us?' }, { key: 'review', kind: 'review', path: 'review' }], saved }),
  profile: { customAnswers: [{ question: 'why do you want to work for us', answer: 'I have followed {company} for years and would like to help its data team grow.', isRegex: false }] },
  expect: { why: answerText },
  async human(page) { await answer(page, 'why', answerText); await next(page, 'why'); },
};

export default [questions, company];
