/**
 * After "Submit application" the board sometimes answers with a check instead: eight
 * one-letter boxes for a code it has just emailed ("Security code"), above a button that
 * stays disabled until all eight are filled. Only the applicant may type there. That has
 * to hold at the next company too, even with learning set to save by itself.
 */
import { BASICS, basics, board, services, sleep } from './_board.mjs';

const NEXT = 'https://job-boards.greenhouse.io/northpeak/jobs/5550114002';
const SUBMIT = '#application-form button[type="submit"]', CODE = 'A7K2M9QX';
const sent = (page) => page.evaluate(() => window.__submitted ?? 0);
const submit = async (page) => { await page.click(SUBMIT); await page.waitForSelector('#email-verification'); };
const typeCode = async (page) => {
  await page.click('#security-input-0');
  await page.keyboard.type(CODE, { delay: 25 });
  await page.waitForSelector(`${SUBMIT}:not([disabled])`);
  await page.click(SUBMIT);
  await sleep(700);
};

export default {
  name: 'Greenhouse — the emailed security code is left to the applicant',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550114001', submits: true, // this test presses the button itself
  page: async () => {
    const first = await board({ resume: false, verify: true })();
    const second = await board({ resume: false, verify: true, company: 'Northpeak', board: 'northpeak' }, { src: '/__next.js' })();
    return { html: first.html, routes: { ...first.routes, ...second.routes, [NEXT]: { body: second.html, type: 'text/html; charset=utf-8' } } };
  },
  routes: services(), settings: { learningMode: 'auto' },
  expect: BASICS, blank: ['code'],
  steps: async (tab, { check, problems }) => {
    await submit(tab.page);
    await sleep(4000); // the assistant looks for new fields every 2.5 seconds
    await check({ expect: BASICS, blank: ['code'] }, 'first company, code requested');
    await typeCode(tab.page);
    await check({ expect: { code: CODE } }, 'first company, code typed by the applicant');
    if ((await sent(tab.page)) !== 1) problems.push(`first company: the application did not go out (the site received ${await sent(tab.page)})`);
    await sleep(1200);
    await tab.page.goto(NEXT, { waitUntil: 'load' });
    await tab.waitForEngine();
    await tab.fill();
    await submit(tab.page);
    await sleep(4000);
    await tab.settle();
  },
  human: async (page) => {
    await basics(page);
    await submit(page);
    await typeCode(page);
    if ((await sent(page)) !== 1) throw new Error('the site did not receive the application');
    await page.goto(NEXT, { waitUntil: 'load' });
    await basics(page);
    await submit(page);
  },
};
