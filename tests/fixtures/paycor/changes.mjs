import { answer, CONTACT, expected, formPage, heading, questions, routes, typeContact } from './_paycor.mjs';

/**
 * Paycor — what the applicant changes or empties stays that way: when Autofill is pressed again,
 * and after the server sent the form back (the page is loaded again at the same address, empties
 * its boxes and brings back what sessionStorage holds; an emptied box is not in there).
 */
const YES_NO = ['Yes', 'No'], names = {};
const ASKED = [
  { key: 'authorized', label: 'Are you legally authorized to work in the United States?', options: YES_NO, required: 1 },
  { key: 'relocate', label: 'Are you willing to relocate?', options: [...YES_NO, 'Maybe (please explain below)'], required: 1 },
  { key: 'relocateWhy', label: "If you selected 'Maybe' for relocation, please explain your circumstances or preferences:", type: 'textarea' },
  { key: 'sponsorship', label: 'Will you now or in the future require sponsorship to work within the United States?', type: 'checkbox', options: YES_NO, required: 1 },
  { key: 'start', label: 'What is your anticipated start date?', type: 'date', required: 1 },
  { key: 'source', label: 'Where did you learn about Halden Grid?', options: ['Job Board (Indeed, LinkedIn, Etc.)', 'Employee Referral', 'Social Media', 'Other'], required: 1 },
];
const body = heading('Your plans') + questions(names, ASKED);
const by = (key) => ASKED.find((q) => q.key === key);
const at = (key) => `[name="${names[key]}"]:not([type=hidden])`;

/** Real clicks and typing: what somebody corrects after reading through the filled form. */
async function change(page) {
  await page.click('#city', { count: 3 }); await page.keyboard.type('Round Rock');
  await page.click('#preferredName', { count: 3 }); await page.keyboard.press('Backspace');
  await page.click('#zipCode', { count: 3 }); await page.keyboard.type('78681');
  await answer(page, names.relocate, by('relocate'), 'Maybe (please explain below)');
  await page.type(at('relocateWhy'), 'Within Texas only.');
  await answer(page, names.start, by('start'), '2027-04-01');
  await answer(page, names.source, by('source'), 'Employee Referral');
  await page.keyboard.press('Tab');
}
const AFTER = expected({ ...CONTACT, preferred: '', city: 'Round Rock', zip: '78681', authorized: 'Yes', relocate: 'Maybe (please explain below)', relocateWhy: 'Within Texas only.', sponsorship: 'No', start: '2027-04-01', source: 'Employee Referral' });

export default {
  name: 'Paycor — changed and emptied answers stay, also when the form comes back from the server',
  url: 'https://recruitingbypaycor.com/career/SubmitResume.action?clientId=8a7883c60000aaaa0188000000000001&id=8a7885b50000aaaa0188000000000011&lang=en',
  routes, page: () => formPage({ body, names }),
  expect: { ...AFTER, resume: /^(Jordan_Testwell_Resume\.pdf)?$/ }, // after the reload the browser has forgotten the file; the server has it
  async steps(tab, { check, problems }) {
    await check({ expect: expected({ ...CONTACT, authorized: 'Yes', relocate: 'No', sponsorship: 'No', start: '2027-03-15', source: 'Job Board (Indeed, LinkedIn, Etc.)' }) }, 'filled');
    await change(tab.page);
    await tab.settle({ quiet: 2500 });
    await check({ expect: AFTER }, 'changed by hand');
    await tab.fill();
    await check({ expect: AFTER }, 'Autofill pressed again');
    await tab.page.reload({ waitUntil: 'load' });
    await tab.waitForEngine();
    await tab.waitForRun().catch(() => {});
    await tab.settle({ quiet: 1500 });
    await check({ expect: { ...AFTER, resume: () => true } }, 'the form came back');
    await tab.fill();
    if (tab.dialogs?.length) problems.push(`the page asked: ${tab.dialogs.join(' / ')}`);
  },
  async human(page) {
    await typeContact(page);
    for (const [key, value] of [['authorized', 'Yes'], ['relocate', 'No'], ['sponsorship', 'No'], ['start', '2027-03-15'], ['source', 'Job Board (Indeed, LinkedIn, Etc.)']]) await answer(page, names[key], by(key), value);
    await change(page);
    await page.reload({ waitUntil: 'load' });
  },
};
