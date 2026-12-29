/**
 * BrassRing, contact details. "Country" and "State" are lists run by jQuery UI: a hidden <select> and a search box
 * whose rows come from the server. Text that was not chosen from the list disappears a second later; choosing the
 * country empties the state. The boxes for how a name is pronounced stay empty, and so does the fax number.
 */
import { apply, list, next, pick, text, type, url, wait } from './_brassring.mjs';

export const COUNTRY = 'profile_9_0_country_slt_0_0', STATE = 'profile_10_0_state_slt_0_0';
export const contact = { title: 'Contact information', html: `${text('firstname', 'First name', { required: 1 })}${text('fnpronouncekey', 'First name pronunciation key')}${text('middlename', 'Middle name', { max: 20 })}${text('lastname', 'Last name', { required: 1 })}
  ${text('address1', 'Address 1', { required: 1, max: 50 })}${text('address2', 'Address 2', { max: 50 })}${list(COUNTRY, 'Country/Region', { required: 1 })}${list(STATE, 'State/Province', { required: 1, depends: 'country' })}
  ${text('city', 'City', { required: 1, max: 45 })}${text('zip', 'Zip/Postal code', { required: 1, max: 10 })}${text('homephone', 'Home phone', { max: 25 })}${text('fax', 'Fax', { max: 25 })}${text('cellphone', 'Mobile phone', { required: 1, max: 25 })}
  ${text('email', 'Email address', { required: 1, max: 200 })}${text('email-confirm', 'Confirm email address', { required: 1, max: 200, cls: 'ProfileFieldText confirmInput' })}` };
export const filled = {
  firstname: 'Jordan', middlename: /^(Lee|L\.?)?$/, lastname: 'Testwell', address1: '1200 Barton Springs Rd', address2: 'Apt 4B', [COUNTRY]: 'United States', [STATE]: 'Texas', city: 'Austin', zip: '78704',
  cellphone: /512\D*555\D*0143$/, homephone: /^$|512\D*555\D*0143$/, email: 'jordan.testwell@example.com', 'email-confirm': 'jordan.testwell@example.com',
};
export async function byHand(page) {
  await page.waitForSelector('#firstname');
  for (const k of ['firstname', 'lastname', 'address1', 'address2', 'city', 'zip', 'email', 'email-confirm']) await type(page, k, filled[k]);
  await type(page, 'cellphone', '512-555-0143');
  await pick(page, COUNTRY, 'United States', 'united st'); await pick(page, STATE, 'Texas', 'tex');
}

const normal = {
  name: 'BrassRing — contact details, country and state from the server', url, page: () => apply([contact]),
  before: (tab) => tab.page.waitForSelector('#firstname'),
  expect: filled, blank: ['fnpronouncekey', 'fax'],
  /** The person goes on: the site drops every list whose text is no pick, and complains about what is missing. */
  async steps(tab, { problems }) {
    await tab.settle({ quiet: 2500 });
    await next(tab.page, 1).catch(async () => problems.push(`the site refused the page: ${await tab.page.$$eval('.fieldcontain.invalid > label', (l) => l.map((x) => x.textContent).join(', '))}`));
  },
  async human(page) { await byHand(page); await wait(1200); await next(page, 1); },
};
/** Here the filling also starts by itself while a person tests the page by hand: they wait until it is over. */
const alone = async (page, tab) => { await tab.waitForRun().catch(() => {}); await tab.settle(); await normal.human(page); };
export default [normal, { ...normal, name: 'BrassRing — contact details, filled without pressing anything', auto: true, human: alone }];
