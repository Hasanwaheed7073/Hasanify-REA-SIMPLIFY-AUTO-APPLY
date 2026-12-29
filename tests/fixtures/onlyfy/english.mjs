import { fill, onlyfy } from './_form.mjs';

const url = 'https://danube-research.onlyfy.jobs/application/en/apply/w3n8c5x1v7k2m4q9t6b0z1h8p5r3y7d2';
const fields = [
  { sec: 'person', name: 'salutation', wire: 'personal_details[salutation]', label: 'Salutation', type: 'list', options: [['m', 'Mr'], ['f', 'Ms'], ['d', 'Mx']], placeholder: 'Select title...', required: true },
  { sec: 'person', name: 'first', wire: 'personal_details[first_name]', label: 'First name', required: true },
  { sec: 'person', name: 'last', wire: 'personal_details[last_name]', label: 'Last name', required: true },
  { sec: 'person', name: 'birthday', wire: 'personal_details[birthday]', label: 'Birth date', type: 'date', required: true },
  { sec: 'person', name: 'country', wire: 'personal_details[country_of_residence]', label: 'Country of residence', type: 'list', placeholder: 'Please select', required: true,
    options: [['AT', 'Austria'], ['DE', 'Germany'], ['IN', 'India'], ['CH', 'Switzerland'], ['GB', 'United Kingdom'], ['UM', 'United States Minor Outlying Islands'], ['US', 'United States of America']] },
  { sec: 'person', name: 'email', wire: 'personal_details[email]', label: 'E-mail address', type: 'email', required: true },
  { sec: 'person', name: 'phone', wire: 'personal_details[phone]', label: 'Phone number', type: 'tel', required: true },
  { sec: 'cv', name: 'cv', wire: 'cv[cv]', label: 'CV', type: 'file', required: true, accept: '.pdf' },
  { sec: 'more', name: 'letters', wire: 'questions[cf_98344]', label: 'If requested in the vacancy announcement, please upload letter(s) of recommendation', type: 'file', accept: '.pdf' },
  { sec: 'more', name: 'referees', wire: 'questions[cf_45711]', label: 'Please provide names, contact details and affiliations of work-related referees', type: 'file', accept: '.pdf' },
  { sec: 'more', name: 'where', wire: 'questions[cf_89934]', label: 'From which university and in which year did you obtain your highest level of academic qualification? e.g. University of Vienna (2007).' },
  { sec: 'more', name: 'degree', wire: 'questions[cf_89919]', label: 'What is your highest academic qualification?', type: 'radio', required: true,
    options: [['17870674', 'Higher than PhD'], ['14964369', 'PhD or equivalent'], ['522928141', "Master's degree or equivalent"], ['522928142', "Bachelor's degree or equivalent"], ['663954907', 'High School or equivalent']] },
  { sec: 'more', name: 'area', wire: 'questions[cf_89924]', label: 'What is/are your academic field(s) of specialization?', required: true },
  { sec: 'more', name: 'nation', wire: 'questions[cf_653018]', label: 'What is your main nationality?', required: true },
  { sec: 'more', name: 'nations', wire: 'questions[cf_120594]', label: 'If you hold dual or multiple nationalities, please list them here' },
  { sec: 'more', name: 'gender', wire: 'questions[cf_652839]', label: 'What is your gender?', type: 'radio', required: true, options: [['650258342', 'Female'], ['650258343', 'Male'], ['650258344', 'Other']] },
  { sec: 'finish', name: 'source', wire: 'finish[application_source]', label: 'How did you learn about this job opening?', type: 'list', placeholder: 'Please select', required: true,
    options: [['1', 'Company website'], ['2', 'Recommendation'], ['3', 'LinkedIn'], ['4', 'EURAXESS'], ['5', 'Other']] },
  { sec: 'finish', name: 'keep', wire: 'finish[extended_data_retention]', label: 'I hereby agree that my data will be stored up to and including 29.12.2027 for the purpose of further consideration and contact.', type: 'tick' },
];
const mine = { first: 'Jordan', last: 'Testwell', country: 'United States of America', email: 'jordan.testwell@example.com', phone: '+15125550143', cv: '', where: 'University of Texas at Austin (2018)', degree: "Master's degree or equivalent", area: 'Statistics', nation: 'United States', gender: 'Female', source: 'LinkedIn' };
const answers = { first: 'Jordan', last: 'Testwell', country: 'US', email: mine.email, phone: '+15125550143', cv: 'Jordan_Testwell_Resume.pdf', cv_files: 1, where: (v) => !v || (/Texas/.test(v) && /2018/.test(v)),
  degree: '522928141', area: /Statistics/, nation: /United States|American/, gender: '650258342', source: '3', salutation: (v) => !v || v === 'f' };
const blank = ['birthday', 'letters', 'referees', 'nations', 'keep', 'language_menu'];
const page = onlyfy({ lang: 'en', company: 'Danube Research Institute', job: 'Research Data Analyst', id: 'w3n8c5x1v7k2m4q9t6b0z1h8p5r3y7d2', host: 'danube-research.onlyfy.jobs', fields });

export default [{
  name: 'onlyfy — English form: degree and gender as radio cards, university with year, nationality',
  url, page, expect: answers, blank,
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== 'Research Data Analyst' || info.company !== 'Danube Research Institute') problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company })}`);
  },
  human: (page) => fill(page, fields, mine),
}, {
  name: 'onlyfy — what the applicant changes or clears afterwards stays that way',
  url, page,
  async steps(tab, { check }) {
    await fill(tab.page, fields, { phone: '+4915112345678', first: 'Jo', area: '', country: 'Austria', degree: "Bachelor's degree or equivalent", gender: 'Other', source: 'EURAXESS', where: 'Texas State University (2016)' });
    const now = { phone: '+4915112345678', first: 'Jo', area: '', country: 'AT', degree: '522928142', gender: '650258344', source: '4', where: 'Texas State University (2016)', last: 'Testwell' };
    await tab.settle({ quiet: 2500 });
    await check({ expect: now }, 'changed by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: now }, 'filled again');
  },
  expect: {}, blank,
  human: (page) => fill(page, fields, mine),
}];
