import { STANDARD, leverPage, parseResume, person, searchLocations, url } from './_lever.mjs';

/** Lever answers "Austin" with four towns, told apart only by a state code (order and wording seen live). This applicant lives in the second one. */
export default {
  name: 'Lever — town that exists in several states',
  url, page: leverPage(STANDARD),
  profile: { personal: { address: { city: 'Austin', state: 'Minnesota', postalCode: '55912' } } },
  routes: { '/searchLocations': searchLocations, '/parseResume': parseResume(null) },
  expect: { location: 'Austin, MN, USA', selectedLocation: /"name":"Austin, MN, USA"/, email: 'jordan.testwell@example.com' },
  human: async (page) => { const me = person(page); await me.type('email', 'jordan.testwell@example.com'); await me.location('Austin', 'Austin, MN, USA'); },
};
