import { retype } from '../hirebridge/_webforms.mjs';
import { URL, application, choose, question, tick } from './_application.mjs';

/**
 * NEOGOV, step "Questions": the questions every agency writes itself, numbered, some of them statements without a
 * question mark. The number stands in a column of its own, before the words. A list is the usual drawn one. Real: the
 * markup of a question (stylesheet of the public site), the kinds of questions and answers (printed next to public
 * jobs). Invented: this set.
 */
const page = (extra = '') => () => application('questions', `<form><div class="page-header"><h2>Questions</h2></div><div class="description">Please answer the following questions.</div><div class="box-container"><div class="box">
${question('education', '(AA) Select the option that describes your highest completed level of education.', { of: ['High School Diploma/GED/or Equivalent', 'Some College Coursework', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate Degree (PhD, MD, JD, etc.)', 'None of the Above'], first: true })}
${question('years', '(A1) How many years of professional work experience do you have?', { of: ['No experience', 'Less than one (1) year of experience', 'One (1) to less than two (2) years of experience', 'Two (2) to less than four (4) years of experience', 'Four (4) or more years of experience'] })}
${question('duties', 'List the number of years of experience and describe the duties you have performed that are consistent with this job. (Must be shown in the Work Experience section.)', { kind: 'area' })}
${question('license', "Do you possess a valid Driver's License? If yes, what state?", { kind: 'text' })}
${question('authorized', 'Are you legally authorized to work in the United States?')}
${question('worked', 'Have you ever worked for the State of Minnesota?')}
${question('employee', 'Are you currently employed by Pinecrest County?')}
${question('veteran', 'Are you a U.S. Military Veteran?')}
${question('source', 'Where did you hear about this opportunity?', { kind: 'list', of: ['GovernmentJobs.com', 'Indeed', 'LinkedIn', 'Zip Recruiter', 'Current State Employee', 'Other'] })}
${question('sourceOther', 'If you selected "Other" for the question above, please specify.', { kind: 'text', required: false })}
${question('referrer', 'If you selected "Current State Employee", please provide the employee\'s name.', { kind: 'text', required: false })}
${question('convicted', 'Have you ever been convicted of a felony?')}
${question('convictedWhat', 'If yes, please explain.', { kind: 'area', required: false })}
${extra}
${question('understood', 'I have read and understand the above statement.')}
${question('truth', 'By submitting this application I certify that my answers are true.', { kind: 'checkbox', of: ['I agree'] })}
</div></div><div class="form-actions"><button type="submit" class="btn btn-large btn-app-primary">Next</button></div></form>`);

const oneOf = (...ok) => (v) => ok.includes(v);
const expect = {
  education: "Master's Degree", years: 'Four (4) or more years of experience', authorized: 'Yes', source: 'LinkedIn',
  worked: oneOf('', 'No'), employee: oneOf('', 'No'), veteran: oneOf('', 'No'),
};
const blank = ['duties', 'license', 'sourceOther', 'referrer', 'convicted', 'convictedWhat', 'understood', 'truth'];
async function person(page) {
  await tick(page, 'education', expect.education);
  await tick(page, 'years', expect.years);
  await tick(page, 'authorized', 'Yes');
  await choose(page, 'source', 'LinkedIn');
}

const POINTS = ['No, I am not claiming preference', 'Yes, 5 points', 'Yes, 10 points (service-connected disability)', 'Yes, 10 points (spouse of a disabled veteran)'];
const STATUS = ['Veteran - DD214 Attached', 'Disabled Veteran - DD214 and letter from the VA attached', 'Surviving Spouse of a Disabled Veteran', 'None of the above'];

export default [
  { name: 'NEOGOV — supplemental questions', url: URL, page: page(), expect, blank, human: person },
  {
    name: 'NEOGOV — supplemental questions, the applicant changes answers', url: URL, page: page(), blank: blank.filter((k) => k !== 'license'),
    expect: { education: "Bachelor's Degree", years: 'Two (2) to less than four (4) years of experience', authorized: 'No', worked: 'Yes', source: 'Indeed', license: 'Texas' },
    async change(page) {
      for (const [k, v] of Object.entries({ education: "Bachelor's Degree", years: 'Two (2) to less than four (4) years of experience', authorized: 'No', worked: 'Yes' })) await tick(page, k, v);
      await retype(page, '#license', 'Texas');
      await choose(page, 'source', 'Indeed');
    },
    async human(page) { await person(page); await this.change(page); },
    async steps(tab) { await this.change(tab.page); await tab.settle(); await tab.fill(); },
  },
  {
    // A disability of one's own is not the disability of a veteran: whoever says "yes" here claims points he has no right to.
    name: "NEOGOV — veterans' preference, asked of an applicant with a disability who never served", url: URL,
    page: page(`${question('claim', "Are you claiming veterans' preference points?", { of: POINTS })}${question('status', "Veterans' Preference Status", { of: STATUS })}`),
    profile: { diversity: { disabilityStatus: 'Yes, I have a disability, or have had one in the past', veteranStatus: 'I am not a veteran' } },
    expect: { claim: oneOf('', POINTS[0]), status: oneOf('', STATUS[3]), education: "Master's Degree" }, blank,
    async human(page) { await person(page); await tick(page, 'claim', POINTS[0]); await tick(page, 'status', STATUS[3]); },
  },
];
