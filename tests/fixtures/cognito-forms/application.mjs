/**
 * Cognito Forms: two forms with the questions and the headings seen on live ones. How the pages are built: see _form.mjs.
 *
 * #0 www.cognitoforms.com/<Org>/<Form>: the first part of the address is the employer. Choices with "Other", dropdowns, blocks about former
 *    supervisors, two pages. A corrected and an emptied answer must stay so.
 * #1 services.cognitoforms.com/f/<id>: no name in the address at all. The question "Are you eligible to work…?" is only a heading above
 *    "Yes/No", which stands on "No" when the page opens. "Company Address" belongs to a referee.
 */
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';
import { cognito } from './_form.mjs';

const STATES = ['Alabama', 'Arizona', 'California', 'Colorado', 'Florida', 'Georgia', 'Kansas', 'New York', 'Ohio', 'Texas', 'Virginia', 'Washington', 'West Virginia'], LANDS = ['Canada', 'Ireland', 'Pakistan', 'United Kingdom', 'United States'];
const yesNo = ['Yes', 'No'];
const person = { first: 'Jordan', last: 'Testwell', line1: '1200 Barton Springs Rd', line2: 'Apt 4B', city: 'Austin', state: 'Texas', email: 'jordan.testwell@example.com' };
const boss = (n) => ({ t: 'section', h: 'h3', q: `Previous Supervisor ${n}`, fields: [['name', 'Full Name'], ['company', 'Company'], ['title', 'Job Title'], ['phone', 'Phone'], ['from', 'From:'], ['to', 'To:']].map(([k, q]) => ({ key: `boss${n}${k}`, q })) });

const caregiver = () => cognito({ title: 'Caregiver Application', intro: 'Thank you for your interest in being part of our team! Please fill out the form below.', pages: [{ name: 'Profile', fields: [
  { t: 'section', q: 'PERSONAL INFORMATION', fields: [{ t: 'name', q: 'Name', keys: ['first', 'middle', 'last'], req: 1 }, { key: 'otherNames', q: 'Other Last Names Used (if any)' }, { t: 'select', key: 'gender', q: 'Gender', options: ['Male', 'Female'], req: 1 },
    { t: 'address', q: 'Address', keys: ['line1', 'line2', 'city', 'state', 'zip'], options: STATES, req: 1 }, { t: 'phone', key: 'phone', q: 'Primary Phone Number', req: 1 }, { t: 'email', key: 'email', q: 'Email', req: 1 }, { key: 'emergency', q: 'Emergency contact name' },
    { t: 'boxes', key: 'languages', q: 'Languages', options: ['English', 'Spanish'], other: 1, req: 1 }] },
  { t: 'section', q: 'Position Specific Information', fields: [{ t: 'radio', key: 'source', q: 'How did you hear about this opening?', options: ['LinkedIn', 'Indeed', 'Social Media', 'Career Fair'], other: 1, req: 1 }, { t: 'select', key: 'level', q: 'Level of Education:', options: ['High School', 'G.E.D.', 'Bachelor\'s Degree', 'Master’s Degree'] }] },
] }, { name: 'Eligibility', fields: [
  { t: 'section', q: 'Eligibility', fields: [{ t: 'radio', key: 'authorized', q: 'Are you legally authorized to work in the United States?', options: yesNo, req: 1 }, { t: 'radio', key: 'sponsorship', q: 'Will you now, or in the future, require sponsorship for employment?', options: ['No, I do not require sponsorship for employment', 'Yes, I require sponsorship for employment'], req: 1 }, { t: 'file', key: 'resume', q: 'Upload Your Resume', req: 1 }] },
  { t: 'section', q: 'References', fields: [boss(1), boss(2)] },
] }] });

