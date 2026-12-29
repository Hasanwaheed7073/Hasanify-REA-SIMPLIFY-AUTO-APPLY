/**
 * TalentReef: what the applicant changed stays, also when the page is filled again later: another phone number, the apartment taken
 * out, another state, another first name. (Emptying the street would empty the whole address: that is the site's own doing.)
 */
import { app, at, pickFrom, retype, sleep, write, CONTACT } from './_app.mjs';

const { 'address-state': state, ...REST } = CONTACT;
async function change(page) {
  await retype(page, '#profile-firstName', 'Jo');
  await retype(page, '#profile-phone', '5125550177');
  await retype(page, '#address-street2', '');
  await pickFrom(page, 'address-state-main', 'Oklahoma');
}
export default {
  name: 'TalentReef — the applicant\'s corrections stay', url: at('contact-information'), ...app({ employer: 'Sunny Side Diner', job: 'Shift Leader', place: 'Austin, TX' }),
  steps: async (tab, { check }) => {
    await check({ expect: CONTACT }, 'filled');
    await change(tab.page);
    await sleep(10500);
    await tab.fill();
  },
  expect: { ...REST, 'profile-firstName': 'Jo', 'profile-phone': '5125550177', 'address-state': 'Oklahoma' }, blank: ['address-street2', 'profile-smsOptIn'],
  human: async (page) => {
    for (const [k, v] of [['profile-firstName', 'Jordan'], ['profile-lastName', 'Testwell'], ['profile-email', 'jordan.testwell@example.com'], ['profile-phone', '5125550143'], ['address-street', '1200 Barton Springs Rd'], ['address-city', 'Austin'], ['address-zip', '78704'], ['address-street2', 'Apt 4B']]) await write(page, `#${k}`, v);
    await change(page);
  },
};
