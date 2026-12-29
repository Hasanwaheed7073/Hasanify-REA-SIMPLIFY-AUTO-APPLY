/**
 * Eightfold — contact details and address. The awkward parts: the dial code is
 * a separate searchable list whose lines start with a flag and where three
 * countries share "+1"; the state list only exists once a country is chosen,
 * and it holds "TX", not "Texas".
 */
import { form, answer, CODES, COUNTRIES, STATES } from './_page.mjs';

const sections = [
  { title: 'Contact Information', questions: [
    { key: 'firstName', id: 'firstname', label: 'First Name', autocomplete: 'given-name', required: true }, { key: 'lastName', id: 'lastname', label: 'Last Name', autocomplete: 'family-name', required: true },
    { key: 'email', id: 'email', label: 'Email', autocomplete: 'email', required: true }, { key: 'phone', id: 'phone', label: 'Phone', type: 'phone', codeKey: 'dialCode', codes: CODES, required: true } ] },
  { title: 'Position Specific Questions', questions: [
    { key: 'preferredName', id: 'q_firstName', label: 'Preferred First Name' }, { key: 'middleName', id: 'q_middleName', label: 'Middle Name or Initial' },
    { key: 'address', id: 'q_address', label: 'Address', required: true }, { key: 'address2', id: 'q_address2', label: 'Address line 2' },
    { key: 'country', id: 'q_country', label: 'Country', type: 'select', options: COUNTRIES, required: true },
    { key: 'state', id: 'q_state_q_country_4526', label: 'State/Province', type: 'select', dependsOn: 'country', optionsFor: STATES, required: true },
    { key: 'city', id: 'q_city', label: 'City', required: true }, { key: 'zip', id: 'q_zip', label: 'Postal Code', required: true } ] },
];

export default {
  name: 'Eightfold — contact details, dial code list, state list that follows the country',
  url: 'https://acme.eightfold.ai/careers/apply?pid=170000000001&domain=acme.com',
  page: form(sections),
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/, dialCode: '🇺🇸 (+1) United States', preferredName: 'Jo', middleName: /^L(ee)?$/, address: '1200 Barton Springs Rd', address2: 'Apt 4B', country: 'United States', state: 'TX', city: 'Austin', zip: '78704' },
  human: (page) => answer(page, sections, { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', dialCode: '🇺🇸 (+1) United States', phone: '5125550143', preferredName: 'Jo', middleName: 'Lee', address: '1200 Barton Springs Rd', address2: 'Apt 4B',
    country: 'United States', state: 'TX', city: 'Austin', zip: '78704' }),
};