const employment = () => cognito({ title: 'Application for Employment', tab: 'Application for Employment | Cognito Forms', pages: [{ name: 'Form', fields: [
  { key: 'position', q: 'Position Applied For:' }, { t: 'select', key: 'source', q: 'How did you hear about this vacancy?', options: ['Indeed', 'Staff Recommendation', 'Facebook/Instagram', 'Other (please specify)'] }, { key: 'sourceOther', q: 'If \'Other\' then please type the details below?' },
  { t: 'section', q: 'Your Details', fields: [{ t: 'name', q: 'Name', keys: ['first', 'last'], req: 1 }, { t: 'address', abroad: 1, q: 'Address', keys: ['line1', 'line2', 'city', 'state', 'zip', 'country'], options: LANDS }, { t: 'phone', key: 'phone', q: 'Phone', req: 1 }, { t: 'email', key: 'email', q: 'Email', req: 1 }] },
  { t: 'section', q: 'Are you eligible to work within the United States?', fields: [{ t: 'radio', key: 'eligible', q: 'Yes/&#8203;No', options: yesNo, v: 'No' }] },
  { t: 'section', q: 'Current/Last Employer' }, { key: 'company1', q: 'Name of Company:', req: 1 }, { key: 'title1', q: 'Position Held:', req: 1 }, { t: 'date', key: 'from1', q: 'From:', req: 1 }, { key: 'notice', q: 'Notice Required from Current Employer:', req: 1 }, { t: 'area', key: 'duties1', q: 'Please provide details of your key responsibilities in this role:' },
  { t: 'section', q: 'Previous Employment', fields: [{ key: 'company2', q: 'Employer:' }, { key: 'title2', q: 'Position:' }, { key: 'from2', q: 'From (month/&#8203;year):' }, { key: 'to2', q: 'To (month/&#8203;year):' }, { key: 'why2', q: 'Reason for leaving?' }] },
  { t: 'section', q: 'References', help: 'To include job title, address and email. We are unable to accept references from members of your family.', fields: [{ t: 'section', h: 'h3', q: 'Previous Employer:', fields: [{ key: 'refCompany', q: 'Company Name:' }, { t: 'address', abroad: 1, q: 'Company Address', keys: ['refLine1', 'refLine2', 'refCity', 'refState', 'refZip', 'refCountry'], options: LANDS }, { key: 'refName', q: 'Manager/&#8203;Responsible Person:' }, { t: 'email', key: 'refEmail', q: 'Email' }, { t: 'phone', key: 'refPhone', q: 'Phone' }] }] },
] }] });

