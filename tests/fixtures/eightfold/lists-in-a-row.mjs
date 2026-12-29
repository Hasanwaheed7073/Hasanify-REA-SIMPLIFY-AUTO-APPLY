/**
 * Eightfold — several lists directly after each other. A list opens 200 ms
 * after the click and the previous one stays on screen for 200 ms after its
 * option was taken, so for a moment the only options in the page belong to the
 * question before. The first page has just two such lists (on a real form
 * "authorized to work" ended up as No this way), the second one the questions
 * in the order of the real form.
 */
import { form, answer } from './_page.mjs';

const YES_NO = ['No', 'Yes'];
const list = (key, id, label, options = YES_NO) => ({ key, id: `q_${id}`, label, type: 'select', options, required: true });
const sentences = ['I am authorized to work in the US without visa sponsorship', 'I require visa sponsorship to work in the US'];
const salary = { key: 'salary', id: 'q_salaryRequirementsTotal', label: 'Total Salary Expectations', required: true };
const authorized = list('authorized', 'custWorkAuthUS1', 'Are you legally authorized to work in the United States?');
const sponsorship = list('sponsorship', 'sponsorshipUS', 'Do you now, or will you in the future, require sponsorship for employment visa status (e.g., H-1B visa status, etc.) to work legally in the United States?');

const page = (name, pid, questions, expect) => {
  const sections = [{ title: 'Position Specific Questions', questions }];
  return { name, url: `https://acme.eightfold.ai/careers/apply?pid=${pid}&domain=acme.com`, page: form(sections), expect, human: (p) => answer(p, sections, expect) };
};

export default [
  page('Eightfold — two yes/no lists after each other', 170000000002, [salary, authorized, sponsorship], { salary: '110000', authorized: 'Yes', sponsorship: 'No' }),
  page('Eightfold — lists in the order of the real form', 170000000006, [
    list('source', 'referralSource', 'How did you hear about this position?', ['Acme Careers Site', 'Agency', 'Career Fair', 'Employee Referral', 'Glassdoor', 'Indeed', 'Linkedin', 'Other']),
    list('degree', 'custHighEdu', 'Highest Degree Attained or Pursuing', ['Associates', 'Did Not Provide', 'Bachelors', 'Doctorate', 'GED', 'High School Diploma', 'Juris Doctor', 'Masters', 'MBA', 'Other', 'Trade School']),
    list('relocate', 'custWillingToRelo', 'Willing to relocate?'), salary, list('workAuthorization', 'custWorkAuthUS', 'Work Authorization-US', sentences), authorized, sponsorship,
  ], { source: 'Linkedin', degree: 'Masters', relocate: 'No', salary: '110000', workAuthorization: sentences[0], authorized: 'Yes', sponsorship: 'No' }),
];
