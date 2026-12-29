/**
 * Workstream: what the applicant changed or took away after filling stays that way (filled again after 10 seconds):
 * a retyped name, an emptied e-mail box, another radio answer, a removed resume (FilePond keeps nothing of it in the page).
 */
import { apply, at, byHand, BASIC_ANSWERS } from './_apply.mjs';
import { retype, poll } from '../fountain/_tools.mjs';
import { sleep } from '../../harness/browser.mjs';

const YN = ['Yes', 'No'], url = at('sunny-side-diner', 'barton-creek-75167', 'line-cook-41c0');
const student = '[id="3100003 - Yes"]', { email, ...REST } = BASIC_ANSWERS;
export default {
  name: 'Workstream — the applicant\'s corrections stay', url,
  page: apply({ url, brand: 'Sunny Side Diner', place: 'Barton Creek - Austin', job: 'Line Cook', card: false, questions: [
    { key: 'student', id: '3100003', type: 'radio', text: 'Are you currently a student?', options: YN },
    { key: 'eligible', smart: '1816637', text: 'Are you legally eligible to work in the US?' },
  ] }),
  steps: async (tab, { check, problems }) => {
    const { page } = tab;
    await poll(async () => (await tab.answers()).resume, 5000);
    await check({ expect: { ...BASIC_ANSWERS, student: 'No', eligible: 'yes', resume: 'Jordan_Testwell_Resume.pdf' } }, 'filled');
    const uploads = await page.evaluate(() => window.__uploads());
    if (uploads !== 1) problems.push(`the resume was uploaded ${uploads} times`);
    await change(page);
    await sleep(10500);
    await tab.fill(); await tab.settle();
    const again = await page.evaluate(() => window.__uploads());
    if (again !== uploads) problems.push('the removed resume was uploaded again');
  },
  expect: { ...REST, first_name: 'Jo', student: 'Yes', eligible: 'yes' }, blank: ['email', 'resume'],
  human: async (page, tab) => { await byHand(page, { 3100003: 'No', 1816637: 'yes' }); await change(page, false); },
};

async function change(page, resume = true) {
  await retype(page, '[name="position_application[first_name]"]', 'Jo');
  await retype(page, '[name="position_application[email]"]', '');
  await page.click(student);
  if (resume) await page.click('.filepond--action-remove-item');
}
