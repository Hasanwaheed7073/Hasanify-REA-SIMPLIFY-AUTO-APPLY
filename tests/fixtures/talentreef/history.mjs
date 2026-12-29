/**
 * TalentReef, steps "Employment", "Education", "References". Each section opens with a question ("Do you have previous employment?",
 * "What is your highest level of education?"), only its answer brings the boxes. Whatever the assistant leaves there, the applicant
 * answers, so that the page also shows what happens afterwards.
 */
import { app, at, next, pickFrom, poll, press, radio, sleep, write } from './_app.mjs';

const site = (step) => ({ url: at(step), ...app({ employer: 'Sunny Side Diner', job: 'Full-Time Crew Member', place: 'Austin, TX', step }) });
const JOBS = [
  { CompanyCountry: 'United States', CompanyState: 'Texas', CompanyName: 'Northwind Analytics', CompanyCity: 'Austin', Title: 'Senior Data Analyst', Duties: /dashboards/, StillWorking: 'yes', StartDate: /^2021-03-/ },
  { CompanyCountry: 'United States', CompanyState: 'Texas', CompanyName: 'Contoso Retail', CompanyCity: 'Dallas', Title: 'Data Analyst', Duties: /sales reporting/, StartDate: /^2018-06-/, EndDate: /^2021-02-/ },
];
const jobs = Object.assign({}, ...JOBS.map((j, i) => Object.fromEntries(Object.entries(j).map(([k, v]) => [`profile-work${k}${i + 1}`, v]))));
const SCHOOL = { 'profile-minimumLevelOfEducation': 'College', 'profile-minimumLevelOfEducationCollege': "Master's Degree or Higher", 'profile-collegeName': /University of Texas at Austin/, 'profile-collegeCity': 'Austin', 'profile-collegeCountry': 'United States', 'profile-collegeState': 'Texas', 'profile-collegeStudies': /^Statistics/ };
const chosen = (page, id) => page.$(`input[name="${id}"]:checked`);
/** A gate the assistant left: noted as a failure by check(), then answered by the applicant. */
async function gate(tab, id, value) { if (await chosen(tab.page, id)) return; await radio(tab.page, id, value); await sleep(1200); await tab.settle({ timeout: 20000 }); }

export default [
  {
    name: 'TalentReef — employment and references', ...site('employment'),
    steps: async (tab, { check, problems }) => {
      await check({ expect: { 'employment-question': 'Yes' } }, 'gate');
      await gate(tab, 'employment-question', 1);
      await check({ expect: jobs, blank: ['profile-workReferencePermission1', 'profile-workWhyLeaving2', 'profile-workReferencePermission2'] }, 'jobs');
      if (!(await tab.summary()).attention.some((a) => /Reason for leaving/i.test(a.label))) problems.push('the empty, required "Reason for leaving" is not among the open questions the applicant is told about');
      await pickFrom(tab.page, 'profile-workWhyLeaving2', 'Better Opportunity');
      await next(tab.page, 'education');
    },
    expect: { 'employment-question': 'Yes', 'profile-workWhyLeaving2': 'Better Opportunity' }, blank: ['references-question'],
    human: async (page) => { await radio(page, 'employment-question', 1); await job(page, 1, JOBS[0], '03012021'); await press(page, 'main button', 'Add Another'); await job(page, 2, JOBS[1], '06012018', '02012021'); await pickFrom(page, 'profile-workWhyLeaving2', 'Better Opportunity'); await next(page, 'education'); },
  },
  {
    name: 'TalentReef — education', ...site('education'),
    steps: async (tab, { check }) => {
      await check({ expect: { 'profile-minimumLevelOfEducation': 'College' } }, 'gate');
      await gate(tab, 'profile-minimumLevelOfEducation', 1);
    },
    expect: { ...SCHOOL, 'profile-tradeEducation': (v) => !v || v === 'No' },
    human: async (page) => {
      await radio(page, 'profile-minimumLevelOfEducation', 1); await radio(page, 'profile-minimumLevelOfEducationCollege', 5);
      await write(page, '#profile-collegeName', 'The University of Texas at Austin'); await write(page, '#profile-collegeCity', 'Austin');
      await pickFrom(page, 'profile-collegeCountry-main', 'United States'); await pickFrom(page, 'profile-collegeState-main', 'Texas'); await write(page, '#profile-collegeStudies', 'Statistics');
    },
  },
];

async function job(page, n, j, from, to) {
  await poll(() => page.$(`#profile-workCompanyName${n}`), 2000);
  await pickFrom(page, `profile-workCompanyCountry${n}-main`, j.CompanyCountry); await pickFrom(page, `profile-workCompanyState${n}-main`, j.CompanyState);
  for (const [k, v] of [['CompanyName', j.CompanyName], ['CompanyCity', j.CompanyCity], ['Title', j.Title], ['Duties', to ? 'Owned weekly sales reporting.' : 'Built dashboards.']]) await write(page, `#profile-work${k}${n}`, v);
  if (!to) await page.click(`#profile-workStillWorking${n}`);
  for (const [k, v] of [['StartDate', from], ['EndDate', to]]) if (v) { await page.focus(`#profile-work${k}${n}`); await page.keyboard.type(v); }
}
