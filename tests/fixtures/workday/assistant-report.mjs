import { myInformation, PREFILLED } from './_pages.mjs';
import { laterLooks, person, URL, workday } from './_site.mjs';

/** The site draws a new box after every entry and shows a chosen phone code beside an empty search box. What the assistant reports has to be right all the same. */
const FILLED = ['legalName--firstName', 'legalName--middleName', 'legalName--lastName', 'addressLine1', 'addressLine2', 'city', 'countryRegion', 'postalCode', 'phoneType', 'phoneNumber'];

export default {
  name: 'Workday — the assistant reports what it has filled and what is missing',
  url: URL,
  page: workday({ steps: [myInformation()], saved: PREFILLED }),
  async human(page) { await person(page).type('legalName--firstName', 'Jordan'); }, // nothing here for a person to judge: the report is the extension's own
  async steps(tab, { problems }) {
    await laterLooks(tab);
    const answers = await tab.answers(), done = FILLED.filter((k) => answers[k]).length, report = await tab.summary();
    if (report.filled < done) problems.push(`report.filled: expected at least ${done}, got ${report.filled}`);
    const missing = report.attention.map((a) => a.label);
    if (answers.countryPhoneCode.length && missing.includes('Country Phone Code')) problems.push('report.attention: "Country Phone Code" is listed as not filled, but the site has it');
  },
  expect: { 'legalName--firstName': 'Jordan' },
};
