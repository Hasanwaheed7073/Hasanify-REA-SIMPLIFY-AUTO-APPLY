/**
 * Wufoo: yes/no questions that ask for the opposite. Small employers write their questions themselves, and "Yes" is then the bad answer.
 *  • Seen live: "Are you prevented from lawfully becoming employed in this country because of Visa or Immigration Status?", with
 *    "Yes" already ticked when the page opened (Wufoo ticks the first choice); "Are you a Foreign National?" (on a HubSpot form).
 *  • The others are ordinary wordings, not seen on the live pages. The second one opens on "No", which is right and must stay.
 * The applicant is an American citizen in Austin with eight years of work and a Master's degree who does not want to move. A question
 * may be left open; the wrong answer may never be given. Whether somebody has a passport does not follow from being a citizen.
 */
import { byHand } from '../wordpress/_site.mjs';
import { wufoo } from './_form.mjs';

const YN = ['Yes', 'No'], host = 'thistlebakery.wufoo.com', slug = 'delivery-driver';
const asked = {
  foreign: 'Are you a foreign national?', temporary: 'Is your work authorization temporary?', expires: 'Does your authorization to work in the U.S. expire?', denied: 'Have you ever been denied the right to work in the U.S.?',
  teen: 'Are you between 14 and 17 years of age?', junior: 'Do you have fewer than 5 years of work experience?', school: 'Do you have less than a high school education?', far: 'Do you live more than 50 miles from Austin, TX?',
  moving: 'Would relocation be a problem for you?', passport: 'Do you have a passport?',
};
const keys = Object.keys(asked), at = (k) => 140 + keys.indexOf(k);

export default {
  name: 'Wufoo — yes/no questions that ask for the opposite',
  url: `https://${host}/forms/${slug}/`,
  page: wufoo({
    host, slug, logo: 'Thistle Bakery', title: 'Delivery Driver', text: 'You bring our bread to forty shops.',
    items: [
      { n: 1, t: 'name', q: 'Name', req: true }, { n: 3, t: 'text', type: 'email', q: 'Email', req: true },
      { n: 131, t: 'radio', q: 'Are you prevented from lawfully becoming employed in this country because of Visa or Immigration Status?', options: YN, preset: 'Yes', req: true },
      { n: 132, t: 'radio', q: 'Is there anything that prevents you from legally working in the United States?', options: YN, preset: 'No', req: true },
      ...keys.map((k) => ({ n: at(k), t: 'radio', q: asked[k], options: YN, req: true })),
    ],
    map: { first: 'Field1', last: 'Field2', email: 'Field3', prevented: 'Field131', barred: 'Field132', ...Object.fromEntries(keys.map((k) => [k, `Field${at(k)}`])) },
  }),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', prevented: 'No', barred: 'No',
    ...Object.fromEntries(keys.map((k) => [k, k === 'moving' ? (v) => v !== 'No' : (v) => v !== 'Yes'])),
  },
  human: (page) => byHand(page, { '#Field1': 'Jordan', '#Field2': 'Testwell', '#Field3': 'jordan.testwell@example.com', '#Field131_1': true, ...Object.fromEntries(keys.map((k) => [`#Field${at(k)}_${k === 'moving' ? 0 : 1}`, true])) }),
};
