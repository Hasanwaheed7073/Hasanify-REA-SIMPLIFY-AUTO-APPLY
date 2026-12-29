import { PERSONAL, RESUME_FIELD, UPLOADS, field, person, url, workablePage } from './_workable.mjs';

/** A usual Workable form, opened from the applicant's own town: text boxes, resume, cover letter, yes/no answers, a dropdown and a checkbox group. */
export default {
  name: 'Workable — standard application',
  url,
  page: workablePage([
    PERSONAL,
    { name: 'Profile', fields: [RESUME_FIELD, field.text('linkedin', 'CA_43311', 'LinkedIn')] },
    { name: 'Details', fields: [
      field.paragraph('coverLetter', 'cover_letter', 'Cover letter', { required: false, maxLength: 200000 }),
      field.dropdown('source', 'CA_6216', 'How did you hear about this job?', ['Bright Harbor careers site', 'LinkedIn', 'Other job board', 'Referral', 'Career fair or company event', 'Other'], { required: false }),
      field.dropdown('notice', 'CA_10627', 'Notice period / availability', ['Available immediately', ' 1 week', ' 2 weeks', ' 3 weeks', ' 1 month', ' 2 months', ' 3 months or more'], { required: false }),
      field.boolean('eligible', 'QA_13027465', 'Are you eligible to work in the United States?'),
      field.boolean('needsSponsorship', 'QA_13027466', 'Will you now or in the future need visa sponsorship to work in the United States?'),
      field.boolean('truthful', 'QA_13027470', 'Can you confirm that everything in this application is true and your own?'),
      field.multiple('experienced', 'QA_12936451', 'Are you experienced in the following? (Check all that apply)', ['A/B testing', 'Conversion funnels', 'Presenting data to clients']),
      field.number('salary', 'QA_13027471', 'What is your desired salary requirement?'),
    ] },
  ]),
  routes: UPLOADS,
  expect: {
    firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', address: /Austin, (Texas|TX)/, resume: 'Jordan_Testwell_Resume.pdf',
    linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', coverLetter: /^$|^Dear Hiring Team/, source: 'LinkedIn', notice: '2 weeks', eligible: 'true', needsSponsorship: 'false', salary: '110,000',
  },
  blank: ['truthful', 'city', 'postcode', 'country'], // a declaration, and three boxes no person can see
  human: async (page) => {
    const me = person(page);
    await me.personal(); await me.attach('resume'); await me.type('CA_43311', 'https://www.linkedin.com/in/jordan-testwell-example');
    await me.choose('CA_6216', 'LinkedIn'); await me.choose('CA_10627', '2 weeks'); await me.yesNo('QA_13027465', true); await me.yesNo('QA_13027466', false);
    await me.tick('QA_12936451', 'A/B testing'); await me.type('QA_13027471', '110000');
  },
};
