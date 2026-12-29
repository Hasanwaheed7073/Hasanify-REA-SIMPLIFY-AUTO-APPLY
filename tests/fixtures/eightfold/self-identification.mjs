/**
 * Eightfold — voluntary self-identification. Gender is a row of radio buttons
 * that all carry the attribute "readonly" (it has no meaning on a radio button:
 * a person clicks them like any other). Veteran and disability are plain lists
 * of Yes/No, while the applicant's profile holds whole sentences.
 */
import { form, answer } from './_page.mjs';

const sections = [{ title: 'Position Specific Questions', questions: [
  { key: 'gender', id: 'q_appGender', label: 'Gender', type: 'radio', options: ['Decline to Self Identify', 'Male', 'Female', 'N/A', 'Opt Out', 'None'], required: true, note: 'Answering is voluntary. The answers are kept apart from the rest of the application.' },
  { key: 'ethnicity', id: 'q_ethnicity', label: 'Ethnicity', type: 'select', options: ['White', 'Prefer not to say', 'Black or African American', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'Asian', 'American Indian or Alaska Native', 'Two or More Races'], required: true },
  { key: 'veteran', id: 'q_veteranStatus', label: 'Are you a Protected Veteran?', type: 'select', options: ['No', 'Yes'], required: true },
  { key: 'disability', id: 'q_disabilityStatus', label: 'Voluntary Self-Identification of Disability', type: 'select', options: ['Yes', 'No', 'Prefer not to say'], required: true },
] }];
const values = { gender: 'Female', ethnicity: 'Asian', veteran: 'No', disability: 'No' };

export default {
  name: 'Eightfold — self-identification (radios marked readonly, sentences against Yes/No)',
  url: 'https://acme.eightfold.ai/careers/apply?pid=170000000004&domain=acme.com',
  page: form(sections),
  expect: values,
  human: (page) => answer(page, sections, values),
};
