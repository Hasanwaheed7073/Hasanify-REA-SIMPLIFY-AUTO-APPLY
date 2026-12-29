/** Google Forms: every choice is a <div role=radio|checkbox|listbox>, dates sit behind the word "Date". */
import { byHand, gform } from './_form.mjs';

const YES_NO = ['Yes', 'No'];
const items = [
  { key: 'email', t: 'email', q: 'Email', req: true },
  { key: 'fullName', t: 'text', q: 'Full name', req: true },
  { key: 'phone', t: 'text', q: 'Phone number', req: true },
  { key: 'position', t: 'list', q: 'Which position are you interested in?', req: true, options: ['Barista', 'Roastery assistant', 'Data analyst', 'Shift lead'] },
  { key: 'authorized', t: 'radio', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
  { key: 'sponsorship', t: 'radio', q: 'Will you now or in the future require sponsorship for an employment visa?', req: true, options: YES_NO },
  { key: 'over18', t: 'radio', q: 'Are you at least 18 years of age?', req: true, options: ['No', 'Yes'] },
  { key: 'felony', t: 'radio', q: 'Have you ever been convicted of a felony?', req: true, options: YES_NO },
  { key: 'education', t: 'list', q: 'Highest level of education completed', req: true, options: ['High school diploma or GED', 'Associate degree', "Bachelor's degree", "Master's degree", 'Doctorate'] },
  { key: 'source', t: 'checkbox', q: 'How did you hear about us?', options: ['Indeed', 'LinkedIn', 'Facebook', 'Friend or employee'], other: true },
  { key: 'languages', t: 'checkbox', q: 'Which languages do you speak?', options: ['English', 'French', 'Spanish', 'Vietnamese'] },
  { key: 'startDate', t: 'date', q: 'Date available to start work', req: true },
  { key: 'shifts', t: 'checkbox', q: 'Which shifts can you work?', req: true, options: ['Mornings', 'Afternoons', 'Evenings', 'Weekends'] },
  { key: 'certify', t: 'checkbox', q: 'I certify that the information on this form is true and complete.', req: true, options: ['I agree'] },
];
const expect = {
  email: 'jordan.testwell@example.com', fullName: /^Jordan (Lee )?Testwell$/, phone: /512.*555.*0143/,
  authorized: 'Yes', sponsorship: 'No', over18: 'Yes', education: "Master's degree", source: 'LinkedIn', languages: ['English', 'Spanish'], startDate: '2027-03-15',
};

export default {
  name: 'Google Forms — radios, checkboxes, dropdowns and a date',
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSdFernhillRoastersExampleForm000000000000000000000000/viewform',
  page: gform({ title: 'Fernhill Roasters: job application', about: 'Please fill in every question. We read all applications.', items }),
  expect,
  blank: ['position', 'felony', 'shifts', 'certify', 'copyOfResponses'],
  // Required questions it cannot answer must at least show up in the assistant's "needs you" list.
  async steps(tab, { problems }) {
    const { report } = await tab.summary();
    for (const q of ['Which position', 'convicted of a felony', 'Which shifts']) if (!report.some((r) => r.label.includes(q))) problems.push(`needsYou: "${q}…" is required and still empty, but the assistant does not list it`);
  },
  human: (page) => byHand(page, items, {
    email: 'jordan.testwell@example.com', fullName: 'Jordan Lee Testwell', phone: '(512) 555-0143', authorized: 'Yes', sponsorship: 'No', over18: 'Yes',
    education: "Master's degree", source: 'LinkedIn', languages: ['English', 'Spanish'], startDate: '2027-03-15',
  }),
};
