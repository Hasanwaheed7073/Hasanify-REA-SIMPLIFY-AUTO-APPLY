/**
 * SilkRoad, another employer's form (structure of a second real portal): names with a preferred name and a pronoun,
 * four uploads of which only the first is for the resume, then a step called "Employment History" that holds yes/no
 * questions, not jobs. Each "If yes …" box is required and says to write N/A otherwise.
 */
import { act } from '../taleo/_act.mjs';
import { accept, file, next, portal, put, select, source, text, url, COMPANY } from './_silkroad.mjs';

const yesNo = (n, label) => select(`ResumeColumn${n}`, label, [['1', 'Yes'], ['2', 'No']], { required: 1 }), box = (n, label) => text(`ResumeColumn${n}`, label, { required: 1, max: 100, ph: '' });
const steps = [
  { body: [
    text('FirstName', 'First Name', { required: 1, max: 30 }), text('LastName', 'Last Name', { required: 1, max: 30 }), text('EmailAddress', 'Email Address', { required: 1, type: 'email' }),
    file('File', 'Resume Upload', {}), file('Attachment_1', 'Cover Letter Upload'), file('Attachment_2', 'Portfolio/Work Samples'), file('Attachment_3', 'References'),
    text('CandidateColumn3', 'Preferred Name', { max: 25, ph: '' }), text('CandidateColumn4', 'Pronoun', { max: 25, ph: '' }),
    source(['AbilityJobs.com', `${COMPANY} Website`, 'Employee Referral', 'Employment Agency', 'Glassdoor', 'HigherEdJobs', 'Indeed', 'LinkedIn', 'Newspaper Ad', 'Other']),
    select('CandidateColumn5', `Do you have a prior affiliation with ${COMPANY}?`, [['1', 'Alumni'], ['2', 'EE (Faculty/Staff)'], ['3', 'Applicant for Admission'], ['4', 'Other']])].join('') },
  { title: 'Employment History', body: [
    yesNo(1, 'Are you legally eligible to work in the United States?'), yesNo(2, 'Will you now or in the future require sponsorship for employment visa status?'),
    yesNo(3, `Have you previously worked for ${COMPANY} (HH)?`), box(4, 'If yes, please provide dates of employment & what department? If no, please write N/A.'),
    yesNo(5, 'Do any member(s) of your immediate family currently work at HH?'), box(6, 'If yes, provide name(s) of immediate family member(s) & department. Write N/A if not applicable.'),
    yesNo(7, 'Do any member(s) of your immediate family serve as a member of the HH Board of Trustees?'), box(8, 'If yes, provide name(s) of immediate family member(s). Write N/A if not applicable.')].join('') },
  { title: 'Voluntary Disclosures', body: text('unused', 'Unused') },
];
const names = { FirstName: 'Jordan', LastName: 'Testwell', EmailAddress: 'jordan.testwell@example.com', CandidateColumn3: 'Jo', CandidateColumn4: /^They\/them$/i, OriginalSource: 'LinkedIn' };

export default {
  name: 'SilkRoad — names and four uploads, then "Employment History" that asks yes/no questions', url, page: () => portal(steps),
  before: async (tab) => { await accept(tab.page); await tab.settle(); }, settings: { preSubmitCheck: false },
  expect: { ...names, File: /^(Jordan_Testwell_Resume\.pdf)?$/, ResumeColumn1: 'Yes', ResumeColumn2: 'No', ResumeColumn3: /^(No)?$/, ResumeColumn4: /^(N\/A)?$/i },
  blank: ['Attachment_1', 'Attachment_2', 'Attachment_3', 'CandidateColumn5', 'referrerFirstName', 'ResumeColumn5', 'ResumeColumn6', 'ResumeColumn7', 'ResumeColumn8'],
  async steps(tab, { check }) {
    await check({ expect: { ...names, File: 'Jordan_Testwell_Resume.pdf' } }, 'step 1');
    await act(tab, () => next(tab.page, 2));
  },
  async human(page) {
    await accept(page);
    for (const k of ['FirstName', 'LastName', 'EmailAddress', 'CandidateColumn3']) await put(page, k, names[k]);
    await put(page, 'CandidateColumn4', 'They/them'); await put(page, 'OriginalSource', 'LinkedIn');
    await next(page, 2);
    await put(page, 'ResumeColumn1', 'Yes'); await put(page, 'ResumeColumn2', 'No');
  },
};
