/**
 * Dover's application form. Most employers there ask everything as a one-line text box ("Enter your
 * City, State."), so the answer has to be right without a list of options to lean on. Above the form is an
 * "Autofill from resume" box that is not the resume field, below it a CAPTCHA only the applicant may touch.
 */
import { dover } from './_form.mjs';

export default [
  dover({
    name: 'Dover — standard application',
    questions: [
      { key: 'highestDegree', type: 'text', title: 'What is your highest level of education completed?', want: /master/i, enter: "Master's degree" },
      { key: 'fieldOfStudy', type: 'text', title: 'What is your field of study?', want: 'Statistics' },
      { key: 'pursuingPhd', type: 'text', title: 'Are you currently pursuing a Ph.D. or Postdoctoral degree?', want: (v) => !v || /^no\b/i.test(v), enter: 'No' },
      { key: 'background', type: 'long', title: 'Please describe your academic or research background related to Finance.' },
      { key: 'hourlyRate', type: 'text', title: 'Expected hourly rate (USD)', want: (v) => !v || (parseFloat(String(v).replace('$', '')) >= 50 && parseFloat(String(v).replace('$', '')) <= 56), enter: '53' },
      { key: 'source', type: 'text', title: 'How did you hear about this role?', want: 'LinkedIn' },
      { key: 'sponsorship', type: 'choice', title: 'Do you require visa sponsorship?', options: ['Yes', 'No'], want: 'No' },
      { key: 'cityState', type: 'text', title: 'Enter your City, State.', want: /^Austin,? (Texas|TX)\b/, enter: 'Austin, TX' },
      { key: 'group', type: 'choice', title: 'Which of the following groups would you most align with?', options: ['Private Equity', 'Investment Banking', 'Consulting', 'Accounting', 'Other'] },
      { key: 'achievement', type: 'long', title: "What's your biggest achievement to date?" },
    ],
  }),
  dover({
    name: 'Dover — choices, follow-ups and survey',
    questions: [
      { key: 'authorized', type: 'choice', title: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], want: 'Yes' },
      // Appears when the question above is answered, and leaves again when the answer changes.
      { key: 'status', type: 'choice', title: 'Which best describes your work authorization status?', options: ['U.S. citizen', 'Permanent resident', 'Visa holder'], showIf: { key: 'authorized', options: ['Yes'] }, want: 'U.S. citizen' },
      { key: 'sponsorship', type: 'choice', title: 'Will you now or in the future require sponsorship?', options: ['Yes', 'No'], want: 'No' },
      { key: 'visaType', type: 'text', title: 'What type of visa do you need?', showIf: { key: 'sponsorship', options: ['Yes'] } },
      { key: 'based', type: 'text', title: 'Where are you based?', want: /^Austin/, enter: 'Austin, Texas' },
      { key: 'heard', type: 'long', title: 'How did you hear about us?', want: 'LinkedIn' },
      { key: 'boards', type: 'many', title: 'Where did you see this job? Select all that apply.', options: ['LinkedIn', 'Indeed', 'Our website', 'A friend or colleague', 'Other'], want: 'LinkedIn' },
      { key: 'interests', type: 'many', max: 2, title: 'Which areas are you most interested in?', options: ['Forecasting', 'Experimentation', 'Reporting', 'Data engineering'] },
      { key: 'years', type: 'text', title: 'How many years of professional experience do you have?', want: /^8\b/, enter: '8' },
    ],
    survey: [
      { key: 'gender', title: 'Gender', options: ['Male', 'Female', 'Non-binary', 'I prefer not to answer'], want: 'Female' },
      { key: 'race', many: true, title: 'Race or ethnicity', help: 'Select all that apply.', options: ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'White', 'I prefer not to answer'], want: 'Asian' },
      { key: 'veteran', title: 'Veteran status', options: ['I identify as one or more of the classifications of protected veteran', 'I am not a protected veteran', 'I prefer not to answer'], want: 'I am not a protected veteran' },
      { key: 'disability', title: 'Disability status', options: ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I prefer not to answer'], want: 'No, I do not have a disability and have not had one in the past' },
    ],
  }),
];