const inList = async (page, box, text) => { await page.click(`#${box}`); await (await page.waitForSelector(`#${box}-listbox li ::-p-text(${text})`, { visible: true })).click(); };
const choose = async (page, title, text) => (await page.evaluateHandle((q, t) => [...[...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend').textContent.trim().startsWith(q)).querySelectorAll('label')].find((l) => l.textContent.trim() === t), title, text)).click();
const box = (page, label) => page.evaluate((q) => `#${[...document.querySelectorAll('label.cog-label')].find((l) => l.textContent.trim().startsWith(q)).htmlFor}`, label);
const type = async (page, label, text) => retype(page, await box(page, label), text);
const next = async (page) => { await page.click('.go'); await page.waitForFunction(() => window.__answers().page === 2); };

export default [{
  name: 'Cognito Forms — caregiver: choices with "Other", dropdowns, two pages',
  url: 'https://www.cognitoforms.com/BrambleHomeCare2/CaregiverApplication', page: caregiver, routes: { '/f/upload': 'ok' },
  expect: { ...person, middle: /^L(ee)?$/, line2: '', city: 'Round Rock', gender: 'Female', zip: '78704', phone: /512\D*555\D*0143$/, languages: 'English|Spanish', source: 'LinkedIn', level: 'Master’s Degree', authorized: 'Yes', sponsorship: /^No, /, resume: /Resume\.pdf$/, page: 2 },
  blank: ['otherNames', 'emergency', ...[1, 2].flatMap((n) => ['name', 'company', 'title', 'phone', 'from', 'to'].map((k) => `boss${n}${k}`))],
  async steps(tab, { check, problems }) {
    const { page } = tab;
    await check({ expect: { ...person, zip: '78704' } }, 'page 1');
    await mustKnow(tab, problems, { company: 'Bramble Home Care', title: 'Caregiver' });
    await retype(page, '[aria-label="City"]', 'Round Rock');
    await retype(page, '[aria-label="Address Line 2"]', '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { city: 'Round Rock', line2: '' } }, 'page 1, Autofill pressed again');
    await next(page);
    await tab.waitForRun().catch((e) => problems.push(`page 2: ${e.message}`));
    await tab.settle();
  },
  async human(page) {
    await byHand(page, { '[aria-label="First"]': 'Jordan', '[aria-label="MI"]': 'L', '[aria-label="Last"]': 'Testwell', '[aria-label="Address Line 1"]': person.line1, '[aria-label="City"]': 'Round Rock', '[aria-label="Zip Code"]': '78704' });
    await type(page, 'Primary Phone', '5125550143'); await type(page, 'Email', person.email);
    await inList(page, (await box(page, 'Gender')).slice(1), 'Female'); await inList(page, await page.$eval('[aria-label="State"]', (e) => e.id), 'Texas'); await inList(page, (await box(page, 'Level of')).slice(1), 'Master');
    await choose(page, 'Languages', 'English'); await choose(page, 'Languages', 'Spanish'); await choose(page, 'How did you', 'LinkedIn');
    await next(page);
    await choose(page, 'Are you legally', 'Yes'); await choose(page, 'Will you now', 'No, I do not require sponsorship for employment');
    await byHand(page, { 'input[type=file]': cv() }); await page.waitForFunction(() => window.__answers().resume, { timeout: 5000 });
  },
}, {
  name: 'Cognito Forms — the question is the heading, the address belongs to a referee, no employer in the address',
  url: 'https://services.cognitoforms.com/f/Qx7TzLw0cEeRkN2aBfYh1g?id=1', page: employment,
  expect: { ...person, zip: '78704', country: 'United States', phone: /512\D*555\D*0143$/, source: (v) => !v || v === 'Other (please specify)', eligible: 'Yes', company1: 'Northwind Analytics', title1: 'Senior Data Analyst', from1: '3/1/2021', notice: /2 weeks|14 days/i, duties1: /dashboards/, company2: 'Contoso Retail', title2: 'Data Analyst', from2: /^0?6\/(20)?18$/, to2: /^0?2\/(20)?21$/, refCompany: (v) => !v || /Contoso|Northwind/.test(v) },
  blank: ['position', 'sourceOther', 'why2', 'refLine1', 'refLine2', 'refCity', 'refState', 'refZip', 'refCountry', 'refName', 'refEmail', 'refPhone'],
  steps: (tab, { problems }) => mustKnow(tab, problems, { company: '', title: '' }),
  async human(page) {
    await byHand(page, { '[aria-label="First"]': 'Jordan', '[aria-label="Last"]': 'Testwell', '[aria-label="Address Line 1"]': person.line1, '[aria-label="Address Line 2"]': person.line2, '[aria-label="City"]': 'Austin', '[aria-label="State / Province / Region"]': 'Texas', '[aria-label="Postal / Zip Code"]': '78704' });
    await inList(page, await page.$eval('[aria-label="Country"]', (e) => e.id), 'United States');
    for (const [label, text] of [['Phone', '5125550143'], ['Email', person.email], ['Name of Company', 'Northwind Analytics'], ['Position Held', 'Senior Data Analyst'], ['From:', '03/01/2021'], ['Notice', '2 weeks'], ['Please provide', 'Built dashboards.'], ['Employer', 'Contoso Retail'], ['Position:', 'Data Analyst'], ['From (', '06/2018'], ['To (', '02/2021']]) await type(page, label, text);
    await choose(page, 'Yes', 'Yes');
  },
}];
