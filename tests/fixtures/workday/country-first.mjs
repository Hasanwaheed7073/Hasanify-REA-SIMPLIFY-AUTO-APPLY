import { myInformation } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

/** Nothing is preselected: country and phone country code are empty, and the address appears only once the site knows the country. */
export default {
  name: 'Workday — My Information, country and phone code to choose',
  url: URL,
  page: workday({ steps: [myInformation({ countryFirst: true })], saved: { email: [{ email: 'jordan.testwell@example.com' }] } }),
  async human(page) {
    const me = person(page);
    await me.browse('source', ['Job Board', 'LinkedIn']);
    await me.choose('country', 'United States of America');
    await me.type('legalName--firstName', 'Jordan'); await me.type('legalName--lastName', 'Testwell');
    await me.type('addressLine1', '1200 Barton Springs Rd'); await me.type('city', 'Austin'); await me.choose('countryRegion', 'Texas'); await me.type('postalCode', '78704');
    await me.choose('phoneType', 'Mobile'); await me.search('countryPhoneCode', 'United States of America', 'United States of America (+1)'); await me.type('phoneNumber', '5125550143');
  },
  ...finalState,
  expect: {
    country: 'United States of America', countryPhoneCode: 'United States of America (+1)', phoneType: 'Mobile', phoneNumber: /^\(?512\)?.?555.?0143$/,
    'legalName--firstName': 'Jordan', 'legalName--lastName': 'Testwell', addressLine1: '1200 Barton Springs Rd', city: 'Austin', countryRegion: 'Texas', postalCode: '78704', source: 'LinkedIn', errors: '',
  },
};
