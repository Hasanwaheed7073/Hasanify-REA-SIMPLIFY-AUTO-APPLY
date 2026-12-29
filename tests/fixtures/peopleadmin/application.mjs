import { act } from '../taleo/_act.mjs';
import { readAs, retype } from '../hirebridge/_webforms.mjs';
import { JOB, SCHOOL, US, YES_NO, application, area, asked, box, next, pick, url } from './_application.mjs';

/**
 * PeopleAdmin: the whole way through an application. The work history has one entry per job (both are there already;
 * boxes for the supervisor, the pay and the reason for leaving stand between the ones about the job), then three people
 * who can be asked about the applicant, then the questions of the job, and at the end the applicant's initials, which
 * are a signature.
 */
const personal = [
  box('first_name', 'First Name', { must: true }), box('middle_name', 'Middle Name'), box('last_name', 'Last Name', { must: true }), box('address', 'Address', { must: true }), box('address_2', 'Address (cont.)'),
  box('city', 'City', { must: true }), pick('state', 'State', US, { must: true }), box('zip', 'Zip Code', { must: true }), box('primary_phone', 'Primary Contact Number', { must: true }), box('secondary_phone', 'Secondary Contact Number'), box('email', 'Email Address', { must: true }),
  pick('eligible', 'Are you legally eligible to work in the United States?', YES_NO, { must: true }), pick('sponsorship', 'Will you now or in the future require sponsorship for employment visa status?', YES_NO, { must: true }),
  pick('current_employee', `Are you a current employee of ${SCHOOL}?`, YES_NO, { must: true }), box('employee_id', 'If yes, please enter your employee ID number'), pick('past_employee', `Have you ever worked for ${SCHOOL}?`, YES_NO, { must: true }),
].join('');
const job = (n) => `<div class="builder_entry"><h3 class="builder_title">Employment History Entry ${n + 1}</h3>${[
  box(`j${n}_employer`, 'Employer Name', { must: true }), box(`j${n}_title`, 'Job Title', { must: true }), box(`j${n}_address`, 'Employer Address'), box(`j${n}_city`, 'City'), pick(`j${n}_state`, 'State', US), box(`j${n}_phone`, 'Employer Phone Number'),
  box(`j${n}_supervisor`, "Supervisor's Name"), box(`j${n}_supervisor_title`, "Supervisor's Title"), pick(`j${n}_contact`, 'May we contact this employer?', YES_NO),
  box(`j${n}_start_date`, 'Date Employed From (mm/yyyy)', { must: true, cls: 'date' }), box(`j${n}_end_date`, 'Date Employed To (mm/yyyy)', { cls: 'date' }), pick(`j${n}_current`, 'Is this your current position?', YES_NO), box(`j${n}_hours`, 'Average Hours per Week'),
  box(`j${n}_salary`, 'Ending Salary'), area(`j${n}_duties`, 'Primary Duties', { must: true }), area(`j${n}_reason`, 'Reason for Leaving'),
].join('')}<label for="j${n}_remove">Remove Entry?</label> <input type="checkbox" name="submission[j${n}_remove]" id="j${n}_remove" value="1"></div>`;
const reference = (n) => `<div class="builder_entry"><h3 class="builder_title">References Entry ${n + 1}</h3>${[box(`r${n}_first`, 'First Name'), box(`r${n}_last`, 'Last Name'), box(`r${n}_title`, 'Title'), box(`r${n}_organization`, 'Organization'), box(`r${n}_phone`, 'Phone Number'), box(`r${n}_email`, 'Email Address'), box(`r${n}_relationship`, 'Relationship')].join('')}</div>`;
const EDUCATION = ['High School Diploma or GED', 'Some college, no degree', 'Associate Degree', "Bachelor's Degree", "Master's Degree", 'PHD'];
const questions = asked([
  ['education', 'What is the highest level of education you have completed?', EDUCATION],
  ['strengths', 'Please describe the strengths and qualifications that make you a strong candidate for this position.', 'area'],
  ['heard', 'How did you hear about this employment opportunity?', ['University Employment Website', 'HigherEdJobs', 'Inside Higher Ed', 'State Workforce Commission', 'Social Media (LinkedIn. Facebook. Instagram)', 'Employee Referral / Word of Mouth', 'Other']],
  ['state_employee', 'Are you a current, past, or retired employee of the State? If so, please state the agency. If not applicable, put N/A.', 'text'],
  ['secretary', "Do you have four years' experience in administrative staff work?", YES_NO],
  ['related', `Are you related to anyone who works for ${SCHOOL}?`, YES_NO],
  ['felony', 'Have you ever been convicted of, or pled guilty to, a felony?', YES_NO],
  ['felony_text', 'If yes, please explain.', 'area', false],
]);
const certify = `<p>I certify that all statements in this application are true and complete to the best of my knowledge.</p><input type="checkbox" name="submission[certified]" id="certified" value="1"> <label for="certified">I certify that I have read and agree with these statements.</label><br><br><label for="initials">Please enter your initials</label><br><input type="text" name="submission[initials]" id="initials" size="5"><br>`;
const tabs = [personal, `${job(0)}${job(1)}<a class="btn" href="#">Add Employment History Entry</a>`, `${reference(0)}${reference(1)}${reference(2)}`, questions, certify];

