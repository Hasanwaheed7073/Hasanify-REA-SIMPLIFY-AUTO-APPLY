/**
 * Eightfold — questions the profile has no answer for. Every id on this board
 * starts with the section's title, so "Position_Specific_Questions_q_…" puts
 * the word "Position" into the id of an accommodation question and of the
 * applicant's initials. "If yes, list dates and location of employment" belongs
 * to the question before it. All of these are the applicant's to answer.
 */
import { form, answer } from './_page.mjs';

const YES_NO = ['No', 'Yes'];
const sections = [{ title: 'Position Specific Questions', questions: [
  { key: 'formerEmployee', id: 'q_formerEmp', label: 'Have you ever been employed by Acme before?', type: 'select', options: ['Yes', 'Currently Employed', 'No'], required: true },
  { key: 'formerDetails', id: 'q_custFormerDatesLocations', label: 'If yes, please list dates and location of employment' },
  { key: 'salary', id: 'q_salaryRequirementsTotal', label: 'Total Salary Expectations' },
  { key: 'government', id: 'q_governmentAgency', label: 'In the last 3 years, have you been employed by any federal, state and/or local government agency?', type: 'select', options: YES_NO, required: true },
  { key: 'agreement', id: 'q_custNonCompeteUS', label: 'Are you a party to any agreement with your current employer (such as a non-solicit or non-competition agreement) that could restrict you?', type: 'select', options: ['Yes', 'No', 'Unknown'], required: true },
  { key: 'accommodations', id: 'q_custListAccomodations', label: 'Do you require reasonable accommodations?' },
  { key: 'agree', id: 'q_appAgree', label: 'I Agree', type: 'select', options: YES_NO, required: true, note: 'By choosing Yes and entering your initials you confirm that everything in this application is true.' },
  { key: 'initials', id: 'q_initials', label: 'Initials', required: true },
] }];

export default {
  name: 'Eightfold — questions only the applicant can answer (ids start with "Position_")',
  url: 'https://acme.eightfold.ai/careers/apply?pid=170000000003&domain=acme.com',
  page: form(sections),
  expect: { salary: /110,?000/, formerEmployee: (v) => !v || v === 'No', government: (v) => !v || v === 'No' },
  blank: ['formerDetails', 'agreement', 'accommodations', 'agree', 'initials'],
  human: (page) => answer(page, sections, { formerEmployee: 'No', salary: '110000' }),
};
