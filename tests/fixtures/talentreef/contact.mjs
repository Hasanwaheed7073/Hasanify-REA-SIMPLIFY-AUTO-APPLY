/**
 * TalentReef, first step "Contact Information". "Street 2" is the second line of the address (apartment); the text-message box is a
 * consent. Employer and job stand in the page, the title and the address know neither.
 */
import { app, at, pickFrom, write, CONTACT } from './_app.mjs';
import { readAs } from '../fountain/_tools.mjs';

const base = { url: at('contact-information'), ...app({ employer: 'Sunny Side Diner', job: 'Full-Time Crew Member', place: 'Austin, TX' }) };
const hand = async (page) => {
  for (const [k, v] of [['profile-firstName', 'Jordan'], ['profile-lastName', 'Testwell'], ['profile-email', 'jordan.testwell@example.com'], ['profile-phone', '5125550143'], ['address-street', '1200 Barton Springs Rd']]) await write(page, `#${k}`, v);
  await page.keyboard.press('Tab');
  await write(page, '#address-street2', 'Apt 4B');
  await pickFrom(page, 'address-state-main', 'Texas');
  await write(page, '#address-city', 'Austin'); await write(page, '#address-zip', '78704');
};
export default [
  { name: 'TalentReef — contact information', ...base, expect: { ...CONTACT, 'address-street': /^1200 Barton Springs R(oa)?d$/, 'address-street2': /^(?:apt\.? ?|unit ?|# ?)?4B$/i }, blank: ['profile-smsOptIn'], human: hand },
  {
    name: 'TalentReef — which job at which employer', ...base, expect: { 'profile-firstName': 'Jordan' },
    steps: (tab, { problems }) => readAs(tab, problems, { company: 'Sunny Side Diner', title: 'Full-Time Crew Member', ats: /^TalentReef/i }), human: hand,
  },
];
