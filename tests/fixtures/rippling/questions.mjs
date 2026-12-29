/**
 * The employer's own questions on Rippling. Their words stand in a paragraph above the field and nothing
 * ties the two together: a dropdown calls itself "Select", radios and checkboxes are drawn blocks
 * (role="radio", role="checkbox") around an aria-hidden input that ignores clicks.
 */
import { mustList } from '../ashby/_form.mjs';
import { rippling } from './_form.mjs';

const YES_NO = ['Yes', 'No'];

export default [
  rippling({
    name: 'Rippling — radio, checkbox and scale questions',
    questions: [
      { key: 'authorized', type: 'radio', title: 'Are you legally authorized to work in the United States on a full-time basis?', options: YES_NO, want: 'Yes' },
      { key: 'sponsorship', type: 'checks', title: 'Do you now or in the future require visa sponsorship to continue working in the US?', options: YES_NO, want: 'No' },
      { key: 'source', type: 'radio', title: 'How did you hear about Acme?', options: ['LinkedIn', 'Indeed', 'Glassdoor', 'Acme website', 'Employee referral'], want: 'LinkedIn' },
      { key: 'commute', type: 'radio', title: 'Are you able to reliably commute to our Tampa, FL location?', options: YES_NO, want: (v) => !v || v === 'No', enter: 'No' },
      { key: 'travel', type: 'scale', title: 'Are you willing to travel frequently out of state for this position?' },
      { key: 'privacy', type: 'checks', title: 'Please confirm that you have read our Privacy Policy.', options: ['I agree to the Privacy Policy'] },
    ],
    extra: { steps: mustList(/travel frequently/) },
  }),
  rippling({
    name: 'Rippling — dropdown, date and text questions, survey',
    survey: true,
    questions: [
      { key: 'eligible', type: 'dropdown', title: 'Are you currently eligible to work in the US?', options: YES_NO, want: 'Yes' },
      { key: 'residency', type: 'dropdown', title: 'Current US Residency Status: please select your current residency status in the United States:', options: ['U.S. Citizen', 'Permanent Resident', 'Visa holder', 'Other'], want: 'U.S. Citizen' },
      { key: 'clearance', type: 'dropdown', title: 'What is your current Security Clearance level?', options: ['None', 'Public Trust', 'Secret', 'Top Secret', 'TS/SCI'], want: 'None' },
      { key: 'employed', type: 'dropdown', title: 'Have you ever been employed by Acme before?', options: YES_NO, want: (v) => !v || v === 'No', enter: 'No' },
      { key: 'employedDetails', type: 'text', title: 'If yes, please provide the dates of employment and the position(s) held.', required: false },
      { key: 'salary', type: 'text', max: 15, title: 'What is your salary expectation?', want: /110,?000/, enter: '110000' },
      { key: 'located', type: 'text', title: 'Where are you currently located? (City, State/Province, & Country)', want: /^Austin, (Texas|TX),? (United States|USA?)/, enter: 'Austin, TX, USA' },
      { key: 'start', type: 'date', title: 'What date are you available to start?', want: '2027-03-15' },
      { key: 'success', type: 'long', title: 'What three things do you need to be successful at work?', description: "There's no right or perfect answer here." },
    ],
  }),
];
