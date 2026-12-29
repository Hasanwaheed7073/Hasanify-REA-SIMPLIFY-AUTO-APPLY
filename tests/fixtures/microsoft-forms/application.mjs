/** Microsoft Forms: a cover page, then two sections. The second one must be filled without another button press. */
import { byHand, msForm, next, start } from './_form.mjs';

const YES_NO = ['Yes', 'No'];
const one = [
  { key: 'name', t: 'text', q: 'Name', req: true },
  { key: 'email', t: 'text', q: 'Email Address', req: true },
  { key: 'phone', t: 'text', q: 'Contact Number (Mobile No.)', req: true },
  { key: 'cityStateZip', t: 'text', q: 'City, State, Zip Code:', req: true },
  { key: 'authorized', t: 'radio', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
  { key: 'sponsorship', t: 'dropdown', q: 'Will you now or in the future require visa sponsorship?', req: true, options: YES_NO },
  { key: 'lift', t: 'radio', q: 'Can you lift boxes of up to 40 pounds?', req: true, options: YES_NO },
];
const two = [
  { key: 'education', t: 'dropdown', q: 'Highest level of education completed', req: true, options: ['High school or GED', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate'] },
  { key: 'startDate', t: 'date', q: 'Earliest start date', req: true },
  { key: 'languages', t: 'checkbox', q: 'Which languages do you speak?', options: ['English', 'French', 'Spanish'] },
  { key: 'source', t: 'radio', q: 'How did you hear about this position?', options: ['Company website', 'LinkedIn', 'A friend'] },
  { key: 'days', t: 'likert', q: 'Which days are you available?', req: true, options: ['Available', 'Not available'], rows: ['Monday', 'Saturday', 'Sunday'] },
  { key: 'project', t: 'long', q: 'Tell us about a project you are proud of', req: true },
];
const expectOne = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512.*555.*0143/, cityStateZip: /Austin.*(Texas|TX).*78704/, authorized: 'Yes', sponsorship: 'No' };
const expectTwo = { education: "Master's degree", startDate: '2027-03-15', languages: ['English', 'Spanish'], source: 'LinkedIn' };
const handOne = { name: 'Jordan Testwell', email: 'jordan.testwell@example.com', phone: '512-555-0143', cityStateZip: 'Austin, Texas 78704', authorized: 'Yes', sponsorship: 'No' };
const handTwo = { ...expectTwo, startDate: '3/15/2027' };

export default {
  name: 'Microsoft Forms — two sections with a dropdown and a date',
  url: 'https://forms.cloud.microsoft/pages/responsepage.aspx?id=ExampleTamarackLibrary0000000000000000000000000',
  page: msForm([one, two], { title: 'Tamarack Library: employment application', about: 'It takes about five minutes.' }),
  expect: { ...expectOne, ...expectTwo },
  blank: ['days', 'project'],
  before: (tab) => start(tab.page),
  async steps(tab, { check, problems }) {
    await check({ expect: expectOne, blank: ['lift'] }, 'section 1');
    const { report } = await tab.summary();
    if (!report.some((r) => r.label.includes('40 pounds') && r.required)) problems.push('needsYou: "Can you lift boxes…" is required and still empty, but the assistant does not say so');
    // The applicant corrects section 1, answers the lifting question and moves on.
    const have = await tab.answers();
    const right = (k) => (expectOne[k] instanceof RegExp ? expectOne[k].test(have[k] ?? '') : expectOne[k] === have[k]);
    await byHand(tab.page, one, { ...Object.fromEntries(Object.entries(handOne).filter(([k]) => !right(k))), lift: 'Yes' });
    await next(tab.page);
    await tab.waitForRun({ after: 1 });
    await tab.settle();
  },
  async human(page) {
    await start(page);
    await byHand(page, one, { ...handOne, lift: 'Yes' });
    await next(page);
    await byHand(page, two, handTwo);
  },
};
