/**
 * The step "Profile Builder". Captions, choices, the check of the phone number (digits, with or without a plus), the postcode rule per
 * country and the state list that arrives after the country are from the site's public scripts and language file; that these fields
 * stand together like this, and their names, are from memory.
 */
import { select, write } from '../jobylon/_tools.mjs';
import { input, list, step } from './_form.mjs';

const url = 'https://brindlecarecharity.tribepad.com/members/modules/user/profile_builder.php';
const page = (form) => step({ employer: 'Brindle Care Charity', now: 2, heading: 'Profile Builder', form });
const COUNTRIES = [[1, 'United Kingdom'], [110, 'Ireland'], [174, 'Poland'], [234, 'United States']];
const PHONE = ' data-error="Please enter a valid phone number" pattern="\\+?\\d+"';

export default [{
  name: 'Tribepad — profile: phone in digits, address with country, state and postcode; the title is left',
  url, page: page(`${list('title', 'Title', ['Mr', 'Mrs', 'Miss', 'Ms', 'Dr'])}${input('name_middle', 'Middle Name')}${input('registration-phone-number', 'Telephone', { type: 'tel', more: PHONE })}
${list('address_country', 'Country', COUNTRIES)}<div class="form-group state-wrapper" style="display:none"><label for="state">State</label><div id="region"></div></div>${input('postcode', 'Postcode')}${input('address3', 'City')}`),
  expect: { 'name_middle': 'Lee', 'registration-phone-number': /^\+?1?5125550143$/, address_country: 'United States', address_region: 'Texas', postcode: '78704', address3: 'Austin' }, blank: ['title'],
  async human(p) {
    await write(p, '#name_middle', 'Lee'); await write(p, '#registration-phone-number', '+15125550143'); await select(p, '#address_country', 'United States');
    await p.waitForSelector('#state', { visible: true }); await select(p, '#state', 'Texas'); await write(p, '#postcode', '78704'); await write(p, '#address3', 'Austin');
  },
}, {
  // The first box takes only the house, the second only the street.
  name: 'Tribepad — profile: "Building name / number" and "Street address" are two halves of one line',
  url, page: page(`${input('address1', 'Building name / number')}${input('address2', 'Street address')}${input('address3', 'City')}`),
  expect: { address1: /^(?:(?:1200)?(?:,? ?(?:Apt\.? ?|#)?4B)?|(?:Apt\.? ?4B,? ?)?1200)$/i, address2: /Barton Springs/, address3: 'Austin' },
  async human(p) { await write(p, '#address1', '1200'); await write(p, '#address2', 'Barton Springs Rd, Apt 4B'); await write(p, '#address3', 'Austin'); },
}, {
  name: 'Tribepad — profile: notice, salary with currency and period, years of experience, relocation, gender',
  url, page: page(`${list('notice_period', 'Notice period', ['1 week', '2 weeks', '4 weeks', 'More than 4 weeks'])}${input('salary', 'Required salary', { cls: 'validate-salary' })}${list('salary_currency', 'Salary currency', ['EUR', 'GBP', 'USD'], { first: 'Please select currency' })}${list('salary_type', 'Salary type', ['Per annum', 'Per day', 'Per hour'], { first: 'Please select frequency' })}
${list('years_experience', 'Years experience', ['1+ years', '10+ years', '15+ years', '2+ years', '5+ years', '7+ years', 'Less than 1 year'])}${list('relocate', 'Willing to relocate', ['No', 'Yes'])}${list('gender', 'Gender', ['Female', 'I prefer not to say', 'Male'])}<div class="controls checkbox"><label class="checkbox" for="work_for"><input type="checkbox" id="work_for" name="work_for" value="Y"> I currently work for Brindle Care Charity</label></div>`),
  expect: { notice_period: '2 weeks', salary: /^110[, ]?000$/, salary_currency: 'USD', salary_type: 'Per annum', years_experience: '7+ years', relocate: 'No', gender: 'Female' }, blank: ['work_for'],
  async human(p) {
    await write(p, '#salary', '110000');
    for (const [k, v] of [['notice_period', '2 weeks'], ['salary_currency', 'USD'], ['salary_type', 'Per annum'], ['years_experience', '7+ years'], ['relocate', 'No'], ['gender', 'Female']]) await select(p, `#${k}`, v);
  },
}];
