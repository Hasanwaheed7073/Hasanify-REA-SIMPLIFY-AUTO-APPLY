import { press, sleep } from '../jobylon/_tools.mjs';
import { ME, person, reachmee } from './_form.mjs';

/**
 * The button that sends a ReachMee application says "Registrera" (seen on four Swedish employers in December 2026, both layouts); there is
 * no other. The application has to end up in the list of applications. The check before sending depends on the same button.
 * ReachMee's thank-you page was never seen: here the form just takes the click.
 */
const fields = ['email', 'firstname', 'surname', 'mobilephone', 'countrycode'];
const finish = async (page) => { await page.click('#acceptterms'); await press(page, 'button', 'Registrera'); };
const received = (page) => page.evaluate(() => window.__submitted ?? 0);

export default {
  name: 'ReachMee — "Registrera" sends the application: it goes into the list of applications',
  url: 'https://web106.reachmee.com/ext/I043/1231/apply?site=2&lang=SE&validator=7a91&job_id=1231',
  page: reachmee({ layout: 'new', id: 1231, job: 'Systemutvecklare', fields }), profile: { documents: { coverLetterText: 'Dear Hiring Team' } }, submits: true,
  expect: Object.fromEntries(fields.map((k) => [k, ME[k]])),
  async steps(tab, { problems }) {
    await finish(tab.page); await sleep(4000);
    if (await received(tab.page) !== 1) problems.push(`the site received the application ${await received(tab.page)} times`);
    const list = ((await tab.chrome.storage('hasanify.applications'))['hasanify.applications'] ?? []).map((a) => a.status);
    if (JSON.stringify(list) !== '["applied"]') problems.push(`after "Registrera" the list of applications has ${list.length ? JSON.stringify(list) : 'no entry'}`);
  },
  human: async (page) => { await person(page, { cv: false, fields }); await finish(page); if (await received(page) !== 1) throw new Error('the site did not receive the application'); },
};
