/**
 * Gravity Forms: earlier jobs with the employer's own address and phone number, two date boxes per job, and a signature
 * block at the end. On the live form the applicant's HOME address was entered as the address of every employer.
 */
import { byHand, dayOfSigning, sends } from '../wordpress/_site.mjs';
import { gravity } from './_form.mjs';

const YN = ['Yes', 'No'];
const job = (n) => [
  { n, t: 'date', q: 'Dates of Employment From' }, { n: n + 1, t: 'date', q: 'Dates of Employment To' }, { n: n + 2, t: 'text', q: 'Position(s) Held:' }, { n: n + 3, t: 'text', q: 'Company Name:' },
  { n: n + 4, t: 'address', q: 'Company Address' }, { n: n + 5, t: 'text', q: 'Company Phone' }, { n: n + 6, t: 'text', q: 'Supervisor Name' }, { n: n + 7, t: 'textarea', q: 'Responsibilities' },
  { n: n + 8, t: 'text', q: 'Starting Salary and Title' }, { n: n + 9, t: 'text', q: 'Reason for Leaving' }, { n: n + 10, t: 'radio', q: 'May we contact this employer for a reference?', options: YN },
];
const items = [
  { n: 149, t: 'honeypot' },
  { n: 1, t: 'html', q: 'Applicant Data' },
  { n: 2, t: 'name', q: 'Name', req: true }, { n: 3, t: 'email', q: 'Email', req: true }, { n: 4, t: 'address', q: 'Address', req: true },
  { n: 84, t: 'html', q: 'References' },
  { n: 85, t: 'text', q: 'Reference Name' }, { n: 86, t: 'phone', q: 'Reference Phone Number' },
  { n: 95, t: 'html', q: 'Previous Employment (begin with most recent position)' },
  ...job(41), ...job(61),
  { n: 100, t: 'html', q: 'Applicant Statement' },
  { n: 142, t: 'text', q: 'Signature of Applicant', req: true, note: 'Please type your full name.' }, { n: 143, t: 'date', q: "Today's Date", req: true },
  { n: 147, t: 'checkbox', q: 'Signature Agreement', options: ['I agree that my typed name is my electronic signature and is legally binding.'], req: true },
  { n: 138, t: 'text', q: 'Full Legal Name (electronic signature)', req: true },
];
const names = (tag, n) => ({ [`from${tag}`]: `input_${n}`, [`to${tag}`]: `input_${n + 1}`, [`title${tag}`]: `input_${n + 2}`, [`company${tag}`]: `input_${n + 3}`, [`street${tag}`]: `input_${n + 4}.1`, [`suite${tag}`]: `input_${n + 4}.2`, [`city${tag}`]: `input_${n + 4}.3`, [`state${tag}`]: `input_${n + 4}.4`, [`zip${tag}`]: `input_${n + 4}.5`, [`phone${tag}`]: `input_${n + 5}`, [`boss${tag}`]: `input_${n + 6}`, [`duties${tag}`]: `input_${n + 7}`, [`pay${tag}`]: `input_${n + 8}`, [`why${tag}`]: `input_${n + 9}`, [`contact${tag}`]: `input_${n + 10}` });
const map = { first: 'input_2.3', last: 'input_2.6', email: 'input_3', street: 'input_4.1', city: 'input_4.3', state: 'input_4.4', zip: 'input_4.5', refName: 'input_85', refPhone: 'input_86', ...names(1, 41), ...names(2, 61), signature: 'input_142', signedOn: 'input_143', agreed: 'input_147.1', legalName: 'input_138', trap: 'input_149' };
const never = (tag) => ['street', 'suite', 'zip', 'phone', 'boss', 'pay', 'why', 'contact'].map((k) => k + tag);

export default {
  name: 'Gravity Forms — earlier jobs with the address of each employer',
  url: 'https://www.marlowfinchgardens.com/employment-application/',
  page: gravity({ site: 'Marlow &amp; Finch Gardens', title: 'Employment Application', items, foot: sends(map, '#gform_7') }),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', street: '1200 Barton Springs Rd', city: 'Austin', state: 'Texas', zip: '78704',
    from1: /^03\/\d\d\/2021$/, title1: 'Senior Data Analyst', company1: 'Northwind Analytics', duties1: /dashboards and forecasting/, from2: /^06\/\d\d\/2018$/, to2: /^02\/\d\d\/2021$/, title2: 'Data Analyst', company2: 'Contoso Retail', duties2: /weekly sales reporting/,
    signedOn: dayOfSigning,
    // The profile knows the city of each job, so a city may stand there; the applicant's own street may not.
    city1: /^(Austin)?$/, state1: /^(Texas)?$/, city2: /^(Dallas)?$/, state2: /^(Texas)?$/,
  },
  blank: ['refName', 'refPhone', ...never(1), ...never(2), 'to1', 'signature', 'agreed', 'legalName', 'trap'],
  human: (page) => byHand(page, {
    '#input_7_2_3': 'Jordan', '#input_7_2_6': 'Testwell', '#input_7_3': 'jordan.testwell@example.com', '#input_7_4_1': '1200 Barton Springs Rd', '#input_7_4_3': 'Austin', '#input_7_4_4': 'Texas', '#input_7_4_5': '78704',
    '#input_7_41': '03/01/2021', '#input_7_43': 'Senior Data Analyst', '#input_7_44': 'Northwind Analytics', '#input_7_48': 'Built dashboards and forecasting models for the retail team.',
    '#input_7_61': '06/01/2018', '#input_7_62': '02/28/2021', '#input_7_63': 'Data Analyst', '#input_7_64': 'Contoso Retail', '#input_7_68': 'Owned weekly sales reporting and A/B test analysis.',
  }),
};
