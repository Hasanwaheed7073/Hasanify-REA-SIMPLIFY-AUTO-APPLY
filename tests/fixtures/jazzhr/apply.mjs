import { ADDRESS, CONTACT, RESUME_CHOICE, box, jazzPage, menu } from './_jazzhr.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * JazzHR's own optional questions (each employer switches them on or off) and
 * its equal-opportunity block with the signature line of the U.S. disability form.
 */
const CITIZEN = [['0', 'No answer'],
  { group: 'United States', options: [['10', 'I am a U.S. Citizen/Permanent Resident'], ['20', 'Non-citizen allowed to work for any employer'], ['30', 'Non-citizen allowed to work for current employer'], ['40', 'Non-citizen seeking work authorization']] },
  { group: 'Canada', options: [['60', 'I am a Canadian Citizen/Permanent Resident']] }, ['99', 'Other']];
const EDUCATION = [['0', 'No answer'], ['10', 'GED or Equivalent'], ['20', 'High School'], ['30', 'Some College'], ['40', 'College - Associates'], ['50', 'College - Bachelor of Arts'], ['55', 'College - Bachelor of Fine Arts'], ['60', 'College - Bachelor of Science'],
  ['70', 'College - Master of Arts'], ['80', 'College - Master of Science'], ['90', 'College - Master of Fine Arts'], ['100', 'College - Master of Business Administration'], ['110', 'College - Doctorate'], ['120', 'Medical Doctor'], ['127', 'Other']];

const eeo = (key, text, options) => `<div class="form-group"><div class="resumator-field-wrapper" id="resumator-${key}"><div class="resumator-label"></div><div class="resumator-input" id="resumator-${key}-field">
  <label for=resumator-${key}-value>${text}<select id="resumator-${key}-value" name="resumator-${key}-value" class="form-control">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label></div></div></div>`;
const radio = (name, id, value, text) => `<label for="${id}"><input type="radio" name="${name}" id="${id}" value="${value}"/> ${text}</label>`;

const EEO = `<div id="resumator-eeo"><h3>Equal opportunity information</h3><p>Completing this part is voluntary.</p>
  ${eeo('eeo_gender', 'Gender', [['0', 'Decline to answer'], ['1', 'Female'], ['2', 'Male']])}
  ${eeo('eeo_race', 'Race/Ethnicity', [['0', 'Decline to answer'], ['50', 'Hispanic or Latino'], ['51', 'White, not Hispanic or Latino'], ['52', 'Black or African-American, not Hispanic or Latino'], ['53', 'Asian, not Hispanic or Latino'], ['54', 'Native Hawaiian or Pacific Islander, not Hispanic or Latino'], ['55', 'American Indian or Alaskan Native, not Hispanic or Latino'], ['56', 'Two or more races, not Hispanic or Latino']])}
  <div id="eeoc-fields"><p>Protected veterans are disabled veterans, recently separated veterans, active duty wartime or campaign badge veterans and Armed Forces service medal veterans.</p>
  <div class="resumator-field-wrapper" id="resumator-eeo-new-veteran"><div class="resumator-label"><strong>Veteran status</strong></div><div class="resumator-input" id="resumator-eeo-new-veteran-field">
    ${radio('resumator-eeoc_veteran-value', 'resumator-eeoc_veteran-value_1', '1', 'I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERAN LISTED ABOVE')}<br>
    ${radio('resumator-eeoc_veteran-value', 'resumator-eeoc_veteran-value_2', '2', 'I AM NOT A PROTECTED VETERAN')}<br>
    ${radio('resumator-eeoc_veteran-value', 'resumator-eeoc_veteran-value_0', '0', 'I DON’T WISH TO ANSWER')}</div></div>
  <h3>Voluntary Self-Identification of Disability</h3><p>You are considered to have a disability if you have a physical or mental impairment that substantially limits a major life activity.</p>
  <div class="resumator-field-wrapper" id="resumator-eeo-new-disability"><p>Please check one of the boxes below:</p><div class="resumator-input">
    ${radio('resumator-eeoc_disability-value', 'resumator-eeoc_disability-value-1', '1', 'YES, I HAVE A DISABILITY, OR HAVE HAD ONE IN THE PAST')}<br>
    ${radio('resumator-eeoc_disability-value', 'resumator-eeoc_disability-value-2', '2', 'NO, I DO NOT HAVE A DISABILITY AND HAVE NOT HAD ONE IN THE PAST')}<br>
    ${radio('resumator-eeoc_disability-value', 'resumator-eeoc_disability-value-0', '0', 'I DO NOT WANT TO ANSWER')}</div></div>
  <table id="disability-signature-area"><tr><td><label for="resumator-eeoc_disability_signature-value">Name<input type="text" id="resumator-eeoc_disability_signature-value" name="resumator-eeoc_disability_signature-value" class="resumator-field"></label></td>
    <td><label for="resumator-eeoc_disability_date-value">Date<input type="text" id="resumator-eeoc_disability_date-value" name="resumator-eeoc_disability_date-value" class="resumator-field resumator-datepicker" maxlength="10"></label></td></tr></table></div></div>`;

