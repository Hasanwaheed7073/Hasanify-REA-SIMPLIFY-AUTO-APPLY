/**
 * Dayforce: the applicant picks something else in a list right after the fill.
 * Ant Design shows the choice in a <span> next to an input that stays empty, and a
 * mouse choice raises no input or change event, so nothing in the box itself says
 * "answered" or "edited". The applicant's choice must stand.
 */
import { page } from './candidate-info.mjs';
import { url, choose, type } from './_ant.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export default {
  name: 'Dayforce — the applicant changes the state by hand', url, page,
  async steps(tab, { check }) {
    await check({ expect: { 'personalInfo.stateCode': 'TX' } }, 'after the fill');
    await choose(tab.page, 'personalInfo.stateCode', 'New York');
    await check({ expect: { 'personalInfo.stateCode': 'NY' } }, 'just chosen by hand');
    await sleep(11000); // the extension looks again 1.5, 4 and 9 seconds after a fill
  },
  expect: { 'personalInfo.stateCode': 'NY', 'personalInfo.countryCode': 'US' },
  async human(page) {
    await type(page, 'personalInfo.city', 'Austin');
    await choose(page, 'personalInfo.countryCode', 'United States of America', 'United');
    await choose(page, 'personalInfo.stateCode', 'Texas');
    await choose(page, 'personalInfo.stateCode', 'New York');
  },
};
