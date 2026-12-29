/**
 * BrassRing: the applicant changes what was filled in, then Autofill is pressed again. Typed text, an emptied box, another
 * state from the server's list, another choice in a drawn list (it tells nobody but jQuery about the click) and another
 * radio button all have to stay as the applicant left them.
 */
import { apply, pick, type, url, wait } from './_brassring.mjs';
import { byHand, contact, filled, STATE } from './profile.mjs';
import { choose, job, press } from './questions.mjs';

const once = { title: 'Your application', html: contact.html + job.html }, q = (id, kind) => `custom_${id}_0_q_${kind}_0_0`;
const before = { ...filled, [q(5101, 'rad')]: 'Yes', [q(5103, 'slt')]: 'LinkedIn', [q(5108, 'slt')]: "Master's degree", [q(5110, 'txt')]: /^110,?000$/ };
const after = { ...before, address2: '', city: 'Tulsa', zip: '74103', [STATE]: 'Oklahoma', [q(5103, 'slt')]: 'Indeed', [q(5108, 'slt')]: 'Doctorate', [q(5110, 'txt')]: '125000', [q(5101, 'rad')]: 'No' };
/** With real keys and real clicks, like the applicant. */
async function change(page) {
  await type(page, 'address2', ''); await page.keyboard.press('Tab');
  await type(page, 'city', 'Tulsa'); await page.keyboard.press('Tab'); await type(page, 'zip', '74103'); await page.keyboard.press('Tab');
  await pick(page, STATE, 'Oklahoma', 'okla'); await page.keyboard.press('Tab'); await wait(1100);
  await choose(page, 5103, 'Indeed'); await choose(page, 5108, 'Doctorate'); await type(page, q(5110, 'txt'), '125000'); await page.keyboard.press('Tab'); await press(page, 5101, 1);
}

export default {
  name: 'BrassRing — answers changed by the applicant stay', url, page: () => apply([once]),
  before: (tab) => tab.page.waitForSelector('#firstname'),
  expect: after, blank: ['fnpronouncekey', 'fax', q(5112, 'txa')],
  async steps(tab, { check }) {
    await tab.settle({ quiet: 1500 }); await check({ expect: before }, 'filled');
    await change(tab.page); await check({ expect: after }, 'just changed');
    await wait(4500); await check({ expect: after }, 'a moment later');
    await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) {
    await byHand(page); await press(page, 5101, 0); await choose(page, 5103, 'LinkedIn'); await choose(page, 5108, "Master's degree"); await type(page, q(5110, 'txt'), '110000');
    await change(page); await wait(1500);
  },
};
