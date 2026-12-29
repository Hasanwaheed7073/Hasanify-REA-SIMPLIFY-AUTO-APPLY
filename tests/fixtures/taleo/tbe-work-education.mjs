/**
 * Taleo Business Edition — "Work and Education History". One entry form per
 * list: after Save its boxes are emptied, switched off and used again for the
 * next entry, so the second job arrives in exactly the same boxes as the first.
 * "Date To" of the current job is the year "To Present" (it turns the month
 * off). "Company Phone", "Supervisor Title" … are not the applicant's own.
 * Only what the site has saved counts: a form that is filled but still open is lost.
 */
import { page, text, select, area, dates, entries, enter } from './_tbe.mjs';
import { act } from './_act.mjs';
import { PROFILE } from '../../harness/profile.mjs';

const R = { required: true };
const STATES = ['1251=Alabama(AL)', '1252=Alaska(AK)', '1270=Kansas(KS)', '1297=Tennessee(TN)', '1298=Texas(TX)', '1299=Utah(UT)', '1309=Wyoming(WY)'];
const JOB = ['WORK_HISTORY_jobTitle', 'WORK_HISTORY_companyName', 'WORK_HISTORY_companyCityState', 'WORK_HISTORY_CUSTOM_1340', 'WORK_HISTORY_workDateFrom', 'WORK_HISTORY_workDateTo', 'WORK_HISTORY_jobDescription'];
const work = entries('work', 'WORK_HISTORY', { heading: 'Employment History', intro: 'Start with your current or most recent employer.', group: 'Work History', add: 'Add Work History', fields: [
  text('WORK_HISTORY_jobTitle', 'Position Title', R), text('WORK_HISTORY_companyName', 'Company Name', R), text('WORK_HISTORY_CUSTOM_1133', 'Type of Business'), text('WORK_HISTORY_companyPhone', 'Company Phone', { max: 30 }), text('WORK_HISTORY_companyStreetAddress', 'Company Street Address'),
  text('WORK_HISTORY_companyCityState', 'Company City', R), select('WORK_HISTORY_CUSTOM_1340', 'Company State', STATES), text('WORK_HISTORY_directSupervisor', 'Immediate Supervisor Name'), text('WORK_HISTORY_supervisorTitle', 'Supervisor Title'), select('WORK_HISTORY_CUSTOM_1134', 'May we contact?', ['928=Yes', '929=No']),
  dates('WORK_HISTORY_workDateFrom', 'workDateFrom', 'Date From', { from: 2026 }), dates('WORK_HISTORY_workDateTo', 'workDateTo', 'Date To', { from: 2026, present: true }), text('WORK_HISTORY_finalRateOfPay', 'Final Rate of Pay', { below: '<span>Base Pay Annually</span>' }),
  area('WORK_HISTORY_CUSTOM_1137', 'Reason for Leaving'), area('WORK_HISTORY_jobDescription', 'Description of Duties', R)] });
const education = entries('education', 'EDUCATION', { heading: 'Education/Training History', intro: 'List high school, college or university, trade or business school.', group: 'Education History', add: 'Add Education', fields: [
  dates('EDUCATION_dateFrom', 'dateFrom', 'Date From'), dates('EDUCATION_dateTo', 'dateTo', 'Date To', { present: true }), text('EDUCATION_schoolName', 'School Name', R), text('EDUCATION_city', 'School City', R), text('EDUCATION_fieldOfStudy', 'Field of study'),
  select('EDUCATION_CUSTOM_1132', 'Did you Graduate?', ['926=Yes', '927=No']), text('EDUCATION_CUSTOM_1131', 'Number of Years Completed'), text('EDUCATION_degreeAchieved', 'Degree Achieved', R)] });

const FIELDS = { title: JOB[0], company: JOB[1], city: JOB[2], state: JOB[3], start: JOB[4], end: JOB[5], duties: JOB[6], business: 'WORK_HISTORY_CUSTOM_1133', companyPhone: 'WORK_HISTORY_companyPhone', companyStreet: 'WORK_HISTORY_companyStreetAddress', supervisor: 'WORK_HISTORY_directSupervisor',
  supervisorTitle: 'WORK_HISTORY_supervisorTitle', contact: 'WORK_HISTORY_CUSTOM_1134', pay: 'WORK_HISTORY_finalRateOfPay', leaving: 'WORK_HISTORY_CUSTOM_1137' };
