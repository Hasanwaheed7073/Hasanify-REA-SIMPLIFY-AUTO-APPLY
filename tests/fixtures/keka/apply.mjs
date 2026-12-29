/** Keka Hire: salary in rupees, experience in years and months, "available to join in days"; jobs and schools; a resume the site reads itself. */
import { pickResume } from '../bamboohr/_person.mjs';
import { keka } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const JOB = { employer: 'Acme Cloud', slug: 'acmecloud', job: 'Senior Data Analyst', place: 'India', years: '5-8 years' };
const HEARD = ['Y - Combinator', 'Wellfound', 'Linkedin', 'Company Website', 'Referral', 'Indeed', 'Others'];
const q = (n, key, label, more) => ({ id: `cfed6ecc-6e34-4036-af6d-903cb61671${n}`, key, label, ...more });

const salary = keka({ ...JOB, id: 142361, fields: ['workExperience', 'expectedSalary', 'availability', 'currentLocation', 'currentSalary'], required: ['resume', 'workExperience', 'expectedSalary', 'availability', 'currentSalary'], questions: [
  q('c1', 'linkedin', 'Linkedin Profile', { required: true }), q('c2', 'org', 'Current/Last Organization', { required: true }), q('c3', 'heard', 'Where did you find out about this job opportunity?', { required: true, options: HEARD }),
  q('c4', 'graduated', 'What year did you graduate?', { required: true }), q('c5', 'proud', 'What’s the project you’re most proud of, and why?', { required: true })] });
const LONG = { fields: ['gender', 'additionalDocuments', 'dateOfBirth', 'workExperience', 'availability', 'currentLocation', 'experienceDetails', 'educationDetails', 'skills'], required: ['gender'], questions: [q('c6', 'refer', 'Do you want to refer or recommend?', { options: ['Referral', 'Recommend'] })] };
const history = keka({ ...JOB, id: 149993, ...LONG });
const read = keka({ ...JOB, id: 149994, ...LONG, parsed: {
  plain: { firstName: 'JORDAN', middleName: '', lastName: 'TESTWELL', email: 'jordan.testwell@example.com', 'mobilePhone.number': '5125550143', currentLocation: 'Austin TX 78704', workExperience: '5' },
  experience: [{ companyName: 'Northwind Analytics Austin', designation: 'Sr. Data Analyst', from: '2021-03-01', experienceLocation: 'Austin' }], education: [{ degree: 'M.S.', branch: 'Stats', from: '2016-01-01', to: '2018-01-01', university: 'University of Texas', educationLocation: '' }], skills: ['Sql', 'Excel'] } });
const changed = keka({ ...JOB, place: 'Austin, United States', id: 149995, fields: ['gender', 'currentLocation', 'experienceDetails'], required: ['gender', 'experienceDetails'] });

