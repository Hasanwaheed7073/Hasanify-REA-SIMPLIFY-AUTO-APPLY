/**
 * Gem's ordinary application page: text boxes, a resume drop zone, and the employer's questions as
 * radio buttons and checkboxes. The radios have no name, no fieldset and no role, so nothing but the
 * layout says which of them belong together or what the question was.
 */
import { mustList } from '../ashby/_form.mjs';
import { gem, STANDARD } from './_form.mjs';

const YES_NO = ['Yes', 'No'];

export default [
  gem({
    name: 'Gem — standard application',
    questions: [
      ...STANDARD,
      { key: 'preferredName', type: 'text', title: 'Preferred Name', required: false, want: 'Jo' },
      { key: 'pronouns', type: 'text', title: 'Pronouns: What are your pronouns? (he/him, she/her, they/them, etc.)', required: false, want: /they\/them/i, enter: 'They/them' },
      { key: 'authorized', type: 'radio', title: 'Are you legally authorized to work in the U.S.?', options: YES_NO, want: 'Yes' },
      { key: 'sponsorship', type: 'radio', title: 'Will you now or in the future require visa sponsorship to work in the U.S.?', options: YES_NO, want: 'No' },
      { key: 'source', type: 'radio', title: 'How did you hear about this job?', options: ['LinkedIn', 'Glassdoor', 'Indeed', 'Company website', 'Employee referral', 'Other'], want: 'LinkedIn' },
      { key: 'sanDiego', type: 'radio', title: 'Do you reside in the San Diego, CA area?', options: YES_NO, want: 'No' },
      { key: 'hybrid', type: 'radio', title: 'Our office is hybrid. Are you able to come in three days per week?', options: YES_NO },
      { key: 'hybridDetails', type: 'long', title: 'If you answered no to the question above, please share more.', required: false },
      { key: 'website', type: 'long', title: 'Website', required: false, want: /jordan\.example\.com|portfolio\.example\.com/, enter: 'https://jordan.example.com' },
      { key: 'why', type: 'long', title: 'What excites you about joining Acme?' },
      { key: 'privacy', type: 'checks', title: 'Applicant privacy notice', options: ['I acknowledge that I have read the privacy notice'] },
    ],
    extra: { steps: mustList(/office is hybrid/, /What excites you/) },
  }),
  gem({
    name: 'Gem — "check all that apply"',
    questions: [
      ...STANDARD.slice(0, 5),
      { key: 'source', type: 'checks', title: 'How did you find this opportunity? : Please check all that apply.', options: ['Glassdoor', 'LinkedIn', 'Press release or news article', 'Referral', 'Acme careers website', 'Recruiter / Agency', 'Campus / University Recruiting', 'Other'], want: 'LinkedIn' },
      { key: 'tools', type: 'checks', title: 'Which of these have you used at work?', description: 'Select everything you have used in production.', options: ['Fivetran', 'Airflow', 'Looker', 'None of these'] },
      { key: 'updates', type: 'checks', title: 'Stay in touch', required: false, options: ['Yes, please email me about future jobs at Acme'] },
    ],
  }),
];
