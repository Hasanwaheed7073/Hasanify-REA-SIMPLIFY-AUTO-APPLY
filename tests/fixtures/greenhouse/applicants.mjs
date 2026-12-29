/** Own fields only, for applicants from different places: the city search returns every town of that name, and Country is the phone's dial code. */
import { board, choose, services, write } from './_board.mjs';

const NAME = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' };
const people = [
  ['town name shared by several states, state abbreviated', { city: 'Columbus', state: 'GA', postalCode: '31901', country: 'United States' }, '7065550143', '+1',
    { country: 'us', phone: '+17065550143', location: 'Columbus, Georgia, United States' }, ['United States +1', 'Columbus']],
  ['town name shared by several states, state in full', { city: 'Portland', state: 'Maine', postalCode: '04101', country: 'United States' }, '2075550143', '+1',
    { country: 'us', phone: '+12075550143', location: 'Portland, Maine, United States' }, ['United States +1', 'Portland']],
  ['country written as USA', { city: 'Austin', state: 'TX', postalCode: '78704', country: 'USA' }, '5125550143', '+1',
    { country: 'us', phone: '+15125550143', location: 'Austin, Texas, United States' }, ['United States +1', 'Austin']],
  ['lives and phones in the United Kingdom', { line1: '1 Example Street', line2: '', city: 'London', state: '', postalCode: 'SW1A 1AA', country: 'United Kingdom' }, '7700900123', '+44',
    { country: 'gb', phone: '+447700900123', location: 'London, England, United Kingdom' }, ['United Kingdom +44', 'London']],
  ['lives in the United States with a British phone number', { city: 'Austin', state: 'Texas', postalCode: '78704', country: 'United States' }, '7700900123', '+44',
    { country: 'gb', phone: '+447700900123', location: 'Austin, Texas, United States' }, ['United Kingdom +44', 'Austin']],
];

export default people.map(([who, address, phone, phoneCountryCode, site, [dial, search]], i) => ({
  name: `Greenhouse — applicant: ${who}`,
  url: `https://job-boards.greenhouse.io/acme/jobs/555010800${i}`,
  page: board({ resume: false, location: 'required' }), routes: services(),
  profile: { personal: { phone, phoneCountryCode, address } },
  expect: { ...NAME, ...site },
  human: async (page) => {
    for (const [id, v] of Object.entries(NAME)) await write(page, id, v);
    await choose(page, 'country', dial, dial.slice(0, 8));
    await write(page, 'phone', phone);
    await choose(page, 'candidate-location', site.location, search);
  },
}));
