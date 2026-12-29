/**
 * Cornerstone, an employer's form with everything on the first step. Markup, field names, order, ids and
 * the degree list are those of a real public form that was seen and filled live: contact information, resume,
 * contact details with a plain phone box (its label's "for" points nowhere), work and education entries that
 * the person opens with a link, cover letter. The date boxes have no placeholder; they take month/year.
 * Each section's heading sits in a box of its own next to the entries, so nothing around "Start Date" says
 * that a job is meant. The live form gave the same answers as this page.
 */
import { player, reader, idle, fillIn, COUNTRIES, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const DEGREES = ['Some College', "Associate's", "Bachelor's", "Master's", 'Doctoral', 'Other'];
const sections = [
  { key: 'job', title: 'Professional Experience', add: 'Add Professional Experience', remove: 'Delete Professional Experience', closed: true, fields: [{ key: 'company', title: 'Company', required: true }, { key: 'title', title: 'Job Title', required: true },
    { key: 'dates', type: 'dateRange', monthOnly: true }, { key: 'duties', type: 'area', title: 'Responsibilities / Key Accomplishments' }] },
  { key: 'school', title: 'Education', add: 'Add Education', remove: 'Delete Education', closed: true, fields: [{ key: 'name', title: 'Institution', required: true }, { key: 'degree', type: 'list', title: 'Degree', options: DEGREES, required: true },
    { key: 'unfinished', type: 'checkbox', title: 'Degree in Progress' }, { key: 'highest', type: 'checkbox', title: 'Highest Degree' }, { key: 'major', title: 'Area of Study', required: true }] }];
const CONTACT = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', addressLine1: /^1200 Barton Springs Rd/, city: 'Austin', state: /^(Texas|TX)$/, country: 'USA', zipCode: '78704', phone: /512.?555.?0143/ };
const FIRST = { 'job1.company': 'Northwind Analytics', 'job1.title': 'Senior Data Analyst', 'job1.datesStart': /^2021-03-/, 'job1.duties': /dashboards and forecasting/, 'school1.name': 'University of Texas at Austin', 'school1.degree': '4', 'school1.major': 'Statistics', 'school1.highest': /^(yes)?$/ };
const SECOND = { 'job2.company': 'Contoso Retail', 'job2.title': 'Data Analyst', 'job2.datesStart': /^2018-06-/, 'job2.datesEnd': /^2021-02-/, 'job2.duties': /weekly sales reporting/ };
const press = async (p, text) => (await p.evaluateHandle((t) => [...document.querySelectorAll('a[role=button]')].find((a) => a.textContent === t), text)).asElement().click();

export default {
  name: 'Cornerstone — everything on the first step, entries opened by the person',
  url: URL_, routes: reader(),
  page: player({ job: 'Testing Assistant', steps: [{ kind: 'all', title: 'Upload Attachments', plainPhone: true, coverLetter: true, countries: COUNTRIES, sections, optIn: 'Send me messages and updates about my job application via text message' }, { kind: 'questions', title: 'Questions', questions: [] }] }),
  steps: async (tab, { check }) => {
    await idle(tab.page); await tab.settle({ quiet: 1600 }); // the site reads the uploaded resume under a spinner
    await check({ expect: CONTACT }, 'before the entries');
    await act(tab, async () => { await press(tab.page, 'Add Professional Experience'); await press(tab.page, 'Add Education'); });
    await check({ expect: FIRST }, 'first entries');
    await act(tab, () => press(tab.page, 'Add Professional Experience'));
  },
  expect: { ...CONTACT, ...FIRST, ...SECOND },
  blank: ['job1.datesEnd', 'school1.unfinished', 'optIn'],
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com', 'Address Line 1': '1200 Barton Springs Rd', 'Address Line 2': 'Apt 4B', City: 'Austin', State: 'Texas', Country: 'United States', 'Zip Code': '78704', Phone: '512-555-0143' });
    await press(p, 'Add Professional Experience'); await press(p, 'Add Education');
    await fillIn(p, { Company: 'Northwind Analytics', 'Job Title': 'Senior Data Analyst', 'Start Date': '03/2021', 'Responsibilities / Key Accomplishments': 'Built dashboards and forecasting models for the retail team.' }, { section: 'Professional Experience' });
    await fillIn(p, { Institution: 'University of Texas at Austin', Degree: "Master's", 'Highest Degree': true, 'Area of Study': 'Statistics' }, { section: 'Education' });
    await press(p, 'Add Professional Experience');
    await fillIn(p, { Company: 'Contoso Retail', 'Job Title': 'Data Analyst', 'Start Date': '06/2018', 'End Date': '02/2021', 'Responsibilities / Key Accomplishments': 'Owned weekly sales reporting and A/B test analysis.' }, { section: 'Professional Experience', entry: 1 });
  },
};
