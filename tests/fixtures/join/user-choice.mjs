import { sleep } from '../../harness/browser.mjs';
import { answer, join } from './_wizard.mjs';

const steps = [{ key: 'person', kind: 'person', path: 'personalInformation' }, { key: 'review', kind: 'review', path: 'review' }];
const base = { url: 'https://join.com/companies/acmeoutdoor/16967914/apply/personalInformation', page: join({ steps }) };

/** The applicant's own pick in a dropdown whose chosen value has no recognisable class name. */
async function pickCanada(page) {
  await page.click('[id="position-candidate.countryId"] [data-testid]');
  await page.keyboard.type('Canada');
  await (await page.waitForSelector('[role=option]')).click();
  await page.waitForFunction(() => window.__answers().country === 'ca', { timeout: 5000 });
}
const names = { first: 'Jordan', last: 'Testwell' };

export default [{
  name: 'JOIN — a country the applicant picked before pressing Autofill stays',
  ...base,
  before: (tab) => pickCanada(tab.page),
  expect: { ...names, country: 'ca' },
  async human(page) { await pickCanada(page); await answer(page, 'person', { ...names, city: 'Austin', phone: '5125550143' }).catch(() => {}); },
}, {
  name: 'JOIN — a country the applicant changes after Autofill stays changed',
  ...base,
  async steps(tab, { check }) {
    await check({ expect: { ...names, country: 'us' } }, 'after filling');
    await pickCanada(tab.page);
    await sleep(10500); // values are checked again for 9 seconds after a run
    await tab.settle();
  },
  expect: { ...names, country: 'ca' },
  async human(page) { await answer(page, 'person', { ...names, country: 'United States', city: 'Austin', phone: '5125550143' }); await pickCanada(page); },
}, {
  // JOIN shows what the applicant entered in an earlier application. Like in any other box, such a value is kept (and may be offered as "differs from your profile").
  name: 'JOIN — a country that is already chosen when the page opens stays',
  url: base.url,
  page: join({ steps, saved: { first: 'Jordan', last: 'Testwell', country: 'ca' } }),
  expect: { ...names, country: 'ca', phone: '+15125550143' },
  human: (page) => page.type('[name="candidate.phoneNumber"]', '5125550143'),
}];