const SCHOOL = { school: 'EDUCATION_schoolName', city: 'EDUCATION_city', field: 'EDUCATION_fieldOfStudy', degree: 'EDUCATION_degreeAchieved', start: 'EDUCATION_dateFrom', end: 'EDUCATION_dateTo', graduated: 'EDUCATION_CUSTOM_1132', years: 'EDUCATION_CUSTOM_1131' };
const notTheirs = ['business', 'companyPhone', 'companyStreet', 'supervisor', 'supervisorTitle', 'contact', 'pay', 'leaving'];
const as = (entry, values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [`${entry}.${k}`, v]));
const expect = {
  ...as('job1', { title: 'Senior Data Analyst', company: 'Northwind Analytics', city: /^Austin/, state: 'Texas(TX)', start: '3/2021', end: '1/9000', duties: /dashboards and forecasting/ }),
  ...as('job2', { title: 'Data Analyst', company: 'Contoso Retail', city: /^Dallas/, state: 'Texas(TX)', start: '6/2018', end: '2/2021', duties: /weekly sales reporting/ }),
  ...as('school1', { school: 'University of Texas at Austin', city: /^Austin/, field: 'Statistics', degree: /Master/, start: '8/2016', end: '5/2018', graduated: /^(Yes)?$/, years: /^2?$/ }),
  ...as('school2', { school: 'Texas State University', city: /^San Marcos/, field: 'Mathematics', degree: /Bachelor/, start: '8/2012', end: '5/2016', graduated: /^(Yes)?$/, years: /^4?$/ }),
  saved: '2 jobs, 2 schools', open: 'none',
};
const blank = ['job1', 'job2'].flatMap((j) => notTheirs.map((k) => `${j}.${k}`));

/** What a person enters into the open entry form. */
const jobValues = (first) => ({ WORK_HISTORY_jobTitle: first ? 'Senior Data Analyst' : 'Data Analyst', WORK_HISTORY_companyName: first ? 'Northwind Analytics' : 'Contoso Retail', WORK_HISTORY_companyCityState: first ? 'Austin' : 'Dallas', WORK_HISTORY_CUSTOM_1340: 'Texas(TX)',
  workDateFrom_month: first ? 'March' : 'June', workDateFrom_year: first ? '2021' : '2018', ...(first ? {} : { workDateTo_month: 'February' }), workDateTo_year: first ? 'To Present' : '2021',
  WORK_HISTORY_jobDescription: first ? 'Built dashboards and forecasting models for the retail team.' : 'Owned weekly sales reporting and A/B test analysis.' });
const typeJob = (p, first, more) => enter(p, { ...jobValues(first), ...more }, '.oracletaleocwsv2-employment-template');
const typeSchool = (p, first, more) => enter(p, { ...(first ? { dateFrom_month: 'August', dateFrom_year: '2016', dateTo_month: 'May', dateTo_year: '2018', EDUCATION_schoolName: 'University of Texas at Austin', EDUCATION_city: 'Austin', EDUCATION_fieldOfStudy: 'Statistics', EDUCATION_degreeAchieved: 'Master of Science' }
  : { dateFrom_month: 'August', dateFrom_year: '2012', dateTo_month: 'May', dateTo_year: '2016', EDUCATION_schoolName: 'Texas State University', EDUCATION_city: 'San Marcos', EDUCATION_fieldOfStudy: 'Mathematics', EDUCATION_degreeAchieved: 'Bachelor of Science' }), ...more }, '.oracletaleocwsv2-education-template');
const click = (p, css) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), css).then(() => p.click(css));
const save = async (p, type) => { await click(p, `.oracletaleocwsv2-${type}-template .oracletaleocwsv2-save-edit-trigger`); };

