import { ashby, system } from './_form.mjs';

/**
 * Employer questions with Ashby's other controls: the date picker, menus of
 * more than eight options (an autocomplete), lists of radios, number and long
 * text boxes. Wordings are modelled on real forms.
 */
const COUNTRIES = ['Argentina', 'Australia', 'Brazil', 'Canada', 'France', 'Germany', 'India', 'Ireland', 'Mexico', 'Portugal', 'Singapore', 'Spain', 'United Kingdom', 'United States', 'United States Minor Outlying Islands'];
const person = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
];

const facts = [
  ...person,
  { key: 'preferred', type: 'text', title: 'Preferred First & Last Name', want: 'Jo Testwell' },
  { key: 'notice', type: 'select', title: 'What is your notice period?', options: ['Available immediately', '1-2 weeks', '3-4 weeks', 'More than 4 weeks'], want: '1-2 weeks' },
  { key: 'country', type: 'select', title: 'Select your country of employment', options: COUNTRIES, want: 'United States' },
  { key: 'source', type: 'select', title: 'How did you first learn about Acme or this role?', description: 'Please choose the option that fits best.', options: ['Conference or event', 'Employee referral', 'Friend', 'GitHub', 'Glassdoor', 'Google search', 'LinkedIn', 'Newsletter', 'Podcast', 'University career center', 'Other'], want: 'LinkedIn' },
  { key: 'clearance', type: 'select', title: 'What is the highest level of security clearance you hold?', description: 'Only select a clearance that is currently active.', options: ['None', 'Public Trust', 'Confidential', 'Secret', 'Top Secret', 'Top Secret / SCI', 'DOE L', 'DOE Q', 'Prefer to discuss later'], want: 'None' },
  { key: 'pay', type: 'number', title: 'What is your desired base salary (USD)?', want: '110000' },
  { key: 'years', type: 'text', title: 'How many years of professional experience do you have?', want: /^(7|8|9)\b/, enter: '8' },
  { key: 'degree', type: 'select', title: 'What is the highest degree you have completed?', options: ['High school', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate'], want: "Master's degree" },
  { key: 'start', type: 'date', title: 'When can you start a new role?', want: '2027-03-15', enter: '03/15/2027' },
];

/** Nothing here can be answered from the applicant's profile: every automatic entry is a wrong answer. */
const forTheApplicant = [
  ...person,
  { key: 'leaving', type: 'longtext', title: 'Why are you considering leaving your most recent or current position?' },
  { key: 'hours', type: 'longtext', title: 'We are a distributed company. What are your preferred working hours?' },
  { key: 'visaDetails', type: 'longtext', required: false, title: 'If yes, please provide details regarding your current visa status and future sponsorship needs' },
  { key: 'otherCitizenship', type: 'select', required: false, options: COUNTRIES, title: 'Do you hold citizenship in, or a valid passport issued by, any country other than your primary country of citizenship? If yes, please select it below. Otherwise, skip.' },
  { key: 'proudest', type: 'longtext', title: 'Describe the project in your current role that you are proudest of.', description: 'Please include what made it difficult and how you measured success.' },
  { key: 'referrer', type: 'text', required: false, title: 'If an employee referred you, what is their name?' },
];

export default [
  ashby({ name: 'Ashby — questions the profile answers', url: 'https://jobs.ashbyhq.com/acme/9b0e6c0a-55f3-4d0b-8a4a-0c8f3f3c9f10/application', questions: facts }),
  ashby({ name: 'Ashby — questions only the applicant can answer', url: 'https://jobs.ashbyhq.com/acme/1d2a7b6e-2c55-4f8e-9c33-7a1f0b9d4e21/application', questions: forTheApplicant }),
];
