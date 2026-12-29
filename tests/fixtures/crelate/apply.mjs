/**
 * Crelate's candidate portal: the short form, the general form, an agency's own questions, the two steps for US jobs.
 */
import { COMPANY, ID, at, crelate } from './_form.mjs';
import { byHand, mustAskAbout, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHORT = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /^(?:\+?1[ -]?)?\(?512\)?[ -]?555[ -]?0143$/, resume: 'Jordan_Testwell_Resume.pdf' };
const QUESTIONS = [
  { key: 'authorized', type: 'yesno', name: 'Are you legally authorized to work in the United States?' },
  { key: 'sponsor', type: 'yesno', name: 'Will you now or in the future require sponsorship?' },
  { key: 'permit', type: 'single', name: 'Work Authorization Status', options: ['US Citizen', 'Green Card', 'H-1B', 'OPT / CPT', 'TN', 'Other'] },
  { key: 'contract', type: 'multi', name: 'Which employment types are you open to?', options: ['W2', '1099', 'Corp-to-Corp'] },
  { key: 'rate', type: 'currency', name: 'Desired hourly rate' },
  { key: 'start', type: 'date', name: 'When could you start?' },
  { key: 'source', type: 'single', name: 'How did you hear about us?', options: ['Indeed', 'LinkedIn', 'Referral', 'Other'] },
  { key: 'stars', type: 'rating', name: 'How would you rate your SQL?' },
  { key: 'why', type: 'long', name: 'Why would you be a good fit for this role?' },
];
const [AUTHORIZED, SPONSOR, PERMIT, , RATE, START, SOURCE] = QUESTIONS.map((_, i) => ID(i + 1));

/** A list by mouse: press the box, press the row. These lists hold one answer, and a full one doesn't open: the old answer is taken out first. */
async function choose(page, id, text) {
  if (await page.$(`.k-multiselect:has(#${CSS_ID(id)}) .k-chip`)) await drop(page, id);
  await page.click(`.k-multiselect:has(#${CSS_ID(id)}) .k-input-inner`);
  const row = await page.waitForSelector(`xpath/.//ul[@id="${id}_listbox"]/li[normalize-space()="${text}"]`, { visible: true, timeout: 3000 });
  await wait(250); // until it has slid in
  await row.click();
  await wait(150);
}
const CSS_ID = (id) => id.replace(/^\d/, (d) => `\\3${d} `);
/** The day in the calendar: turn to the month, press the number. */
async function day(page, id, month, text) {
  await page.click(`.k-datepicker:has(#${CSS_ID(id)}) .k-input-button`);
  for (let i = 0; i < 40 && await page.$eval('.k-calendar-nav-fast', (e) => e.textContent.trim()) !== month; i++) { await page.click('.k-calendar-nav-next'); await wait(560); }
  await (await page.waitForSelector(`.k-link[title*="${text}"]`, { visible: true })).click();
  await wait(150);
}
/** Takes an answer out again with the small x on its tag. */
async function drop(page, id) { await page.click(`.k-multiselect:has(#${CSS_ID(id)}) .k-chip-remove-action .k-icon`); await wait(150); }

const short = (page) => byHand(page, { '#firstName': 'Jordan', '#lastName': 'Testwell', '#file-uploadResume': RESUME_FILE, '#email': 'jordan.testwell@example.com', '#phone': '5125550143' });
async function onward(page, next) { await page.click('#submitButton'); await page.waitForSelector(next, { timeout: 4000 }); }
async function finish(page) { await page.click('#submitButton'); await page.waitForFunction(() => location.pathname.includes('/applythanks/'), { timeout: 4000 }); }

