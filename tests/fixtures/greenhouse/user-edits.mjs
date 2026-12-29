/** After filling, the applicant corrects and clears answers with the board's own controls. Whatever they decide has to stay. */
import { BASICS, basics, board, choose, services, sleep, write } from './_board.mjs';

const questions = [
  { key: 'website', id: 42000001, label: 'Website', type: 'text' },
  { key: 'sponsorship', id: 42000002, label: 'Will you now or in the future require sponsorship for employment visa status?', required: true, options: ['Yes', 'No'] },
  { key: 'source', id: 42000003, label: 'How did you hear about this job?', options: ['Company website', 'Friend or colleague', 'LinkedIn', 'Other'] },
];
const NOT_DISABLED = 'No, I do not have a disability and have not had one in the past';
const filled = { gender: 'Female', disability_status: NOT_DISABLED, location: 'Austin, Texas, United States', website: 'https://jordan.example.com' };

/** The round "x" inside a dropdown. It also opens the menu, so click elsewhere afterwards. */
const clear = async (page, id) => {
  await (await page.evaluateHandle((x) => document.getElementById(x).closest('.select-shell').querySelector('[aria-label="Clear selections"]'), id)).asElement().click();
  await sleep(40);
  await page.click('h1');
};
const clearAll = async (page) => {
  await clear(page, 'gender');
  await clear(page, 'candidate-location');
  await page.click('[id="disability_status"]'); // the same with the keyboard
  await page.keyboard.press('Backspace');
  await page.click('h1');
  await page.click('[id="42000001"]', { count: 3 });
  await page.keyboard.press('Backspace');
};
const change = async (page) => {
  await choose(page, '42000002', 'Yes');
  await choose(page, '42000003', 'Friend or colleague');
};
const byHand = async (page) => {
  await basics(page);
  await choose(page, 'candidate-location', filled.location, 'Austin');
  await write(page, '42000001', filled.website);
  await choose(page, '42000002', 'No');
  await choose(page, '42000003', 'LinkedIn');
  await choose(page, 'gender', 'Female');
  await choose(page, 'disability_status', NOT_DISABLED);
};
const base = { page: board({ resume: false, location: 'optional', questions, eeoc: true }), routes: services() };
const blank = Object.keys(filled);

export default [
  {
    ...base, name: 'Greenhouse — cleared answers stay empty', url: 'https://job-boards.greenhouse.io/acme/jobs/5550105001',
    expect: { ...BASICS, sponsorship: 'No', source: 'LinkedIn' }, blank,
    steps: async (tab, { check }) => {
      await check({ expect: filled }, 'after filling');
      await clearAll(tab.page);
      await sleep(10500); // the assistant re-checks its work after 1.5, 4 and 9 seconds
      await tab.settle();
    },
    human: async (page) => { await byHand(page); await clearAll(page); },
  },
  {
    ...base, name: 'Greenhouse — corrected answers stay corrected', url: 'https://job-boards.greenhouse.io/acme/jobs/5550105002',
    expect: { ...BASICS, ...filled, sponsorship: 'Yes', source: 'Friend or colleague' },
    steps: async (tab) => { await change(tab.page); await sleep(4500); await tab.fill(); },
    human: async (page) => { await byHand(page); await change(page); },
  },
];
