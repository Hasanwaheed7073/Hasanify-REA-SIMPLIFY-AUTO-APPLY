/**
 * Recruiterflow: contact details, jobs and schools with month pickers, and the agency's own questions.
 */
import { at, CURRENCIES, recruiterflow } from './_form.mjs';
import { byHand, mustAskAbout, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const QUESTIONS = [
  { key: 'search', kind: 'select', label: 'Where are you in your job search?', must: true, options: ['Just looking', 'Talking to a few companies', 'In final rounds', 'I have an offer'] },
  { key: 'authorized', kind: 'yesno', label: 'Are you legally authorized to work in the United States?', must: true },
  { key: 'sponsor', kind: 'yesno', label: 'Will you need a sponsor for a US work visa, now or later? Choose NO if you are a US citizen or green card holder.', must: true },
  { key: 'permit', kind: 'select', label: 'What is your current work authorization?', must: true, options: ['US Citizen', 'Green Card', 'H-1B', 'OPT / CPT', 'TN', 'Other'] },
  { key: 'office', kind: 'multi', label: 'What is your ideal office setting?', must: true, options: ['Remote', 'Hybrid', 'In the office five days a week'] },
  { key: 'degree', kind: 'select', label: 'Highest level of education completed', options: ['High school', 'Associate degree', "Bachelor's degree", "Master's degree", 'Doctorate'] },
  { key: 'source', kind: 'select', label: 'How did you hear about us?', options: ['Indeed', 'LinkedIn', 'A friend', 'Our website', 'Other'] },
  { key: 'pay', kind: 'money', label: 'Expected Compensation:' },
  { key: 'more', kind: 'area', label: 'Do you have anything else to share with our team?' },
];
const PESOS = [
  { key: 'pay', kind: 'range', label: 'What is your desired amount of compensation?', must: true },
  { key: 'start', kind: 'date', label: 'When can you start?', must: true },
  { key: 'lives', kind: 'yesno', label: 'Do you currently live in the United States?', must: true },
  { key: 'student', kind: 'yesno', label: 'Are you on an F-1 visa, including CPT, OPT or STEM OPT?', must: true },
  { key: 'mails', kind: 'multi', label: 'Optional. Yes, e-mail me about future jobs. I can unsubscribe at any time.', options: ['Yes, keep me posted'] },
];

const ME = {
  'personal_info.first_name': 'Jordan', 'personal_info.last_name': 'Testwell', 'personal_info.email': 'jordan.testwell@example.com', 'personal_info.phone': /^1?\D*512\D*555\D*0143$/, 'personal_info.city': 'Austin', 'personal_info.state': /^(?:TX|Texas)$/,
  'personal_info.country': 'United States', 'personal_info.postal_code': '78704', 'personal_info.linkedin_profile': 'https://www.linkedin.com/in/jordan-testwell-example', 'candidate_profile.resume': 'Jordan_Testwell_Resume.pdf', uploads: 1,
};
const JOBS = { 'company.0': 'Northwind Analytics', 'title.0': 'Senior Data Analyst', 'from.0': '03-2021', 'to.0': '', 'company.1': 'Contoso Retail', 'title.1': 'Data Analyst', 'from.1': '06-2018', 'to.1': '02-2021' };
const SCHOOLS = { 'school.0': 'University of Texas at Austin', 'degree.0': /Master/, 'school-from.0': '08-2016', 'school-to.0': '05-2018', 'school.1': 'Texas State University', 'degree.1': /Bachelor/, 'school-from.1': '08-2012', 'school-to.1': '05-2016' };
const NEVER = ['mandatory-opt-in-checkbox'];

// ── a person ────────────────────────────────────────────────────────────────
const wrap = (page, label) => page.evaluateHandle((t) => [...document.querySelectorAll('p.form-label')].find((p) => p.textContent.startsWith(t)).parentElement, label);
const option = (page, text) => page.waitForFunction((t) => [...document.querySelectorAll('[role=option]')].find((o) => o.textContent.trim() === t), { timeout: 4000 }, text);
async function choose(page, box, text, close) { await box.click(); await (await option(page, text)).click(); if (close) await page.keyboard.press('Escape'); await wait(80); }
const list = async (page, label, text, close) => choose(page, await (await wrap(page, label)).$('[class*="-control"]'), text, close);
const yesNo = async (page, label, v) => (await (await wrap(page, label)).$(`.${v}-input`)).click();
/** Goes to the year with the arrows and presses the month. */
async function month(page, block, which, m, year) {
  await (await block.$(`.${which}-date-picker`)).click();
  await page.waitForSelector('.react-datepicker__month-text');
  for (let n = 0, y; n < 20 && (y = +(await page.$eval('.react-datepicker__header', (h) => h.textContent.match(/\d{4}/)[0]))) !== year; n++) await page.click(`.react-datepicker__navigation--${y > year ? 'previous' : 'next'}`);
  await page.click(`.react-datepicker__month-${m - 1}`);
}
async function person(page, { schools = true } = {}) {
  await page.waitForFunction(() => document.querySelector('.iti__selected-dial-code')?.textContent === '+1');
  await byHand(page, { '#fileInput': RESUME_FILE }); await page.waitForSelector('.file-list-item');
  await byHand(page, { '[name="personal_info.first_name"]': 'Jordan', '[name="personal_info.last_name"]': 'Testwell', '#rf-application-form-email': 'jordan.testwell@example.com', '#user-phone': '5125550143', '#rf-application-form-city': 'Austin', '#rf-application-form-state': 'Texas', '#rf-application-form-zip': '78704', '#personal-info-input-linkedin_profile': 'https://www.linkedin.com/in/jordan-testwell-example' });
  await choose(page, await page.$('.location-group.two [class*="-control"]'), 'United States');
  const fill = async (kind, i, names, from, to) => {
    if (i) await page.click(`#add-${kind}-button`);
    const block = (await page.$$(`.${kind}-input-wrapper`))[i];
    for (const [name, text] of Object.entries(names)) await byHand(page, { [`[name="candidate_profile.${name}.${i}"]`]: text });
    if (!to) await (await block.$('.is-current-custom-checkbox-container')).click();
    await month(page, block, 'start', ...from); if (to) await month(page, block, 'end', ...to);
  };
  await fill('experience', 0, { 'company-name': 'Northwind Analytics', designation: 'Senior Data Analyst' }, [3, 2021]);
  await fill('experience', 1, { 'company-name': 'Contoso Retail', designation: 'Data Analyst' }, [6, 2018], [2, 2021]);
  if (!schools) return;
  await fill('education', 0, { school: 'University of Texas at Austin', degree: 'Master of Science' }, [8, 2016], [5, 2018]);
  await fill('education', 1, { school: 'Texas State University', degree: 'Bachelor of Science' }, [8, 2012], [5, 2016]);
}
const known = (tab, problems) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: 'Larkspur Talent' });

