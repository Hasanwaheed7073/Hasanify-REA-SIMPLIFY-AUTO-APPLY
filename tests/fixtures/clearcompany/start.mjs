import { apply, routes, url, COMPANY, JOB, at } from './_clearcompany.mjs';

/** ClearCompany, first step (this part was seen live): name, e-mail twice, mobile phone, two consents. */
const box = (name) => `#personal-info-form .${name}`;
const type = async (page, where, text) => { await page.click(where, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); };
const consent = (page, name, value) => page.evaluate((n, v) => document.querySelector(`input[name="${n}"][value="${v}"]`).id ||= `${n}-${v}`, name, value).then(() => page.click(`label:has(> [name="${name}"][value="${value}"])`));
async function byHand(page) {
  for (const [name, text] of [['first-name', 'Jordan'], ['last-name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['email-confirm', 'jordan.testwell@example.com'], ['mobile-number', '512-555-0143']]) await type(page, box(name), text);
}
const person = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', again: 'jordan.testwell@example.com', mobile: /512\D*555\D*0143$/ };

export default [
  {
    name: 'ClearCompany — first step', url, page: apply(), routes,
    steps: async (tab, { problems }) => {
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.company !== COMPANY && info.company !== 'Haldengrid') problems.push(`company: expected "${COMPANY}", got "${info.company}"`);
      if (info.title !== JOB) problems.push(`job title: expected "${JOB}" (it stands above the form), got "${info.title}"`);
    },
    expect: { ...person, step: 'start' }, blank: ['texts', 'future'], human: byHand,
  },
  {
    name: 'ClearCompany — first step changed by hand, then the application itself', url, page: apply(), routes, submits: true, // the applicant presses "Continue"
    steps: async (tab, { check }) => {
      const { page } = tab;
      await type(page, box('last-name'), 'Testwell-Ames'); await type(page, box('mobile-number'), '');
      await tab.settle({ quiet: 4500 }); await check({ expect: { last: 'Testwell-Ames' }, blank: ['mobile', 'texts', 'future'] }, 'changed by hand');
      await tab.fill(); await tab.settle({ quiet: 2500 }); await check({ expect: { last: 'Testwell-Ames', first: 'Jordan', again: person.again }, blank: ['mobile', 'texts', 'future'] }, 'filled again');
      await consent(page, 'sms-opt-in', 'false'); await consent(page, 'future-consideration', 'false'); await page.click('#personal-info-form .submit-button');
      await page.waitForSelector(at('street')); await tab.settle({ quiet: 3000 });
    },
    // The next page is drawn into the same document: the assistant goes on there without being asked again.
    expect: { step: 'page 1', last: 'Testwell-Ames', texts: 'false', future: 'false', city: 'Austin', zip: '78704', employer: 'Northwind Analytics' },
    async human(page) {
      await byHand(page); await type(page, box('last-name'), 'Testwell-Ames'); await type(page, box('mobile-number'), '');
      await consent(page, 'sms-opt-in', 'false'); await consent(page, 'future-consideration', 'false'); await page.click('#personal-info-form .submit-button');
      await page.waitForSelector(at('street')); for (const [k, v] of [['city', 'Austin'], ['zip', '78704'], ['employer', 'Northwind Analytics']]) await type(page, at(k), v);
    },
  },
];
