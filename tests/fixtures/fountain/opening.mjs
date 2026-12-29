/**
 * Fountain: the first step of an application, with the questions such openings ask (age, driving licence, vehicle, smartphone,
 * shifts, pay). Verified live on five openings: the boxes, the radio groups, the agreements and the way the job is named.
 */
import { at, byHand, opening, BASICS, BASIC_ANSWERS, MARKETING, PLACE } from './_opening.mjs';
import { readAs } from './_tools.mjs';

const YN = ['Yes', 'No'];
const questions = [
  { id: 'screeningquestion_18minage', text: 'Are you 18 years of age or older?', options: YN },
  { id: 'screeningquestion_validdlandins', text: 'Do you have a valid driver’s license and vehicle registration and insurance without a business use exclusion?', options: YN },
  { id: 'screeningquestion_accesstocar', text: 'Confirm you have your own vehicle and able to use it for work.', options: YN },
  { id: 'screeningquestion_techstack', text: 'Confirm you have a smartphone where you’re able to download applications we use for work.', options: YN },
  { id: 'flex_expectation', text: 'You will be expected to work at least one shift every four weeks for a minimum of four hours each shift. Does this work for you?', options: YN },
  { id: 'eligible_us', text: 'Are you legally eligible to work in the United States?', options: YN },
  { id: 'pay_ok', text: 'This position pays $17.50 per hour. Are you okay with this rate?', options: YN },
];
const LEAVE = ['screeningquestion_validdlandins', 'screeningquestion_accesstocar', 'screeningquestion_techstack', 'flex_expectation', 'pay_ok', 'text_me', 'call_me', 'sms_consented', 'call_consented'];

export default [
  {
    name: 'Fountain — first step of a driver application', url: at('riverbend-logistics-llc', 'delivery-driver-riverbend-logistics-llc', 'us-4'),
    page: opening({ company: 'Riverbend Logistics, LLC', job: 'Delivery Driver - Riverbend Logistics, LLC', fields: [...BASICS, ...PLACE], questions, description: '<p><strong>Hiring Full-Time and Part-Time Drivers in Austin</strong></p><h2>What we offer</h2><ul><li>Paid training</li></ul>' }),
    expect: { ...BASIC_ANSWERS, city: 'Austin', zipcode: '78704', screeningquestion_18minage: 'Yes', eligible_us: 'Yes' }, blank: LEAVE,
    human: (page) => byHand(page, { city: 'Austin', zipcode: '78704' }, { screeningquestion_18minage: 'Yes', eligible_us: 'Yes' }),
  },
  {
    // The tracker, the drafts and {company} in saved answers depend on it. The page names both twice in plain words, never in a heading.
    name: 'Fountain — job title and employer', url: at('sunny-side-diner', 'team-member-austin-2', 'us-2') + '?brand_id=all',
    page: opening({ company: 'Sunny Side Diner', job: 'Team Member (Part-Time) | Austin', agree: [{ name: 'sms_consented', required: true, text: 'I agree to allow my phone number to be used for texts from Sunny Side Diner regarding my application process via Fountain.' }, { name: 'call_consented', required: true, text: 'By checking this box, I agree to receive calls regarding my application process, retainment, or future opportunities.' }], description: '<h2>About Sunny Side</h2><p>Family owned since 1988.</p><h2>What we offer</h2><p>Free meals.</p>' }),
    expect: BASIC_ANSWERS, blank: LEAVE,
    steps: (tab, { problems }) => readAs(tab, problems, { ats: 'Fountain', company: 'Sunny Side Diner', title: /^Team Member/ }),
    human: (page) => byHand(page),
  },
];
