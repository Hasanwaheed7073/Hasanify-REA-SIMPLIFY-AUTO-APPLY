import { ME, answer, jobylon, person, pick } from './_form.mjs';
import { press, readAs, sleep } from './_tools.mjs';

const url = 'https://emp.jobylon.com/applications/jobs/900417/create/';
const swedish = [
  { key: 'home', label: 'Var bor du?' },
  { key: 'experience', label: 'Har du erfarenhet av det som efterfrågas i tjänsten? Om ja, beskriv nedan.', type: 'textarea' },
  { key: 'start', label: 'När är du tillgänglig?' },
  { key: 'years', label: 'Hur lång erfarenhet har du av arbete i byggbranschen?', type: 'radio', options: ['0-1 år', '2-4 år', '5-9 år', 'Mer än 10 år'] },
  { key: 'office', label: 'Vilket bolag är du intresserad av?', type: 'checkbox', options: ['Fjällvind Holding', 'Fjällvind Umeå', 'Fjällvind Mark'] },
  { key: 'personnummer', label: 'Personnummer' },
];
const START = /^(?:2 (?:weeks|veckor)|(?:15 (?:mars|March) 2027|2027-03-15|March 15, 2027|15[./]0?3[./]2027))\b/i;

export default [{
  name: 'Jobylon — Swedish application form of a visitor in Sweden, with an American phone number',
  url, page: jobylon({ questions: swedish }),
  expect: ME, blank: ['experience', 'years', 'office', 'personnummer', 'terms'],
  human: person,
}, {
  // The phone box starts with the country of the visitor's IP address. Its example number has ten digits for the UK (as for
  // Pakistan, India, Italy, …), just like an American number. Seen on the real form with +92: the site got +925125550143.
  name: 'Jobylon — an American phone number when the phone box starts with the United Kingdom',
  url, page: jobylon({ geo: 'gb' }),
  expect: { phone_number: ME.phone_number },
  human: person,
}, {
  name: 'Jobylon — Swedish form behind the cookie window, answered by "Endast nödvändiga"',
  url, page: jobylon({ cookies: true, geo: 'us' }),
  async steps(tab, { check }) {
    await check({ blank: ['first_name', 'cv', 'terms'] }, 'window open'); // it covers the page: nothing can be used yet
    await press(tab.page, 'button', 'Endast nödvändiga');
    await sleep(3500);
    await tab.settle();
  },
  expect: { first_name: 'Jordan', last_name: 'Testwell', phone_number: ME.phone_number, ln_url: ME.ln_url, cv: ME.cv },
  async human(page) { await press(page, 'button', 'Endast nödvändiga'); await person(page); },
}, {
  name: 'Jobylon — Swedish questions: where do you live, when are you available',
  url, page: jobylon({ questions: swedish }),
  expect: { home: /Austin/, start: START }, blank: ['experience', 'personnummer', 'terms'],
  async human(page) { await person(page); await answer(page, 'home', 'Austin, Texas'); await answer(page, 'start', '2 veckor'); },
}, {
  name: 'Jobylon — company, job title and job board',
  url, page: jobylon({}),
  expect: { first_name: 'Jordan' },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Dataanalytiker till Göteborg', company: 'Fjällvind Energi AB', ats: true }),
  human: person,
}, {
  name: 'Jobylon — English form, visitor in the United States',
  url: 'https://emp.jobylon.com/applications/jobs/900418/create/', page: jobylon({ lang: 'en', geo: 'us', job: 'Data Analyst', company: 'Northbridge Labs', questions: [{ key: 'relocate', label: 'Are you willing to relocate?', type: 'radio', options: ['Yes', 'No'] }, { key: 'source', label: 'How did you hear about us?' }] }),
  expect: { ...ME, relocate: 'No', source: /LinkedIn/ }, blank: ['terms'],
  async human(page) { await person(page); await pick(page, 'relocate', 'No'); await answer(page, 'source', 'LinkedIn'); },
}];
