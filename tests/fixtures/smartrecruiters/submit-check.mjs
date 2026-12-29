import { sleep } from '../../harness/browser.mjs';
import { applyUrl, choose, oneclick, person, press, resume, type } from './_oneclick.mjs';

/**
 * A company without screening questions has "Submit" on the first page. The
 * button's word is slotted into a <button> in a shadow root, so a click on it
 * lands outside that button. Hasanify promises to hold an application back when
 * a text names another employer, and to note it in the tracker once it goes out.
 */
const WRONG = 'I have followed Globex Industries for years and would love to help your analytics team.';
const RIGHT = 'I have followed Acme Outdoor for years and would love to help your analytics team.';
const BOX = '#hiring-manager-message-input >>> textarea';

export default {
  name: 'SmartRecruiters — "Submit" is checked for another employer\'s name and the application is tracked',
  url: applyUrl(),
  submits: true, // this test presses the button itself
  page: oneclick({ single: true }),
  storage: { 'hasanify.companies': ['Globex Industries'] }, // an earlier application
  expect: { message: RIGHT },
  async steps(tab, { problems }) {
    const { page } = tab;
    const sent = () => page.evaluate(() => window.__submitted ?? 0);
    const message = async (text) => { await (await page.waitForSelector(BOX)).click({ count: 3 }); await page.keyboard.type(text); };
    // The applicant completes by hand what was left open, reuses an old text, and submits.
    const a = await tab.answers();
    if (!a.city) await choose(page, '[data-test="personal-info-location"] spl-autocomplete', 'Austin', 'Austin, TX, US');
    if (!a.resume.length) await resume(page);
    await message(WRONG);
    await press(page, 'footer-submit');
    await sleep(900);
    if (await sent()) problems.push('sent with a message that names another employer, without asking');
    else {
      await message(RIGHT);
      await press(page, 'footer-submit');
      await sleep(900);
      if ((await sent()) !== 1) problems.push(`after the correction: expected the application to go out once, the site received ${await sent()}`);
    }
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || !/^Acme ?Outdoor$/i.test(apps[0].company)) problems.push(`tracker: expected this application at Acme Outdoor, got ${JSON.stringify(apps.map((x) => [x.company, x.title]))}`);
  },
  async human(page) {
    await person(page);
    await type(page, BOX, RIGHT);
    await press(page, 'footer-submit');
    if ((await page.evaluate(() => window.__submitted)) !== 1) throw new Error('the site did not receive the application');
  },
};
