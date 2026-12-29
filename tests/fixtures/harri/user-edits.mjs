/**
 * Harri: what the applicant changed stays, in the sign-up frame as well as in the outer page: another first name, no e-mail address,
 * another answer to a question, the resume deleted with the bin beside it.
 */
import { apply, at, byHand, frameOf, resumeFile, SECTIONS as S, BASIC } from './_apply.mjs';
import { poll, sleep } from '../fountain/_tools.mjs';

const { email, ...REST } = BASIC;
async function retype(page, frame, selector, text) {
  await frame.click(selector);
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}
async function change(page) {
  const frame = await frameOf(page);
  await retype(page, frame, '#_r_0_', 'Jo'); await retype(page, frame, '#_r_2_', '');
  await (await page.evaluateHandle(() => [...document.querySelectorAll('[name="single_answer843_"]')].find((i) => /Indeed/.test(i.nextElementSibling.textContent)))).asElement().click();
  await page.click('.resume-upload-form .delete-btn');
}
export default {
  name: 'Harri — the applicant\'s corrections stay', url: at('Sunny-Side-Diner-Riverside', 2836317, 'cook'), before: async (tab) => { await frameOf(tab.page); },
  page: apply({ brand: 'Sunny Side Diner Riverside', job: 'Cook', place: 'Austin, Texas 78704, United States', sections: [S.resume(), S.questions({ list: [
    { key: 'eighteen', id: 842, type: 'yesno', text: 'Are you at least 18 years old?' },
    { key: 'heard', id: 843, type: 'single', required: false, text: 'How did you hear about us?', options: ['Indeed', 'LinkedIn', 'I am a guest'] },
  ] })] }),
  steps: async (tab, { check, problems }) => {
    await poll(async () => (await tab.answers()).resume, 5000);
    await check({ expect: { ...BASIC, eighteen: 'Yes', heard: 'LinkedIn', resume: 'Jordan_Testwell_Resume.pdf' } }, 'filled');
    const sent = await tab.page.evaluate(() => window.__uploads);
    if (sent !== 1) problems.push(`the resume was uploaded ${sent} times`);
    await change(tab.page);
    await sleep(10500);
    await tab.fill(); await tab.settle();
  },
  expect: { ...REST, first_name: 'Jo', eighteen: 'Yes', heard: 'Indeed' }, blank: ['email', 'password', 'resume'],
  human: async (page) => { await byHand(page, { yes_no_answer842_: 'Yes', single_answer843_: 'LinkedIn' }, resumeFile()); await change(page); },
};
