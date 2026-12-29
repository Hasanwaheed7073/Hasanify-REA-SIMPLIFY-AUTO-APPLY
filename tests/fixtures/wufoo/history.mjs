/**
 * Wufoo: schools and jobs written out one after the other, as small employers do it (seen live).
 *  • "Previous Employment 1- Company", "Previous Employment 2- Company" under ONE heading: only the number in the label tells the jobs apart.
 *  • "From:" / "To:" / "Degree:" appear three times: for the high school, for the college and for other education.
 *  • The other live form asks for "DATES OF EMPLOYMENT" in one box, and separates its jobs by headings without text.
 */
import { byHand } from '../wordpress/_site.mjs';
import { wufoo } from './_form.mjs';

const YN = ['Yes', 'No'], host = 'thistlebakery.wufoo.com';
const school = (n, name, where) => [
  { n, t: 'text', q: name, req: true }, { n: n + 1, t: 'text', q: where }, { n: n + 2, t: 'text', q: 'From:' }, { n: n + 3, t: 'text', q: 'To:' },
  { n: n + 4, t: 'radio', q: 'Did you graduate?', options: YN }, { n: n + 5, t: 'text', q: 'Degree:' },
];
const job = (n, k) => [['text', 'Company'], ['text', 'Job Title'], ['text', 'Supervisor'], ['phone', 'Phone Number'], ['text', 'Address'], ['area', 'Responsibilities'], ['text', 'Reason for leaving?'], ['text', 'Start date:'], ['text', 'End date:'], ['text', 'Ending salary:']]
  .map(([t, q], i) => ({ n: n + i, t, q: `Previous Employment ${k}- ${q}`, req: i < 2 }));
const items = [
  { n: 5, t: 'section', q: 'Your Contact Information' }, { n: 6, t: 'name', q: 'Name', req: true }, { n: 8, t: 'text', type: 'email', q: 'Email', req: true },
  { n: 192, t: 'section', q: 'Education' }, { n: 183, t: 'section', q: '' }, ...school(130, 'High school name:', 'HS Address'),
  { n: 184, t: 'section', q: 'College' }, ...school(140, 'College name:', 'College Address:'),
  { n: 148, t: 'section', q: 'References', text: 'Please list two professional references.' }, { n: 195, t: 'section', q: 'Reference #1' },
  { n: 149, t: 'text', q: 'Reference 1 - Full Name', req: true }, { n: 163, t: 'text', q: 'Reference 1 - Relationship' }, { n: 159, t: 'phone', q: 'Reference 1 - Phone Number' }, { n: 160, t: 'text', q: 'Reference 1 - Company' },
  { n: 198, t: 'section', q: 'Previous Employment' }, ...job(200, 1), ...job(220, 2),
];
const jobMap = (p, n) => ({ [`${p}Company`]: `Field${n}`, [`${p}Title`]: `Field${n + 1}`, [`${p}Supervisor`]: `Field${n + 2}`, [`${p}Phone`]: `Field${n + 3}`, [`${p}Address`]: `Field${n + 4}`, [`${p}Duties`]: `Field${n + 5}`, [`${p}Reason`]: `Field${n + 6}`, [`${p}Start`]: `Field${n + 7}`, [`${p}End`]: `Field${n + 8}`, [`${p}Salary`]: `Field${n + 9}` });
const map = {
  first: 'Field6', last: 'Field7', email: 'Field8',
  high: 'Field130', highAddress: 'Field131', highFrom: 'Field132', highTo: 'Field133', highDegree: 'Field135',
  college: 'Field140', collegeAddress: 'Field141', collegeFrom: 'Field142', collegeTo: 'Field143', collegeDegree: 'Field145',
  refName: 'Field149', refRelation: 'Field163', refPhone: 'Field159', refCompany: 'Field160', ...jobMap('one', 200), ...jobMap('two', 220),
};
const NOW = (v) => ['', 'present', 'current'].includes(String(v ?? '').toLowerCase());

