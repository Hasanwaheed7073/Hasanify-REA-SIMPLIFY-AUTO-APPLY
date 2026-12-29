import { ashby, mustList, system } from './_form.mjs';

/**
 * Lists where several boxes may be ticked, a rating, and the employer's own
 * survey (many employers write one next to, or instead of, the official one).
 *
 * Ashby gives every checkbox of a list the text of its option as `name`: what
 * looks like the name of the question is only the first option.
 */
const NO_ANSWER = 'I prefer not to answer';
const person = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
];

const lists = {
  questions: [
    ...person,
    { key: 'source', type: 'checks', title: 'How did you hear about this opportunity? (select all that apply)', required: false, options: ['LinkedIn', 'Glassdoor', 'Acme blog', 'Acme employee', 'Conference or meetup'], want: ['LinkedIn'] },
    { key: 'industry', type: 'checks', title: 'Do you have a preference in industry?', options: ['Retail', 'Financial services', 'Healthcare', 'Public sector', 'No preference'] },
    { key: 'speaking', type: 'scale', title: 'How comfortable are you with public speaking?' },
    // Spanish is only conversational.
    { key: 'fluent', type: 'checks', title: 'Are you fluent in any of these languages?', description: 'We would like to learn more about the language skills of our applicants.', required: false, options: ['Arabic', 'French', 'German', 'Mandarin', 'Spanish', NO_ANSWER] },
    // The first option speaks of sponsorship, the question doesn't; and nobody told us where the applicant wants to be based.
    { key: 'contract', type: 'checks', title: 'Tick everything that applies to the main location of your work contract:', options: ['I can be based in the UK and do not need visa sponsorship', 'I want to be based in the UK but will need visa sponsorship', 'I can be based in Germany and do not need visa sponsorship', 'I want to be based in Germany but will need visa sponsorship'] },
  ],
  survey: [
    { key: 'age', type: 'select', title: 'What is your current age?', required: false, options: ['Under 30', '30-39', '40-49', '50-59', '60 or older', NO_ANSWER] },
    { key: 'gender', type: 'select', title: 'What is your gender identity?', required: false, options: ['Man', 'Woman', 'Non-Binary', 'Another gender identity', NO_ANSWER], want: 'Woman' },
    { key: 'orientation', type: 'checks', title: 'How do you identify your sexual orientation? Please select all that apply.', required: false, options: ['Bisexual', 'Lesbian', 'Gay', 'Queer', 'Heterosexual / straight', 'Other', NO_ANSWER], want: ['Heterosexual / straight'] },
    { key: 'ethnicity', type: 'checks', title: 'Which ethnicity(ies) do you identify with? Please select all that apply.', required: false, options: ['Asian or Asian American', 'Black or African American', 'Hispanic or Latine', 'White', 'Other', NO_ANSWER], want: ['Asian or Asian American'] },
    { key: 'veteranStatus', type: 'select', title: 'Veteran status', required: false, options: ['I am not a Veteran', 'Prefer not to disclose', 'Yes, I am a Veteran'], want: 'I am not a Veteran' },
    { key: 'disabilityStatus', type: 'select', title: 'Disability Status', required: false, options: ['I have a disability, or have had one in the past', 'I do not have a disability and have not had one in the past', 'I do not want to answer'], want: 'I do not have a disability and have not had one in the past' },
    // Not a veteran, no disability, and nothing known about the rest.
    { key: 'communities', type: 'checks', title: 'Which of the following communities do you belong to? Please select all that apply.', required: false, options: ['Veteran', 'Person with disability', 'Parent', 'Refugee or immigrant', NO_ANSWER] },
  ],
};

const wordings = [
  { key: 'gender', type: 'select', title: 'How would you describe your gender identity?', required: false, options: ['Male', 'Female', 'Non Binary', 'Other', NO_ANSWER], want: 'Female' },
  { key: 'transgender', type: 'select', title: 'Do you identify as transgender?', required: false, options: ['Yes', 'No', NO_ANSWER], want: 'No' },
  { key: 'orientation', type: 'select', title: 'What is your sexual orientation?', required: false, options: ['LGBTQIA+', 'Straight or Heterosexual', NO_ANSWER], want: 'Straight or Heterosexual' },
  // The profile says "Asian"; which of these it is, only the applicant knows.
  { key: 'ethnicity', type: 'checks', title: 'How would you describe your racial/ethnic background? (mark all that apply)', required: false, options: ['White or European', 'Southeast Asian', 'South Asian', 'East Asian', 'Middle Eastern or North African', 'Hispanic or Latinx', NO_ANSWER] },
  { key: 'veteran', type: 'select', title: 'Are you a veteran, or have you served in the military?', required: false, options: ['Yes', 'No', 'Not applicable', NO_ANSWER], want: 'No' },
  { key: 'disability', type: 'select', title: 'Do you identify as disabled, or as having a disability?', required: false, options: ['Yes', 'No', NO_ANSWER], want: 'No' },
];

export default [
  ashby({ name: 'Ashby — lists to tick, a rating and the employer\'s own survey', url: 'https://jobs.ashbyhq.com/acme/2f4a6c8e-1b3d-4f5a-8c7e-9d0b1a2c3e4f/application', ...lists, extra: { steps: mustList(/preference in industry/, /public speaking/) } }),
  ashby({ name: 'Ashby — employer\'s survey in other words', url: 'https://jobs.ashbyhq.com/acme/6b8d0f2a-3c5e-4a7b-9d1f-0e2c4a6b8d0f/application', questions: person, survey: wordings }),
];
