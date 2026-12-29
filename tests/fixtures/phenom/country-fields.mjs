/**
 * Phenom, step 1 on sites that send on to Workday: the address belongs to the
 * country and only appears once the site has taken it (0.3 s after the choice,
 * then a request). Two other answers within that time drop the country: the
 * list still shows it, but the form lacks it and the address never appears.
 */
import { wizard, server, fillIn, URL_, COUNTRIES } from './_page.mjs';

const text = (id, label, o = {}) => ({ id, label, required: true, ...o });
const after = (f) => ({ ...f, afterCountry: true });

export default {
  name: 'Phenom step 1 — address fields follow the country, quick answers drop it',
  url: URL_(),
  page: wizard({ job: 'Data Analyst', fieldsFollowCountry: true, steps: [
    { id: 'personalInformation', label: 'My Information', fields: [
      { id: 'country', label: 'Country', kind: 'country', required: true, options: COUNTRIES },
      text('cntryFields.firstName', 'First Name', { autocomplete: 'given-name' }), text('cntryFields.lastName', 'Last Name', { autocomplete: 'family-name' }), text('email', 'Email Address', { autocomplete: 'email' }),
      { id: 'phoneWidget.countryPhoneCode', label: 'Country Phone Code', kind: 'select', required: true, autocomplete: 'tel-country-code', placeholder: 'Please Select', options: [['CAN_1', 'Canada (+1)'], ['FRA_33', 'France (+33)'], ['IND_91', 'India (+91)'], ['GBR_44', 'United Kingdom (+44)'], ['USA_1', 'United States of America (+1)']] },
      text('phoneWidget.phoneNumber', 'Phone Number', { autocomplete: 'tel-national' }), { id: 'phoneWidget.deviceType', label: 'Phone Device Type', kind: 'select', required: true, options: ['Landline', 'Mobile'] },
      after(text('cntryFields.addressLine1', 'Address Line 1', { autocomplete: 'address-line1' })), after(text('cntryFields.city', 'City', { autocomplete: 'address-level2' })), after({ id: 'cntryFields.region', label: 'State', kind: 'select', required: true, follows: 'country' }), after(text('cntryFields.postalCode', 'Postal Code', { autocomplete: 'postal-code' }))] },
    { id: 'workAndEducation', label: 'My Experience', fields: [] }] }),
  routes: server,
  expect: { country: '11838', 'cntryFields.firstName': 'Jordan', 'cntryFields.lastName': 'Testwell', email: 'jordan.testwell@example.com', 'phoneWidget.countryPhoneCode': 'USA_1', 'phoneWidget.phoneNumber': /^\D*512\D*555\D*0143$/, 'phoneWidget.deviceType': /^(Mobile)?$/, 'cntryFields.addressLine1': /^1200 Barton Springs Rd/, 'cntryFields.city': 'Austin', 'cntryFields.region': '1183816', 'cntryFields.postalCode': '78704' },
  human: (p) => fillIn(p, { country: 'United States', 'cntryFields.firstName': 'Jordan', 'cntryFields.lastName': 'Testwell', email: 'jordan.testwell@example.com', 'phoneWidget.countryPhoneCode': 'United States of America (+1)', 'phoneWidget.phoneNumber': '5125550143', 'phoneWidget.deviceType': 'Mobile', 'cntryFields.addressLine1': '1200 Barton Springs Rd', 'cntryFields.city': 'Austin', 'cntryFields.region': 'Texas', 'cntryFields.postalCode': '78704' }),
};
