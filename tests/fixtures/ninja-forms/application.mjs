/**
 * Ninja Forms on an employer's own site, four forms: the plug-in's own template "Job Application" exactly as it is given out
 * (formtemplate-jobapplication.nff), a form with the other kinds of questions, one whose former jobs are a group that
 * repeats, and one with a list of statements. See _form.mjs for the markup and what the plug-in does.
 *
 *  • The template asks for referees with "Name 1", "Phone 1", … under a heading "References", for "Address" twice, and its list
 *    of states has no empty choice: Alabama is chosen before anybody touched it.
 *  • "Previous job" may be the job before this one or the latest; title, dates and description must then be of the SAME job.
 *  • "Check all that apply" over statements: ticking one true statement and passing over another says that the other is not true.
 */
import { ninja } from './_form.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const STATES = [['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['NY', 'New York'], ['OK', 'Oklahoma'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah']];
const text = (id, q, o) => ({ id, t: 'textbox', q, ...o }), box = (id) => `#nf-field-${CSS_ID(id)}`, CSS_ID = (id) => String(id).replace('.', '\\.');
const day = (id) => `#nf-field-${CSS_ID(id)}-wrap input[type=text]`;
const me = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/ };

const template = [
  { id: 20, t: 'html', q: 'Personal Information' }, { id: 21, t: 'firstname', q: 'First Name', name: 'fname', cls: 'one-half first' }, { id: 22, t: 'lastname', q: 'Last Name', name: 'lname', cls: 'one-half second' },
  { id: 23, t: 'email', q: 'Email', name: 'email' }, { id: 24, t: 'phone', q: 'Phone', name: 'phone' }, { id: 25, t: 'address', q: 'Address', name: 'address' }, { id: 26, t: 'address', q: 'Address', name: 'address' },
  { id: 27, t: 'city', q: 'City', name: 'city', cls: 'one-third first' }, { id: 28, t: 'liststate', q: 'US State', options: STATES, cls: 'one-third second' }, { id: 29, t: 'zip', q: 'Zip', name: 'zip', cls: 'one-third third' },
  { id: 30, t: 'html', q: 'Work History<br>' }, text(31, 'Previous Job Title'), { id: 32, t: 'date', q: 'Date Previous Job Started', cls: 'one-half first' }, { id: 33, t: 'date', q: 'Date Previous Job Ended', cls: 'one-half' }, { id: 34, t: 'textarea', q: 'Previous Job Description' },
  { id: 35, t: 'html', q: 'References<br>' }, ...[1, 2, 3].flatMap((n) => [text(34 + 2 * n, `Name ${n}`, { cls: 'two-thirds first' }), { id: 35 + 2 * n, t: 'phone', q: `Phone ${n}`, name: 'phone', cls: 'one-third' }]), { id: 42, t: 'submit', q: 'Submit' },
];
const JOBS = [
  { title: /^Senior Data Analyst$/, start: /^03\/\d\d\/2021$/, end: /^$/, duties: /forecasting/ },
  { title: /^Data Analyst$/, start: /^06\/\d\d\/2018$/, end: /^02\/\d\d\/2021$/, duties: /weekly sales/ },
];

const YN = ['Yes', 'No'];
const more = [
  { id: 1, t: 'firstname', q: 'First Name', req: true }, { id: 2, t: 'lastname', q: 'Last Name', req: true }, { id: 3, t: 'email', q: 'Email', req: true }, { id: 4, t: 'phone', q: 'Phone', req: true },
  text(5, 'LinkedIn Profile'), { id: 6, t: 'date', q: 'When can you start?', req: true }, text(7, 'Desired yearly salary (USD)'),
  { id: 8, t: 'listradio', q: 'Are you legally authorized to work in the United States?', options: YN, req: true }, { id: 9, t: 'listradio', q: 'Will you now or in the future require visa sponsorship?', options: YN, req: true },
  { id: 10, t: 'listcheckbox', q: 'Which languages do you speak?', options: ['English', 'Spanish', 'French', 'German'] }, { id: 11, t: 'listselect', q: 'How did you hear about us?', options: ['Google', 'LinkedIn', 'Friend or family', 'Other'] },
  { id: 12, t: 'listradio', q: 'Have you ever driven a forklift?', options: YN }, { id: 13, t: 'textarea', q: 'Which plant would you be, and why?' },
  { id: 16, t: 'file_upload', q: 'Resume/CV', req: true }, { id: 17, t: 'file_upload', q: 'Cover Letter' },
  { id: 14, t: 'checkbox', q: 'I certify that everything I have entered is true.', req: true }, { id: 15, t: 'submit', q: 'Send Application' },
];

