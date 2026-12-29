import { ashby, mustList, system } from './_form.mjs';

/**
 * The questions nearly every Ashby form starts with. The awkward parts: Yes/No
 * questions are two buttons next to a checkbox that is never shown, "Autofill
 * from resume" is a second file box above the form, and the phone box may be
 * followed by a text-message consent.
 */
const questions = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
  { key: 'phone', type: 'phone', title: 'Phone Number', want: /512.?555.?0143/, enter: '512-555-0143', smsConsent: 'smsConsent' },
  system('resume', { type: 'file', title: 'Resume', want: 'Jordan_Testwell_Resume.pdf' }),
  { key: 'linkedin', type: 'url', title: 'LinkedIn Profile', want: 'https://www.linkedin.com/in/jordan-testwell-example' },
  system('location', { type: 'location', title: 'Where are you currently located?', want: 'Austin, Texas, United States' }),
  { key: 'company', type: 'text', title: 'Current/Most Recent Company Name', want: 'Northwind Analytics' },
  { key: 'jobTitle', type: 'text', title: 'Current/Most Recent Job Title', want: 'Senior Data Analyst' },
  { key: 'authorized', type: 'yesno', title: 'Are you authorized to work in the country where the job is located?', want: true },
  { key: 'sponsorship', type: 'yesno', title: 'Will you now or in the future require sponsorship for employment visa status in this country?', description: 'We may be able to support a visa, depending on the role.', want: false },
  { key: 'office', type: 'yesno', title: 'Are you able to come to our office three days per week?' },
  { key: 'pronouns', type: 'text', title: 'What are your pronouns? (Optional)', required: false, want: 'They/them' },
  { key: 'truthful', type: 'checks', title: 'Applicant statement', options: ['I certify that everything in this application is true and complete.'] },
];

const NOT = ' (Not Hispanic or Latino)';
const survey = [
  system('gender', { type: 'select', title: 'Gender', description: 'Input gender', required: false, options: ['Male', 'Female', 'Decline to self-identify'], want: 'Female' }),
  system('race', { type: 'select', title: 'Race', description: 'Hispanic or Latino - A person of Cuban, Mexican, Puerto Rican or other Spanish culture. White - A person having origins in Europe or the Middle East.', required: false,
    options: ['Hispanic or Latino', `White${NOT}`, `Black or African American${NOT}`, `Native Hawaiian or Other Pacific Islander${NOT}`, `Asian${NOT}`, `American Indian or Alaska Native${NOT}`, `Two or More Races${NOT}`, 'Decline to self-identify'], want: `Asian${NOT}` }),
  system('veteran', { type: 'select', title: 'Veteran Status', description: 'A "protected veteran" served in the military of the United States.', required: false,
    options: ['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'I decline to self-identify for protected veteran status'], want: 'I am not a protected veteran' }),
];

export default ashby({ name: 'Ashby — standard application', questions, survey, extra: { steps: mustList(/office three days/) } });
