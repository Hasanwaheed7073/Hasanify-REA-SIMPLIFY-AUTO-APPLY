/**
 * JobDiva: "Apply Now" > "Quick Apply (No Account)" opens the window "My Application". Its boxes have no id, no name and no label of
 * their own; lists are bare buttons without words (Bootstrap menus) and an upload that lies invisible over a dashed area.
 */
import { AGENCY, AT, JOB, jobdiva } from './_form.mjs';
import { mustAskAbout, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const CONTACT = { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: /^1?5125550143$/, country: 'US', resume: 'Jordan_Testwell_Resume.pdf' };
const STATUS = ['US Citizen', 'Green Card Holder', 'H-1B', 'OPT/CPT EAD', 'TN Visa'];
/** What IT staffing agencies ask; the portal knows these kinds of questions. */
const QUESTIONS = [
  { key: 'authorized', kind: 'one', must: true, ask: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'] },
  { key: 'sponsor', kind: 'one', must: true, ask: 'Will you now or in the future require visa sponsorship?', options: ['Yes', 'No'] },
  { key: 'permit', kind: 'one', must: true, ask: 'What is your current work authorization?', options: STATUS },
  { key: 'types', kind: 'several', must: true, ask: 'Which employment types are you open to?', options: ['W2', 'Corp-to-Corp', '1099'] },
  { key: 'rate', kind: 'currency', must: true, ask: 'Desired hourly rate (USD)' },
  { key: 'start', kind: 'date', must: true, ask: 'When are you available to start?' },
  { key: 'source', kind: 'text', must: false, ask: 'How did you hear about this position?' },
];
const ANSWERS = { authorized: 'Yes', sponsor: 'No', permit: 'US Citizen', rate: (v) => Number(v) >= 52 && Number(v) <= 53, start: '2027-03-15', source: /linkedin/i };

const press = async (page, words, sel = 'button') => (await page.waitForSelector(`xpath/.//${sel}[normalize-space()=${JSON.stringify(words)}]`, { visible: true, timeout: 5000 })).click();
export async function openForm(page) { await press(page, 'Apply Now'); await press(page, 'Quick Apply (No Account)'); await page.waitForSelector('.jd-dropzone'); }
/** The box that stands below these words. */
const below = (words, rest = 'input') => `xpath/.//div[@class="jd-form-layout"][label[starts-with(normalize-space(),${JSON.stringify(words)})]]//${rest}`;
const type = async (page, words, text) => retype(page, below(words, 'input[not(@type="checkbox")]'), text);
async function choose(page, words, option) {
  const list = await page.waitForSelector(below(words, 'button'));
  await list.click();
  await (await page.waitForSelector(below(words, `a[normalize-space()=${JSON.stringify(option)}]`), { visible: true })).click();
}
async function attach(page) {
  await (await page.waitForSelector('.jd-dropzone input[type=file]')).uploadFile(RESUME_FILE);
  await page.waitForSelector('.jd-dropzone-filecard');
}
const boxes = async (page) => { await type(page, 'First Name', 'Jordan'); await type(page, 'Last Name', 'Testwell'); await type(page, 'Email', 'jordan.testwell@example.com'); await type(page, 'Phone', '5125550143'); };
async function contact(page) { await openForm(page); await boxes(page); await attach(page); }
/** The applicant has read the questions first: the window stands at its end. */
async function readToTheEnd(page) {
  await openForm(page);
  await page.mouse.move(640, 420); await page.mouse.wheel({ deltaY: 3000 });
  await page.waitForFunction(() => { const b = document.querySelector('.modal-body-main'); return b.scrollTop > 100 && b.scrollTop + b.clientHeight >= b.scrollHeight - 2; });
}
async function agencyQuestions(page) {
  await choose(page, 'Are you legally', 'Yes'); await choose(page, 'Will you now', 'No'); await choose(page, 'What is your current', 'US Citizen');
  await type(page, 'Desired hourly', '52.88'); await type(page, 'How did you hear', 'LinkedIn');
  await (await page.$(below('When are you'))).focus(); await page.keyboard.type('03152027');
}
async function edits(page) {
  await type(page, 'Last Name', 'Testwell-Lee');
  await type(page, 'Phone', '');
  await choose(page, 'Will you now', 'Yes');
  await type(page, 'Desired hourly', '75');
  await (await page.$('.jd-checkbox')).click(); // the applicant wants text messages
}
const radio = (page, words) => press(page, words, 'div[@class="radio-button"]');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default [
  {
    name: 'JobDiva — "Quick Apply" window of a staffing agency', url: AT, page: jobdiva(), before: (tab) => openForm(tab.page), human: contact,
    expect: { ...CONTACT, canSend: 'yes' }, blank: ['sms'],
    // The agency's name is only readable in the consent sentence: no company is fine, "Jobdiva" is wrong.
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: JOB, company: new RegExp(`^(?:${AGENCY})?$`) }),
  },
  { name: 'JobDiva — starts by itself once the window is open', url: AT, page: jobdiva(), auto: true, before: (tab) => openForm(tab.page), human: contact, expect: CONTACT, blank: ['sms'] },
  {
    name: 'JobDiva — work authorization, hourly rate, start date, W2 or 1099', url: AT, page: jobdiva({ questions: QUESTIONS }), before: (tab) => openForm(tab.page),
    human: async (page) => { await contact(page); await agencyQuestions(page); }, expect: { ...CONTACT, ...ANSWERS }, blank: ['sms', 'types'],
    steps: (tab, { problems }) => mustAskAbout(tab, problems, /employment types/i, 'a required question the applicant has to answer'),
  },
  {
    name: 'JobDiva — sending, then the self-identification', url: AT, page: jobdiva({ eeo: true }), submits: true, before: (tab) => openForm(tab.page),
    human: async (page) => { await contact(page); await press(page, 'Submit Application'); await press(page, 'Next'); await radio(page, 'Female'); await radio(page, 'Not Hispanic or Latino'); await radio(page, 'Asian'); },
    expect: { gender: '1,1', ethnicity: '10,2', race: '2,2', step: '0' },
    steps: async (tab, { check, problems }) => {
      await check({ expect: CONTACT, blank: ['sms'] }, 'before sending');
      if (!(await tab.page.$('.jd-dropzone-filecard'))) await attach(tab.page); // left blank: the applicant does it and goes on
      await press(tab.page, 'Submit Application'); await wait(2500); // reads "You've applied! Good luck!"
      await press(tab.page, 'Next'); await wait(1500);
      const { 'hasanify.applications': noted = [] } = await tab.chrome.storage('hasanify.applications');
      if (noted.length !== 1 || noted[0].title !== JOB || noted[0].status !== 'applied') problems.push(`the tracker must hold this one application, it holds ${JSON.stringify(noted.map((a) => [a.title, a.company, a.status]))}`);
      await tab.fill();
    },
  },
  {
    name: 'JobDiva — what the applicant changed, emptied and ticked stays', url: AT, page: jobdiva({ questions: QUESTIONS }), before: (tab) => openForm(tab.page),
    human: async (page) => { await contact(page); await agencyQuestions(page); await edits(page); },
    expect: { ...CONTACT, lastname: 'Testwell-Lee', phone: '', sponsor: 'Yes', rate: '75', sms: 'yes' }, blank: ['types'],
    steps: async (tab) => { await wait(1000); await edits(tab.page); await wait(2500); await tab.fill(); },
  },
  {
    // Only about the boxes that lie above the visible part of the window; upload and lists are tested above.
    name: 'JobDiva — the window is scrolled to its end when filling starts', url: AT, page: jobdiva({ questions: QUESTIONS }), before: (tab) => readToTheEnd(tab.page),
    human: async (page) => { await readToTheEnd(page); await boxes(page); }, expect: { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: CONTACT.phone, country: 'US' }, blank: ['sms', 'types'],
  },
];
