/**
 * Ceipal: contact details, an address in lists that depend on each other, work authorization, resume.
 */
import { AT, ceipal } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = {
  email: 'jordan.testwell@example.com', firstname: 'Jordan', middlename: 'Lee', lastname: 'Testwell', mobileNumber: /512\D*555\D*0143$/, address: /^1200 Barton Springs R/, country: 'United States', state: 'Texas', city: 'Austin', postalCode: '78704',
  workAuthorization: /^(?:US )?Citizen$/, primarySkill: 'Senior Data Analyst', resume: 'Jordan_Testwell_Resume.pdf', uploads: 1,
};
const NEVER = ['termsConditions'];

// ── a person ────────────────────────────────────────────────────────────────
async function choose(page, label, text, letters = '') {
  const field = await page.waitForFunction((t) => [...document.querySelectorAll('label.formL-1')].find((l) => l.textContent.trim().startsWith(t))?.parentElement, { timeout: 4000 }, label);
  await (await field.$('p-select')).click();
  await page.waitForSelector('.p-select-overlay');
  if (letters) await page.keyboard.type(letters);
  await (await page.waitForSelector(`.p-select-option[aria-label="${text}"]`, { timeout: 4000 })).click();
  await wait(200);
}
async function town(page, name) {
  await page.click('[name=city]', { count: 3 }); await page.keyboard.type(name);
  await (await page.waitForSelector(`.p-autocomplete-option[aria-label="${name}"]`, { timeout: 5000 })).click();
  await wait(200);
}
async function person(page) {
  await page.waitForSelector('#email'); await wait(2000);
  await byHand(page, { '#email': EXPECT.email, '#firstname': 'Jordan', '#middlename': 'Lee', '#lastname': 'Testwell', '#mobileNumber': '5125550143', '#address': '1200 Barton Springs Rd, Apt 4B' });
  await choose(page, 'Country', 'United States', 'United'); await wait(700); // the states come from the server
  await choose(page, 'State', 'Texas', 'Tex');
  await town(page, 'Austin');
  await byHand(page, { '#postalCode': '78704' });
  await choose(page, 'Work Authorization', 'US Citizen', 'US Cit');
  await byHand(page, { '#primarySkill': 'Senior Data Analyst', 'input[type=file]': RESUME_FILE });
}
/** Another town with its own zip code, the other two emptied again. */
async function change(page) {
  await town(page, 'Round Rock');
  await choose(page, 'Work Authorization', 'Select');
  await retype(page, '#address', '');
}

export default [
  {
    name: 'Ceipal — the portal every agency gets: country, state and city depend on each other', url: AT, page: ceipal(), expect: EXPECT, blank: NEVER, human: person,
    // The page names no company at all. The name of the system is not one.
    steps: (tab, { problems }) => mustKnow(tab, problems, { company: /^(?!ceipal)/i }),
  },
  { name: 'Ceipal — starts by itself', url: AT, page: ceipal(), auto: true, expect: EXPECT, blank: NEVER, human: person },
  {
    name: 'Ceipal — a town the applicant changed and answers they took out stay that way', url: AT, page: ceipal(),
    expect: { firstname: 'Jordan', country: 'United States', state: 'Texas', city: 'Round Rock', postalCode: '78664' }, blank: [...NEVER, 'workAuthorization', 'address'],
    human: async (page) => { await person(page); await change(page); },
    steps: async (tab) => {
      const { page } = tab; // whatever is still missing the applicant fills in first
      if ((await tab.answers()).country !== 'United States') { await choose(page, 'Country', 'United States', 'United'); await wait(700); }
      if ((await tab.answers()).state !== 'Texas') await choose(page, 'State', 'Texas', 'Tex');
      await change(page); await wait(1500); await tab.fill();
    },
  },
  {
    name: 'Ceipal — the applicant lives elsewhere: another country empties state, city and zip, and the old ones stay away', url: AT, page: ceipal(),
    expect: { firstname: 'Jordan', country: 'Canada' }, blank: [...NEVER, 'state', 'city', 'postalCode'],
    human: async (page) => { await person(page); await choose(page, 'Country', 'Canada', 'Cana'); },
    steps: async (tab) => { await choose(tab.page, 'Country', 'Canada', 'Cana'); await wait(1500); await tab.fill(); },
  },
];
