import { answer, CONTACT, expected, formPage, heading, line, questions, routes, typeContact } from './_paycor.mjs';

/**
 * Paycor — the whole application of one employer, with education, employment history and pay.
 * The order of the questions, their types and their option lists are those of a live form
 * (company names replaced, two notices left out).
 */
const YES_NO = ['Yes', 'No'], YEARS = ['0 - 1 years', '2 - 3 years', '4 - 5 years', '6 - 7 years', '8 + years'];
const CURRENCIES = [['USD', 'USD - $'], ['AUD', 'AUD - $'], ['CAD', 'CAD - $'], ['EUR', 'EUR - €'], ['GBP', 'GBP - £'], ['INR', 'INR - ₹'], ['MXN', 'MXN - $']], RATE = [['yearly', 'Yearly'], ['hourly', 'Hourly']];
const DEGREES = ["Associate's Degree", 'Bachelor of Arts', 'Bachelor of Computer Science', 'Bachelor of Engineering', 'Bachelor of Science', "Bachelor's Degree - Other", 'Certificate', 'Doctor of Medicine', 'Doctoral', 'Doctoral - All But Dissertation', 'High School Diploma / GED', 'Juris Doctor', 'Master of Arts', 'Master of Business Administration', 'Master of Engineering', 'Master of Science', 'Master - Other', 'Post-Doc', 'Teaching Credential', 'Other'];

/** `want`: the right answer, or a list of acceptable ones ('' = may stay empty); the first one is what human() enters. */
const EDUCATION = [
  { key: 'school', label: 'School Name', type: 'text', required: 1, want: 'University of Texas at Austin' },
  { key: 'degree', label: 'Qualification Type', options: DEGREES, first: 'Select a Qualification Type', required: 1, want: 'Master of Science' },
  { key: 'major', label: 'Major / Area of Study', type: 'text', required: 1, want: 'Statistics' },
  { key: 'status', label: 'Qualification Status', options: ['Completed / Graduated', 'Incomplete / Qualification Not Earned', 'Incomplete / Still Attending'], first: 'Select a Qualification Status', required: 1, want: 'Completed / Graduated' },
  { key: 'attending', label: 'Currently Attend?', type: 'checkbox', options: ['I currently attend this establishment'], want: '' },
  { key: 'schoolFrom', label: 'Start Date', type: 'date', required: 1, want: [/^2016-08-\d\d$/], person: '2016-08-01' },
  { key: 'schoolTo', label: 'End Date', type: 'date', required: 1, want: [/^2018-05-\d\d$/], person: '2018-05-31' },
];
const JOB = [
  { key: 'title', label: 'Job Title', type: 'text', required: 1, want: 'Senior Data Analyst' },
  { key: 'employer', label: 'Employer Name', type: 'text', required: 1, want: 'Northwind Analytics' },
  { key: 'stillThere', label: 'Currently Employed?', type: 'checkbox', options: ['This is my current employer'], want: 'This is my current employer' },
  { key: 'jobFrom', label: 'Start Date', type: 'date', required: 1, want: [/^2021-03-\d\d$/], person: '2021-03-01' },
  { key: 'jobTo', label: 'End Date', type: 'date', required: 1, want: '' }, // the profile has no end: the applicant decides what to put here
];
const PAY = [
  { key: 'payNowCurrency', label: 'Current Compensation', options: CURRENCIES, preset: 1, required: 1, title: 'Current Compensation - Currency', want: 'USD - $' },
  { key: 'payNow', type: 'amount', required: 1, want: '' }, { key: 'payNowPer', options: RATE, preset: 1, required: 1, title: 'Frequency', want: 'Yearly' },
  { key: 'payWantedCurrency', label: 'Desired Compensation', options: CURRENCIES, preset: 1, required: 1, title: 'Desired Compensation - Currency', want: 'USD - $' },
  { key: 'payWanted', type: 'amount', required: 1, want: [/^110000(\.00?)?$/], person: '110000' }, { key: 'payWantedPer', options: RATE, preset: 1, required: 1, title: 'Frequency', want: 'Yearly' },
];
const one = (key, label, want, more = {}) => [{ key, label, required: 1, options: YES_NO, want, ...more }];
const BLOCKS = [
  line(), one('tribe', 'Are you an enrolled member of an Indian Tribe?  ', ['', 'No']),
  line(), 'Work Authorization and Sponsorship', one('authorized', 'Are you legally authorized to work permanently in the United States?', 'Yes'),
  one('sponsorship', 'Will you now or in the future require sponsorship to work within the United States?', 'No', { type: 'checkbox' }),
  line(), 'Education History', EDUCATION,
  line(), 'Employment Type', one('kind', 'Which type of employment are you interested in?', ['Full-Time', '', 'Open to Either'], { options: ['Full-Time', 'Part-Time', 'Open to Either'] }),
  line(), 'Relocation', one('relocate', 'Are you wiling to relocate?', 'No', { options: [...YES_NO, 'Maybe (please explain below)'] }),
  one('relocateWhy', "If you selected 'Maybe' for relocation, please explain your circumstances or preferences:", '', { type: 'textarea', options: null, required: 0 }),
  line(), 'Prior Employment at Halden Grid', one('workedHere', 'Have you worked for Halden Grid before?', ['No', '']),
  one('workedHereDetails', "If you selected 'Yes,' please provide details, including your position(s), department(s), and dates of employment:", '', { type: 'textarea', options: null, required: 0 }),
  line(), 'Employment History', JOB,
  line(), 'Direct Experience', one('yearsRole', 'How many years of direct experience do you have in this role?', ['8 + years', ''], { options: YEARS }),
  line(), 'Insurance Industry Experience', one('yearsInsurance', 'How many years of experience of you have in the insurance industry? (Property, Commercial, Worker Compensation)', '', { options: YEARS }),
  line(), 'Anticipated Start Date', one('start', 'What is your anticipated start date?', '2027-03-15', { type: 'date', options: null }),
  line(), 'Compensation', PAY,
  line(), 'Criminal History Disclosure', one('felony', 'Have you ever been convicted of a felony? ', ''), one('felonyDetails', "If you selected 'Yes,' please provide details.", '', { type: 'textarea', options: null, required: 0 }),
  line(), one('source', 'Where did you learn about Halden Grid?', 'Job Board (Indeed, LinkedIn, Etc.)', { options: ['Job Board (Indeed, LinkedIn, Etc.)', 'Employee Referral', 'Social Media', 'Other'] }),
];
const names = {}, asked = BLOCKS.filter(Array.isArray).flat();
const body = BLOCKS.map((b) => (Array.isArray(b) ? questions(names, b) : b.startsWith('<') ? b : heading(b))).join('\n');

