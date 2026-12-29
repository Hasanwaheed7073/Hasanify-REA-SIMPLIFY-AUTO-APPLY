import { sleep } from '../../harness/browser.mjs';
import { myExperience } from './_pages.mjs';
import { laterLooks, person, URL, workday } from './_site.mjs';

/**
 * The applicant starts typing as soon as the page has been filled. The search boxes on this step empty themselves, so the
 * extension comes back to them several times; the applicant's cursor must stay where it is, and every letter must arrive.
 */
const TEXT = 'I built the sales forecast, automated the weekly report and trained four colleagues in SQL and Tableau.';

async function typeSlowly(page) {
  const box = await page.waitForSelector('[data-automation-id=formField-roleDescription] textarea');
  await box.evaluate((x) => x.scrollIntoView({ block: 'center' }));
  await box.click();
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.type(TEXT, { delay: 90 }); // about nine seconds
  await page.keyboard.press('Tab');
  await sleep(100);
}

export default {
  name: 'Workday — typing is not interrupted while the extension checks its work',
  url: URL,
  page: workday({ steps: [myExperience()] }),
  async human(page) {
    await person(page).add('Work Experience');
    await typeSlowly(page);
  },
  async steps(tab) {
    await typeSlowly(tab.page);
    await laterLooks(tab);
  },
  expect: { 'job1.roleDescription': TEXT },
};
