import { wizard, proceed, back, choose, write, tick } from './_isolved.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * isolved Hire / ApplicantPro: the application, step by step on one page (see _isolved.mjs for what is known and what is made up).
 *  • The questions stand one after the other in one block, with nothing around each of them; lists and boxes have an id and no name.
 *  • Pay is asked with a box and a list "per hour / per year"; availability is a row of check boxes that share one id.
 *  • The upload takes effect with "Upload Files", which the applicant presses. References, the text version of the resume and the
 *    statement at the end are for the applicant.
 */
const url = 'https://haldengrid.isolvedhire.com/apply/4100200-0.php';
const YES_NO = ['Yes', 'No'];
const questions = [
  { id: 101, key: 'authorized', label: 'Are you legally authorized to work in the United States?', type: 'list', options: YES_NO, asks: [2, [{ id: 121, key: 'authorizedHow', label: 'If not, how do you plan to become authorized?', type: 'text' }]] },
  { id: 102, key: 'sponsorship', label: 'Will you now or in the future require sponsorship for an employment visa?', type: 'list', options: YES_NO },
  { id: 103, key: 'adult', label: 'Are you at least 18 years of age?', type: 'list', options: YES_NO },
  { id: 104, key: 'education', label: 'What is the highest level of education you have completed?', type: 'list', options: ['High School or Equivalent', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'] },
  { id: 105, key: 'pay', label: 'What is your desired pay?', type: 'text' },
  { id: 106, key: 'payPer', label: 'Is your desired pay per hour or per year?', type: 'list', options: ['Per Hour', 'Per Year'] },
  { id: 107, key: 'start', label: 'What date are you available to start work?', type: 'text' },
  { id: 108, key: 'years', label: 'How many years of professional work experience do you have in total?', type: 'text' },
  { id: 109, key: 'yearsService', label: 'How many years of customer service experience do you have?', type: 'list', options: ['None', 'Less than 1 year', '1-3 years', '3-5 years', 'More than 5 years'], required: false },
  { id: 110, key: 'days', label: 'Which days are you available to work?', type: 'boxes', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], required: false },
  { id: 111, key: 'workedHere', label: 'Have you ever worked for Halden Grid?', type: 'list', options: YES_NO, asks: [1, [{ id: 122, key: 'workedWhen', label: 'If yes, when and where?', type: 'text' }]] },
  { id: 112, key: 'licence', label: "Do you have a valid driver's license?", type: 'list', options: YES_NO, required: false },
  { id: 114, key: 'languages', label: 'Which languages do you speak? (Check all that apply)', type: 'boxes', options: ['English', 'French', 'Mandarin', 'Spanish'], required: false },
  { id: 115, key: 'convicted', label: 'Have you ever been convicted of a felony?', type: 'choice', options: YES_NO, required: false },
  { id: 113, key: 'about', label: 'Tell us about yourself.', type: 'area', required: false },
];
const either = (...list) => Object.assign((v) => list.some((x) => (x instanceof RegExp ? x.test(v ?? '') : x === (v ?? ''))), { toString: () => list.map((x) => (x instanceof RegExp ? String(x) : `"${x}"`)).join(' or ') });

const screening = {
  expect: { authorized: 'Yes', sponsorship: 'No', adult: 'Yes', education: "Master's Degree", pay: /^\$?110,?000(?:\.00)?(?: USD)?$/, payPer: 'Per Year', start: /2027-03-15|0?3\/15\/2027|March 15,? 2027/, years: /^(?:about |over )?8\+?(?: years?)?$/i, workedHere: either('No', '', undefined), languages: ['English', 'Spanish'] },
  blank: ['yearsService', 'days', 'licence', 'convicted', 'about', 'authorizedHow', 'workedWhen', 'faq'],
};
const references = { blank: ['name_1', 'company_1', 'occupation_1', 'phone_1', 'email_1', 'years_known_1', 'name_2', 'company_2', 'phone_2', 'email_2'] };
const resume = { expect: { resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['resume_text'] };
const eeoc = { expect: { sex_type: 'Female', ethnic_type: 'Asian (Not Hispanic or Latino)', is_vet_2014: 'I AM NOT A PROTECTED VETERAN', is_disabled: 'No, I do not have a disability and have not had one in the past' }, blank: ['disabled_employee_id'] };
const source = { expect: { source_type_id: either('Social Media', 'Job Board'), source_id: 'LinkedIn' }, blank: ['source_other'] };
const statement = { expect: { step: 'disclosure' }, blank: ['disclosure_agreed_at'] };

/** Somebody else's words: the applicant writes them, the assistant can't know them. */
async function typeReference(page) {
  for (const [name, text] of [['name', 'Robin Sample'], ['company', 'Contoso Retail'], ['occupation', 'Head of Reporting'], ['phone', '5125550188'], ['email', 'robin.sample@example.com'], ['years_known', '5']]) await write(page, `#${name}_1`, text);
}
const answersOfOthers = { ...references, blank: references.blank.filter((k) => !k.endsWith('_1')) };

/** What is required and still open, the applicant enters by hand: the step can't be left otherwise. */
async function complete(page) {
  for (const [id, text] of [[101, 'Yes'], [102, 'No'], [103, 'Yes'], [104, 'Mas'], [106, 'Per Y'], [111, 'No']]) if (!(await page.$eval(`[id="${id}"]`, (e) => e.value))) await choose(page, `[id="${id}"]`, text);
  for (const [id, text] of [[105, '110000'], [107, 'In two months'], [108, '8']]) if (!(await page.$eval(`[id="${id}"]`, (e) => e.value))) await write(page, `[id="${id}"]`, text);
}
async function answerScreening(page) {
  for (const [id, text] of [[101, 'Yes'], [102, 'No'], [103, 'Yes'], [104, 'Mas'], [106, 'Per Y'], [111, 'No']]) await choose(page, `[id="${id}"]`, text);
  for (const [id, text] of [[105, '110000'], [107, '03/15/2027'], [108, '8']]) await write(page, `[id="${id}"]`, text);
  for (const text of ['English', 'Spanish']) await tick(page, '114', text);
}
async function answerRest(page, tab) {
  await proceed(page, 'references'); await typeReference(page); await proceed(page, 'resume');
  await pickResume(page, '#default_resume'); await page.click('#new_upload_button'); await page.waitForSelector('.uploaded-resumes-container .file'); await proceed(page, 'eeoc');
  for (const [n, t] of [['sex_type', 'Female'], ['ethnic_type', 'Asian (Not Hispanic or Latino)'], ['is_vet_2014', 'I AM NOT A PROTECTED VETERAN']]) await tick(page, n, t);
  await choose(page, '#is_disabled', 'No'); await proceed(page, 'source');
  await choose(page, '#source_type_id', 'Social'); await page.waitForFunction(() => document.getElementById('source_id').options.length > 1); await choose(page, '#source_id', 'Linked'); await proceed(page, 'disclosure');
}

export default [
  {
    name: 'isolved Hire — the whole application, step by step',
    url, ...wizard({ questions }),
    steps: async (tab, { check }) => {
      const go = async (to) => { await proceed(tab.page, to); await tab.settle({ quiet: 2500 }); };
      await go('screening'); await check(screening, 'job questions'); await complete(tab.page);
      await go('references'); await check(references, 'references'); await typeReference(tab.page);
      await go('resume');
      // The file is chosen by the assistant; "Upload Files" is pressed by the applicant.
      if (await tab.page.$('#new_upload_button')) { await tab.page.click('#new_upload_button'); await tab.page.waitForSelector('.uploaded-resumes-container .file'); await new Promise((done) => { setTimeout(done, 2500); }); }
      await tab.settle({ quiet: 2500 }); await check(resume, 'resume');
      await go('eeoc'); await check(eeoc, 'voluntary disclosure');
      await go('source'); await check(source, 'source');
      await go('disclosure'); await check(statement, 'statement');
    },
    expect: { ...screening.expect, ...resume.expect, ...eeoc.expect, ...source.expect, ...statement.expect },
    blank: [...screening.blank, ...answersOfOthers.blank, ...resume.blank, 'disabled_employee_id', ...source.blank, ...statement.blank],
    async human(page) { await proceed(page, 'screening'); await answerScreening(page); await answerRest(page); },
  },
  {
    name: 'isolved Hire — answers the applicant changes stay changed, also after going on and coming back',
    url, ...wizard({ questions, start: 'screening' }),
    /** Pay lowered, education changed, the start date taken out again (it is required, so a new one is typed before going on), then on to the next step and back. */
    steps: async (tab, { check }) => {
      const { page } = tab;
      await check({ expect: { education: "Master's Degree", pay: /110,?000/, start: /2027/ } }, 'as filled');
      await choose(page, '[id="104"]', 'Bach'); await write(page, '[id="105"]', '98000'); await write(page, '[id="108"]', '9'); await write(page, '[id="107"]', '');
      await tab.settle({ quiet: 3000 }); await check({ expect: { education: "Bachelor's Degree", pay: '98000', years: '9' }, blank: ['start'] }, 'changed');
      await tab.fill(); await tab.settle({ quiet: 2500 }); await check({ expect: { education: "Bachelor's Degree", pay: '98000', years: '9' }, blank: ['start'] }, 'filled again');
      await complete(page); await proceed(page, 'references'); await tab.settle({ quiet: 2500 }); await typeReference(page); await back(page, 'screening'); await tab.settle({ quiet: 3000 });
    },
    expect: { education: "Bachelor's Degree", pay: '98000', years: '9', start: 'In two months', authorized: 'Yes', sponsorship: 'No' },
    blank: ['yearsService', 'licence', 'about', 'days'],
    async human(page) { await answerScreening(page); await choose(page, '[id="104"]', 'Bach'); await write(page, '[id="105"]', '98000'); await write(page, '[id="108"]', '9'); await write(page, '[id="107"]', 'In two months'); await proceed(page, 'references'); await back(page, 'screening'); },
  },
  {
    name: 'isolved Hire — the dialog about contact details that comes first',
    url, ...wizard({ questions, popup: true }),
    // Both consents are for the applicant.
    expect: { step: 'instructions' }, blank: ['popupTexts', 'popupPrivacy', 'faq'],
    async human() { /* nothing to answer without the applicant */ },
  },
];
