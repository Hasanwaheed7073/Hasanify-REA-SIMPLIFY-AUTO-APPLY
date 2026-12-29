/** LinkedIn Easy Apply, redesigned dialog: contact info, saved résumé, questions, review. Nothing seen live, see _dialog.mjs. */
import { RESUME } from '../../harness/profile.mjs';
import { poll, sleep } from '../../harness/browser.mjs';
import { countryCodes } from './_modal.mjs';
import { byHand, dialogPage, next, open } from './_dialog.mjs';

const YES_NO = ['Yes', 'No'];
const pages = [
  { title: 'Contact info', items: [
    { key: 'firstName', t: 'text', q: 'First name', label: 'for', req: true, value: 'Jordan ' }, // from the LinkedIn profile
    { key: 'lastName', t: 'text', q: 'Last name', label: 'for', req: true, value: 'Testwell' },
    { key: 'phoneCountry', t: 'select', q: 'Phone country code', label: 'for', req: true, options: countryCodes('United States (+1)') },
    { key: 'phone', t: 'tel', q: 'Mobile phone number', label: 'for', req: true },
    { key: 'email', t: 'select', q: 'Email address', label: 'for', req: true, options: ['jordan.testwell@example.com'], value: 'jordan.testwell@example.com' },
    { key: 'city', t: 'city', q: 'Location (city)', label: 'p' },
  ] },
  { title: 'Resume', items: [{ key: 'resume', t: 'resume', q: 'Resume', label: 'p', req: true, saved: [RESUME.fileName, 'Testwell_CV_2024.pdf'], value: RESUME.fileName }] },
  { title: 'Additional Questions', items: [
    { key: 'years', t: 'text', q: 'How many years of professional experience do you have?', label: 'aria', req: true, max: 20 },
    { key: 'yearsKubernetes', t: 'text', q: 'How many years of work experience do you have with Kubernetes?', label: 'aria', req: true, max: 20 },
    { key: 'degree', t: 'select', q: 'What is the highest level of education you have completed?', label: 'aria', req: true, options: ['High School Diploma', "Bachelor's Degree", "Master's Degree", 'Doctorate'] },
    { key: 'authorized', t: 'radioB', q: 'Are you legally authorized to work in the United States?', label: 'p', req: true, options: ['No', 'Yes'] }, // the employer listed "No" first
    { key: 'sponsorship', t: 'radioA', q: 'Will you now or in the future require sponsorship for employment visa status?', label: 'p', req: true, options: YES_NO },
    { key: 'over18', t: 'radioA', q: 'Are you at least 18 years old?', label: 'p', req: true, options: YES_NO },
    { key: 'english', t: 'radioB', q: 'What is your level of proficiency in English?', label: 'p', req: true, options: ['None', 'Conversational', 'Professional', 'Native or bilingual'] },
    { key: 'whyUs', t: 'long', q: 'Why are you interested in this role?', label: 'aria', req: true },
    { key: 'consent', t: 'consent', q: 'Personal data consent', label: 'p', req: true, text: 'I agree that my data is kept for future openings.' },
  ] },
];
const expect = {
  firstName: 'Jordan', lastName: 'Testwell', phoneCountry: 'United States (+1)', phone: /512.?555.?0143/, email: 'jordan.testwell@example.com', city: 'Austin, Texas, United States',
  resume: RESUME.fileName, resumeUploads: 0, years: '8', degree: "Master's Degree", authorized: 'Yes', sponsorship: 'No', over18: 'Yes', english: 'Native or bilingual', follow: 'true',
};
const hand = { phoneCountry: 'United States (+1)', phone: '5125550143', city: expect.city, years: '8', yearsKubernetes: '0', degree: "Master's Degree", authorized: 'Yes', sponsorship: 'No', over18: 'Yes', english: 'Native or bilingual', whyUs: 'I like the mission.', consent: true };
const places = ['Austin, Texas, United States', 'Austin, Texas Metropolitan Area', 'Austin, Minnesota, United States'];
const url = 'https://www.linkedin.com/jobs/view/4012345678/';
const job = 'Senior Data Analyst', company = 'Foxglove Analytics';

/** The extension fills, the applicant corrects what is missing or wrong and presses Next, until the review. */
async function walk(tab, { check, problems }) {
  for (const [i, p] of pages.entries()) {
    const keys = p.items.map((q) => q.key), want = Object.fromEntries(Object.entries(expect).filter(([k]) => keys.includes(k)));
    const right = (k, a) => (want[k] instanceof RegExp ? want[k].test(a[k] ?? '') : k in want ? String(a[k] ?? '').trim() === want[k] : false);
    await poll(async () => { const a = await tab.answers(); return Object.keys(want).every((k) => right(k, a)); }, i ? 7000 : 300);
    await sleep(1200);
    await tab.settle();
    await check({ expect: want, blank: keys.filter((k) => !(k in want)) }, `page ${i + 1}: ${p.title}`);
    const have = await tab.answers(), { report } = await tab.summary();
    for (const q of p.items) if (/radio/.test(q.t) && !have[q.key] && !report.some((r) => r.label.includes(q.q.slice(0, 40)))) problems.push(`needsYou: "${q.q}" is required and still empty, but the assistant does not name it (it lists: ${report.filter((r) => !r.answered).map((r) => `"${r.label.slice(0, 40)}"`).join(', ')})`);
    for (const q of p.items) if (q.key in hand && !right(q.key, have)) await byHand(tab.page, q, hand[q.key]);
    await next(tab.page);
  }
  await sleep(3000);
  await tab.settle();
}

export default [{
  name: 'LinkedIn — Easy Apply, redesigned dialog',
  url,
  page: dialogPage({ company, job, pages, places }),
  expect,
  blank: ['navSearch', 'popup'],
  before: (tab) => open(tab.page),
  steps: walk,
  async human(page) {
    await open(page);
    for (const p of pages) {
      for (const q of p.items) if (q.key in hand) await byHand(page, q, hand[q.key]);
      await next(page);
    }
  },
}, {
  name: 'LinkedIn — redesigned dialog, the applicant lives in Portland, Maine',
  url,
  profile: { personal: { address: { line1: '48 Commercial St', line2: '', city: 'Portland', state: 'Maine', postalCode: '04101' } } },
  page: dialogPage({ company, job, pages: [{ title: 'Contact info', items: [{ key: 'city', t: 'city', q: 'Location (city)', label: 'p' }] }], places: ['Portland, Oregon, United States', 'Portland, Oregon Metropolitan Area', 'Portland, Maine, United States'] }),
  expect: { city: 'Portland, Maine, United States' },
  before: (tab) => open(tab.page),
  async human(page) { await open(page); await byHand(page, { key: 'city', t: 'city' }, 'Portland, Maine, United States'); },
}];
