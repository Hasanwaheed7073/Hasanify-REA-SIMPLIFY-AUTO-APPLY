/**
 * Bullhorn with the voluntary self-identification block (a setting of the agency; US portals). Its lists are novo-select:
 * a bare <div tabindex="0"> without a role that says "Select...", with the list in a layer at the end of the page, and
 * novo-chips: a search box with chips whose rows are taken by where the mouse is, not by what is pressed.
 */
import { openForm, portal } from './_portal.mjs';
import { byHand } from '../wordpress/_site.mjs';
import { RESUME_FILE } from './_resume.mjs';

const ABOUT = { gender: 'F', ethnicity: ['AS'], veteran: 'N', disability: 'N' };
const CONTACT = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf' };
const OPTION = { gender: 'Female', ethnicity: 'Asian', veteran: 'Non-Veteran', disability: 'No Disability' };

/** Opens a list with a click and presses the row with these words, moving the mouse there as a hand does. */
async function pick(page, key, words = OPTION[key]) {
  const face = await page.$(`novo-control[data-automation-id=${key}] :is(novo-select > div, input.picker-input)`);
  await face.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await face.click();
  const row = await page.waitForFunction((t) => [...document.querySelectorAll('.novo-overlay-panel :is(li, novo-list-item)')].find((x) => x.textContent.trim() === t), {}, words);
  await row.click();
  await page.keyboard.press('Escape');
}

/** The short part; the name of the file appears once the portal has read it. */
async function contact(page) {
  await openForm(page);
  await byHand(page, { '#firstName': 'Jordan', '#lastName': 'Testwell', '#email': 'jordan.testwell@example.com', 'input#resume': RESUME_FILE });
  await page.waitForFunction(() => window.__answers().resume);
}

export default [
  {
    name: 'Bullhorn — voluntary self-identification (novo-select, novo-chips)',
    url: 'https://www.brightwaterstaffing.example/wp-content/plugins/bullhorn-oscp/#/jobs/30412', ...portal({ eeoc: true, consent: true }),
    before: (tab) => openForm(tab.page),
    expect: { ...CONTACT, ...ABOUT }, blank: ['consent', 'decoys'],
    steps: async (tab, { problems }) => {
      const open = await tab.page.evaluate(() => document.querySelector('.novo-overlay-panel')?.textContent.trim().slice(0, 60));
      if (open) problems.push(`a list was left open over the next questions: "${open}…"`);
    },
    human: async (page) => { await contact(page); for (const key of Object.keys(OPTION)) await pick(page, key); },
  },
  {
    name: 'Bullhorn — self-identification the applicant chose is kept',
    url: 'https://www.brightwaterstaffing.example/wp-content/plugins/bullhorn-oscp/#/jobs/30412', ...portal({ eeoc: true }),
    before: async (tab) => { await openForm(tab.page); await pick(tab.page, 'veteran', 'Decline to Answer'); },
    expect: { ...CONTACT, veteran: 'D' }, human: async (page) => { await contact(page); await pick(page, 'veteran', 'Decline to Answer'); },
  },
];
