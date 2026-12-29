import { byHand, join } from './_wizard.mjs';

/** "Fill automatically on known job boards" is on by default, and every JOIN application lives on join.com. */
const hand = { person: { first: 'Jordan', last: 'Testwell', country: 'United States', city: 'Austin', phone: '5125550143' } };
export default {
  name: 'JOIN — the application on join.com is filled without pressing the button',
  url: 'https://join.com/companies/acmeoutdoor/16967914/apply/personalInformation',
  auto: true,
  page: join({ steps: [{ key: 'person', kind: 'person', path: 'personalInformation' }, { key: 'review', kind: 'review', path: 'review' }] }),
  expect: { first: 'Jordan', last: 'Testwell', phone: '+15125550143', country: 'us', city: 'Austin' },
  human: (page) => byHand(page, hand),
};
