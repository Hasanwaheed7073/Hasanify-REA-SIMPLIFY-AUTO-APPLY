/**
 * LinkedIn's "Location (city)" box, twice: a city name that exists in two states, and a slow list of suggestions
 * (other tools wait up to four seconds for it). LinkedIn only accepts a picked suggestion. Nothing seen live, see _modal.mjs.
 */
import { byHand, easyApply, open, walk } from './_modal.mjs';

const steps = [{ title: 'Additional Questions', items: [{ key: 'city', id: 90000011, t: 'city', q: 'Location (city)', req: true }] }];
const page = (over) => easyApply({ company: 'Foxglove Analytics', job: 'Senior Data Analyst', steps, ...over });
const fixture = (name, city, over) => ({
  url: 'https://www.linkedin.com/jobs/view/4012345678/',
  name: `LinkedIn — Location (city): ${name}`,
  expect: { city },
  blank: ['popup'],
  before: (tab) => open(tab.page),
  steps: (tab, api) => walk(tab, api, steps, { expect: { city }, hand: { city } }),
  async human(p) { await open(p); await byHand(p, steps[0].items[0], city); },
  ...over,
});

export default [
  fixture('the applicant lives in Portland, Maine', 'Portland, Maine, United States', {
    profile: { personal: { address: { line1: '48 Commercial St', line2: '', city: 'Portland', state: 'Maine', postalCode: '04101' } } },
    page: page({ places: ['Portland, Oregon, United States', 'Portland, Oregon Metropolitan Area', 'Portland, Maine, United States', 'Portland, Texas, United States'], shadow: true }),
  }),
  fixture('suggestions take three seconds', 'Austin, Texas, United States', {
    page: page({ places: ['Austin, Texas, United States', 'Austin, Texas Metropolitan Area'], slow: 2700, shadow: true }),
  }),
];
