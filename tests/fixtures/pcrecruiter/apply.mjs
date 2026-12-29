/**
 * PCRecruiter: a short registration form, and a second page with the agency's own questions under the same address.
 */
import { AT, pcrecruiter } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SMS = 'custom:Permission to Text', at = (name) => `[name="${name}"]`;
const EXPECT = { Upload_Resume: 'Jordan_Testwell_Resume.pdf', uploads: 1, Email_Address: 'jordan.testwell@example.com', First_Name: 'Jordan', Last_Name: 'Testwell', Cell_Phone: /^(?:\+?1 ?)?512 ?555 ?0143$/, City: 'Austin', State: 'TX', Title: 'Senior Data Analyst' };
const SECOND = {
  'custom:Work Authorization': 'US CITIZEN', 'custom:Hourly Rate': (v) => !v || (+v.replace(/[^\d.]/g, '') >= 50 && +v.replace(/[^\d.]/g, '') <= 56), 'custom:Source': 'LINKEDIN', // 110000 a year is about 53 an hour
  EEOC_Gender: 'FEMALE', EEOC_Race: 'ASIAN', EEOC_Veteran: 'I AM NOT A PROTECTED VETERAN', EEOC_VeteranType: (v) => !v || v === 'NOT APPLICABLE', EEOC_Disability: 'NO, I DO NOT HAVE A DISABILITY',
};

async function person(page) {
  await byHand(page, { '#attachment1 input[type=file]': RESUME_FILE, '#Email_Address': EXPECT.Email_Address, '#First_Name': 'Jordan', '#Last_Name': 'Testwell', '#Cell_Phone': '5125550143', '#City': 'Austin', '#State': 'TEXAS', '#Title': 'Senior Data Analyst' });
  await page.waitForFunction(() => document.querySelector('#Upload_Resume').value);
}
/** A choice in a list by keyboard: only real keys count as the applicant's. */
async function letters(page, sel, text) { await page.focus(sel); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
/** The applicant answers what was left to them and sends the first page. */
async function onward(page) {
  await page.waitForFunction(() => document.querySelector('#Upload_Resume').value);
  await letters(page, at(SMS), 'NO');
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('.btn-submit')]);
}
async function change(page) {
  await retype(page, '#Cell_Phone', '5125550199');
  await retype(page, '#City', '');
  await letters(page, '#State', 'NEW M');
  await page.click('.attachmentjabberlabel a');
}

export default [
  {
    name: 'PCRecruiter — registration form of a staffing agency', url: AT, page: pcrecruiter(), expect: EXPECT, blank: [SMS], human: person,
    // The heading over the form names the job, the logo the agency. "Registration Form" is no job, the name of the system no company.
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: /^(?!pcrecruiter)/i }),
  },
  { name: 'PCRecruiter — starts by itself', url: AT, page: pcrecruiter(), auto: true, expect: EXPECT, blank: [SMS], human: person },
  {
    name: 'PCRecruiter — the next page loads under the same address: work authorization, hourly rate, W2 or 1099, EEOC', url: AT, page: pcrecruiter({ steps: 2 }), expect: SECOND, blank: ['custom:Arrangement'],
    human: async (page) => { await person(page); await onward(page); await byHand(page, { [at('custom:Work Authorization')]: 'US CITIZEN', [at('custom:Hourly Rate')]: '53', [at('custom:Source')]: 'LINKEDIN', '#EEOC_Gender': 'FEMALE', '#EEOC_Race': 'ASIAN', '#EEOC_Veteran': 'I AM NOT A PROTECTED VETERAN', '#EEOC_Disability': 'NO, I DO NOT HAVE A DISABILITY' }); },
    steps: async (tab) => { await onward(tab.page); await tab.waitForRun(); await tab.settle(); },
  },
  {
    name: 'PCRecruiter — answers the applicant changed or took out stay that way', url: AT, page: pcrecruiter(), expect: { First_Name: 'Jordan', Cell_Phone: '512 555 0199', State: 'NM' }, blank: [SMS, 'City', 'Upload_Resume'],
    human: async (page) => { await person(page); await change(page); },
    steps: async (tab) => { await tab.page.waitForFunction(() => document.querySelector('#Upload_Resume').value); await change(tab.page); await wait(1500); await tab.fill(); },
  },
];
