/**
 * SuccessFactors application, "Outside Work Experience" and "Formal Education":
 * numbered rows in collapsible sections. The box names say nothing (VFLD1,
 * VFLD3), dates are UI5 date pickers (the text box is two shadow roots deep and
 * wants a full MM/DD/YYYY), the work section starts with one row, education
 * with none. The person presses Add for the second job and the first school.
 */
import { server, pick } from './_sf.mjs';
import { application, addRow, write } from './_application.mjs';
import { act } from '../taleo/_act.mjs';

const WORK = 'Outside Work Experience', SCHOOL = 'Formal Education';
const DEGREES = ['High School Diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'];
const job = [{ key: 'Company', type: 'text', name: 'VFLD1', label: 'Company Name', required: true }, { key: 'Title', type: 'text', name: 'VFLD3', label: 'Title', required: true },
  { key: 'Start', type: 'date', label: 'Start Date', required: true }, { key: 'End', type: 'date', label: 'End Date' }, { key: 'Business', type: 'picklist', label: 'Type of Business', list: 'business' }];
const school = [{ key: 'School', type: 'text', name: 'VFLD1', label: 'School Name', required: true }, { key: 'Degree', type: 'picklist', label: 'Degree', list: 'degrees', required: true }, { key: 'Major', type: 'text', name: 'VFLD2', label: 'Major' },
  { key: 'Start', type: 'date', label: 'Start Date' }, { key: 'End', type: 'date', label: 'End Date' }];

const FIRST = { job1Company: 'Northwind Analytics', job1Title: 'Senior Data Analyst', job1Start: /^03\/\d\d\/2021$/ };
const SECOND = { job2Company: 'Contoso Retail', job2Title: 'Data Analyst', job2Start: /^06\/\d\d\/2018$/, job2End: /^02\/\d\d\/2021$/ };
const STUDY = { edu1School: 'University of Texas at Austin', edu1Degree: "Master's Degree", edu1Major: 'Statistics', edu1Start: /^08\/\d\d\/2016$/, edu1End: /^05\/\d\d\/2018$/ };

export default {
  name: 'SuccessFactors application — work and education rows with UI5 dates',
  url: 'https://career8.successfactors.com/portalcareer?company=acme',
  routes: server({ degrees: DEGREES, business: ['Consulting', 'Retail', 'Software', 'Other'] }),
  page: application([{ title: WORK, rows: job, prefix: 'job', start: 1 }, { title: SCHOOL, rows: school, prefix: 'edu' }]),
  steps: async (tab, { check }) => {
    await check({ expect: FIRST, blank: ['job1End', 'job1Business'] }, 'first job');
    await act(tab, () => addRow(tab.page, WORK));
    await check({ expect: SECOND, blank: ['job2Business'] }, 'second job');
    await act(tab, () => addRow(tab.page, SCHOOL));
  },
  expect: { ...FIRST, ...SECOND, ...STUDY },
  blank: ['job1End', 'job1Business', 'job2Business'],
  human: async (p) => {
    await write(p, WORK, { 'Company Name': 'Northwind Analytics', Title: 'Senior Data Analyst', 'Start Date': '03/01/2021' }, 1);
    await addRow(p, WORK);
    await write(p, WORK, { 'Company Name': 'Contoso Retail', Title: 'Data Analyst', 'Start Date': '06/01/2018', 'End Date': '02/28/2021' }, 2);
    await addRow(p, SCHOOL);
    await write(p, SCHOOL, { 'School Name': 'University of Texas at Austin', Major: 'Statistics', 'Start Date': '08/15/2016', 'End Date': '05/20/2018' }, 1);
    await pick(p, 'edu1Degree', "Master's Degree");
  },
};
