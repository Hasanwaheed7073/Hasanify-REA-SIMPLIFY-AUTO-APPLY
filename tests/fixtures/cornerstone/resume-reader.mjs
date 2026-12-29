/**
 * Cornerstone, resume step where the site reads the uploaded resume. The answer
 * comes about three seconds later and replaces every contact detail and every
 * entry, also with blanks where the reader found nothing. A person uploads
 * first, waits, then completes what is missing. (Phone is a plain box here.)
 */
import { player, reader, next, idle, fillIn, upload, COUNTRIES, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const sections = [{ key: 'job', title: 'Work Experience', add: 'Add Work Experience', remove: 'Remove', fields: [{ key: 'company', title: 'Company Name', required: true }, { key: 'title', title: 'Job Title', required: true }] }];
const found = {
  contactDetails: { addressLine1: '', addressLine2: '', city: 'Austin', state: 'TX', country: 'USA', zipCode: '', phone: '' },
  sections: { job: [{ company: 'Northwind Analytics', title: 'Senior Data Analyst' }, { company: 'Contoso Retail', title: '' }] },
};
export default {
  name: 'Cornerstone — the site reads the resume and replaces what was filled',
  url: URL_, page: player({ job: 'Data Analyst', steps: [{ kind: 'contact' }, { kind: 'resume', plainPhone: true, countries: COUNTRIES, sections }, { kind: 'questions', title: 'Questions', questions: [] }] }), routes: reader(found),
  steps: async (tab) => {
    await act(tab, () => next(tab.page)); await idle(tab.page); await tab.settle({ quiet: 1600 });
    await new Promise((r) => setTimeout(r, 10000)); // the extension's late checks (1.5, 4 and 9 s)
    await tab.settle();
  },
  expect: {
    resume: 'Jordan_Testwell_Resume.pdf', addressLine1: '1200 Barton Springs Rd', addressLine2: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, country: 'USA', zipCode: '78704', phone: /5125550143$/,
    'job1.company': 'Northwind Analytics', 'job1.title': 'Senior Data Analyst', 'job2.company': 'Contoso Retail', 'job2.title': 'Data Analyst',
  },
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com' }); await next(p); await upload(p);
    await fillIn(p, { 'Address Line 1': '1200 Barton Springs Rd', 'Address Line 2': 'Apt 4B', 'Zip Code': '78704', Phone: '5125550143' });
    await fillIn(p, { 'Job Title': 'Data Analyst' }, { section: 'Work Experience', entry: 1 });
  },
};
