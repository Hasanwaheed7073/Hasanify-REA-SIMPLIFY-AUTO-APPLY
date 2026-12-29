/**
 * BrassRing: an applicant who does not wait. They press Autofill, see the first boxes fill, and choose country and state
 * themselves meanwhile, at the speed of a person: type a few letters, look at the rows for a moment, click one. The lists on
 * this site close when another box gets the focus, and text that was not picked disappears a second later. So whoever takes
 * the focus away while the person is still looking at the rows throws their answer away.
 * On the second page they click into the fax box and begin to type half a second later, the time a hand needs from the mouse to the
 * keys. What they type must land in that box and nowhere else.
 */
import { apply, next, type, url, wait } from './_brassring.mjs';
import { byHand, contact, COUNTRY, filled, STATE } from './profile.mjs';

async function choose(page, name, words, typed) {
  await page.click(`[id="${name}-input"]`, { count: 3 }); await page.keyboard.type(typed, { delay: 90 });
  try {
    const row = await page.waitForFunction((id, t) => [...(document.getElementById(id)?.children ?? [])].find((li) => li.offsetParent && li.getAttribute('aria-label') === t), { timeout: 5000 }, `${name}-input_listbox`, words);
    await wait(900); await row.click();
  } catch (e) { if (await page.$eval(`[id="${name}-input"]`, (b) => b.value) !== words) throw e; } // fine when Hasanify has chosen the same meanwhile
  await wait(300);
}
async function person(page) { await choose(page, COUNTRY, 'United States', 'united st'); await choose(page, STATE, 'Texas', 'tex'); }
const refused = (page) => page.$$eval('.fieldcontain.invalid > label', (l) => l.map((x) => x.textContent).join(', '));

let typing;
const lists = {
  name: 'BrassRing — the applicant chooses country and state while the page is being filled', url, page: () => apply([contact]),
  /** The person starts as soon as the first name is there. */
  async before(tab) {
    await tab.page.waitForSelector('#firstname');
    typing = tab.page.waitForFunction(() => document.getElementById('firstname').value, { timeout: 8000 }).then(() => person(tab.page)).then(() => null, (e) => e);
  },
  expect: filled, blank: ['fnpronouncekey', 'fax'],
  async steps(tab, { check, problems }) {
    const wrong = await typing; if (wrong) problems.push(`the person could not go on: ${String(wrong).slice(0, 160)}`);
    await tab.settle({ quiet: 2500 });
    await check({ expect: { [COUNTRY]: 'United States', [STATE]: 'Texas' } }, 'what the person chose');
    await next(tab.page, 1).catch(async () => problems.push(`the site refused the page: ${await refused(tab.page)}`));
  },
  async human(page) { await byHand(page); await person(page); await wait(1200); await next(page, 1); },
};
const FAX = '5125550199';
const box = {
  name: 'BrassRing — the applicant clicks into a box and types while the page is being filled', url, page: () => apply([contact]),
  async before(tab) {
    await tab.page.waitForSelector('#firstname');
    await tab.page.evaluate(() => { window.__keys = {}; addEventListener('keydown', (e) => { if (e.isTrusted && /^\d$/.test(e.key)) window.__keys[e.target.id] = (window.__keys[e.target.id] ?? '') + e.key; }, true); });
    typing = tab.page.waitForFunction(() => document.getElementById('firstname').value, { timeout: 8000, polling: 20 }).then(async () => {
      await tab.page.click('#fax'); await wait(500); await tab.page.keyboard.type(FAX, { delay: 60 }); await tab.page.keyboard.press('Tab');
    }).then(() => null, (e) => e);
  },
  expect: { ...filled, fax: FAX }, blank: ['fnpronouncekey'],
  async steps(tab, { problems }) { const wrong = await typing; if (wrong) problems.push(`the person could not type: ${String(wrong).slice(0, 160)}`);
    const keys = await tab.page.evaluate(() => window.__keys); if (keys.fax !== FAX) problems.push(`the person typed ${FAX} into the fax box; the keys arrived in ${JSON.stringify(keys)}`);
    await tab.settle({ quiet: 2500 });
  },
  async human(page) { await byHand(page); await type(page, 'fax', FAX); await wait(1200); },
};
export default [lists, box];
