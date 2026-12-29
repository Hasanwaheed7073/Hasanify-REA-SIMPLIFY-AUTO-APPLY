/**
 * Loxo: name, e-mail, phone, resume, the agency's own questions, and a consent to calls and text messages.
 * The resume has to arrive once: every copy the extension adds is one more file in the agency's inbox.
 */
import { AT, area, boxes, loxo, radios, text } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const CONTACT = { name: /^Jordan (?:Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, resume_uploaded_file: 'Jordan_Testwell_Resume.pdf' };
const PERSON = { '[name=name]': 'Jordan Testwell', '[name=email]': 'jordan.testwell@example.com', '[name=phone]': '512 555 0143' };
/** The file window that a press on "Upload File" opens. */
const upload = async (page) => {
  const button = await page.waitForSelector('better-file-input >>> button._4i5kng');
  const [window] = await Promise.all([page.waitForFileChooser(), button.click()]);
  await window.accept([RESUME_FILE]);
  await page.waitForSelector('better-file-input >>> ._ueaka');
};

/** 110,000 a year is about $52.88 an hour. Blank is fine as well, the yearly figure is not. */
const anHour = (v) => !v || (/^\$?\s*5[23](?:\.\d+)?\b/.test(v) && !/\d{5}/.test(v));

/** Kinds and markup as on the live forms; the wording is what US agencies usually ask, shortened. */
const QUESTIONS = [
  radios('q_status', ' What is your current work authorization? ', ['US Citizen', 'Green Card Holder', 'H-1B', 'OPT / CPT', 'TN', 'Other']),
  radios('q_authorized', ' Are you legally authorized to work in the United States and able to complete the E-Verify process? ', ['Yes', 'No']),
  radios('q_sponsor', ' Will you now or in the future require visa sponsorship? ', ['Yes', 'No']),
  radios('q_citizen', ' Are you a US citizen or green card holder? ', ['Yes', 'No']),
  boxes('q_tax', ' Which arrangement are you open to? ', ['W2', 'Corp-to-Corp (C2C)', '1099']),
  text('q_rate', ' Desired hourly rate (W2) '),
  text('q_pay', ' Expected pay rate ($/hr) '),
  area('q_source', ' Please tell us how you heard about this position. (If it was an employee referral, include their name.) '),
  area('q_why', ' What attracts you to this position? '),
  area('q_crime', ' Have you ever been convicted of a crime? If yes, please explain. '),
  radios('q_certify', ' I certify that everything in this application is true and complete to the best of my knowledge. ', ['Yes']),
];

export default [
  {
    name: 'Loxo — short form: contact details and one resume', url: AT, page: loxo(),
    expect: CONTACT, blank: ['contact_consent'], human: async (page) => { await byHand(page, PERSON); await upload(page); },
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: 'Fernwood Talent' }),
  },
  {
    name: 'Loxo — filled by itself on the board\'s own address', url: AT, page: loxo(), auto: true,
    expect: CONTACT, blank: ['contact_consent'], human: async (page) => { await byHand(page, PERSON); await upload(page); },
  },
  {
    name: 'Loxo — an agency\'s questions: visa status, W2 or C2C, hourly rate, source', url: AT, page: loxo({ questions: QUESTIONS }),
    expect: {
      ...CONTACT, q_status: 'US Citizen', q_authorized: 'Yes', q_sponsor: 'No', q_source: /LinkedIn/i,
      q_citizen: 'Yes', q_rate: anHour, q_pay: anHour,
    },
    blank: ['q_tax', 'q_why', 'q_crime', 'q_certify', 'contact_consent'],
    human: async (page) => { await byHand(page, { ...PERSON, '[data-says="US Citizen"]': true, '[name=q_authorized][data-says=Yes]': true, '[name=q_sponsor][data-says=No]': true, '[name=q_citizen][data-says=Yes]': true, '[name=q_source]': 'LinkedIn', '[name=q_rate]': '$52.88', '[name=q_pay]': '53' }); await upload(page); },
  },
  {
    name: 'Loxo — a phone number the applicant took out and a resume they removed stay away', url: AT, page: loxo(),
    expect: { name: 'Jordan L. Testwell', email: CONTACT.email }, blank: ['phone', 'resume_uploaded_file', 'contact_consent'],
    human: async (page) => { await byHand(page, { ...PERSON, '[name=name]': 'Jordan L. Testwell', '[name=phone]': '' }); },
    steps: async (tab) => {
      await retype(tab.page, '[name=name]', 'Jordan L. Testwell');
      await retype(tab.page, '[name=phone]', '');
      for (let i = 0; i < 20; i++) { const x = await tab.page.$('better-file-input >>> ._ueaka button'); if (!x) break; await x.click(); await new Promise((r) => setTimeout(r, 50)); }
      await new Promise((r) => setTimeout(r, 1500));
      await tab.fill();
    },
  },
];
