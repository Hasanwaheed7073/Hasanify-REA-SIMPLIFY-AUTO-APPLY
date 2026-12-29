import { UPLOAD, choose, pinpointPage } from './_pinpoint.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Pinpoint's contact, address and file boxes. Country starts on the country of
 * the browser's time zone, and the address boxes depend on it: a United States
 * address has City in the box called "address2" and State as a menu.
 */
const type = async (page, sel, text) => { await page.click(sel); await page.keyboard.type(text); };
const box = (name) => `#application_form_application_${name}`;

const variant = (name, country, steps) => ({
  name, steps,
  url: 'https://acme.pinpointhq.com/en/postings/0a1b2c3d-1111-4222-8333-444455556666/applications/new',
  page: () => pinpointPage({ country, cover: true, monitoring: { Gender: ['Male', 'Female', 'Non-Binary', 'Prefer Not To Say'], Ethnicity: ['American Indian Or Alaska Native', 'Asian', 'Black Or African American', 'Hispanic Or Latino', 'White', 'Prefer Not To Say'], 'Veteran Status': ['Active Wartime Or Campaign Badge Veteran', 'Armed Forces Service Medal Veteran', 'Disabled Veteran', 'I Am Not A Protected Veteran', 'Prefer Not To Say'] } }),
  routes: UPLOAD,
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, linkedin_url: /linkedin\.com\/in\/jordan-testwell-example/,
    country: 'US', address1: /^1200 Barton Springs Rd/, address2: 'Austin', town: 'TX', postcode: '78704',
    cv: 'eyJfcmFpbHMi--Jordan_Testwell_Resume.pdf', Gender: 'Female', Ethnicity: 'Asian', 'Veteran Status': 'I Am Not A Protected Veteran',
  },
  // Agreeing to the processing of personal data is the applicant's decision.
  blank: ['consent'],
  async human(page) {
    for (const [n, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '(512)555-0143'], ['linkedin_url', 'https://www.linkedin.com/in/jordan-testwell-example']]) await type(page, box(n), text);
    if (country !== 'US') await choose(page, '#address-country', 'United States');
    await type(page, '#address1', '1200 Barton Springs Rd, Apt 4B');
    await type(page, '#address2', 'Austin');
    await choose(page, '#address div:has(> label + .react-select):not(#address-country)', 'Texas');
    await type(page, '#postcode', '78704');
    await pickResume(page, 'input[type=file][name="application_form[application][cv]"]');
    await page.waitForFunction(() => window.__answers().cv?.includes('--'));
    for (const [i, text] of [[0, 'Female'], [1, 'Asian'], [2, 'I Am Not A Protected Veteran']]) await choose(page, `#monitoring-${i}`, text);
  },
});

export default [
  variant('Pinpoint — address, files and monitoring, browser in a United States time zone', 'US'),
  variant('Pinpoint — the page preselects another country from the time zone', 'IE'),
  // The boxes keep their contents when the country changes: "Address Line 2" becomes "City", "Town" becomes the State menu.
  variant('Pinpoint — the applicant corrects the country and fills again', 'IE', async (tab) => {
    await choose(tab.page, '#address-country', 'United States');
    await tab.fill();
    await tab.settle();
  }),
];