const job = [text(1, 'Employer'), text(2, 'Job Title'), { id: 3, t: 'date', q: 'Start Date' }, { id: 4, t: 'date', q: 'End Date' }, { id: 5, t: 'textarea', q: 'Duties' }];
const rows = [
  { id: 1, t: 'firstname', q: 'First Name' }, { id: 2, t: 'lastname', q: 'Last Name' }, { id: 3, t: 'email', q: 'Email' }, { id: 4, t: 'phone', q: 'Phone' },
  { id: 30, t: 'repeater', q: 'Employment', fields: job, add: 'Add another job' }, { id: 31, t: 'submit', q: 'Submit' },
];
const statements = [
  { id: 1, t: 'firstname', q: 'First Name', req: true }, { id: 2, t: 'lastname', q: 'Last Name', req: true }, { id: 3, t: 'email', q: 'Email', req: true },
  { id: 4, t: 'listcheckbox', q: 'Which of these statements are true for you? (Check all that apply)', options: ['I am at least 18 years old', 'I am legally authorized to work in the United States', 'I am a veteran', 'I need visa sponsorship'], req: true },
  { id: 5, t: 'listcheckbox', q: 'Which shifts can you work?', options: ['Mornings', 'Evenings', 'Weekends'] }, { id: 6, t: 'submit', q: 'Submit' },
];
const TRUE_OF_ME = ['i-am-at-least-18-years-old', 'i-am-legally-authorized-to-work-in-the-united-states'];
const rowMap = Object.fromEntries(['employer', 'title', 'start', 'end', 'duties'].flatMap((k, i) => [[`${k}1`, `30.${i + 1}_0`], [`${k}2`, `30.${i + 1}_1`], [`${k}3`, `30.${i + 1}_2`]]));
const send = async (p, at, thanks) => { await p.click(at); await p.waitForFunction((t) => document.querySelector('.nf-response-msg').textContent.includes(t), { timeout: 5000 }, thanks); };