export default [
  {
    name: 'Crelate — short form of a staffing agency', url: at(), page: crelate(), expect: SHORT, blank: ['middleName'], human: short,
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: COMPANY }),
  },
  {
    name: 'Crelate — general form without a job: the company is the agency, not Crelate', url: at('general'), page: crelate({ code: 'general' }), expect: SHORT, blank: ['middleName'], human: short,
    steps: (tab, { problems }) => mustKnow(tab, problems, { company: COMPANY }),
  },
  { name: 'Crelate — starts by itself', url: at(), page: crelate(), auto: true, expect: SHORT, blank: ['middleName'], human: short },
  {
    name: 'Crelate — questions of the agency: Kendo lists, hourly rate, start date', url: at(), page: crelate({ questions: QUESTIONS, consent: true }),
    // 110000 a year is about 53 an hour. W2 or 1099, the stars, the essay and the terms are the applicant's.
    expect: { ...SHORT, authorized: 'Yes', sponsor: 'No', permit: 'US Citizen', rate: (v) => !v || (+v >= 50 && +v <= 56), start: '2027-03-15', source: 'LinkedIn' }, blank: ['middleName', 'contract', 'stars', 'why', 'terms'],
    human: async (page) => {
      await short(page);
      await choose(page, AUTHORIZED, 'Yes'); await choose(page, SPONSOR, 'No'); await choose(page, PERMIT, 'US Citizen');
      await byHand(page, { [`#${CSS_ID(RATE)}`]: '53' });
      await day(page, START, 'March 2027', 'March 15, 2027');
      await page.click(`.k-multiselect:has(#${CSS_ID(SOURCE)}) .k-input-inner`); await page.keyboard.type('link'); await wait(250); await page.keyboard.press('Enter'); // the same by keyboard
    },
    steps: (tab, { problems }) => mustAskAbout(tab, problems, /employment types/i, 'W2 or 1099 is for the applicant'),
  },
  {
    name: 'Crelate — US job: gender and race, then veteran, before anything is sent', url: at(), page: crelate({ compliance: true }), submits: true, // the applicant presses the last button
    expect: { ...SHORT, gender: 'Female', ethnicity: 'Asian', veteran: 'I am not a protected veteran' },
    human: async (page) => {
      await short(page); await onward(page, '#submitEEOCForm');
      await byHand(page, { '#eeocGender1': true, '#eeocEthnicity4': true }); await onward(page, '#submitVEVRAAForm');
      await byHand(page, { '[id="vevraaVeteranI am not a protected veteran"]': true }); await finish(page);
    },
    steps: async (tab, { problems }) => {
      for (const next of ['#submitEEOCForm', '#submitVEVRAAForm']) {
        await onward(tab.page, next).catch(() => problems.push(`the step before ${next} wasn't complete`));
        await wait(600); await tab.settle(); await tab.fill();
      }
      // Both steps say "Thank you for applying", but only the last button sends it.
      const noted = async () => JSON.stringify(((await tab.chrome.storage('hasanify.applications'))['hasanify.applications'] ?? []).map((a) => [a.title, a.company, a.status]));
      if (await noted() !== '[]') problems.push(`noted as sent before the end: ${await noted()}`);
      await mustKnow(tab, problems, { title: 'Senior Data Analyst', company: COMPANY });
      await finish(tab.page).catch(() => problems.push('the last step was not complete')); await wait(3000);
      if (await noted() !== JSON.stringify([['Senior Data Analyst', COMPANY, 'applied']])) problems.push(`the tracker after sending: ${await noted()}`);
    },
  },
  {
    name: 'Crelate — answers the applicant gave, changed or took out stay that way', url: at(), page: crelate({ questions: QUESTIONS.slice(0, 7) }),
    expect: { firstName: 'Jordan', phone: '5125550199', sponsor: 'Yes', source: 'Indeed', start: '2027-04-01' }, blank: ['lastName', 'authorized', 'middleName'],
    human: async (page) => { await short(page); await edits(page); },
    steps: async (tab) => { await edits(tab.page); await wait(1500); await tab.fill(); },
  },
];

async function edits(page) {
  await retype(page, '#phone', '5125550199');
  await retype(page, '#lastName', '');
  await choose(page, SPONSOR, 'Yes'); await choose(page, SOURCE, 'Indeed');
  await day(page, START, 'April 2027', 'April 01, 2027');
  await choose(page, AUTHORIZED, 'Yes'); await drop(page, AUTHORIZED);
}
