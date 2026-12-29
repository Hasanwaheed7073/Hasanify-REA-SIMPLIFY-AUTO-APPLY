/**
 * Gravity Forms, "list" fields: earlier employers and working hours in a table whose boxes have neither a label nor an id
 * and all share one name ("input_5[]"); the only words are aria-label="Employer, Row 1". A section is called
 * "Position You're Applying For" and its one question "Position", which is NOT the applicant's present job.
 */
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { gravity } from './_form.mjs';

const items = [
  { n: 22, t: 'honeypot' },
  { n: 8, t: 'section', q: 'Your Personal Information' },
  { n: 1, t: 'name', q: 'Your Name', req: true }, { n: 2, t: 'email', q: 'Your Email Address', req: true }, { n: 10, t: 'phone', q: 'Your Phone', req: true },
  { n: 20, t: 'checkbox', q: 'When is the best time for us to reach you via telephone? (Select all that apply)', options: ['Mornings', 'Early Afternoon', 'Late Afternoon', 'Anytime'], req: true },
  { n: 7, t: 'section', q: "Position You're Applying For" },
  { n: 18, t: 'text', q: 'Position' },
  { n: 4, t: 'list', q: 'Hours You Are Available for Work', note: 'Please tell us what time frames you are available to work each day of the week.', options: ['Monday', 'Tuesday', 'Wednesday'], req: true },
  { n: 6, t: 'section', q: 'Previous Employment' },
  { n: 5, t: 'list', q: 'Your Previous Employers', note: 'Please list your previous employers below.', options: ['Employer', 'Dates of employment', 'Position(s)', 'Supervisor', 'Supervisor’s contact number'], req: true },
  { n: 11, t: 'section', q: 'More About You' },
  { n: 12, t: 'textarea', q: 'List achievements or other special skills that relate to the position for which you are applying:' },
  { n: 17, t: 'section', q: 'Terms and Conditions of Employment' },
  { n: 16, t: 'checkbox', q: 'Acceptance', options: ['I agree to the Terms and Conditions'], req: true },
];
const answers = `<script>window.__answers = () => {
  const data = new FormData(document.getElementById('gform_1')), jobs = data.getAll('input_5[]'), out = { first: data.get('input_1.3'), last: data.get('input_1.6'), email: data.get('input_2'), phone: data.get('input_10'), position: data.get('input_18'), hours: data.getAll('input_4[]').join(''), special: data.get('input_12'), agreed: data.get('input_16.1') ?? '', trap: data.get('input_22') };
  ['employer', 'dates', 'title', 'boss', 'bossPhone'].forEach((k, n) => { out[k + 1] = jobs[n] ?? ''; out[k + 2] = jobs[n + 5] ?? ''; });
  return out;
};</script>`;
const cell = (row, n) => `#field_1_5 .gfield_list_group:nth-child(${row}) .gfield_list_5_cell${n} input`;

export default {
  name: 'Gravity Forms — earlier employers in a table (list field)',
  url: 'https://harrowroofing.com/employment-application/',
  page: gravity({ f: 1, site: 'Harrow Roofing', title: 'Employment Application', heading: 'Employment Application', items, button: 'Submit Application', foot: answers }),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143',
    employer1: 'Northwind Analytics', dates1: /2021\b.*(present|current|now|today)/i, title1: 'Senior Data Analyst', employer2: 'Contoso Retail', dates2: /2018\b.*2021/, title2: 'Data Analyst',
  },
  blank: ['position', 'hours', 'boss1', 'boss2', 'bossPhone1', 'bossPhone2', 'special', 'agreed', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Harrow Roofing', title: '' });
    const rows = await tab.page.$$eval('#field_1_5 .gfield_list_group', (all) => all.length);
    if (rows !== 2) problems.push(`two jobs, and the table had two rows: "Add" was pressed for nothing, now there are ${rows}`);
    await retype(tab.page, '#input_1_10', '5125550188');
    await tab.settle();
    await tab.fill();
    await check({ expect: { phone: '(512) 555-0188' } }, 'corrected phone number, Autofill pressed again');
    await retype(tab.page, '#input_1_10', '5125550143');
  },
  human: (page) => byHand(page, {
    '#input_1_1_3': 'Jordan', '#input_1_1_6': 'Testwell', '#input_1_2': 'jordan.testwell@example.com', '#input_1_10': '5125550143',
    [cell(1, 1)]: 'Northwind Analytics', [cell(1, 2)]: '03/2021 - present', [cell(1, 3)]: 'Senior Data Analyst', [cell(2, 1)]: 'Contoso Retail', [cell(2, 2)]: '06/2018 - 02/2021', [cell(2, 3)]: 'Data Analyst',
  }),
};
