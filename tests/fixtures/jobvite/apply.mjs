import { ADDRESS, STANDARD, UPLOADS, jobvitePage, person, url } from './_jobvite.mjs';

const [first, last, email, phone] = STANDARD;

/** The first step as most companies set it up. Here it is the only one. */
export default {
  name: 'Jobvite — standard application',
  url,
  page: jobvitePage({ main: [
    first, last, ['preferred', 'Name', 'Preferred First Name'], ...ADDRESS, email, phone,
    ['years', 'Number', 'How many years of experience do you have for the position you are applying for?'],
    ['salary', 'Name', 'What are your base salary expectations for this role?'],
    ['source', 'DropDown', 'How did you hear about this position?', ['Bright Harbor Website', 'LinkedIn', 'Referral', 'Job Board', 'Agency', 'Career Fair', 'Other']],
    ['sourceDetail', 'Name', 'If you selected Referral, Career Fair, or Other, please list your source', undefined, { required: false }],
    ['referredBy', 'Name', 'If referred by a Bright Harbor employee, please provide their full name and explain how you know them.', undefined, { required: false }],
  ] }),
  routes: UPLOADS,
  expect: {
    resume: 'Jordan_Testwell_Resume.pdf', firstName: 'Jordan', lastName: 'Testwell', preferred: 'Jo', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
    address: '1200 Barton Springs Rd', address2: 'Apt 4B', city: 'Austin', state: 'Texas', postalCode: '78704', country: 'United States',
    years: /^$|^[89]$/, // all of the applicant's work was in this job, so the total is right; blank is fine too
    salary: /110.?000/, source: 'LinkedIn',
  },
  blank: ['sourceDetail', 'referredBy'],
  human: async (page) => {
    const me = person(page);
    await me.standard();
    await me.type('preferred', 'Jo'); await me.type('address', '1200 Barton Springs Rd'); await me.type('address2', 'Apt 4B'); await me.type('city', 'Austin');
    await me.choose('state', 'Texas'); await me.type('postalCode', '78704'); await me.choose('country', 'United States');
    await me.type('years', '8'); await me.type('salary', '$110,000'); await me.choose('source', 'LinkedIn');
  },
};
