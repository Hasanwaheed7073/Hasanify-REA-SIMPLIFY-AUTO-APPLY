import { ADDITIONAL, CONSENT, EEO, STANDARD, card, leverPage, parseResume, person, searchLocations, url } from './_lever.mjs';

/** The form most companies on Lever use: standard fields, one card of questions, the built-in U.S. survey. */
export default {
  name: 'Lever — standard application',
  url,
  page: leverPage(
    STANDARD.replace('<ul>', '<ul><li class="application-question" data-qa="opportunity-location-question"><div class="application-label">Which location are you applying for?</div><div class="application-field"><div class="application-dropdown"><select name="opportunityLocationId" class="opportunity-location" data-qa="opportunity-location-select"><option value="">Select...</option><option value="4272854c">Denver, CO</option><option value="65f5e6fd">Chicago, IL</option></select></div></div></li>'),
    card('Application questions', '1a', [
      ['authorized', 'multiple-choice', 'Are you legally authorized to work in the country for which you are applying?', ['Yes', 'No']],
      ['sponsorship', 'multiple-choice', 'Will you now or in the future require sponsorship for employment visa status (e.g., H-1B)?', ['Yes', 'No']],
      ['source', 'multiple-select', 'How did you hear about Bright Harbor?', ['Company website', 'LinkedIn', 'Friend or colleague', 'Event', 'Other']],
      ['notice', 'text', 'What is your notice period?'],
      ['salary', 'text', 'What are your salary expectations?', [], { required: false }],
      ['why', 'textarea', 'What excites you about building software for seaports?'],
    ]),
    ADDITIONAL, EEO, CONSENT,
  ),
  // The test resume is an empty PDF, so the site reports "Couldn't auto-read resume." and changes nothing.
  routes: { '/searchLocations': searchLocations, '/parseResume': parseResume(null) },
  expect: {
    resume: 'Jordan_Testwell_Resume.pdf', name: /^Jordan (Lee )?Testwell$/, pronouns: 'They/them', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
    location: 'Austin, TX, USA', selectedLocation: /"name":"Austin, TX, USA"/, org: 'Northwind Analytics',
    'urls[LinkedIn]': 'https://www.linkedin.com/in/jordan-testwell-example', 'urls[Twitter]': 'https://x.com/jordan_testwell_ex', 'urls[GitHub]': 'https://github.com/jordan-testwell-example',
    'urls[Portfolio]': 'https://portfolio.example.com/jordan', 'urls[Other]': 'https://jordan.example.com',
    authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', notice: '2 weeks', salary: /110.?000/,
    comments: /^$|^Dear Hiring Team/, // the box invites a cover letter: either is fine
    'eeo[gender]': 'Female', 'eeo[race]': 'Asian (Not Hispanic or Latino)', 'eeo[veteran]': 'I am not a veteran',
    'consent[marketing]': '0', // only the hidden default: the box itself stays unticked
  },
  blank: ['opportunityLocationId', 'why'], // neither office is in Austin; the essay is the applicant's
  human: async (page) => {
    const me = person(page);
    await me.attachResume();
    await page.waitForFunction(() => document.querySelector('.resume-upload-failure').style.display !== 'none');
    await me.type('name', 'Jordan Testwell'); await me.tick('pronouns', 'They/them'); await me.type('email', 'jordan.testwell@example.com'); await me.type('phone', '512-555-0143');
    await me.location('Austin', 'Austin, TX, USA'); await me.type('org', 'Northwind Analytics');
    await me.type('urls[LinkedIn]', 'https://www.linkedin.com/in/jordan-testwell-example'); await me.type('urls[Twitter]', 'https://x.com/jordan_testwell_ex'); await me.type('urls[GitHub]', 'https://github.com/jordan-testwell-example');
    await me.type('urls[Portfolio]', 'https://portfolio.example.com/jordan'); await me.type('urls[Other]', 'https://jordan.example.com');
    await me.tick('authorized', 'Yes'); await me.tick('sponsorship', 'No'); await me.tick('source', 'LinkedIn'); await me.type('notice', '2 weeks'); await me.type('salary', '$110,000');
    await me.choose('eeo[gender]', 'Female'); await me.choose('eeo[race]', 'Asian (Not Hispanic or Latino)'); await me.choose('eeo[veteran]', 'I am not a veteran');
  },
};
