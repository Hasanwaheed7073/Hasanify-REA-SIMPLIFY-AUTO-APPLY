/**
 * Cornerstone, resume step with work and education entries. The employer names
 * the sections and fields; each section's heading sits in a box of its own next
 * to the entries. A date range is asked in full (the site's default) or as
 * month/year: text in another form is wiped when the box loses focus.
 */
import { player, reader, next, idle, fillIn, upload, COUNTRIES, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const DEGREES = ['High School Diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'];
const sections = (monthOnly) => [
  { key: 'job', title: 'Work Experience', add: 'Add Work Experience', remove: 'Remove', fields: [{ key: 'company', title: 'Company Name', required: true }, { key: 'title', title: 'Job Title', required: true }, { key: 'dates', type: 'dateRange', monthOnly }, { key: 'current', type: 'checkbox', title: 'I currently work here' }, { key: 'duties', type: 'area', title: 'Responsibilities' }] },
  { key: 'school', title: 'Education', add: 'Add Education', remove: 'Remove', fields: [{ key: 'name', title: 'School Name', required: true }, { key: 'degree', type: 'list', title: 'Degree', options: DEGREES }, { key: 'major', title: 'Major' }, { key: 'graduated', type: 'date', title: 'Graduation Date', monthOnly }] }];
const on = (ym) => new RegExp(`^${ym}-`);
const FIRST = { 'job1.company': 'Northwind Analytics', 'job1.title': 'Senior Data Analyst', 'job1.datesStart': on('2021-03'), 'job1.current': 'yes', 'job1.duties': /dashboards and forecasting/, 'school1.name': 'University of Texas at Austin', 'school1.degree': '4', 'school1.major': 'Statistics', 'school1.graduated': on('2018-05') };
const SECOND = { 'job2.company': 'Contoso Retail', 'job2.title': 'Data Analyst', 'job2.datesStart': on('2018-06'), 'job2.datesEnd': on('2021-02'), 'job2.duties': /weekly sales reporting/ };

const kind = (name, monthOnly, say) => ({
  name: `Cornerstone — work and education entries, ${name}`,
  url: URL_, page: player({ job: 'Data Analyst', steps: [{ kind: 'contact' }, { kind: 'resume', details: false, countries: COUNTRIES, sections: sections(monthOnly) }, { kind: 'questions', title: 'Questions', questions: [] }] }), routes: reader(),
  steps: async (tab, { check }) => {
    await act(tab, () => next(tab.page)); await idle(tab.page); await tab.settle({ quiet: 1600 });
    await check({ expect: FIRST, blank: ['job1.datesEnd'] }, 'first entries');
    await act(tab, async () => (await tab.page.evaluateHandle(() => [...document.querySelectorAll('a[role=button]')].find((a) => a.textContent === 'Add Work Experience'))).click());
  },
  expect: { firstName: 'Jordan', lastName: 'Testwell', ...FIRST, ...SECOND },
  blank: ['job1.datesEnd', 'job2.current'],
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com' }); await next(p); await upload(p);
    await fillIn(p, { 'Company Name': 'Northwind Analytics', 'Job Title': 'Senior Data Analyst', 'Start Date': say(3, 2021), 'I currently work here': true, Responsibilities: 'Built dashboards and forecasting models for the retail team.' }, { section: 'Work Experience' });
    await fillIn(p, { 'School Name': 'University of Texas at Austin', Degree: "Master's Degree", Major: 'Statistics', 'Graduation Date': say(5, 2018) }, { section: 'Education' });
    await (await p.evaluateHandle(() => [...document.querySelectorAll('a[role=button]')].find((a) => a.textContent === 'Add Work Experience'))).click();
    await p.waitForFunction(() => document.querySelectorAll('.p-divider').length === 3);
    await fillIn(p, { 'Company Name': 'Contoso Retail', 'Job Title': 'Data Analyst', 'Start Date': say(6, 2018), 'End Date': say(2, 2021), Responsibilities: 'Owned weekly sales reporting and A/B test analysis.' }, { section: 'Work Experience', entry: 1 });
  },
});
export default [kind('full dates', false, (m, y) => `${m}/1/${y}`), kind('month and year only', true, (m, y) => `${m}/${y}`)];
