/** Kula (careers.kula.ai): schools and jobs behind "Add", search boxes that only take entries of their list, questions asked in India. */
import { clickText, pickResume } from '../bamboohr/_person.mjs';
import { kula } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const JOB = { employer: 'Acme Cloud', slug: 'acme-cloud', job: 'Senior Data Analyst' };
const url = (id) => `https://careers.kula.ai/acme-cloud/${id}-senior-data-analyst/apply`;
const css = (id) => `#${id.replace(/[.[\]]/g, '\\$&')}`;
const HEARD = ['Naukri', 'LinkedIn', 'Employee referral', 'Company website', 'Other'];

const india = kula({ ...JOB, place: 'Chennai, Tamil Nadu, India', questions: [
  { id: 101, key: 'linkedin', label: 'LinkedIn profile', kind: 'url', required: true },
  { id: 102, key: 'years', label: 'Total years of experience', kind: 'number', required: true },
  { id: 103, key: 'current', label: 'Current CTC (in LPA)', kind: 'currency', required: true },
  { id: 104, key: 'expected', label: 'Expected CTC (in LPA)', kind: 'currency', required: true },
  { id: 105, key: 'notice', label: 'Notice period (in days)', kind: 'number', required: true },
  { id: 106, key: 'permit', label: 'Do you have a valid permit to work in India?', kind: 'boolean', required: true },
  { id: 107, key: 'move', label: 'Are you willing to relocate to Chennai?', kind: 'boolean', required: true },
  { id: 108, key: 'heard', label: 'How did you hear about us?', kind: 'select', values: HEARD },
  { id: 109, key: 'tools', label: 'Which of these do you work with?', kind: 'select', multi: true, values: ['SQL', 'Python', 'SAS', 'Power BI'] },
  { id: 110, key: 'why', label: 'Why do you want to join us?', kind: 'textarea', required: true },
] });
const usa = kula({ ...JOB, place: 'Austin, Texas, United States', required: ['education', 'experience'], eeo: true, questions: [
  { id: 201, key: 'authorized', label: 'Are you legally authorized to work in the United States?', kind: 'boolean', required: true },
  { id: 202, key: 'sponsor', label: 'Will you now or in the future require visa sponsorship?', kind: 'boolean', required: true },
  { id: 203, key: 'salary', label: 'Expected annual salary (USD)', kind: 'currency', required: true },
  { id: 204, key: 'start', label: 'When can you start?', kind: 'date' },
] });
const changed = kula({ ...JOB, place: 'Austin, Texas, United States', eeo: true, questions: [
  { id: 301, key: 'authorized', label: 'Are you legally authorized to work in the United States?', kind: 'boolean', required: true },
  { id: 302, key: 'heard', label: 'How did you hear about us?', kind: 'select', values: HEARD },
  { id: 303, key: 'salary', label: 'Expected annual salary (USD)', kind: 'currency' },
  { id: 304, key: 'start', label: 'When can you start?', kind: 'date' },
] });

