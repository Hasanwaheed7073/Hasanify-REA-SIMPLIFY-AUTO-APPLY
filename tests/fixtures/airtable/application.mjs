/** Airtable form: textareas for short text, contenteditable long text, portalled selects, a date combobox, formatted numbers. */
import { airtable, byHand } from './_form.mjs';

const YES_NO = ['Yes', 'No'];
const fields = [
  { key: 'fullName', col: 'text', q: 'Full name (first and last)', req: true },
  { key: 'email', col: 'text', q: 'Email', req: true },
  { key: 'phone', col: 'multilineText', q: 'Phone number', req: true }, // the form's owner chose a long-text column
  { key: 'mobile', col: 'phone', q: 'Cell phone', req: true },
  { key: 'cityCountry', col: 'text', q: 'Which city and country are you located in?', req: true },
  { key: 'role', col: 'multiSelect', q: 'What role are you interested in?', req: true, options: ['Data analyst', 'Bookkeeper', 'Recruiter'] },
  { key: 'authorized', col: 'select', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
  { key: 'sponsorship', col: 'select', q: 'Will you require sponsorship now or in the future?', req: true, options: YES_NO },
  { key: 'startDate', col: 'date', q: 'Desired start date', req: true },
  { key: 'currentSalary', col: 'number', q: 'Current / last salary received', req: true, prefix: '$' },
  { key: 'expectedSalary', col: 'number', q: 'Expected yearly salary (USD)', req: true, prefix: '$' },
  { key: 'noticeDays', col: 'number', q: 'Notice period (days)', req: true },
  { key: 'remoteYears', col: 'number', q: 'How many years of remote work experience do you have?', req: true }, // the profile only knows the total
  { key: 'source', col: 'select', q: 'How did you hear about this job?', options: ['Indeed', 'LinkedIn', 'Referral'] },
  { key: 'project', col: 'multilineText', q: 'Tell us about a project you are proud of', req: true },
];
const hand = {
  fullName: 'Jordan Testwell', email: 'jordan.testwell@example.com', phone: '512-555-0143', mobile: '5125550143', cityCountry: 'Austin, United States',
  authorized: 'Yes', sponsorship: 'No', startDate: '3/15/2027', expectedSalary: '110000', noticeDays: '14', source: 'LinkedIn',
};

export default {
  name: 'Airtable — application form',
  url: 'https://airtable.com/appExampleBrookline/pagExampleBrookline/form',
  page: airtable(fields, { title: 'Brookline Books: job application', about: 'Remote and on-site roles.' }),
  expect: {
    fullName: /^Jordan (Lee )?Testwell$/, email: hand.email, phone: /512.*555.*0143/, mobile: '(512) 555-0143', cityCountry: /Austin.*(United States|USA|US)\b/,
    authorized: 'Yes', sponsorship: 'No', startDate: '2027-03-15', expectedSalary: '$110,000', noticeDays: '14', source: 'LinkedIn',
  },
  blank: ['role', 'currentSalary', 'remoteYears', 'project'],
  // Nothing the extension has just filled itself may be offered as "differs from your profile".
  async steps(tab, { problems }) {
    for (const m of (await tab.summary()).mismatches ?? []) problems.push(`differsFromProfile: ${JSON.stringify(m)}`);
  },
  human: (page) => byHand(page, fields, hand),
};
