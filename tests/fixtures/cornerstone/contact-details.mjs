/**
 * Cornerstone, step 1 (contact information, markup of a real page) and step 2:
 * the resume and the contact details. The resume reader finds nothing here, so
 * nothing gets replaced. State is a plain text box; the phone box shows "+1"
 * from the start and keeps it.
 */
import { player, reader, next, idle, fillIn, upload, COUNTRIES, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const cfg = { job: 'Data Analyst', steps: [{ kind: 'contact' }, { kind: 'resume', countries: COUNTRIES }, { kind: 'questions', title: 'Questions', questions: [] }] };
const STEP1 = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' };
export default {
  name: 'Cornerstone — contact information, then contact details with a "+1" phone box',
  url: URL_, page: player(cfg), routes: reader(),
  steps: async (tab, { check }) => {
    await check({ expect: STEP1 }, 'step 1');
    await act(tab, () => next(tab.page)); await idle(tab.page); await tab.settle({ quiet: 1600 });
  },
  expect: { ...STEP1, resume: 'Jordan_Testwell_Resume.pdf', addressLine1: '1200 Barton Springs Rd', addressLine2: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, country: 'USA', zipCode: '78704', phone: '+15125550143', step: '2' },
  blank: ['optIn'],
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com' }); await next(p);
    await upload(p);
    await fillIn(p, { 'Address Line 1': '1200 Barton Springs Rd', 'Address Line 2': 'Apt 4B', City: 'Austin', State: 'Texas', Country: 'United States', 'Zip Code': '78704', Phone: '5125550143' });
  },
};