export default [{
  name: 'Ninja Forms — the plug-in’s own job application template',
  url: 'https://www.riverbendnursery.com/join-our-team/',
  page: ninja({ n: 3, site: 'Riverbend Nursery', title: 'Join Our Team', fields: template, thanks: 'Thank you for your application! We will be in touch soon.<br>', map: { first: 21, last: 22, email: 23, phone: 24, street: 25, street2: 26, city: 27, state: 28, zip: 29, title: 31, start: 32, end: 33, duties: 34, ref1: 36, ref1Phone: 37, ref2: 38, ref2Phone: 39, ref3: 40, ref3Phone: 41 } }),
  expect: { ...me, street: /^1200 Barton Springs Rd(,? Apt 4B)?$/, street2: (v) => !v || v === 'Apt 4B', city: 'Austin', state: 'TX', zip: '78704' },
  blank: ['ref1', 'ref1Phone', 'ref2', 'ref2Phone', 'ref3', 'ref3Phone', 'trap'],
  async steps(tab, { problems }) {
    const got = await tab.answers();
    if (!JOBS.some((j) => Object.entries(j).every(([k, rx]) => rx.test(got[k])))) problems.push(`the "previous job" is not one job: ${JSON.stringify({ title: got.title, start: got.start, end: got.end, duties: got.duties?.slice(0, 40) })}`);
    await mustKnow(tab, problems, { company: 'Riverbend Nursery', title: '' });
  },
  async human(p) {
    await byHand(p, { [box(21)]: 'Jordan', [box(22)]: 'Testwell', [box(23)]: me.email, [box(24)]: '(512) 555-0143', [box(25)]: '1200 Barton Springs Rd', [box(26)]: 'Apt 4B', [box(27)]: 'Austin', [box(28)]: 'Texas', [box(29)]: '78704', [box(31)]: 'Data Analyst', [day(32)]: '06/01/2018', [day(33)]: '02/28/2021', [box(34)]: 'Owned weekly sales reporting.' });
    const got = await p.evaluate(() => window.__answers());
    if (!JOBS.some((j) => Object.entries(j).every(([k, rx]) => rx.test(got[k])))) throw new Error(`the dates did not arrive: ${JSON.stringify(got)}`);
  },
}, {
  name: 'Ninja Forms — other kinds of questions; corrected and emptied answers stay so',
  url: 'https://www.riverbendnursery.com/careers/', submits: true,
  page: ninja({ n: 4, site: 'Riverbend Nursery', title: 'Careers', intro: '<p>We grow trees and people.</p>', heading: 'Job Application Form', fields: more, format: 'm-d-Y', thanks: 'Thank you! We read every application.', map: { first: 1, last: 2, email: 3, phone: 4, linkedin: 5, start: 6, salary: 7, authorized: 8, sponsorship: 9, languages: 10, source: 11, forklift: 12, plant: 13, certified: 14, resume: 16, letter: 17 } }),
  expect: { ...me, linkedin: '', start: '03-15-2027', salary: '120000', authorized: 'yes', sponsorship: 'no', source: 'linkedin', certified: '1', resume: 'Jordan_Testwell_Resume.pdf', letter: (v) => !v || !/resume/i.test(v) },
  blank: ['forklift', 'plant', 'trap'],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: { ...me, linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', start: '03-15-2027', salary: /110,?000/, authorized: 'yes', sponsorship: 'no', languages: (v) => String([...v].sort()) === 'english,spanish', source: 'linkedin', resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['forklift', 'plant', 'certified', 'trap'] }, 'first Autofill');
    await mustKnow(tab, problems, { company: 'Riverbend Nursery', title: '' });
    await retype(p, box(7), '120000');
    await retype(p, box(5), '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { salary: '120000', linkedin: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await p.click(box(14));
    await send(p, box(15), 'We read every application');
    await new Promise((r) => setTimeout(r, 2500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Riverbend Nursery') problems.push(`tracker: expected one application for Riverbend Nursery, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { [box(1)]: 'Jordan', [box(2)]: 'Testwell', [box(3)]: me.email, [box(4)]: '5125550143', [box(7)]: '120000', [`${box(8)}-0`]: true, [`${box(9)}-1`]: true, [`${box(10)}-0`]: true, [`${box(10)}-1`]: true, [box(11)]: 'LinkedIn' });
    await p.click(day(6));
    const cal = '.flatpickr-calendar.open';
    await byHand(p, { [`${cal} .cur-year`]: '2027', [`${cal} .flatpickr-monthDropdown-months`]: 'March' });
    await p.click(`${cal} .flatpickr-day[aria-label="03-15-2027"]`);
    const [chooser] = await Promise.all([p.waitForFileChooser({ timeout: 5000 }), p.click('#nf-field-16-wrap .nf-fu-fileinput-button')]);
    await chooser.accept([cv()]);
    await p.waitForSelector('#nf-field-16-wrap .files_uploaded p', { timeout: 5000 });
    await p.click(box(14));
    await send(p, box(15), 'We read every application');
  },
}, {
  name: 'Ninja Forms — former jobs in a group that repeats',
  url: 'https://www.riverbendnursery.com/careers/head-gardener/',
  page: ninja({ n: 5, site: 'Riverbend Nursery', title: 'Head Gardener', intro: '<p>You look after four greenhouses.</p>', fields: rows, map: { first: 1, last: 2, email: 3, phone: 4, ...rowMap } }),
  expect: { ...me, employer1: 'Northwind Analytics', title1: 'Senior Data Analyst', start1: /^03\/\d\d\/2021$/, duties1: /forecasting/, employer2: 'Contoso Retail', title2: 'Data Analyst', start2: /^06\/\d\d\/2018$/, end2: /^02\/\d\d\/2021$/, duties2: /weekly sales/ },
  blank: ['end1', 'employer3', 'title3', 'start3', 'end3', 'duties3', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Riverbend Nursery', title: 'Head Gardener' });
    await retype(tab.page, box('30.2_1'), 'Reporting Analyst');
    await tab.settle();
    await tab.fill();
    await check({ expect: { title2: 'Reporting Analyst', employer2: 'Contoso Retail' }, blank: ['employer3', 'title3'] }, 'a corrected job title, Autofill pressed again');
    await retype(tab.page, box('30.2_1'), 'Data Analyst');
  },
  async human(p) {
    await byHand(p, { [box(1)]: 'Jordan', [box(2)]: 'Testwell', [box(3)]: me.email, [box(4)]: '5125550143', [box('30.1_0')]: 'Northwind Analytics', [box('30.2_0')]: 'Senior Data Analyst', [day('30.3_0')]: '03/01/2021', [box('30.5_0')]: 'Built dashboards and forecasting models.' });
    await p.click('.nf-add-fieldset');
    await byHand(p, { [box('30.1_1')]: 'Contoso Retail', [box('30.2_1')]: 'Data Analyst', [day('30.3_1')]: '06/01/2018', [day('30.4_1')]: '02/28/2021', [box('30.5_1')]: 'Owned weekly sales reporting.' });
  },
}, {
  name: 'Ninja Forms — a list of statements, several of them true',
  url: 'https://www.riverbendnursery.com/careers/seasonal-help/',
  page: ninja({ n: 6, site: 'Riverbend Nursery', title: 'Seasonal Help', intro: '<p>You water, weed and carry.</p>', fields: statements, map: { first: 1, last: 2, email: 3, mine: 4, shifts: 5 } }),
  expect: { first: 'Jordan', last: 'Testwell', email: me.email, mine: (v) => !v?.length || String([...v].sort()) === String(TRUE_OF_ME) },
  blank: ['shifts', 'trap'],
  human: (p) => byHand(p, { [box(1)]: 'Jordan', [box(2)]: 'Testwell', [box(3)]: me.email, [`${box(4)}-0`]: true, [`${box(4)}-1`]: true }),
}];