const contact = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', resume: 'Jordan_Testwell_Resume.pdf' };
/** One part of an entry: right, or left empty. What the list doesn't have comes back as "NOT ACCEPTED: …". */
const parts = (row, ...rights) => { const got = (row ?? '').split(' | '); return rights.every((r, i) => (r instanceof RegExp ? r.test(got[i]) : got[i] === r)); };
const MASTER = [/University of Texas at Austin/, /^$|^Statistics And Decision Science$/, /^$|^Master's Degree$/, /^$|^Austin, Texas, United States$/, '2016-08 to 2018-05'];
const BACHELOR = [/^Texas State University/, /^$|Mathematics/, /^$|^Bachelor's Degree$/, /^$|^San Marcos, Texas, United States$/, '2012-08 to 2016-05'];
const NOW = ['Senior Data Analyst', 'Northwind Analytics', /^$|^Austin, Texas, United States$/, '2021-03 to ', /^$|dashboards/];
const BEFORE = ['Data Analyst', 'Contoso Retail', /^$|^Dallas, Texas, United States$/, '2018-06 to 2021-02', /^$|sales reporting/];

const type = async (p, id, text) => { await p.click(css(id)); await p.keyboard.type(text); };
const retype = async (p, id, text) => { await p.click(css(id)); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
const group = (id) => `[role=group]:has(> label[for]):has(${css(id)})`;
/** Search boxes: type, wait for the list, click the entry. */
async function search(p, id, text, entry = `Add and select "${text}"`) {
  await type(p, id, text);
  const row = await p.waitForFunction((s, t) => [...document.querySelectorAll(`${s} .css-1pqveun`)].find((n) => n.textContent === t), {}, group(id), entry);
  await row.click(); await wait(60);
}
/** The question with these words: its yes/no, its list, its date. */
const asked = async (p, label) => (await p.evaluateHandle((t) => [...document.querySelectorAll('[role=group]')].find((g) => (g.querySelector(':scope > label') ?? g.querySelector(':scope > div > p'))?.textContent.replace('*', '') === t), label)).asElement();
const yes = async (p, label, value) => (await (await asked(p, label)).$(`label:has([value=${value}])`)).click();
async function list(p, label, ...entries) {
  for (const t of entries) {
    await (await (await asked(p, label)).$('[class*=control]')).click();
    await p.waitForSelector('[role=option]');
    await clickText(p, '[role=option]', t); await wait(80);
  }
}
async function month(p, box, ym) {
  await box.click(); await p.waitForSelector('.react-datepicker');
  const [y, m] = ym.split('-').map(Number), year = () => p.$eval('.react-datepicker-year-header', (n) => Number(n.textContent));
  for (let i = 0; i < 40 && (await year()) !== y; i++) await p.click(`.react-datepicker__navigation--${(await year()) > y ? 'previous' : 'next'}`);
  await p.click(`.react-datepicker__month-${m - 1}`); await wait(80);
}
async function entry(p, kind, n, { words = {}, lists = {}, from, to }) {
  const at = `profile.${kind}[${n}].`;
  for (const [k, v] of Object.entries(words)) await type(p, at + k, v);
  for (const [k, v] of Object.entries(lists)) await search(p, at + k, ...[v].flat());
  const box = (which) => p.$$(`[data-test-id=${kind}] [data-test-id=${which}-date] input`).then((all) => all[n]);
  await month(p, await box('start'), from);
  if (to) await month(p, await box('end'), to);
}
async function person(p, { first = 'Jordan' } = {}) {
  await p.waitForSelector('#phone');
  for (const [k, v] of Object.entries({ 'info.first_name': first, 'info.last_name': 'Testwell', 'info.email': 'jordan.testwell@example.com', phone: '5125550143' })) await type(p, k, v);
  await pickResume(p, '#resume'); await wait(350);
}
const add = async (p, n) => { await (await p.$$('.css-x5hcnd'))[n].click(); await wait(80); };
const SCHOOL = { lists: { institution: ['University of Texas at Austin'], discipline: ['Statistics', 'Statistics And Decision Science'], degree: ['Master', "Master's Degree"], location: ['Austin, TX', 'Austin, Texas, United States'] }, from: '2016-08', to: '2018-05' };
const WORK = { words: { title: 'Senior Data Analyst' }, lists: { company: ['Northwind Analytics'], location: ['Austin, TX', 'Austin, Texas, United States'] }, from: '2021-03' };

/** What the applicant prefers to say instead: another way they heard of the job, no word about veterans and disability. */
const EDITED = { first: 'Jo', phone: '', salary: '', start: '2027-04-01', authorized: 'N', heard: 'Employee referral', race: 'two_or_more_races', gender: 'decline_to_answer', veteran: 'decline_to_answer', disability: 'decline_to_answer' };
async function otherChoices(p) {
  await yes(p, 'Are you legally authorized to work in the United States?', 'N'); await list(p, 'How did you hear about us?', 'Employee referral');
  await list(p, 'Gender', 'I do not wish to answer'); await list(p, 'Veteran Status', 'I choose not to self-identify my protected veteran status'); await list(p, 'Disability status', 'I do not wish to answer');
  await (await (await asked(p, 'Race or ethnicity')).$('[class*=control]')).click(); await clickText(p, '[role=option] p', 'Two or More Races (Not Hispanic or Latino)'); await wait(80);
}

export default [
  {
    name: 'Kula — a job in India: schools and jobs behind "Add", CTC in lakhs, notice in days',
    url: url(48213), ...india,
    expect: {
      ...contact, education: (v) => v.length === 2 && parts(v[0], ...MASTER) && parts(v[1], ...BACHELOR), experience: (v) => v.length === 2 && parts(v[0], ...NOW) && parts(v[1], ...BEFORE),
      linkedin: /linkedin\.com\/in\/jordan-testwell-example/, years: /^8(\.\d+)?$/, notice: '14', heard: 'LinkedIn',
      // Dollars a year are no lakhs of rupees. Moving: "No" says the profile. The two tools are in the profile.
      expected: '', move: (v) => !v || v === 'N', tools: (v) => !v || v.every((x) => ['SQL', 'Python'].includes(x)),
    },
    blank: ['current', 'permit', 'why', 'letter'],
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (info.company !== 'Acme Cloud' || info.title !== 'Senior Data Analyst' || info.ats !== 'Kula') problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
    },
    async human(p) {
      await person(p);
      await add(p, 0); await entry(p, 'education', 0, SCHOOL);
      await add(p, 0); await entry(p, 'education', 1, { lists: { institution: ['Texas State University', 'Texas State University'], degree: ['Bachelor', "Bachelor's Degree"] }, from: '2012-08', to: '2016-05' });
      await add(p, 1); await entry(p, 'experience', 0, WORK);
      await add(p, 1); await entry(p, 'experience', 1, { words: { title: 'Data Analyst' }, lists: { company: ['Contoso Retail'] }, from: '2018-06', to: '2021-02' });
      await type(p, 'additional_info._101', 'https://www.linkedin.com/in/jordan-testwell-example'); await type(p, 'additional_info._102', '8'); await type(p, 'additional_info._105', '14');
      await yes(p, 'Are you willing to relocate to Chennai?', 'N'); await list(p, 'How did you hear about us?', 'LinkedIn'); await list(p, 'Which of these do you work with?', 'SQL', 'Python');
    },
  },
  {
    name: 'Kula — a school and a job are required: the first of each is open; equal-opportunity lists',
    url: url(48377), ...usa,
    expect: {
      ...contact, education: (v) => parts(v[0], ...MASTER) && (v.length === 1 || parts(v[1], ...BACHELOR)), experience: (v) => parts(v[0], ...NOW) && (v.length === 1 || parts(v[1], ...BEFORE)),
      authorized: 'Y', sponsor: 'N', salary: '110000', start: '2027-03-15', race: 'asian', gender: 'female', veteran: 'not_protected_veteran', disability: 'no_disability_history',
    },
    blank: ['letter'],
    async human(p) {
      await person(p); await entry(p, 'education', 0, SCHOOL); await entry(p, 'experience', 0, WORK);
      await yes(p, 'Are you legally authorized to work in the United States?', 'Y'); await yes(p, 'Will you now or in the future require visa sponsorship?', 'N'); await type(p, 'additional_info._203', '110000');
      await (await (await asked(p, 'When can you start?')).$('input')).click(); for (let i = 0; i < 3; i++) await p.click('.react-datepicker__navigation--next'); await p.click('.react-datepicker__day--015:not(.react-datepicker__day--outside-month)');
      await list(p, 'Gender', 'Female'); await list(p, 'Veteran Status', 'I am not a protected veteran'); await list(p, 'Disability status', 'No, I do not have a disability and have not had one in the past');
      await (await (await asked(p, 'Race or ethnicity')).$('[class*=control]')).click(); await clickText(p, '[role=option] p', 'Asian (Not Hispanic or Latino)');
    },
  },
  {
    name: 'Kula — what the applicant changed or emptied stays that way',
    url: url(48590), ...changed,
    expect: { ...contact, ...EDITED },
    async steps(tab, { check }) {
      const p = tab.page;
      await check({ expect: { first: 'Jordan', authorized: 'Y', heard: 'LinkedIn', salary: '110000', start: '2027-03-15', race: 'asian', gender: 'female', veteran: 'not_protected_veteran', disability: 'no_disability_history' } }, 'first fill');
      await retype(p, 'info.first_name', 'Jo'); await retype(p, 'phone', ''); await retype(p, 'additional_info._303', '');
      await (await (await asked(p, 'When can you start?')).$('input')).click(); await p.click('.react-datepicker__navigation--next'); await p.click('.react-datepicker__day--001:not(.react-datepicker__day--outside-month)');
      await otherChoices(p);
      await wait(300); await check({ expect: EDITED }, 'right after the edits');
      await wait(2200); await check({ expect: EDITED }, 'two seconds later, nobody pressed Autofill');
      await tab.fill();
    },
    async human(p) {
      await person(p, { first: 'Jo' }); await retype(p, 'phone', '');
      await (await (await asked(p, 'When can you start?')).$('input')).click(); for (let i = 0; i < 4; i++) await p.click('.react-datepicker__navigation--next'); await p.click('.react-datepicker__day--001:not(.react-datepicker__day--outside-month)');
      await otherChoices(p);
    },
  },
  {
    name: 'Kula — starts by itself when "fill on known job boards" is on',
    url: url(48590), ...changed, auto: true, expect: contact, longest: 50000, // two jobs and two schools, each looked up on a slow server
    human: (p) => person(p),
  },
];
