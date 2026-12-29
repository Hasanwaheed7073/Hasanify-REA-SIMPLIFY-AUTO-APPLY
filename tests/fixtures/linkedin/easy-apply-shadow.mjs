/**
 * LinkedIn Easy Apply on the new results page (/jobs/search-results/): the classic dialog inside the open shadow root of
 * #interop-outlet. The LinkedIn account belongs to someone who moved from Poland, so "Poland (+48)" heads the country codes,
 * exactly as in the list a public tool documents. Nothing seen live, see _modal.mjs.
 */
import { YES_NO, byHand, countryCodes, easyApply, next, open, walk } from './_modal.mjs';

const steps = [
  { title: 'Contact info', items: [
    { key: 'email', id: 90000001, t: 'select', q: 'Email address', req: true, options: ['jordan.testwell@example.com'], value: 'jordan.testwell@example.com' },
    { key: 'phoneCountry', id: 90000002, t: 'select', q: 'Phone country code', req: true, options: countryCodes('Poland (+48)') },
    { key: 'phone', id: 90000003, t: 'text', q: 'Mobile phone number', req: true, tail: 'phoneNumber-nationalNumber' },
    { key: 'city', id: 90000004, t: 'city', q: 'Location (city)', req: true },
  ] },
  { title: 'Additional Questions', items: [
    { key: 'years', id: 90000012, t: 'text', q: 'How many years of professional experience do you have?', req: true },
    { key: 'authorized', id: 90000015, t: 'radio', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
    { key: 'sponsorship', id: 90000016, t: 'radio', q: 'Will you now or in the future require visa sponsorship?', req: true, options: YES_NO },
    { key: 'source', id: 90000018, t: 'select', q: 'How did you hear about this job?', options: ['Company website', 'LinkedIn', 'Employee referral', 'Other'] },
  ] },
];
const expect = { email: 'jordan.testwell@example.com', phoneCountry: 'United States (+1)', phone: /512.?555.?0143/, city: 'Austin, Texas, United States', years: '8', authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn' };
const hand = { ...expect, phone: '5125550143' };
delete hand.email;

export default {
  name: 'LinkedIn — Easy Apply inside a shadow root, account from another country',
  url: 'https://www.linkedin.com/jobs/search-results/?currentJobId=4012345678&keywords=data%20analyst',
  page: easyApply({ company: 'Foxglove Analytics', job: 'Senior Data Analyst', steps, shadow: true, places: ['Austin, Texas, United States', 'Austin, Texas Metropolitan Area', 'Austin, Minnesota, United States'] }),
  expect,
  blank: ['navSearch', 'messageSearch', 'message', 'popup'],
  before: (tab) => open(tab.page),
  steps: (tab, api) => walk(tab, api, steps, { expect, hand }),
  async human(page) {
    await open(page);
    for (const s of steps) {
      for (const q of s.items) if (q.key in hand) await byHand(page, q, hand[q.key]);
      await next(page);
    }
  },
};