const oneOf = (...ok) => (v) => ok.includes(v ?? '');
const mine = { first_name: 'Jordan', middle_name: oneOf('', 'Lee', 'L'), last_name: 'Testwell', address: /^1200 Barton Springs Rd/, address_2: 'Apt 4B', city: 'Austin', state: 'Texas', zip: '78704', primary_phone: /512.*555.*0143/, email: 'jordan.testwell@example.com', eligible: 'Yes', sponsorship: 'No', current_employee: 'No', past_employee: oneOf('', 'No') };
const jobs = {
  j0_employer: 'Northwind Analytics', j0_title: 'Senior Data Analyst', j0_city: 'Austin', j0_state: 'Texas', j0_start_date: /^0?3\/(0?1\/)?2021$/, j0_end_date: oneOf('', 'Present'), j0_current: 'Yes', j0_duties: /dashboards and forecasting/,
  j1_employer: 'Contoso Retail', j1_title: 'Data Analyst', j1_city: 'Dallas', j1_state: 'Texas', j1_start_date: /^0?6\/(0?1\/)?2018$/, j1_end_date: /^0?2\/(\d+\/)?2021$/, j1_current: 'No', j1_duties: /weekly sales reporting/,
};
const answers = { education: "Master's Degree", heard: 'Social Media (LinkedIn. Facebook. Instagram)', state_employee: oneOf('', 'N/A', 'No'), secretary: (v) => v !== 'Yes' };
const each = (list, ...names) => list.flatMap((p) => names.map((n) => `${p}_${n}`));
const blank = {
  0: ['secondary_phone', 'employee_id'],
  1: each(['j0', 'j1'], 'address', 'phone', 'supervisor', 'supervisor_title', 'contact', 'hours', 'salary', 'reason', 'remove'),
  2: each(['r0', 'r1', 'r2'], 'first', 'last', 'title', 'organization', 'phone', 'email', 'relationship'),
  3: ['strengths', 'related', 'felony', 'felony_text'], 4: ['certified', 'initials'],
};

async function person(page, change = async () => {}) {
  const type = async (values) => { for (const [k, v] of Object.entries(values)) if ((await page.$eval(`#${k}`, (el) => el.localName)) === 'select') await page.select(`#${k}`, v); else await page.type(`#${k}`, v); };
  await type({ first_name: 'Jordan', last_name: 'Testwell', address: '1200 Barton Springs Rd', address_2: 'Apt 4B', city: 'Austin', state: 'Texas', zip: '78704', primary_phone: '5125550143', email: 'jordan.testwell@example.com', eligible: 'Yes', sponsorship: 'No', current_employee: 'No', past_employee: 'No' });
  await change(page);
  await next(page);
  await type({ j0_employer: 'Northwind Analytics', j0_title: 'Senior Data Analyst', j0_city: 'Austin', j0_state: 'Texas', j0_start_date: '03/2021', j0_current: 'Yes', j0_duties: 'Built dashboards and forecasting models.' });
  await type({ j1_employer: 'Contoso Retail', j1_title: 'Data Analyst', j1_city: 'Dallas', j1_state: 'Texas', j1_start_date: '06/2018', j1_end_date: '02/2021', j1_current: 'No', j1_duties: 'Owned weekly sales reporting.' });
  await next(page); await next(page);
  await type({ education: "Master's Degree", heard: answers.heard });
  await next(page);
}

export default [
  {
    name: 'PeopleAdmin — from personal information to the initials', url: url(), page: application(tabs), expect: { ...mine, ...jobs, ...answers }, blank: Object.values(blank).flat(), human: (page) => person(page),
    async steps(tab, { check, problems }) {
      await readAs(tab, problems, { title: JOB, company: SCHOOL, ats: 'PeopleAdmin' });
      const names = ['personal information', 'employment history', 'references', 'questions', 'initials'], want = [mine, jobs, {}, answers, {}];
      for (let i = 0; i < names.length; i++) { await check({ expect: want[i], blank: blank[i] }, names[i]); if (i < names.length - 1) await act(tab, () => next(tab.page)); }
    },
  },
  {
    name: 'PeopleAdmin — on the school’s own domain, the applicant corrects his answers and comes back', url: url('employment.fernwood.edu'), page: application(tabs, { host: 'employment.fernwood.edu' }),
    expect: { city: 'Round Rock', address_2: '', sponsorship: 'Yes', past_employee: 'Yes', first_name: 'Jordan' },
    async change(page) { await retype(page, '#city', 'Round Rock'); await retype(page, '#address_2', ''); await page.select('#sponsorship', 'Yes'); await page.focus('#past_employee'); await page.keyboard.type('Y'); },
    human(page) { return person(page, this.change); },
    async steps(tab, { check, problems }) {
      await readAs(tab, problems, { title: JOB, company: SCHOOL, ats: 'PeopleAdmin' });
      await retype(tab.page, '#city', 'Round Rock'); await retype(tab.page, '#address_2', '');
      for (const [id, key] of [['sponsorship', 'Y'], ['past_employee', 'Y']]) { await tab.page.focus(`#${id}`); await tab.page.keyboard.type(key); }
      await tab.settle();
      await tab.fill();
      await check({ expect: this.expect }, 'filled again');
      await act(tab, () => next(tab.page));
    },
  },
];
