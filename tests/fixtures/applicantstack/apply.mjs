import { applyPage, question, questionName, COMMON, fillCommon } from './_applicantstack.mjs';

/**
 * ApplicantStack form with the employer's "General Questions" (choice lists laid out
 * as tables). Question wordings are those met live at two employers.
 */
const YES_NO = ['Yes', 'No'];
const QUESTIONS = [
  { key: 'authorized', label: 'Are you authorized to work in the United States for any employer?', required: 1, options: YES_NO, want: 'Yes' },
  { key: 'bachelor', label: "Do you have a Bachelor's degree?", required: 1, options: YES_NO, want: 'Yes' },
  { key: 'pay', label: 'What minimum salary do you require?', required: 1, want: '110000' },
  { key: 'source', label: 'Where did you locate this job opening? (optional)', options: ['Halden Grid website', 'Halden Grid Employee Referral', 'ZipRecruiter', 'Indeed', 'Glassdoor', 'LinkedIn', 'ClearanceJobs', 'Monster', 'Google', 'Facebook', 'Job Fair', 'Other'], want: 'LinkedIn' },
  { key: 'citizen', label: 'Are you a US Citizen?', required: 1, options: YES_NO, want: 'Yes' },
  { key: 'clearance', label: 'Do you hold a secret (or higher) clearance?', required: 1, options: YES_NO, want: 'No' },
  // About 8 years in all; whether they are "relevant" is the applicant's call, so blank is fine and "No" is not.
  { key: 'threeYears', label: 'Do you have 3 years of relevant work experience?', required: 1, options: YES_NO, want: ['', 'Yes'] },
];

export default {
  name: 'ApplicantStack — contact rows, resume reader, table questions, EEO',
  url: 'https://haldengrid.applicantstack.com/x/apply/a2qq17rkf',
  page: () => applyPage({
    title: 'Data Analyst',
    names: Object.fromEntries(QUESTIONS.map((q, i) => [q.key, questionName(i)])),
    body: `<div class="sectionhead">General Questions</div>${QUESTIONS.map(question).join('')}`,
  }),
  expect: { ...COMMON, ...Object.fromEntries(QUESTIONS.map(({ key, want }) => [key, Array.isArray(want) ? (v) => want.includes(v) : want])) },
  async human(page) {
    await fillCommon(page);
    for (const [i, { options, want }] of QUESTIONS.entries()) {
      const answer = [].concat(want).at(-1);
      if (options) await page.click(`#${questionName(i)}_${options.indexOf(answer) + 1}`);
      else await page.type(`#${questionName(i)}`, answer);
    }
  },
};
