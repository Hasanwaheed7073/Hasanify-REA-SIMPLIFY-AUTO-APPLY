import { applyUrl, oneclick, person } from './_oneclick.mjs';

const letter = (v) => !v || v.startsWith('Dear Hiring Team'); // the message box may take the saved cover letter, or stay empty
const expect = {
  first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', confirm: 'jordan.testwell@example.com',
  city: 'Austin, TX, US', phone: '+15125550143',
  linkedin: /linkedin\.com\/in\/jordan-testwell-example/, twitter: /x\.com\/jordan_testwell_ex/, website: /^https:\/\/(jordan|portfolio)\.example\.com/,
  resume: 'Jordan_Testwell_Resume.pdf', easy_apply: (n) => !n || n === 1, message: letter,
};

/** What an applicant at home in the United States gets: the phone box already says +1. */
const home = {
  name: 'SmartRecruiters — first page: fields in nested shadow roots, City suggestions, resume drop zone',
  url: applyUrl(),
  page: oneclick(),
  expect, blank: ['facebook'],
  async steps(tab, { problems }) {
    // Whatever stays empty and is required has to be on the assistant's list.
    const [{ attention, uploads }] = await tab.engine((engine) => { const s = engine.getSummary(); return { attention: s.attention.map((a) => a.label).join(' | '), uploads: s.uploads.map((u) => `${u.label}${u.done ? '' : ' (open)'}`).join(' | ') }; });
    const a = await tab.answers();
    if (!a.city && !/city/i.test(attention)) problems.push(`City is empty but not listed under "needs you": ${attention || 'nothing listed'}`);
    if (!a.resume.length && !/resume/i.test(`${attention} ${uploads}`)) problems.push(`the resume is missing and no attachment is listed as the resume: ${uploads || 'nothing listed'}`);
  },
  human: person,
};

/** The page presets the phone's country from where the visitor is, not where the applicant lives. */
const abroad = {
  name: 'SmartRecruiters — first page opened from another country: the phone box starts with +44',
  url: applyUrl(),
  page: oneclick({ phone: 'GB' }),
  expect: { first: 'Jordan', last: 'Testwell', phone: '+15125550143' },
  human: person,
};

export default [home, abroad];
