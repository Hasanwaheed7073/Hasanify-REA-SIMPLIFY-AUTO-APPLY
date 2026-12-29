/** LinkedIn Easy Apply on the jobs search page: contact info, résumé card, questions, review. Nothing seen live, see _modal.mjs. */
import { RESUME, YES_NO, byHand, countryCodes, easyApply, next, open, walk } from './_modal.mjs';

const steps = [
  { title: 'Contact info', items: [
    { key: 'email', id: 90000001, t: 'select', q: 'Email address', req: true, options: ['jordan.testwell@example.com'], value: 'jordan.testwell@example.com' },
    { key: 'phoneCountry', id: 90000002, t: 'select', q: 'Phone country code', req: true, options: countryCodes('United States (+1)') },
    { key: 'phone', id: 90000003, t: 'text', q: 'Mobile phone number', req: true, tail: 'phoneNumber-nationalNumber' },
  ] },
  { title: 'Resume', items: [{ key: 'resume', t: 'resume', saved: [RESUME.fileName, 'Testwell_CV_2024.pdf'] }] },
  { title: 'Additional Questions', items: [
    { key: 'city', id: 90000011, t: 'city', q: 'Location (city)', req: true },
    { key: 'yearsSql', id: 90000012, t: 'text', q: 'How many years of work experience do you have with SQL?', req: true, value: '6' }, // from an earlier application
    { key: 'yearsKubernetes', id: 90000013, t: 'text', q: 'How many years of work experience do you have with Kubernetes?', req: true },
    { key: 'salary', id: 90000014, t: 'text', q: 'What is your expected annual salary (USD)?', req: true },
    { key: 'authorized', id: 90000015, t: 'radio', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
    { key: 'sponsorship', id: 90000016, t: 'radio', q: 'Will you now, or in the future, require sponsorship for employment visa status (e.g. H-1B visa status)?', req: true, options: YES_NO },
    { key: 'bachelor', id: 90000017, t: 'radio', q: "Have you completed the following level of education: Bachelor's Degree?", req: true, options: YES_NO },
    { key: 'english', id: 90000018, t: 'select', q: 'What is your level of proficiency in English?', req: true, options: ['None', 'Conversational', 'Professional', 'Native or bilingual'] },
    { key: 'commute', id: 90000019, t: 'radio', q: "Are you comfortable commuting to this job's location?", req: true, options: YES_NO },
  ] },
];
const NAV = ['navSearch', 'navLocation', 'messageSearch', 'message'];
const expect = {
  email: 'jordan.testwell@example.com', phoneCountry: 'United States (+1)', phone: /512.?555.?0143/, resume: RESUME.fileName, resumeUploads: 0,
  city: 'Austin, Texas, United States', yearsSql: '6', salary: /^110,?000$/, authorized: 'Yes', sponsorship: 'No', bachelor: 'Yes', english: 'Native or bilingual', follow: 'true',
};
const hand = { phoneCountry: 'United States (+1)', phone: '5125550143', city: expect.city, yearsKubernetes: '0', salary: '110000', authorized: 'Yes', sponsorship: 'No', bachelor: 'Yes', english: 'Native or bilingual', commute: 'Yes' };

export default {
  name: 'LinkedIn — Easy Apply, classic dialog',
  url: 'https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=data%20analyst',
  page: easyApply({ company: 'Foxglove Analytics', job: 'Senior Data Analyst', steps, places: ['Austin, Texas, United States', 'Austin, Texas Metropolitan Area', 'Austin, Minnesota, United States', 'Austintown, Ohio, United States'] }),
  expect,
  blank: [...NAV, 'popup'],
  before: (tab) => open(tab.page),
  steps: (tab, api) => walk(tab, api, steps, { expect, blank: ['yearsKubernetes', 'commute'], hand }),
  async human(page) {
    await open(page);
    for (const s of steps) {
      for (const q of s.items) if (q.key in hand) await byHand(page, q, hand[q.key]);
      await next(page);
    }
  },
};
