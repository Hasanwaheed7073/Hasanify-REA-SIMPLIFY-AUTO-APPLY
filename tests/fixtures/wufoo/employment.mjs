/**
 * Wufoo: contact data, availability, pay and the questions around a small employer's application.
 * Seen on all three live forms: phone and dates in three boxes, a first choice that is already ticked
 * (one form opened with "Do you have any criminal felony history?" on Yes), a follow-up that mentions a "state",
 * and a signature block made of ordinary name and date boxes.
 */
import { byHand, mustAskAbout, mustKnow, partOfToday } from '../wordpress/_site.mjs';
import { wufoo } from './_form.mjs';

const YN = ['Yes', 'No'];
const items = [
  { n: 21, t: 'select', q: 'Position Applied For:', options: ['', 'Night baker', 'Data analyst', 'Delivery driver'], req: true },
  { n: 16, t: 'section', q: 'Applicant Information' },
  { n: 273, t: 'name', q: 'Name', req: true },
  { n: 267, t: 'text', type: 'email', q: 'Email', req: true },
  { n: 14, t: 'phone', q: 'Phone Number', req: true },
  { n: 8, t: 'address', q: 'Address', req: true },
  { n: 19, t: 'date', q: 'Date Available', req: true },
  { n: 26, t: 'money', q: 'Desired Salary' },
  { n: 22, t: 'radio', q: 'Are you authorized to work in the U.S.?', options: YN, preset: 'Yes', req: true },
  { n: 23, t: 'radio', q: 'Will you now or in the future require visa sponsorship?', options: YN, preset: 'Yes', req: true },
  { n: 24, t: 'select', q: 'How did you hear about this position?', options: ['', 'Craigslist', 'Indeed', 'LinkedIn', 'Walk-in', 'Other'] },
  { n: 126, t: 'text', q: "Driver's license number" },
  { n: 244, t: 'radio', q: 'Do you have any criminal felony history?', options: YN, preset: 'Yes', req: true },
  { n: 246, t: 'area', q: 'If yes, include state of offense and explanation:' },
  { n: 263, t: 'file', q: 'Resume:' },
  { n: 268, t: 'section', q: 'Agreement and Signature', text: 'By submitting this application, I affirm that the facts set forth in it are true and complete.' },
  { n: 280, t: 'name', q: 'Name', middle: true, small: ['First name', 'Last name'], req: true },
  { n: 260, t: 'date', q: 'Date', req: true },
];
const map = {
  position: 'Field21', first: 'Field273', last: 'Field274', email: 'Field267', phone1: 'Field14', phone2: 'Field14-1', phone3: 'Field14-2',
  street: 'Field8', apt: 'Field9', city: 'Field10', state: 'Field11', zip: 'Field12', country: 'Field13', startMonth: 'Field19-1', startDay: 'Field19-2', startYear: 'Field19',
  dollars: 'Field26', cents: 'Field26-1', authorized: 'Field22', sponsorship: 'Field23', source: 'Field24', licence: 'Field126', felonyDetails: 'Field246', resume: 'Field263',
  signedFirst: 'Field280', signedMiddle: 'Field281', signedLast: 'Field282', signedMonth: 'Field260-1', signedDay: 'Field260-2', signedYear: 'Field260',
};

export default {
  name: 'Wufoo — employment application of a small employer',
  url: 'https://thistlebakery.wufoo.com/forms/employment-application/',
  page: wufoo({ host: 'thistlebakery.wufoo.com', slug: 'employment-application', logo: 'Thistle Bakery', title: 'Employment Application', text: 'We bake at night and are looking for people who like mornings.', items, map }),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone1: '512', phone2: '555', phone3: '0143',
    street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, zip: '78704', country: 'United States', startMonth: '03', startDay: '15', startYear: '2027',
    dollars: '110000', cents: /^(00)?$/, authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn',
    signedMonth: partOfToday(0), signedDay: partOfToday(1), signedYear: partOfToday(2),
  },
  blank: ['position', 'licence', 'felonyDetails', 'signedFirst', 'signedMiddle', 'signedLast', 'trap'],
  async steps(tab, { problems }) {
    await mustAskAbout(tab, problems, /criminal felony/i, 'the site ticked "Yes, felony history" by itself');
    await mustKnow(tab, problems, { company: /^Thistle ?bakery$/i, title: '' });
  },
  human: (page) => byHand(page, {
    '#Field273': 'Jordan', '#Field274': 'Testwell', '#Field267': 'jordan.testwell@example.com', '#Field14': '512', '#Field14-1': '555', '#Field14-2': '0143',
    '#Field8': '1200 Barton Springs Rd', '#Field9': 'Apt 4B', '#Field10': 'Austin', '#Field11': 'Texas', '#Field12': '78704', '#Field13': 'United States',
    '#Field19-1': '03', '#Field19-2': '15', '#Field19': '2027', '#Field26': '110000', '#Field23_1': true, '#Field24': 'LinkedIn',
  }),
};
