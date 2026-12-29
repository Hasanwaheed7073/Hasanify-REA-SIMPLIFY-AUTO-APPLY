/**
 * SuccessFactors application, "Profile Information": the country is a list of
 * more than 200 names that arrives 100 at a time, so "United States" only shows
 * after typing (the box filters on keyup). The state list is disabled until a
 * country is chosen and then loads the states of that country. Two wordings of
 * the country question, as employers use both.
 */
import { server, COUNTRIES, STATES, pick, type } from './_sf.mjs';
import { application } from './_application.mjs';
import { act } from '../taleo/_act.mjs';

const lists = { countries: COUNTRIES, states: (country) => (country === 'United States' ? STATES : country === 'Canada' ? ['Alberta', 'British Columbia', 'Ontario', 'Quebec'] : []) };
const typed = { firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', contactEmail: 'jordan.testwell@example.com', cellPhone: '5125550143', address: '1200 Barton Springs Rd', city: 'Austin', zip: '78704' };

const profile = (countryLabel) => ({
  name: `SuccessFactors application — "${countryLabel}" list of 200+ loaded in pages, then the state`,
  url: 'https://career8.successfactors.com/portalcareer?company=acme',
  routes: server(lists),
  page: application([{ title: 'Profile Information', fields: [
    { key: 'first', type: 'text', name: 'firstName', label: 'First Name', required: true }, { key: 'middle', type: 'text', name: 'middleName', label: 'Middle Name' }, { key: 'last', type: 'text', name: 'lastName', label: 'Last Name', required: true },
    { key: 'email', type: 'text', name: 'contactEmail', label: 'Email', required: true }, { key: 'phone', type: 'text', name: 'cellPhone', label: 'Primary Phone', required: true }, { key: 'address', type: 'text', name: 'address', label: 'Address' },
    { key: 'city', type: 'text', name: 'city', label: 'City' }, { key: 'country', type: 'picklist', label: countryLabel, list: 'countries', required: true }, { key: 'state', type: 'picklist', label: 'State/Province', list: 'states', parent: 'country' }, { key: 'zip', type: 'text', name: 'zip', label: 'Zip/Postal Code' }] }]),
  expect: { first: 'Jordan', middle: 'Lee', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, address: /^1200 Barton Springs Rd/, city: 'Austin', country: 'United States', state: 'Texas', zip: '78704' },
  steps: async (tab, { check, problems }) => {
    await check({ expect: { country: 'United States' } }, 'first fill');
    const open = await tab.page.evaluate(() => Object.keys(picklists).filter((f) => picklists[f].shown));
    if (open.length) problems.push(`[first fill] the ${open} list is left hanging open over the page`);
    if ((await tab.answers()).country !== 'United States') await act(tab, () => pick(tab.page, 'country', 'United States')); // the person puts it right; the states load
  },
  human: async (p) => { await type(p, typed); await pick(p, 'country', 'United States'); await pick(p, 'state', 'Texas'); },
});

export default [profile('Country'), profile('Country/Region')];
