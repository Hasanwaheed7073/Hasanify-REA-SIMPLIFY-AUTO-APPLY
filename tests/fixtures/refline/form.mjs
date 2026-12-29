import { withoutExtension } from '../ashby/_form.mjs';
import { fill, JOB, refline, URL_FORM } from './_form.mjs';

const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
const mine = { firstName: 'Jordan', lastName: 'Testwell', nationalities: ['Vereinigte Staaten'], street: '1200 Barton Springs Rd, Apt 4B', zip: '78704', city: 'Austin', country: 'Vereinigte Staaten', email: 'jordan.testwell@example.com', email2: 'jordan.testwell@example.com', homePhone: '+1 512 555 0143', IResume: '', contactType: 'LinkedIn' };
const sent = { ...mine, nationalities: 'USA', country: 'USA', shown_nationalities: 'Vereinigte Staaten', shown_country: 'Vereinigte Staaten', IResume: 'Jordan_Testwell_Resume.pdf', contactType: 'linkedin' };

export default [{
  name: 'Refline — preset lists, documents that are sent at once',
  url: URL_FORM, page: refline,
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    if (info.title !== JOB || /refline/i.test(info.company) || !/refline/i.test(info.ats)) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
  },
  expect: { ...sent, street: /^1200 Barton Springs Rd/, homePhone: callable, workPhone: (v) => !v || callable(v), IApplicationLetter: (v) => !v || /cover|anschreiben/i.test(v), contactComment: (v) => !v || v === 'LinkedIn' },
  blank: ['salutation', 'title', 'birthDate', 'co', 'ICertificate', 'IDiploma', 'ISupportDocument', 'acceptedDataSecurity', 'optin'],
  human: (page) => fill(page, mine),
}, {
  name: 'Refline — what the applicant changes afterwards stays that way',
  url: URL_FORM, page: refline,
  async steps(tab, { check }) {
    await fill(tab.page, { firstName: 'Jo', homePhone: '', country: 'Deutschland', nationalities: ['Italien'], contactType: 'Jobs.ch' });
    const now = { firstName: 'Jo', homePhone: '', country: 'DEU', shown_country: 'Deutschland', nationalities: 'ITA', shown_nationalities: 'Italien', contactType: 'jobsch', IResume: 'Jordan_Testwell_Resume.pdf' };
    await tab.settle({ quiet: 2500 });
    await check({ expect: now }, 'changed by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: now }, 'filled again');
  },
  human: (page) => fill(page, mine),
}, {
  name: 'Refline — the form is filled without pressing the button',
  url: URL_FORM, page: refline, auto: true,
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' },
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' }); },
}];