const fields = [CONTACT, ADDRESS, RESUME_CHOICE,
  box('coverletter', 'Cover Letter', { long: true }),
  box('referral', 'Who referred you to this position? Enter their first and last name here.'),
  menu('citizen', "What's your citizenship / employment eligibility?", CITIZEN, { required: true }),
  menu('education', "What's your highest level of education completed?", EDUCATION, { required: true }),
  box('college', 'College or University', { required: true }),
  menu('over18', 'Are you 18 years of age or older?', [['0', 'No answer'], ['1', 'Yes'], ['2', 'No']], { required: true }),
  box('linkedin', 'LinkedIn Profile URL:'), box('languages', 'What languages do you speak fluently?'),
  box('salary', 'Desired salary', { required: true }), box('start', 'Earliest start date?', { required: true, date: true }),
  box('references', 'References: Please enter names and contact information:', { long: true }), EEO].join('\n');

const type = async (page, id, text) => { await page.click(`#resumator-${id}-value`); await page.keyboard.type(text); };

export default {
  name: 'JazzHR — built-in questions and the equal-opportunity block',
  url: 'https://acme.applytojob.com/apply/a1B2c3D4e5/Senior-Data-Analyst',
  page: jazzPage(fields, 'Senior Data Analyst'),
  expect: {
    firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/,
    address: /^1200 Barton Springs Rd/, city: 'Austin', state: /^(Texas|TX)$/, postal: '78704',
    resume: 'Jordan_Testwell_Resume.pdf', coverletter: /analytics team/,
    citizen: 'I am a U.S. Citizen/Permanent Resident', education: 'College - Master of Science', college: 'University of Texas at Austin', over18: 'Yes',
    linkedin: /linkedin\.com\/in\/jordan-testwell-example/, languages: /English/, salary: /110,?000/, start: '2027-03-15',
    eeo_gender: 'Female', eeo_race: 'Asian, not Hispanic or Latino', eeoc_veteran: '2', eeoc_disability: '2',
    // Beside the signature: today's date is harmless, anything else is not.
    eeoc_disability_date: (v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v),
  },
  // Nobody referred Jordan, no references are stored, and a signature is the applicant's own.
  blank: ['referral', 'references', 'eeoc_disability_signature', 'resumetext'],
  async human(page) {
    for (const [id, text] of [['firstname', 'Jordan'], ['lastname', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '(512) 555-0143'], ['address', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['state', 'TX'], ['postal', '78704'],
      ['coverletter', 'I would love to help your analytics team grow.'], ['college', 'University of Texas at Austin'], ['linkedin', 'https://www.linkedin.com/in/jordan-testwell-example'], ['languages', 'English'], ['salary', '110,000'], ['start', 'March 2027-03-15']]) await type(page, id, text);
    await page.click('#resumator-choose-upload');
    await pickResume(page, '#resumator-resume-value');
    for (const [id, value] of [['citizen', '10'], ['education', '80'], ['over18', '1'], ['eeo_gender', '1'], ['eeo_race', '53']]) await page.select(`#resumator-${id}-value`, value);
    await page.click('#resumator-eeoc_veteran-value_2');
    await page.click('#resumator-eeoc_disability-value-2');
  },
};