const labels = {
  name: 'Wufoo — jobs told apart only by the number in the label',
  url: `https://${host}/forms/z1x2c3v4b5n6m7/`,
  page: wufoo({ host, slug: 'z1x2c3v4b5n6m7', logo: 'Thistle Bakery', title: 'Employment Application', items, map }),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com',
    college: /^(University of Texas at Austin|Texas State University)$/, collegeFrom: /(^|\D)(08|8|Aug\w*)\D+(2016|2012)$/, collegeTo: /(^|\D)(05|5|May)\D+(2018|2016)$/, collegeDegree: /^(Master|Bachelor) of Science/,
    oneCompany: 'Northwind Analytics', oneTitle: 'Senior Data Analyst', oneDuties: /dashboards and forecasting/, oneStart: /(03|3|Mar\w*)\D+2021$/, oneEnd: NOW,
    twoCompany: 'Contoso Retail', twoTitle: 'Data Analyst', twoDuties: /weekly sales reporting/, twoStart: /(06|6|Jun\w*)\D+2018$/, twoEnd: /(02|2|Feb\w*)\D+2021$/,
  },
  blank: ['high', 'highAddress', 'highFrom', 'highTo', 'highDegree', 'collegeAddress', 'refName', 'refRelation', 'refPhone', 'refCompany', 'oneSupervisor', 'onePhone', 'oneAddress', 'oneReason', 'oneSalary', 'twoSupervisor', 'twoPhone', 'twoAddress', 'twoReason', 'twoSalary', 'trap'],
  human: (page) => byHand(page, {
    '#Field6': 'Jordan', '#Field7': 'Testwell', '#Field8': 'jordan.testwell@example.com', '#Field140': 'University of Texas at Austin', '#Field142': '08/2016', '#Field143': '05/2018', '#Field145': 'Master of Science',
    '#Field200': 'Northwind Analytics', '#Field201': 'Senior Data Analyst', '#Field205': 'Built dashboards and forecasting models.', '#Field207': '03/2021',
    '#Field220': 'Contoso Retail', '#Field221': 'Data Analyst', '#Field225': 'Owned weekly sales reporting.', '#Field227': '06/2018', '#Field228': '02/2021',
  }),
};

// The other live form: jobs under an empty heading each, all dates of a job in one box.
const record = (n) => [{ n, t: 'text', q: 'EMPLOYER' }, { n: n + 1, t: 'text', q: 'POSITION' }, { n: n + 2, t: 'text', q: 'DATES OF EMPLOYMENT' }, { n: n + 3, t: 'area', q: 'DUTIES' }];
const record2 = {
  name: 'Wufoo — employment record with all dates of a job in one box',
  url: `https://${host}/forms/employment-record/`,
  page: wufoo({ host, slug: 'employment-record', logo: 'Thistle Bakery', title: 'Employment Application', items: [{ n: 38, t: 'section', q: 'EMPLOYMENT RECORD', text: 'TELL US ABOUT YOUR EXPERIENCE' }, ...record(49), { n: 60, t: 'section', q: '' }, ...record(65)],
    map: { company1: 'Field49', title1: 'Field50', dates1: 'Field51', duties1: 'Field52', company2: 'Field65', title2: 'Field66', dates2: 'Field67', duties2: 'Field68' } }),
  expect: {
    company1: 'Northwind Analytics', title1: 'Senior Data Analyst', dates1: /2021\b.*(present|current|now|today)/i, duties1: /dashboards and forecasting/,
    company2: 'Contoso Retail', title2: 'Data Analyst', dates2: /2018\b.*2021/, duties2: /weekly sales reporting/,
  },
  human: (page) => byHand(page, {
    '#Field49': 'Northwind Analytics', '#Field50': 'Senior Data Analyst', '#Field51': '03/2021 - Present', '#Field52': 'Built dashboards and forecasting models.',
    '#Field65': 'Contoso Retail', '#Field66': 'Data Analyst', '#Field67': '06/2018 - 02/2021', '#Field68': 'Owned weekly sales reporting.',
  }),
};
export default [labels, record2];