export default [
  {
    name: 'Recruiterflow — jobs and schools by month, questions in lists that say "Click to view options"', url: at('larkspurtalent', 214), page: recruiterflow({ questions: QUESTIONS }),
    expect: { ...ME, ...JOBS, ...SCHOOLS, authorized: 'yes', sponsor: 'no', permit: 'US Citizen', degree: "Master's degree", source: 'LinkedIn', 'pay.amount': '110000', 'pay.currency': 'USD' },
    blank: [...NEVER, 'search', 'office', 'more'],
    human: async (page) => {
      await person(page);
      await yesNo(page, 'Are you legally', 'yes'); await yesNo(page, 'Will you need', 'no');
      await list(page, 'What is your current', 'US Citizen'); await list(page, 'Highest level', "Master's degree"); await list(page, 'How did you', 'LinkedIn');
      await byHand(page, { '[name^="money-input"]': '110000' });
    },
    steps: async (tab, { problems }) => {
      await known(tab, problems);
      await mustAskAbout(tab, problems, /where are you in your job search/i, 'a required question nobody answered');
      await mustAskAbout(tab, problems, /ideal office setting/i, 'a required question nobody answered');
    },
  },
  {
    name: 'Recruiterflow — starts by itself', url: at('db_5be1f0c7a94d4f0e8c3a2b6d7e9f1a20', 88), page: recruiterflow({ questions: QUESTIONS.slice(1, 2), education: false }), auto: true,
    expect: { ...ME, ...JOBS, authorized: 'yes' }, blank: NEVER, human: async (page) => { await person(page, { schools: false }); await yesNo(page, 'Are you legally', 'yes'); },
  },
  {
    name: 'Recruiterflow — pay as a range, pesos first; a start date that can only be picked', url: at('larkspurtalent', 231), page: recruiterflow({ questions: PESOS, currencies: [CURRENCIES[3], ...CURRENCIES.filter((c, i) => i !== 3)], education: false }),
    expect: { ...ME, 'pay.min': '110000', 'pay.max': (v) => !v || +v >= 110000, 'pay.currency': 'USD', start: '2027-03-15', lives: 'yes', student: 'no' }, blank: [...NEVER, 'mails'],
    human: async (page) => {
      await person(page, { schools: false });
      await list(page, 'What is your desired', 'USD'); await byHand(page, { '[name^="money-start"]': '110000', '[name^="money-end"]': '110000' });
      await page.click('.single-date-picker');
      for (let n = 0; n < 30 && !/March 2027/.test(await page.$eval('.react-datepicker__current-month', (h) => h.textContent)); n++) await page.click('.react-datepicker__navigation--next');
      await page.click('.react-datepicker__day--015:not(.react-datepicker__day--outside-month)');
      await yesNo(page, 'Do you currently', 'yes'); await yesNo(page, 'Are you on', 'no');
    },
  },
  {
    name: 'Recruiterflow — answers the applicant changed, cleared or removed stay that way', url: at('larkspurtalent', 214), page: recruiterflow({ questions: QUESTIONS.slice(1, 2), education: false }),
    expect: { 'personal_info.first_name': 'Jordan', 'personal_info.phone': /5125550199$/, 'company.0': 'Quarry Hill Analytics', 'title.0': 'Senior Data Analyst', uploads: 1 }, blank: [...NEVER, 'authorized', 'company.1', 'title.1', 'from.0', 'personal_info.country', 'candidate_profile.resume'],
    human: async (page) => { await person(page, { schools: false }); await yesNo(page, 'Are you legally', 'yes'); await change(page); },
    steps: async (tab) => { await change(tab.page); await wait(1500); await tab.fill(); },
  },
  // "Apply to Job" stands above the job on every page of the system and stays there. All it does is scroll down to the form.
  ...[['everything answered', QUESTIONS.slice(1, 2)], ['a required question still open', [QUESTIONS[1], { ...QUESTIONS[8], must: true }]]].map(([when, questions]) => ({
    name: `Recruiterflow — "Apply to Job" only leads to the form, nothing has been sent yet (${when})`, url: at('larkspurtalent', 214), page: recruiterflow({ questions, education: false }),
    expect: { ...ME, ...JOBS, authorized: 'yes' }, blank: [...NEVER, 'more'],
    human: async (page) => { await person(page, { schools: false }); await yesNo(page, 'Are you legally', 'yes'); if (!(await toForm(page))) throw new Error('the page did not scroll to the form'); },
    steps: async (tab, { problems }) => {
      if (!(await toForm(tab.page))) problems.push('"Apply to Job" was held back: the page did not scroll to the form');
      const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
      if (apps.length) problems.push(`noted as sent, but nobody has sent anything: ${JSON.stringify(apps.map((a) => [a.title, a.company, a.status]))}`);
    },
  })),
];
/** Presses the button at the top. → is the form in view afterwards? */
async function toForm(page) {
  await page.evaluate(() => scrollTo(0, 0)); await page.click('#job-details-apply-now-button'); await wait(3000);
  return page.evaluate(() => Math.abs(document.getElementById('rf-application-form-scroll-target').getBoundingClientRect().top) < 50);
}
async function change(page) {
  await retype(page, '[name="candidate_profile.company-name.0"]', 'Quarry Hill Analytics');
  await retype(page, '#user-phone', '5125550199');
  await page.click('.yes-no-clear-indicator'); await page.click('#remove-experience-button');
  await page.click('.start-date-wrapper .single-date-clear-indicator'); await page.click('.location-group.two [class*="-indicatorContainer"]');
  await page.click('.file-list-item .x');
}