const url = 'https://recruitingbypaycor.com/career/SubmitResume.action?clientId=8a7883c60000aaaa0188000000000001&id=8a7885b50000aaaa0188000000000011&lang=en';
export default [{
  name: 'Paycor — whole application: education, jobs, pay',
  url, routes, page: () => formPage({ body, names }),
  expect: expected({ ...CONTACT, ...Object.fromEntries(asked.map((q) => [q.key, q.want])) }),
  async human(page) {
    await typeContact(page);
    for (const q of asked) { const value = q.person ?? [].concat(q.want)[0]; if (value && !q.preset) await answer(page, names[q.key], q, value); }
  },
}, {
  // The same form for somebody who still studies: whether they belong to a tribe has nothing to do with it.
  name: 'Paycor — applicant still at university: not a member of a tribe because of it',
  url, routes, page: () => formPage({ body, names }),
  profile: { education: [{ school: 'University of Texas at Austin', degree: 'Master of Science', fieldOfStudy: 'Statistics', minor: '', gpa: '3.8', location: 'Austin, TX', startDate: '2026-08', endDate: '', current: true }] },
  expect: expected({ tribe: ['', 'No'], school: 'University of Texas at Austin', attending: 'I currently attend this establishment', status: 'Incomplete / Still Attending', schoolFrom: [/^2026-08-\d\d$/], schoolTo: '' }),
  async human(page) {
    for (const [key, value] of [['school', 'University of Texas at Austin'], ['status', 'Incomplete / Still Attending'], ['attending', 'I currently attend this establishment'], ['schoolFrom', '2026-08-15']]) await answer(page, names[key], asked.find((q) => q.key === key), value);
  },
}];
