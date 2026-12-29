/**
 * Avature — the first step of an application ("Register"), as a public form shows it.
 *
 * The awkward parts: "Most Recent Position Title / Employer" stand above a work
 * history whose first row must hold the same job again; inside a row the only
 * clue to what "Start date" belongs to is the section it stands in; education
 * asks for the degree twice (its name, then its type from a list) and for the
 * end date before the start date; the hidden sample row repeats every label.
 */
import { wizard, general, generalNames, generalExpect, work, education, rowNames, enterAll, GENERAL } from './_wizard.mjs';

const names = { ...generalNames, ...rowNames(0) };
const rows = {
  job0Company: 'Northwind Analytics', job0Title: 'Senior Data Analyst', job0Description: 'Built dashboards and forecasting models for the retail team.', job0Current: 'Yes', job0Start: '2021-03',
  school0Degree: 'Master of Science', school0Type: "Master's Degree", school0Name: 'University of Texas at Austin', school0End: '2018-05', school0Start: '2016-08',
};

export default {
  name: 'Avature — first step of an application (contact details, work and education rows)',
  url: 'https://acmepayments.avature.net/careers/Register?jobId=15001',
  page: wizard({ sections: [general, work, education], names }),
  expect: { ...generalExpect, ...rows, job0Description: /^Built dashboards/, school0Degree: /^Master of Science/ },
  blank: ['job0End', 'school0Description'],
  human: async (page) => { await enterAll(page, names, { ...GENERAL, ...rows }); },
};
