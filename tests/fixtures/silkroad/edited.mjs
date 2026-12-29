/**
 * SilkRoad, contact step: the applicant changes what was filled, waits, and presses Autofill again.
 *  1. the city is typed over, the second address line emptied, another source and another state picked;
 *  2. then another country: the site empties "State/Location" and fetches Canada's provinces, one of which is picked.
 * Nothing may bring an old answer back.
 */
import { accept, choose, portal, put, rewrite, text, url, wait } from './_silkroad.mjs';
import { byHand, contact, expect as filled } from './contact.mjs';

const first = { City: 'Round Rock', AddressLine2: '', OriginalSource: 'Indeed', State: 'Oklahoma', PrimaryPhoneNumber: /737\D*555\D*0188$/ };
const second = { ...first, CountryCode: 'Canada', State: 'Ontario', City: 'Toronto' };
const change = async (page) => {
  await rewrite(page, 'City', 'Round Rock'); await rewrite(page, 'AddressLine2', ''); await rewrite(page, 'PrimaryPhoneNumber', '7375550188');
  await choose(page, 'OriginalSource', 'Indeed'); await choose(page, 'State', 'Oklahoma');
};
const move = async (page) => { await choose(page, 'CountryCode', 'Canada'); await wait(1300); await choose(page, 'State', 'Ontario'); await rewrite(page, 'City', 'Toronto'); };

export default {
  name: 'SilkRoad — contact step: what the applicant changes stays changed', url, page: () => portal([contact, { title: 'Job Preferences', body: text('Salary', 'Desired Salary') }]),
  before: async (tab) => { await accept(tab.page); await tab.settle(); },
  expect: { FirstName: 'Jordan', PostalCode: '78704', ...second },
  async steps(tab, { check }) {
    await tab.settle({ quiet: 2500 });
    await check({ expect: { State: filled.State, City: 'Austin', OriginalSource: 'LinkedIn' } }, 'filled');
    await change(tab.page);
    await wait(3000); await check({ expect: first }, 'after the first changes');
    await tab.fill(); await wait(2500); await check({ expect: first }, 'filled again');
    await move(tab.page);
    await wait(3000); await check({ expect: second }, 'after the move');
    await tab.fill(); await wait(2500);
  },
  async human(page) { await accept(page); await byHand(page); await change(page); await move(page); },
};
