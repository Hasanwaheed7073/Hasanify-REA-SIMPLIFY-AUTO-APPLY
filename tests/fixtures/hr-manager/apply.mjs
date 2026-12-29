import { listed, readAs, select, write } from '../jobylon/_tools.mjs';
import { ALL, ME, at, document_, hrManager, person } from './_form.mjs';

const at_ = (cid, project, more = '') => `https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=${cid}&departmentId=8949&ProjectId=${project}${more}`;
const DANISH = ['Email', 'EmailRepeat', 'Firstname', 'Lastname', 'Address', 'Postinfo', 'Gender', 'Phone'];
const LICENCE = { key: 'licence', label: 'Har du gyldigt kørekort?', type: 'radio', options: ['Ja', 'Nej'] };
const AREA = { key: 'area', label: 'Hvilket jobområde ønsker du at arbejde indenfor?', type: 'check', options: ['Lager', 'Butik', 'Kontor'] };

export default [{
  name: 'HR-Manager — Danish form: the applicant\'s e-mail does not belong in the sign-in box above it',
  url: at_(2041, 90117), page: hrManager({ lang: 'da', employer: 'Nordhavn Fødevarer', short: 'nordhavn', cid: 2041, rows: DANISH, references: true, questions: [LICENCE, AREA] }),
  expect: { ...ME, Gender: 'Kvinde', InternalExternal: /ikke ansat/ }, blank: ['Username', 'References', 'licence', 'area', 'DisclaimerConsent'],
  human: (page) => person(page, { rows: DANISH, lang: 'da' }),
}, {
  name: 'HR-Manager — Danish form: a list that still shows "Vælg" is an open question',
  url: at_(2041, 90118), page: hrManager({ lang: 'da', employer: 'Nordhavn Fødevarer', short: 'nordhavn', cid: 2041, rows: DANISH, references: true }),
  expect: { Firstname: 'Jordan' }, blank: ['References'],
  steps: (tab, { problems }) => listed(tab, problems, { open: [/referencer/i] }),
  human: (page) => person(page, { rows: DANISH, lang: 'da' }),
}, {
  name: 'HR-Manager — Norwegian form: gender, education, years of work, current job, source',
  url: at_(2077, 91204), page: hrManager({ education: true, source: '' }),
  expect: { ...ME, Country: 'USA', Gender: 'Kvinne', EducationLevel: 'Master', YearsWorkExperience: '8 år', CurrentPosition: 'Senior Data Analyst', CurrentEmployer: 'Northwind Analytics', Referrer: 'LinkedIn' },
  blank: ['BirthDate_Day', 'BirthDate_Month', 'BirthDate_Year', 'DisclaimerConsent'],
  async human(page) {
    await person(page);
    await select(page, at('DropDownListCtrl_EducationLevel$DdList_0'), 'Master'); await select(page, at('DropDownList_YearsWorkExperience'), '8');
    await write(page, at('TextBox_CurrentPosition'), 'Senior Data Analyst'); await write(page, at('TextBox_CurrentEmployer'), 'Northwind Analytics'); await select(page, at('DropDownList_Referrer'), 'LinkedIn');
  },
}, {
  name: 'HR-Manager — Norwegian form: "Skriv inn søknadstekst i dette feltet" takes the cover letter',
  url: at_(2077, 91205), page: hrManager({ letter: true }),
  expect: { CoverLetter: (v) => (v ?? '').startsWith('Dear Hiring Team,'), Firstname: 'Jordan' }, blank: ['DisclaimerConsent'],
  async human(page) { await person(page); await page.type(at('TextBox_CoverLetter'), 'Dear Hiring Team,'); },
}, {
  // For a browser from Norway the site has already chosen Norway and +47.
  name: 'HR-Manager — country and phone code were preset for a visitor from Norway',
  url: at_(2077, 91206), page: hrManager({ home: 'NO' }),
  expect: { ...ME, Country: 'USA' }, blank: ['DisclaimerConsent'],
  human: person,
}, {
  name: 'HR-Manager — the CV needs its kind first, then the page loads again with everything typed',
  url: at_(2077, 91207), page: hrManager({}),
  expect: { ...ME, Country: 'USA', documents: 'CV: Jordan_Testwell_Resume.pdf' }, blank: ['DisclaimerConsent'],
  async human(page) { await person(page); await document_(page); },
}, {
  name: 'HR-Manager — company, job title and job board, with the closed cookie window still in the page',
  url: at_(2077, 91208, '&MediaId=5'), page: hrManager({ job: 'Dataanalytiker', source: '5' }),
  expect: { Firstname: 'Jordan' },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Dataanalytiker', company: /^(?:Fjordlys Energi)?$/, ats: true }), // better no company than a wrong one
  human: (page) => person(page, { rows: ALL }),
}];
