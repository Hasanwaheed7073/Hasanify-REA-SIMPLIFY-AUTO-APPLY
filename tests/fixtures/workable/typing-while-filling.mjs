import { EDUCATION, PERSONAL, RESUME_FIELD, UPLOADS, person, url, workablePage } from './_workable.mjs';

/**
 * The applicant has opened "+ Add" and types the school at a normal pace while the extension fills the rest of the
 * form: it must not take the keyboard away, and it must not add its own degree to a school it doesn't know. (Seen on a live Workable form: "Austin Community College"
 * became "Aus".)
 */
const typeSchool = async (page) => {
  await page.click('[data-ui="education"] [data-ui="add-section"]'); await page.waitForSelector('#school');
  await page.click('#school');
  await page.keyboard.type('Austin Community College', { delay: 120 });
};
export default {
  name: 'Workable — typing in a new entry while the extension fills it',
  url, page: workablePage([PERSONAL, { name: 'Profile', fields: [EDUCATION, RESUME_FIELD] }]), routes: UPLOADS,
  expect: { firstname: 'Jordan', lastname: 'Testwell', education: /^Austin Community College(?: \/|$)/ },
  before: async (tab) => { tab.typing = typeSchool(tab.page); await new Promise((r) => setTimeout(r, 700)); },
  steps: async (tab, { problems }) => {
    await tab.typing;
    const focus = await tab.page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    if (focus !== 'school') problems.push(`the keyboard focus was taken from the applicant: it is on "${focus}", expected "school"`);
    await tab.settle({ quiet: 1500 });
    await tab.page.click('[data-ui="education"] [data-ui="save-section"]');
  },
  human: async (page) => { const me = person(page); await me.personal(); await typeSchool(page); await page.click('[data-ui="education"] [data-ui="save-section"]'); },
};
