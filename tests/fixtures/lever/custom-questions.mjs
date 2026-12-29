import { SHORT, card, leverPage, person, url } from './_lever.mjs';

/** Question cards seen on public Lever forms: same control types, option lists and way of asking, other company. */
const me = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com' };
const start = async (page) => { const p = person(page); await p.type('name', 'Jordan Testwell'); await p.type('email', 'jordan.testwell@example.com'); return p; };

const STATES = ['Armed Forces (the) Americas', 'Alberta', 'Alaska', 'Alabama', 'Arkansas', 'Arizona', 'British Columbia', 'California', 'Colorado', 'Dist. Of Columbia', 'Kansas', 'New Mexico', 'Tennessee', 'Texas', 'Utah', 'West Virginia', 'Foreign Countries'];
const COUNTRIES = ['USA', 'AFG', 'ALB', 'DZA', 'ASM', 'AUS', 'AUT', 'CAN', 'GBR', 'IND', 'MEX', 'UMI', 'VIR'];

export default [
  {
    name: 'Lever — current address asked piece by piece',
    url,
    page: leverPage(SHORT, card('Current address', '2a', [
      ['street', 'text', 'Current Street Address'],
      ['city', 'text', 'Current Address (City)'],
      ['state', 'dropdown', 'Current Address (State)', STATES],
      ['province', 'text', 'Current Address (Province - if applicable)', [], { required: false }],
      ['zip', 'text', 'Current Address (Postal Code)'],
      ['country', 'dropdown', 'Current Address (Country)', COUNTRIES],
    ])),
    expect: { ...me, street: /^1200 Barton Springs Rd/, city: 'Austin', state: 'Texas', zip: '78704', country: 'USA' },
    blank: ['province'],
    human: async (page) => {
      const p = await start(page);
      await p.type('street', '1200 Barton Springs Rd, Apt 4B'); await p.type('city', 'Austin'); await p.choose('state', 'Texas'); await p.type('zip', '78704'); await p.choose('country', 'USA');
    },
  },
  {
    name: 'Lever — eligibility card',
    url,
    page: leverPage(SHORT, card('A few quick questions', '2b', [
      ['firstHeard', 'dropdown', 'Where did you first hear about this job?', ['Award announcement', 'LinkedIn - Job Posting', 'LinkedIn - Company Post', 'LinkedIn - Employee Post', 'Glassdoor', 'Indeed', 'Google', 'Our engineering blog', 'Conference', 'Other']],
      ['rightToWork', 'multiple-choice', 'Do you have the unrestricted right to work in the United States?', ['Yes', 'No']],
      ['adult', 'dropdown', 'Are you over the age of 18?', ['Yes', 'No']],
      ['nyc', 'multiple-choice', 'Are you located in the NYC area?', ['Yes', 'No']],
      ['california', 'dropdown', 'Are you a resident of California?', ['Yes', 'No']],
      ['clearance', 'multiple-choice', 'Do you currently hold an active US security clearance?', ['Yes', 'No']],
      ['years', 'dropdown', 'How many years of relevant, post college work experience do you have?', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10+']],
      ['ageRange', 'multiple-choice', 'What is your age range?', ['17 or younger', '18-20', '21-29', '30-39', '40-49', '50-59', '60 or older', 'Prefer not to answer'], { required: false }],
      ['notetaker', 'multiple-choice', 'We may use AI notetakers to transcribe interviews. Your decision to opt in or out will not impact your candidacy.', ['Yes, I consent', 'No, I do not consent']],
    ])),
    expect: { ...me, firstHeard: /^LinkedIn - /, rightToWork: 'Yes', adult: 'Yes', nyc: 'No', california: 'No', clearance: 'No', years: '8' },
    blank: ['ageRange', 'notetaker'], // the profile does not hold an age; the consent is the applicant's
    human: async (page) => {
      const p = await start(page);
      await p.choose('firstHeard', 'LinkedIn - Job Posting'); await p.tick('rightToWork', 'Yes'); await p.choose('adult', 'Yes'); await p.tick('nyc', 'No'); await p.choose('california', 'No'); await p.tick('clearance', 'No'); await p.choose('years', '8');
    },
  },
  {
    name: 'Lever — open questions that only sound like something in the profile',
    url,
    page: leverPage(SHORT, card('About you', '2c', [
      ['callYou', 'text', 'Preferred Name | What would you like us to call you?', [], { required: false }],
      ['pronounce', 'text', 'Name Pronunciation | How do you pronounce your name?', [], { required: false }],
      ['fullPreferred', 'textarea', 'What is your preferred first name and last name? If your legal first and last name is your preferred name, you do not need to respond.', [], { required: false }],
      ['sponsor', 'textarea', 'Do you now or in the future require sponsorship to work in the United States?'],
      ['range', 'textarea', 'What is your expected compensation range?'],
      ['heard', 'textarea', 'How did you hear about us?', [], { required: false }],
      ['whichEvent', 'textarea', 'If you selected the university website, a job fair or an internal event as your source, please specify which one.', [], { required: false }],
      ['whichVisa', 'text', 'If no, what kind of visa or work permit allows you to work in these countries?', [], { required: false }],
      ['access', 'textarea', 'Please let us know if you have any access requirements or specific needs during the recruitment process. Bright Harbor is an inclusive employer and will support you at every stage.', [], { required: false }],
    ])),
    expect: { ...me, callYou: 'Jo', fullPreferred: /^(Jo Testwell)?$/, sponsor: /^No\b/, range: /110.?000/, heard: 'LinkedIn' },
    blank: ['pronounce', 'whichEvent', 'whichVisa', 'access'],
    human: async (page) => {
      const p = await start(page);
      await p.type('callYou', 'Jo'); await p.type('fullPreferred', 'Jo Testwell'); await p.type('sponsor', 'No'); await p.type('range', '$110,000'); await p.type('heard', 'LinkedIn');
    },
  },
];
