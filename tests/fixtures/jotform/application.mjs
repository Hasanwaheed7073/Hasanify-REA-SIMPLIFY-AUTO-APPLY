/** Jotform, classic layout: compound name/address/phone, a date in one box, radios, checkboxes, dropdowns, honeypot. */
import { byHand, jotform } from './_form.mjs';

const YES_NO = ['Yes', 'No'];
const items = [
  { n: 3, t: 'name', key: ['firstName', 'lastName'], q: 'Name', req: true },
  { n: 5, t: 'email', key: 'email', q: 'E-mail', req: true },
  { n: 6, t: 'splitPhone', key: ['areaCode', 'phoneNumber'], q: 'Phone Number', req: true },
  { n: 4, t: 'address', key: ['street', 'apt', 'city', 'state', 'zip', 'country'], q: 'Address', req: true },
  { n: 7, t: 'birthdate', key: ['birthMonth', 'birthDay', 'birthYear'], q: 'Birth Date' },
  { n: 26, t: 'dropdown', key: 'position', q: 'What position are you applying for?', options: ['Museum guide', 'Data analyst', 'Shop assistant'] },
  { n: 27, t: 'radio', key: 'authorized', q: 'Are you legally authorized to work in the United States?', req: true, options: YES_NO },
  { n: 28, t: 'radio', key: 'sponsorship', q: 'Will you now or in the future require sponsorship to work?', req: true, options: YES_NO },
  { n: 29, t: 'dropdown', key: 'education', q: 'Highest level of education', options: ['High school', 'Some college', "Bachelor's degree", "Master's degree", 'Doctorate'] },
  { n: 18, t: 'date', key: 'startDate', q: 'Date you are available to begin?', req: true },
  { n: 30, t: 'checkbox', key: 'source', q: 'How did you hear about us?', req: true, options: ['Newspaper', 'LinkedIn', 'A member of staff', 'Other'] },
  { n: 31, t: 'text', key: 'linkedin', q: 'LinkedIn profile' },
  { n: 32, t: 'textarea', key: 'about', q: 'Is there anything else you want us to know?' },
  { n: 33, t: 'checkbox', key: 'terms', q: 'Declaration', req: true, options: ['I certify that my answers are true and complete.'] },
  { n: 16, t: 'text', key: 'oldPosition', q: 'What position are you applying for?', hidden: true },
];
const expect = {
  firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', areaCode: '512', phoneNumber: /^555.?0143$/,
  street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, zip: '78704', country: 'United States',
  authorized: 'Yes', sponsorship: 'No', education: "Master's degree", startDate: '2027-03-15', source: 'LinkedIn', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
};

export default {
  name: 'Jotform — classic application form',
  url: 'https://form.jotform.com/240000000000001',
  page: jotform({ title: 'Larkspur Museum: application form', items }),
  expect,
  blank: ['birthMonth', 'birthDay', 'birthYear', 'position', 'oldPosition', 'about', 'terms', 'honeypot'],
  human: (page) => byHand(page, { ...expect, phoneNumber: '5550143', state: 'Texas', startDate: '03/15/2027' }),
};