const contact = { first: 'Jordan', middle: /^(Lee|L\.?)?$/, last: 'Testwell', phone: '+1 5125550143', email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf', consent: 'false' };
/** The rows of the entries, one after the other: "a | b | c" against one pattern each. */
const rows = (...want) => (v) => v.length === want.length && want.every((w, i) => { const got = v[i].split(' | '); return w.every((r, k) => (r instanceof RegExp ? r.test(got[k]) : got[k] === r)); });
const JOBS = rows([/^Northwind Analytics/, /^(Senior|Sr\.?) Data Analyst$/, 'true', 'March 2021', '', /^$|Austin/], ['Contoso Retail', 'Data Analyst', '', 'June 2018', 'February 2021', /^$|Dallas/]);
const SCHOOLS = rows([/^M(aster|\.?S\.?)/i, /^Stat/, 'August 2016', 'May 2018', /University of Texas/, /^$|Austin/], [/^B(achelor|\.?S\.?)/i, /^Math/, 'August 2012', 'May 2016', 'Texas State University', /^$|San Marcos/]);
const SKILLS = (v) => v.length > 0 && v.every((s) => ['sql', 'python', 'tableau', 'dbt', 'excel'].includes(s.toLowerCase())) && v.some((s) => /python/i.test(s));
/** Two weeks' notice, or the days until 15 March 2027. */
const DAYS = (v) => { const days = Math.round((new Date(2027, 2, 15) - Date.now()) / 864e5); return Number(v) === 14 || Math.abs(Number(v) - days) <= 1; };

// ── what a person does ──
const css = (id) => `[id="${id}"]`;
const type = async (p, id, t) => { await p.click(css(id)); await p.keyboard.type(t); };
const retype = async (p, id, t) => { await p.click(css(id)); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (t) await p.keyboard.type(t); };
async function code(p, title) { await p.click(`${css('mobilePhone.countryCode')} + .select2 .select2-selection`); await p.waitForFunction(() => document.activeElement.matches('.select2-search__field')); await p.keyboard.type(title); await p.waitForFunction((t) => document.querySelector('.select2-results__option--highlighted')?.textContent.startsWith(t), {}, title); await p.keyboard.press('Enter'); await wait(60); }
async function month(p, id, m, y) { await p.click(css(id)); await p.waitForSelector('.ui-datepicker-year', { visible: true }); await p.select('.ui-datepicker-year', String(y)); await p.select('.ui-datepicker-month', String(m - 1)); await p.click('td[data-handler=selectDay] a'); await p.waitForSelector('#ui-datepicker-div', { hidden: true }); }
async function person(p, { resume = true } = {}) {
  if (resume) { await pickResume(p, '#resume-upload'); await wait(1200); }
  for (const [id, t] of Object.entries({ firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', email: 'jordan.testwell@example.com' })) await retype(p, id, t);
  await code(p, 'United States'); await retype(p, 'mobilePhone.number', '5125550143');
}
/** A native list: the first letters on the keyboard, page.select() would not be a real action of the applicant. */
const pick = async (p, id, t) => { await p.focus(css(id)); await p.keyboard.type(t); await wait(60); };
const add = async (p, kind, n) => { await p.evaluate((k) => [...document.querySelectorAll('.kh-link-description')].find((a) => a.getAttribute('onclick') === `addDetails('${k}')`).setAttribute('data-now', k), kind); await p.click(`[data-now=${kind}]`); await p.waitForSelector(`#${kind}Details_${n}`); };
async function job(p, n, { companyName, designation, from, to, experienceLocation }) {
  await retype(p, `companyName_${n}`, companyName); await retype(p, `designation_${n}`, designation); if (!to && !await p.$eval(`#isCurrentlyWorking_${n}`, (c) => c.checked)) await p.click(`#isCurrentlyWorking_${n}`);
  await month(p, `experienceDateOfJoining_${n}`, ...from); if (to) await month(p, `dateOfRelieving_${n}`, ...to); await retype(p, `experienceLocation_${n}`, experienceLocation);
}
async function school(p, n, { degree, branch, university, from, to, educationLocation }) { for (const [k, v] of Object.entries({ degree, branch, university, educationLocation })) await retype(p, `${k}_${n}`, v); await month(p, `educationDateOfJoining_${n}`, ...from); await month(p, `dateOfCompletion_${n}`, ...to); }
const FIRST_JOB = { companyName: 'Northwind Analytics', designation: 'Senior Data Analyst', from: [3, 2021], experienceLocation: 'Austin, TX' };
async function past(p, had) {
  if (!had) await add(p, 'experience', 0); await job(p, 0, FIRST_JOB); await add(p, 'experience', 1); await job(p, 1, { companyName: 'Contoso Retail', designation: 'Data Analyst', from: [6, 2018], to: [2, 2021], experienceLocation: 'Dallas, TX' });
  if (!had) await add(p, 'education', 0); await school(p, 0, { degree: 'Master of Science', branch: 'Statistics', university: 'University of Texas at Austin', from: [8, 2016], to: [5, 2018], educationLocation: 'Austin, TX' });
  await add(p, 'education', 1); await school(p, 1, { degree: 'Bachelor of Science', branch: 'Mathematics', university: 'Texas State University', from: [8, 2012], to: [5, 2016], educationLocation: 'San Marcos, TX' });
  for (const s of had ? ['Python', 'Tableau', 'dbt'] : ['SQL', 'Python', 'Tableau', 'dbt']) { await type(p, 'skills', s); await p.keyboard.press('Enter'); }
  await pick(p, 'gender', 'Fem'); await retype(p, 'workExperience', '8'); await type(p, 'availability', '14'); await retype(p, 'currentLocation', 'Austin, Texas');
}
const long = { ...contact, gender: '2', years: '8', availability: DAYS, currentLocation: /Austin/, experience: JOBS, education: SCHOOLS, skills: SKILLS };

export default [
  {
    name: 'Keka — salary in rupees, experience in years and months, days until one can join',
    ...salary,
    // The box in front of "Expected Salary" says INR and can't be changed: 110,000 rupees are no salary. Blank, or converted.
    expect: { ...contact, years: '8', expectedSalary: (v) => !v || Number(v.replace(/\D/g, '')) > 5e6, availability: DAYS, currentLocation: /Austin/, linkedin: /linkedin\.com\/in\/jordan-testwell-example/, org: 'Northwind Analytics', heard: 'Linkedin', graduated: '2018' },
    blank: ['currentSalary', 'proud', 'captcha'],
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (!/^acme ?cloud$/i.test(info.company) || info.title !== 'Senior Data Analyst' || info.ats !== 'Keka') problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
    },
    async human(p) {
      await person(p); await type(p, 'workExperience', '8'); await type(p, 'availability', '14'); await type(p, 'currentLocation', 'Austin, Texas');
      for (const [n, t] of [['c1', 'https://www.linkedin.com/in/jordan-testwell-example'], ['c2', 'Northwind Analytics'], ['c4', '2018']]) await type(p, q(n).id, t);
      await p.click('input[value=Linkedin]');
    },
  },
  { name: 'Keka — jobs, schools and skills behind "+ Add"', ...history, expect: long, blank: ['dateOfBirth', 'additionalDocuments', 'refer', 'captcha'], async human(p) { await person(p); await past(p); } },
  {
    name: 'Keka — the site reads the resume and writes what it read into the form',
    ...read,
    // Dates, degree, years and skills are the subject of the page before. Here: nothing twice, nothing of the site's guesses left.
    expect: { ...contact, first: /^jordan$/i, last: /^testwell$/i, gender: '2', currentLocation: /^Austin,? T/, experience: rows(['Northwind Analytics', 'Senior Data Analyst'], ['Contoso Retail', 'Data Analyst']), education: (v) => v.length === 2 && /University of Texas at Austin/.test(v[0]) && /Texas State University/.test(v[1]) },
    blank: ['dateOfBirth', 'additionalDocuments', 'refer', 'captcha'],
    async steps(tab, { problems }) {
      const asked = (tab.dialogs ?? []).find((t) => /overwrite/.test(t));
      if (asked) problems.push(`typed before the site had read the resume, so the site stops the applicant with: "${asked}"`);
    },
    async human(p) { await person(p); await past(p, true); },
  },
  {
    name: 'Keka — what the applicant changed or emptied stays that way',
    ...changed,
    expect: { ...contact, first: 'Jo', phone: '+44 5125550143', gender: '4', currentLocation: '', experience: rows(['Northwind Analytics', 'Lead Analyst', 'true', 'May 2021', '', ''], ['Contoso Retail', 'Data Analyst']) },
    async steps(tab, { check }) {
      const p = tab.page, kept = { first: 'Jo', phone: '+44 5125550143', gender: '4', currentLocation: '', experience: (v) => rows(['Northwind Analytics', 'Lead Analyst', 'true', 'May 2021', '', ''])(v.slice(0, 1)) };
      await check({ expect: { first: 'Jordan', phone: '+1 5125550143', gender: '2', currentLocation: /Austin/ } }, 'first fill');
      await retype(p, 'firstName', 'Jo'); await retype(p, 'currentLocation', ''); await code(p, 'United Kingdom'); await pick(p, 'gender', 'Don');
      await retype(p, 'designation_0', 'Lead Analyst'); await retype(p, 'experienceLocation_0', ''); await month(p, 'experienceDateOfJoining_0', 5, 2021);
      await wait(300); await check({ expect: kept }, 'right after the edits');
      await wait(2000); await check({ expect: kept }, 'two seconds later, nobody pressed Autofill');
      await tab.fill();
    },
    async human(p) {
      await person(p); await retype(p, 'firstName', 'Jo'); await code(p, 'United Kingdom'); await pick(p, 'gender', 'Don'); await job(p, 0, { ...FIRST_JOB, designation: 'Lead Analyst', from: [5, 2021], experienceLocation: '' });
      await add(p, 'experience', 1); await job(p, 1, { companyName: 'Contoso Retail', designation: 'Data Analyst', from: [6, 2018], to: [2, 2021], experienceLocation: 'Dallas, TX' });
    },
  },
];
