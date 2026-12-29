/**
 * SilkRoad (jobs.silkroad.com), first step of the application: resume and contact details, behind the
 * notice the person accepts. "State/Location" already lists the US states when the page opens; choosing
 * the country empties it and fills it again about a second later. "Address con't" is the second address line.
 * The consent to text messages, its hidden twin for the terms and the referrer's boxes stay empty.
 */
import { accept, country, file, phone, portal, put, select, smsConsent, source, state, text, url, wait } from './_silkroad.mjs';

const SOURCES = ['College/Campus Recruiting', 'Company Website', 'Craigs List', 'Employee Referral', 'Facebook', 'Handshake', 'Indeed', 'Internet Job Board', 'Job Fair', 'LinkedIn', 'Networking', 'Radio', 'Recruiter Contacted Me', 'Walk-in', 'ZipRecruiter'];
export const contact = { body: [
  file('File', 'Resume / CV Upload', { required: 1 }),
  select('NamePrefix', 'Prefix', ['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Miss']),
  text('FirstName', 'First Name', { required: 1, max: 30 }), text('LastName', 'Last Name', { required: 1, max: 30 }), text('EmailAddress', 'Email Address', { required: 1, type: 'email' }),
  phone(), smsConsent(), country(),
  text('AddressLine1', 'Address', { required: 1 }), text('AddressLine2', "Address con't"), text('City', 'City', { required: 1 }), state(), text('PostalCode', 'Postal Code', { required: 1 }),
  source(SOURCES),
].join('') };

export const expect = {
  File: 'Jordan_Testwell_Resume.pdf', NamePrefix: /^(Ms\.)?$/, FirstName: 'Jordan', LastName: 'Testwell', EmailAddress: 'jordan.testwell@example.com', PrimaryPhoneNumber: /512\D*555\D*0143$/,
  CountryCode: 'United States', AddressLine1: '1200 Barton Springs Rd', AddressLine2: 'Apt 4B', City: 'Austin', State: 'Texas', PostalCode: '78704', OriginalSource: 'LinkedIn',
};
export const blank = ['PrimaryPhoneOptIn', 'AcceptTermsAndPrivacy', 'referrerFirstName', 'referrerLastName', 'referrerEmailAddress'];
/** A person fills the step; the state only after the site has fetched the list for the country. */
export async function byHand(page) {
  for (const k of ['FirstName', 'LastName', 'EmailAddress', 'AddressLine1', 'AddressLine2', 'City', 'PostalCode']) await put(page, k, expect[k]);
  await put(page, 'PrimaryPhoneNumber', '5125550143');
  await put(page, 'OriginalSource', 'LinkedIn');
  await put(page, 'CountryCode', 'United States');
  await wait(1300);
  await put(page, 'State', 'Texas');
}

export default {
  name: 'SilkRoad — resume and contact step, the states arrive after the country', url, page: () => portal([contact, { title: 'Job Preferences', body: text('Salary', 'Desired Salary') }]),
  before: async (tab) => { await accept(tab.page); await tab.settle(); },
  expect, blank,
  steps: (tab) => tab.settle({ quiet: 2500 }),
  async human(page) {
    await accept(page);
    await byHand(page);
    const { RESUME } = await import('../../harness/profile.mjs');
    await page.evaluate(({ dataUrl, fileName, mimeType }) => { const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0))], fileName, { type: mimeType })); const el = document.getElementById('File'); el.files = dt.files; el.dispatchEvent(new Event('change', { bubbles: true })); }, RESUME);
  },
};