const history = {
  name: 'Taleo Business Edition — work and education history (one entry form used again and again)',
  url: 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACMEMED&cws=39&rid=1235',
  page: page({ job: 'Reporting Manager', title: 'Work and Education History', body: work + education, script: `const FIELDS = ${JSON.stringify(FIELDS)}, SCHOOL = ${JSON.stringify(SCHOOL)};
const pick = (name, names, row) => Object.fromEntries(Object.entries(names).map(([k, n]) => [name + '.' + k, row?.[n] ?? '']));
const openForm = () => $$('[class$="-template"]').find((t) => t.querySelector('.well').style.display === 'block')?.dataset.type ?? 'none';
window.typed = () => { const t = openForm(); return t === 'none' ? [] : Object.values(entry(t)).filter(Boolean); };
window.__answers = () => ({ ...pick('job1', FIELDS, saved.work[0]), ...pick('job2', FIELDS, saved.work[1]), ...pick('school1', SCHOOL, saved.education[0]), ...pick('school2', SCHOOL, saved.education[1]), saved: saved.work.length + ' jobs, ' + saved.education.length + ' schools', open: openForm() });` }),
  expect,
  blank,
  steps: async (tab, { problems }) => {
    // They want to add a job that isn't in their profile: the form is theirs, and nothing is made up for it.
    await act(tab, () => click(tab.page, '.oracletaleocwsv2-add-work-trigger'));
    const typed = await tab.page.evaluate(() => window.typed());
    if (typed.length) problems.push(`a third job was invented: ${typed.join(' · ')}`);
    await click(tab.page, '.oracletaleocwsv2-employment-template .oracletaleocwsv2-close-edit-trigger');
  },
  human: async (p) => {
    for (const first of [true, false]) { await click(p, '.oracletaleocwsv2-add-work-trigger'); await typeJob(p, first); await save(p, 'employment'); await p.waitForFunction((n) => saved.work.length === n, {}, first ? 1 : 2); }
    for (const first of [true, false]) { await click(p, '.oracletaleocwsv2-add-education-trigger'); await typeSchool(p, first); await save(p, 'education'); await p.waitForFunction((n) => saved.education.length === n, {}, first ? 1 : 2); }
  },
};

/** Six jobs and four schools: every entry is opened, filled and saved, one after the other. */
const EMPLOYERS = ['Northwind Analytics', 'Contoso Retail', 'Fabrikam Freight', 'Tailspin Toys', 'Litware Labs', 'Woodgrove Bank'], SCHOOLS = ['Harbor University', 'Summit State University', 'Lakeside Community College', 'Riverbend High School'];
const career = {
  ...PROFILE,
  experience: EMPLOYERS.map((company, i) => ({ company, title: i ? `Analyst ${i + 1}` : 'Senior Data Analyst', location: 'Austin, TX', startDate: `${2021 - 2 * i}-03`, endDate: i ? `${2023 - 2 * i}-02` : '', current: !i, description: `Reports and forecasts for team ${i + 1}.` })),
  education: SCHOOLS.map((school, i) => ({ school, degree: ['Master of Science', 'Bachelor of Science', 'Associate of Arts', 'High School Diploma'][i], fieldOfStudy: 'Mathematics', location: 'Austin, TX', startDate: `${2009 - 3 * i}-08`, endDate: `${2011 - 3 * i}-05`, gpa: '' })),
};
const long = {
  ...history,
  name: 'Taleo Business Edition — a long career: six jobs and four schools',
  profile: career,
  page: history.page.replace('window.__answers = () => ({', `window.__answers = () => ({ jobs: saved.work.map((w) => w.WORK_HISTORY_companyName).join(', '), schools: saved.education.map((s) => s.EDUCATION_schoolName).join(', '), open: openForm() }); void (() => ({`).replace(/open: openForm\(\) \}\);(?=[^;]*$)/, 'open: openForm() }));'),
  expect: { jobs: EMPLOYERS.join(', '), schools: SCHOOLS.join(', '), open: 'none' },
  blank: [],
  steps: undefined,
  human: async (p) => {
    for (const [i, company] of EMPLOYERS.entries()) { await click(p, '.oracletaleocwsv2-add-work-trigger'); await typeJob(p, false, { WORK_HISTORY_companyName: company }); await save(p, 'employment'); await p.waitForFunction((n) => saved.work.length === n, {}, i + 1); }
    for (const [i, name] of SCHOOLS.entries()) { await click(p, '.oracletaleocwsv2-add-education-trigger'); await typeSchool(p, true, { EDUCATION_schoolName: name }); await save(p, 'education'); await p.waitForFunction((n) => saved.education.length === n, {}, i + 1); }
  },
};

export default [history, long];
