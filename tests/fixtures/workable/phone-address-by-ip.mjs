import { PERSONAL, RESUME_FIELD, UPLOADS, person, url, workablePage } from './_workable.mjs';

/** Workable guesses the phone country and the address from the visitor's IP address. Both guesses are often wrong: VPN, travel, someone applying from another country. */
const sections = [PERSONAL, { name: 'Profile', fields: [RESUME_FIELD] }];
const common = {
  url, routes: UPLOADS,
  expect: { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', address: /Austin.*(Texas|TX)/, resume: 'Jordan_Testwell_Resume.pdf' },
  human: async (page) => { const me = person(page); await me.personal(); await me.attach('resume'); },
};
export default [
  { name: 'Workable — opened through a network in another country', page: workablePage(sections, { country: 'de', address: 'Frankfurt am Main, Germany' }), ...common },
  { name: 'Workable — the site could not guess the city', page: workablePage(sections, { country: 'us', address: '' }), ...common },
];
