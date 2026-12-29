/**
 * LinkedIn after an application: the applicant used Autofill once in an Easy Apply dialog and then opens the ordinary job
 * search in the same tab. No application is open there and nobody asked for filling, so its search boxes must stay as they are.
 * Nothing seen live, see _modal.mjs (search boxes from public scripts; that they start empty on this page is from memory).
 */
import { sleep } from '../../harness/browser.mjs';
import { byHand, countryCodes, easyApply, open } from './_modal.mjs';

const steps = [{ title: 'Contact info', items: [
  { key: 'email', id: 90000001, t: 'select', q: 'Email address', req: true, options: ['jordan.testwell@example.com'], value: 'jordan.testwell@example.com' },
  { key: 'phoneCountry', id: 90000002, t: 'select', q: 'Phone country code', req: true, options: countryCodes('United States (+1)') },
  { key: 'phone', id: 90000003, t: 'text', q: 'Mobile phone number', req: true, tail: 'phoneNumber-nationalNumber' },
] }];
const places = ['Austin, Texas, United States', 'Austin, Texas Metropolitan Area', 'Austin, Minnesota, United States'];
const SEARCH = 'https://www.linkedin.com/jobs/search/';

export default {
  name: 'LinkedIn — the job search opened after an application',
  url: 'https://www.linkedin.com/jobs/view/4012345678/',
  page: easyApply({ company: 'Foxglove Analytics', job: 'Senior Data Analyst', steps, places, shadow: true }),
  routes: { [SEARCH]: easyApply({ company: 'Larkspur Outfitters', job: 'Data Analyst', steps, places }) },
  expect: {},
  blank: ['navSearch', 'navLocation', 'messageSearch', 'message'],
  before: (tab) => open(tab.page),
  async steps(tab, { check }) {
    await check({ expect: { phone: /512.?555.?0143/ } }, 'the application');
    await tab.page.goto(SEARCH, { waitUntil: 'load' });
    await tab.waitForEngine();
    await sleep(6000);
    await tab.settle();
  },
  async human(page) {
    await open(page);
    await byHand(page, steps[0].items[2], '5125550143');
    await page.goto(SEARCH, { waitUntil: 'load' });
    await sleep(500);
  },
};
