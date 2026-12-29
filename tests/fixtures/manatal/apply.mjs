/** Manatal's form (careers-page.com): lists that already show a wrong answer, salary with currency and period, jobs and schools behind "Add …". */
import { pickResume } from '../bamboohr/_person.mjs';
import { manatal } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EMPLOYER = { employer: 'Acme Talent', slug: 'acme-talent' };
const url = (job) => `https://www.careers-page.com/acme-talent/job/${job}/apply`;
const contact = [
  { key: 'name', slug: 'full_name', label: 'Full Name', required: true }, { key: 'email', slug: 'email', label: 'Email', required: true }, { key: 'phone', slug: 'phone_number', label: 'Phone', required: true },
];
const file = { key: 'resume', slug: 'resume', label: 'Resume', required: true };

const main = manatal({ ...EMPLOYER, title: 'Senior Data Analyst', fields: [
  ...contact,
  { key: 'position', slug: 'current_position', label: 'Current position' }, { key: 'company', slug: 'current_company', label: 'Current company' },
  { key: 'current', slug: 'current_salary', label: 'Current salary' }, { key: 'expected', slug: 'expected_salary', label: 'Expected salary', required: true },
  { key: 'gender', slug: 'gender', label: 'Gender' }, { key: 'notice', slug: 'current_notice_period', label: 'Notice period' }, { key: 'years', slug: 'years_of_experience', label: 'Years of experience' },
  { key: 'nationality', slug: 'nationalities', label: 'Nationalities' }, { key: 'languages', slug: 'languages', label: 'Languages' },
  { key: 'authorized', kind: 'multiple_choice', label: 'Are you legally authorized to work in the United States?', required: true, options: ['Yes', 'No'] },
  { key: 'sponsor', kind: 'dropdown', label: 'Will you require visa sponsorship?', required: true, options: ['Yes', 'No'] },
  { key: 'tools', kind: 'checkbox', label: 'Which of these tools do you use?', options: ['SQL', 'Python', 'SAS', 'Other'] },
  { key: 'start', response: 'datetime', label: 'Earliest start date' }, { key: 'adult', response: 'boolean', label: 'Are you over 18 years old', required: true },
  { key: 'linkedin', slug: 'social_media', label: 'LinkedIn' }, file, { key: 'letter', response: 'longtext', label: 'Cover Letter' }, { key: 'why', response: 'longtext', label: 'What excites you about this role?', required: true },
] });
const edited = manatal({ ...EMPLOYER, title: 'Senior Data Analyst', fields: [...contact, { key: 'expected', slug: 'expected_salary', label: 'Expected salary' }, { key: 'authorized', kind: 'multiple_choice', label: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'] }, { key: 'languages', slug: 'languages', label: 'Languages' }, { key: 'letter', response: 'longtext', label: 'Cover Letter' }] });
const jobs = manatal({ ...EMPLOYER, title: 'Data Analyst', fields: [...contact, { key: 'experiences', slug: 'experiences', label: 'Experiences', required: true }] });
const schools = manatal({ ...EMPLOYER, title: 'Data Analyst', fields: [...contact, { key: 'educations', slug: 'educations', label: 'Educations', required: true }] });
/** Every date it can't reach costs the extension ten seconds: wait for the end, then say so. */
const patient = { before: async (tab) => { const t0 = Date.now(); await tab.fill({ timeout: 90000 }); tab.took = Date.now() - t0; }, steps: async (tab, { problems }) => { if (tab.took > 15000) problems.push(`the page was busy for ${Math.round(tab.took / 1000)} seconds`); } };

const type = async (p, m, key, text) => { await p.click(`#field${m.id(key)}`); await p.keyboard.type(text); };
const tick = (p, m, key, value) => p.click(`input[name="${m.id(key)}"][value="${value}"]`);
const choose = (p, id, text) => p.evaluate((i, t) => [...document.getElementById(i).options].find((o) => o.text.trim() === t).value, id, text).then((v) => p.select(`#${id}`, v));
/** select2 with several answers: click it, type, take the entry. */
async function many(p, m, key, text) {
  await p.click(`#field${m.id(key)} + .select2-container`); await p.keyboard.type(text);
  const row = await p.waitForFunction((t) => [...document.querySelectorAll('.select2-results__option')].find((o) => o.textContent.trim() === t), {}, text);
  await row.click(); await wait(100);
}
/** flatpickr: open, set the year in its box, step to the month, click the day. */
async function day(p, selector, date) {
  const [y, m, d] = date.split('-').map(Number), cal = '.flatpickr-calendar.open', month = new Date(y, m - 1, d).toLocaleString('en-US', { month: 'long' });
  await p.click(selector); await p.waitForSelector(cal);
  const at = () => p.$eval(cal, (c) => [Number(c.querySelector('.cur-year').value), Number(c.querySelector('.flatpickr-monthDropdown-months').value) + 1]);
  if ((await at())[0] !== y) { await p.click(`${cal} .cur-year`); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.type(String(y)); await p.keyboard.press('Enter'); await wait(60); }
  for (let i = 0; i < 24; i++) { const [cy, cm] = await at(); if (cy === y && cm === m) break; await p.click(`${cal} .flatpickr-${cy * 12 + cm > y * 12 + m ? 'prev' : 'next'}-month`); }
  await p.click(`${cal} .flatpickr-day[aria-label="${month} ${d}, ${y}"]`); await wait(350);
}
/** "Add …", the boxes, both dates (the second box comes after the first date), "Save". */
async function add(p, kind, words, from, to) {
  await p.click(`[data-add=${kind}]`); await wait(450);
  const one = kind.slice(0, -1), at = `[data-entries=${kind}]`;
  for (const [n, v] of Object.entries(words)) { if (n === 'degree') await p.select(`${at} select[data-model=degree]`, v); else { await p.click(`${at} input[name=${n}]`); await p.keyboard.type(v); } }
  await day(p, `${at} .${one}_started_at`, from); await wait(500);
  if (to) await day(p, `${at} .${one}_ended_at`, to); else await p.click(`${at} [name=is_current_employer]`);
  await p.click(`${at} [data-act=save]`); await wait(200);
}
const ready = (p) => p.waitForFunction(() => document.querySelector('form') && !document.querySelector('select[data-list]:empty'));

export default [
  {
    name: 'Manatal — lists with a wrong answer already in them, salary with currency and period',
    url: url('8X546RRV'), page: main.page, routes: main.routes,
    expect: {
      name: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, position: 'Senior Data Analyst', company: 'Northwind Analytics',
      expected: '110000 US Dollar Yearly', gender: 'Female', years: '8+ year', authorized: 'Yes', sponsor: 'No', start: '2027-03-15', adult: 'yes', resume: 'Jordan_Testwell_Resume.pdf', letter: /Dear Hiring Team/, linkedin: /linkedin\.com\/in\/jordan-testwell-example/,
      // Two weeks: 20 days covers them, 10 days would promise too much. The other three are welcome, but only if they are right.
      notice: (v) => !v || v === '20 days', nationality: (v) => !v.length || String(v) === 'American (United States)', languages: (v) => v.every((x) => ['English', 'Spanish'].includes(x)), tools: (v) => v.every((x) => ['SQL', 'Python'].includes(x)),
    },
    blank: ['current', 'why', 'terms'],
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (info.company !== 'Acme Talent' || info.title !== 'Senior Data Analyst' || info.ats !== 'Manatal') problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
    },
    async human(p) {
      const m = main; await ready(p); await wait(900);
      for (const [k, v] of Object.entries({ name: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: '5125550143', position: 'Senior Data Analyst', company: 'Northwind Analytics', expected: '110000', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', letter: 'Dear Hiring Team, hello.' })) await type(p, m, k, v);
      await choose(p, 'expected_currency', 'US Dollar'); await choose(p, 'expected_frequency', 'Yearly');
      for (const [k, v] of Object.entries({ gender: 'Female', notice: '20 days', years: '8+ year', sponsor: 'No' })) await choose(p, `field${m.id(k)}`, v);
      await many(p, m, 'nationality', 'American (United States)'); await many(p, m, 'languages', 'English');
      await tick(p, m, 'authorized', 'Yes'); await tick(p, m, 'tools', 'SQL'); await p.click(`#field${m.id('adult')}`);
      await day(p, `#field${m.id('start')}`, '2027-03-15');
      await pickResume(p, `#field${m.id('resume')}`);
    },
  },
  {
    name: 'Manatal — what the applicant changed or emptied stays that way',
    url: url('93X5786Y'), page: edited.page, routes: edited.routes,
    expect: { name: 'Jo Testwell', email: 'jordan.testwell@example.com', expected: '125000 US Dollar Yearly', authorized: 'No' }, blank: ['phone', 'letter', 'languages', 'terms'],
    async steps(tab, { check }) {
      const p = tab.page, m = edited;
      await check({ expect: { name: 'Jordan Lee Testwell', phone: /0143/, authorized: 'Yes', letter: /Hiring Team/ } }, 'first fill');
      const retype = async (key, text) => { await p.click(`#field${m.id(key)}`); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
      await retype('name', 'Jo Testwell'); await retype('phone', ''); await retype('letter', ''); await retype('expected', '125000'); await tick(p, m, 'authorized', 'No');
      await choose(p, 'expected_currency', 'US Dollar'); await choose(p, 'expected_frequency', 'Yearly');
      for (let i = 0; i < 4 && (await p.$('.select2-selection__choice__remove')); i++) { await p.click('.select2-selection__choice__remove'); await wait(150); await p.keyboard.press('Escape'); }
      await check({ blank: ['languages'] }, 'right after the applicant removed both languages');
      await wait(1800);
      await check({ blank: ['languages'] }, 'two seconds later, nobody pressed Autofill');
      await tab.fill();
    },
    async human(p) {
      const m = edited; await ready(p); await wait(900);
      for (const [k, v] of Object.entries({ name: 'Jo Testwell', email: 'jordan.testwell@example.com', expected: '125000' })) await type(p, m, k, v);
      await choose(p, 'expected_currency', 'US Dollar'); await choose(p, 'expected_frequency', 'Yearly'); await tick(p, m, 'authorized', 'No');
    },
  },
  {
    name: 'Manatal — jobs behind "Add Experience", an end date that only comes after the start date, "Save"',
    url: url('638Y4W4W'), page: jobs.page, routes: jobs.routes, ...patient,
    expect: {
      name: 'Jordan Lee Testwell',
      experiences: (v) => v.length === 2 && /^Senior Data Analyst \| Northwind Analytics \| 2021-03-\d\d -> now$/.test(v[0]) && /^Data Analyst \| Contoso Retail \| 2018-06-\d\d -> 2021-02-\d\d$/.test(v[1]),
      // Where the job was, not where the applicant lives. What it paid is not in the profile: the salary wanted now is not it.
      places: (v) => /^$|Austin/.test(v[0]) && /^$|Dallas/.test(v[1]),
    },
    blank: ['pay'],
    async human(p) {
      await ready(p); await wait(500); await type(p, jobs, 'name', 'Jordan Lee Testwell');
      await add(p, 'experiences', { title: 'Senior Data Analyst', employer: 'Northwind Analytics' }, '2021-03-01');
      await add(p, 'experiences', { title: 'Data Analyst', employer: 'Contoso Retail' }, '2018-06-01', '2021-02-01');
    },
  },
  {
    name: 'Manatal — schools behind "Add Education"',
    url: url('7R5R4X3X'), page: schools.page, routes: schools.routes, ...patient,
    expect: {
      name: 'Jordan Lee Testwell',
      educations: (v) => v.length === 2 && /^University of Texas at Austin \| Master's Degree \| 2016-08-\d\d -> 2018-05-\d\d$/.test(v[0]) && /^Texas State University \| Bachelor's Degree \| 2012-08-\d\d -> 2016-05-\d\d$/.test(v[1]),
      places: (v) => /^$|Austin/.test(v[0]) && /^$|San Marcos/.test(v[1]), // the school's place, not the applicant's
    },
    async human(p) {
      await ready(p); await wait(500); await type(p, schools, 'name', 'Jordan Lee Testwell');
      await add(p, 'educations', { school: 'University of Texas at Austin', degree: "Master's Degree" }, '2016-08-15', '2018-05-15');
      await add(p, 'educations', { school: 'Texas State University', degree: "Bachelor's Degree" }, '2012-08-15', '2016-05-15');
    },
  },
];
