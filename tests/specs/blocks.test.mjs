/**
 * Which job or school belongs in which boxes, and which boxes make one answer? Small pages, filled by the whole extension in real Chrome.
 *
 *   node --test specs/entries.test.mjs
 *   ONLY=school node --test specs/entries.test.mjs
 *
 * Row: { name, html, js, profile, want }   want: { name of a box: what stands in it afterwards ('' must stay empty) }
 */
import assert from 'node:assert/strict';
import { lanes } from '../harness/lanes.mjs';
import { PROFILE } from '../harness/profile.mjs';

const [NOW, BEFORE] = PROFILE.experience.map((e) => e.company), [LEAD, ANALYST] = PROFILE.experience.map((e) => e.title), [MASTER, BACHELOR] = PROFILE.education.map((e) => e.school);
let n = 0;
const text = (label, name) => `<div><label for="b${++n}">${label}</label><input id="b${n}" name="${name}"></div>`;
const yesNo = (label, name) => `<fieldset><legend>${label}</legend>${['Yes', 'No'].map((t) => `<label><input type="radio" name="${name}" value="${t}"> ${t}</label>`).join('')}</fieldset>`;
const table = (head, rows) => `<table><tr>${head.map((t) => `<th>${t}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${/^\w+\d$/.test(c) ? `<input name="${c}">` : c}</td>`).join('')}</tr>`).join('')}</table>`;
const job = (k, q) => text(`${q}Company`, `company${k}`) + text(`${q}Job Title`, `title${k}`);
const BOTH = { company1: NOW, title1: LEAD, company2: BEFORE, title2: ANALYST };

export const ENTRIES = [
  { name: 'jobs told apart only by the number in the label', html: `<h3>Previous Employment</h3>${[1, 2, 3].map((k) => job(k, `Previous Employment ${k}- `)).join('')}`, want: { ...BOTH, company3: '', title3: '' } },
  { name: 'numbered jobs without any heading, asked column by column', html: [1, 2, 3].map((k) => text(`Employer ${k}`, `company${k}`)).join('') + [1, 2, 3].map((k) => text(`Position ${k}`, `title${k}`)).join(''), want: { ...BOTH, company3: '', title3: '' } },
  { name: 'the first job has no number, the second one is "Employer 2"', html: `<h3>Employment History</h3>${text('Employer', 'company1')}${text('Job Title', 'title1')}${text('Employer 2', 'company2')}${text('Job Title 2', 'title2')}`, want: BOTH },
  { name: 'a lone "Position" is the one they apply for, whatever job the applicant has', html: `${text('Full name', 'whole')}${text('Email', 'mail')}${text('Position', 'position')}`, want: { whole: 'Jordan Lee Testwell', mail: 'jordan.testwell@example.com', position: '' } },
  { name: 'a "Position" beside the employer is the job the applicant has', html: `${text('Email', 'mail')}${text('Company', 'company')}${text('Position', 'position')}`, want: { mail: 'jordan.testwell@example.com', company: NOW, position: LEAD } },
  { name: 'a lone "Position" stays theirs to answer with a list of employers further down', html: `<h3>About the job</h3>${text('Position', 'position')}<h3>Previous Employment</h3><div>${text('Employer', 'company1')}${text('Position', 'title1')}</div><div>${text('Employer', 'company2')}${text('Position', 'title2')}</div>`, want: { ...BOTH, position: '' } },
  { name: 'an address of three lines is one address, its numbers count no jobs', html: `${text('First name', 'first')}${text('Address line 1', 'a1')}${text('Address line 2', 'a2')}${text('City', 'city')}${text('Phone 2', 'p2')}`, want: { first: 'Jordan', a1: '1200 Barton Springs Rd', a2: 'Apt 4B', city: 'Austin' } },
  {
    name: 'a question about work in front of the list of jobs is no job',
    html: `<fieldset><legend>Employment</legend>${yesNo('Have you ever been dismissed by an employer?', 'fired')}${text('Dates of such an event', 'when')}</fieldset><fieldset><legend>Employment History</legend>${job(1, '')}</fieldset><fieldset><legend>Employment History</legend>${job(2, '')}</fieldset>`,
    want: { ...BOTH, fired: '' },
  },
  {
    name: 'the dates of a job stand in a block of their own behind it',
    html: [1, 2].map((k) => `<fieldset><legend>Employer</legend>${job(k, '')}</fieldset><fieldset><legend>Dates of employment</legend>${text('Start Date (MM/YYYY)', `from${k}`)}${text('End Date (MM/YYYY)', `to${k}`)}</fieldset>`).join(''),
    want: { ...BOTH, from1: '03/2021', from2: '06/2018', to2: '02/2021' },
  },
  {
    name: 'high school first: it gets none of the dates of the university, and the college block the newest degree',
    html: `<h3>Education</h3>${text('High school name', 'high')}${text('From (MM/YYYY)', 'highFrom')}${text('Degree', 'highDegree')}<h3>College</h3>${text('College name', 'college')}${text('From (MM/YYYY)', 'from')}${text('Major', 'major')}<h3>Other College</h3>${text('College name', 'college2')}${text('Major', 'major2')}`,
    want: { high: '', highFrom: '', highDegree: '', college: MASTER, from: '08/2016', major: 'Statistics', college2: BACHELOR, major2: 'Mathematics' },
  },
  {
    name: 'high school as the title of a block, and without any title between the schools',
    html: `<h3>High School</h3>${text('Name and Location of School', 'high')}${text('GPA', 'highGpa')}<h3>College or University</h3>${text('Name of School', 'college')}${text('GPA', 'gpa')}`,
    want: { high: '', highGpa: '', college: MASTER, gpa: '3.8' },
  },
  {
    name: 'high school in the profile: it goes into its own block, not into the one for a college',
    profile: { education: [{ ...PROFILE.education[0] }, { school: 'Larkspur High School', degree: 'High School Diploma', fieldOfStudy: '', startDate: '2008-08', endDate: '2012-05', current: false, gpa: '3.6' }] },
    html: `<h3>High School</h3>${text('Name of School', 'high')}${text('GPA', 'highGpa')}<h3>College</h3>${text('Name of School', 'college')}${text('GPA', 'gpa')}<h3>Other College</h3>${text('Name of School', 'college2')}`,
    want: { high: 'Larkspur High School', highGpa: '3.6', college: MASTER, gpa: '3.8', college2: '' },
  },
  { name: 'schools in the rows of a table, the kind of school in front', html: `<h3>Education</h3>${table(['', 'Name of School', 'Course of Study', 'GPA'], [['High School', 'school1', 'study1', 'gpa1'], ['College', 'school2', 'study2', 'gpa2'], ['Other', 'school3', 'study3', 'gpa3']])}`, want: { school1: '', study1: '', gpa1: '', school2: MASTER, study2: 'Statistics', gpa2: '3.8', school3: BACHELOR, study3: 'Mathematics' } },
  { name: 'jobs in the rows of a table', html: `<h3>Employment History</h3>${table(['Employer', 'Position Held', 'Reason for Leaving'], [['company1', 'title1', 'why1'], ['company2', 'title2', 'why2'], ['company3', 'title3', 'why3']])}`, want: { ...BOTH, why1: '', company3: '', title3: '' } },
  {
    name: 'the highest degree and the school of today, when another school came later',
    profile: { education: [{ school: 'Austin Community College', degree: 'Certificate', fieldOfStudy: 'Bookkeeping', startDate: '2026-01', endDate: '', current: true, gpa: '' }, ...PROFILE.education] },
    html: `${text('Highest Degree Institution', 'school')}${text('Highest Degree Year', 'year')}${text('Current Institution', 'now')}${text('Most recent school', 'last')}`,
    want: { school: MASTER, year: '2018', now: 'Austin Community College', last: 'Austin Community College' },
  },
  { name: 'a question whether one finished high school is no school', html: `<h3>Education</h3>${yesNo('Did you graduate from high school?', 'hs')}${text('School name', 'college')}${text('Major', 'major')}`, want: { college: MASTER, major: 'Statistics' } },
  {
    name: 'an amount and its period, a number and its unit: two boxes, one answer',
    html: `<p>Desired Pay $ <input name="pay" size="8"> per <select name="per"><option value="">--</option><option>Hour</option><option>Week</option><option>Year</option></select></p>${['number', 'text'].map((type) => `<div><label for="${type}">Notice period</label> <input id="${type}" type="${type}" name="${type}"> <select name="${type}Unit"><option value="">Select</option><option>days</option><option>weeks</option><option>months</option></select></div>`).join('')}`,
    want: { pay: '110000', per: 'Year', number: '2', numberUnit: 'weeks', text: '2', textUnit: 'weeks' },
  },
];

lanes('entries', ENTRIES.map((row) => ({
  name: row.name,
  async run(chrome) {
    const tab = await chrome.open({ url: 'https://careers.example.com/jobs/7/apply', html: `<!doctype html><title>Apply for Data Analyst</title><body><form onsubmit="return false">${row.html}<button>Submit application</button></form></body>`, profile: row.profile });
    try {
      await tab.fill();
      const got = await tab.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('input, select')].map((x) => [x.name, x.type === 'radio' ? document.querySelector(`input[name="${x.name}"]:checked`)?.value ?? '' : x.value])));
      assert.deepEqual(Object.fromEntries(Object.keys(row.want).map((k) => [k, got[k]])), row.want);
    } finally { await tab.close(); }
  },
})));
