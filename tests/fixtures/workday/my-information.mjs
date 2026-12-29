import { myInformation, PREFILLED } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

/** Step 1: nested "How Did You Hear About Us?", a dropdown for the state, and a phone country code that is already chosen. */
export default {
  name: 'Workday — My Information',
  url: URL,
  page: workday({ steps: [myInformation()], saved: PREFILLED }),
  async human(page) {
    const me = person(page);
    await me.browse('source', ['Job Board', 'LinkedIn']);
    await me.pick('candidateIsPreviousWorker', 'No');
    await me.type('legalName--firstName', 'Jordan');
    await me.type('legalName--middleName', 'Lee');
    await me.type('legalName--lastName', 'Testwell');
    await me.type('addressLine1', '1200 Barton Springs Rd');
    await me.type('addressLine2', 'Apt 4B');
    await me.type('city', 'Austin');
    await me.choose('countryRegion', 'Texas');
    await me.type('postalCode', '78704');
    await me.choose('phoneType', 'Mobile');
    await me.type('phoneNumber', '5125550143');
  },
  ...finalState,
  expect: {
    source: 'LinkedIn', candidateIsPreviousWorker: /^(No)?$/, country: 'United States of America', // "Yes" would be a lie, blank is the applicant's to answer
    'legalName--firstName': 'Jordan', 'legalName--middleName': 'Lee', 'legalName--lastName': 'Testwell',
    addressLine1: '1200 Barton Springs Rd', addressLine2: 'Apt 4B', city: 'Austin', countryRegion: 'Texas', postalCode: '78704',
    phoneType: 'Mobile', countryPhoneCode: 'United States of America (+1)', phoneNumber: /^\(?512\)?.?555.?0143$/,
    errors: '',
  },
  blank: ['extension'],
};
