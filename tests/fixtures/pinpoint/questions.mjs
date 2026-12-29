import { UPLOAD, choose, pinpointPage } from './_pinpoint.mjs';

/**
 * Pinpoint's employer questions: yes/no pairs inside one big "3. Questions"
 * fieldset, menus, a date split over three menus, and follow-ups that appear
 * after their parent question was answered.
 */
const questions = {
  authorized: { title: 'Are you legally authorized to work in the United States?', type: 'boolean' },
  sponsorship: { title: 'If hired, would you require us to initiate or continue sponsorship at any point during your employment?', type: 'boolean' },
  adult: { title: 'Are you 18 years of age or older?', type: 'boolean' },
  citizen: { title: 'Eligibility for this role is restricted to U.S. citizens. Do you meet this requirement?', type: 'boolean' },
  relocate: { title: 'Are you willing to relocate?', type: 'boolean' },
  highschool: { title: 'Have you graduated from high school or obtained an equivalent credential (such as a GED)?', type: 'boolean' },
  before: { title: 'Have you ever been employed with Acme?', type: 'boolean' },
  when: { title: 'When were you employed with Acme?', type: 'short', parent: ['before', true] },
  family: { title: 'Do you have any family members/friends who are currently employed by Acme?', type: 'boolean' },
  screen: { title: 'If extended a job offer, are you willing to submit to a detailed background check and drug screen?', type: 'boolean' },
  start: { title: 'What date would you be available for employment?', type: 'date' },
  notice: { title: 'What is your notice period?', type: 'single', options: ['Immediate', '2 weeks', '1 month', 'Between 1 and 2 months', 'More than 2 months'], required: false },
  salary: { title: 'What are your salary expectations for this role?', type: 'long' },
  monthly: { title: 'What is your expected monthly gross compensation level?', type: 'short' },
  sqlYears: { title: 'How many years of SQL experience do you have?', type: 'multi', options: ['0-1', '2-5', '5+'] },
  federal: { title: 'How many years of experience do you have working with federal agencies?', type: 'number' },
  knows: { title: 'Know someone at Acme? Please type their name!', type: 'long', required: false },
  signature: { title: 'By typing my full name, I confirm that the information provided is accurate and complete to the best of my knowledge.', type: 'long' },
};
const index = (key) => Object.keys(questions).indexOf(key);
const answer = (key) => `#application_form_application_answers_attributes_${index(key)}`;

export default {
  name: "Pinpoint — the employer's own questions",
  url: 'https://acme.pinpointhq.com/en/postings/0a1b2c3d-7777-4222-8333-444455556666/applications/new',
  page: () => pinpointPage({ questions, monitoring: {
    Disability: ['Yes', 'No', 'Prefer Not To Say'],
    // The list of a British employer: no plain "Asian", so nothing here can be chosen from what the profile says.
    Ethnicity: ['White British', 'White Irish', 'Black British', 'Black African', 'Black Caribbean', 'Black and White African', 'Asian and White', 'Chinese', 'Bangladeshi', 'Indian', 'Pakistani', 'Other Ethnicity'],
    'Sexual Orientation': ['Bisexual', 'Gay', 'Heterosexual', 'Lesbian', 'Prefer not to say'],
  } }),
  routes: UPLOAD,
  expect: {
    authorized: 'true', sponsorship: 'false', adult: 'true', citizen: 'true', relocate: 'false', highschool: 'true',
    before: (v) => v === '' || v === 'false',
    start: '2027-3-15', notice: '2 weeks', salary: /110,?000/,
    // 110,000 a year is about 9,167 a month; the yearly figure is a wrong answer here.
    monthly: (v) => v === '' || /^\D*9,?1\d\d/.test(v),
    Disability: 'No', 'Sexual Orientation': 'Heterosexual',
  },
  blank: ['when', 'family', 'screen', 'sqlYears', 'federal', 'knows', 'signature', 'Ethnicity', 'consent'],
  async human(page) {
    for (const [n, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com']]) { await page.click(`#application_form_application_${n}`); await page.keyboard.type(text); }
    for (const [key, value] of [['authorized', true], ['sponsorship', false], ['adult', true], ['citizen', true], ['relocate', false], ['highschool', true], ['before', false]]) await page.click(`${answer(key)}_boolean_answer_${value}`);
    for (const [part, value] of [[3, '15'], [2, '3'], [1, '2027']]) await page.select(`${answer('start')}_date_answer_${part}i`, value);
    await choose(page, `#question-${index('notice')}`, '2 weeks');
    for (const [key, text] of [['salary', '110,000 USD per year'], ['monthly', '9,167 USD']]) { await page.click(`${answer(key)}_text_answer`); await page.keyboard.type(text); }
    await choose(page, '#monitoring-0', 'No');
    await choose(page, '#monitoring-2', 'Heterosexual');
  },
};
