import { PERSONAL, RESUME_FIELD, UPLOADS, field, person, url, workablePage } from './_workable.mjs';

/** Company questions as found on public Workable forms (kinds, length, way of asking); only the company is another one. */
export default {
  name: 'Workable — company questions',
  url,
  page: workablePage([
    PERSONAL,
    { name: 'Profile', fields: [RESUME_FIELD, field.paragraph('github', 'CA_47143', 'Github profile')] },
    { name: 'Details', fields: [
      field.text('expectedSalary', 'CA_10626', 'Expected salary', { required: false }),
      field.text('authorized', 'CA_42240', "Are you legally authorized to work permanently in the country where you're applying for this position?"),
      field.boolean('withoutSponsorship', 'QA_13027467', 'Are you able to work in the U.S. WITHOUT any need for visa or employment sponsorship, now or in the future?'),
      field.boolean('residesInUs', 'QA_12930660', 'Do you reside in the United States?'),
      field.boolean('driversLicense', 'QA_9823543', "Do you have a valid driver's license?"),
      field.text('referredBy', 'QA_13027469', 'Were you referred to this role by a current employee? If so, by whom?'),
      field.number('yearsInOtherJob', 'QA_13027468', 'How many years experience do you have as a Product Marketing Manager?'),
      field.paragraph('teamLead', 'QA_12971227', 'Do you have at least 5 years of experience leading a team and directly managing people who reported to you? Please specify the number of direct reports.'),
      field.paragraph('essay', 'QA_13024467', 'Why Bright Harbor, and where would you make the biggest difference in this role? Write it yourself, in your own words. We read every answer.'),
    ] },
  ]),
  routes: UPLOADS,
  expect: {
    firstname: 'Jordan', phone: '+15125550143', github: 'https://github.com/jordan-testwell-example', expectedSalary: /110.?000/, authorized: /^Yes\b/, withoutSponsorship: 'true', residesInUs: 'true',
  },
  blank: ['driversLicense', 'referredBy', 'yearsInOtherJob', 'teamLead', 'essay'], // not in the profile, or the applicant's own words
  human: async (page) => {
    const me = person(page);
    await me.personal(); await me.attach('resume'); await me.type('CA_47143', 'https://github.com/jordan-testwell-example'); await me.type('CA_10626', '$110,000');
    await me.type('CA_42240', 'Yes'); await me.yesNo('QA_13027467', true); await me.yesNo('QA_12930660', true);
  },
};
