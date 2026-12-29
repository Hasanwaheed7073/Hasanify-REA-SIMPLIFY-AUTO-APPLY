/**
 * Phenom, step 2 "My Experience", reached with Next like on the site (the step
 * is posted first, the address changes, the page stays). Blocks are numbered
 * from zero (experienceData[0], experienceData[1]); each asks "Current/Prior"
 * in a list; dates come from a calendar only, typed text is put back at once.
 */
import { wizard, server, fillIn, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const work = [{ id: 'companyName', label: 'Company Name', required: true, max: 100 }, { id: 'title', label: 'Title', required: true, max: 100 }, { id: 'presentEmployerNav', label: 'Current/Prior', kind: 'select', required: true, placeholder: 'Please Select', options: ['Prior', 'Current'] }, { id: 'fromTo', kind: 'range', required: true, md: 12 }];
const DEGREES = ['Bachelors', 'Doctorate', 'GED', 'High School Diploma', 'Masters', 'Other', 'Trade School', 'Associates Degree (2 year)'];
const MAJORS = ['Accounting', 'Biology', 'Business', 'Computer Science', 'Economics', 'Mathematics', 'Physics', 'Statistics', 'Other'];
const school = [{ id: 'majorNav', label: 'Area of Study', kind: 'select', required: true, options: MAJORS }, { id: 'degreeNav', label: 'Highest Education Level', kind: 'select', required: true, options: DEGREES }, { id: 'school', label: 'Institution', required: true }, { id: 'presentEmployerNav', label: 'Graduated', kind: 'select', required: true, options: ['No', 'Yes'] }, { id: 'fromTo', kind: 'range', md: 12 }];
const x = (i, name) => `experienceData[${i}].${name}`, e = (name) => `educationData[0].${name}`;

const FIRST = { [x(0, 'companyName')]: 'Northwind Analytics', [x(0, 'title')]: 'Senior Data Analyst', [x(0, 'presentEmployerNav')]: 'Current', [x(0, 'fromTo.startDate')]: '03/2021' };
const SECOND = { [x(1, 'companyName')]: 'Contoso Retail', [x(1, 'title')]: 'Data Analyst', [x(1, 'presentEmployerNav')]: 'Prior', [x(1, 'fromTo.startDate')]: '06/2018', [x(1, 'fromTo.endDate')]: '02/2021' };
const STUDY = { [e('majorNav')]: 'Statistics', [e('degreeNav')]: 'Masters', [e('school')]: 'University of Texas at Austin', [e('presentEmployerNav')]: 'Yes', [e('fromTo.startDate')]: '08/2016', [e('fromTo.endDate')]: '05/2018' };
const next = async (p) => { await p.click('#next'); await p.waitForSelector('.current-step-workAndEducation'); };

export default {
  name: 'Phenom step 2 — work and education blocks after Next',
  url: URL_(),
  page: wizard({ job: 'Data Analyst', steps: [
    { id: 'personalInformation', label: 'My Information', fields: [{ id: 'firstName', label: 'First Name', required: true, autocomplete: 'given-name' }, { id: 'lastName', label: 'Last Name', required: true, autocomplete: 'family-name' }] },
    { id: 'workAndEducation', label: 'My Experience', fields: [{ id: 'headingExp', kind: 'heading', label: 'Experience Details', md: 12 }, { id: 'experienceData', kind: 'array', item: 'Experience', items: work, md: 12 }, { id: 'EducationHistory', kind: 'heading', label: 'Education History', md: 12 }, { id: 'educationData', kind: 'array', item: 'Education', items: school, md: 12 }] },
    { id: 'additionalInformation', label: 'Application Questions', fields: [] }] }),
  routes: server,
  steps: async (tab, { check, problems }) => {
    await act(tab, () => next(tab.page));
    await check({ expect: { ...FIRST, ...STUDY }, blank: [x(0, 'fromTo.endDate')] }, 'first block');
    const open = await tab.page.evaluate(() => document.querySelectorAll('.react-datepicker').length);
    if (open) problems.push(`[first block] ${open} calendars are left hanging open over the form`);
    await act(tab, () => tab.page.evaluate(() => [...document.querySelectorAll('.array-button-add')].find((b) => b.textContent === 'Add Experience').click()));
  },
  expect: { firstName: 'Jordan', lastName: 'Testwell', ...FIRST, ...SECOND, ...STUDY },
  blank: [x(0, 'fromTo.endDate')],
  human: async (p) => {
    await fillIn(p, { firstName: 'Jordan', lastName: 'Testwell' }); await next(p);
    await fillIn(p, { ...FIRST, ...STUDY });
    await (await p.evaluateHandle(() => [...document.querySelectorAll('.array-button-add')].find((b) => b.textContent === 'Add Experience'))).click();
    await fillIn(p, SECOND);
  },
};
