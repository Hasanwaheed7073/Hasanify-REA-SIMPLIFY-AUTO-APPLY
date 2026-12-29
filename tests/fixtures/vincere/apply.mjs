/**
 * Vincere's job portal: six boxes, a phone number with a flag, a place with suggestions; the last two pages are laid out as other
 * agencies have it.
 */
import { AGENCY, APPLY, GENERAL, JOB, vincere } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EXPECT = { resume: 'Jordan_Testwell_Resume.pdf', first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', full_phone: '+15125550143', flag: 'us', location: /^Austin\b/, city: 'Austin', state: 'Texas', country: 'United States' };
const NEVER = ['trap', 'valid_from'];

/** Types the beginning, waits for the suggestions, presses one. */
async function place(page, typed, wanted) {
  await page.click('#inp-location', { count: 3 }); await page.keyboard.press('Backspace'); await page.keyboard.type(typed);
  await (await page.waitForSelector(`xpath/.//ul[contains(@class,"ui-autocomplete")]//div[normalize-space()="${wanted}"]`, { visible: true, timeout: 4000 })).click();
}
async function person(page) {
  await byHand(page, { '#inp-first_name': 'Jordan', '#inp-last_name': 'Testwell', '#inp-email': 'jordan.testwell@example.com', '#inp-phone': '+15125550143' });
  await place(page, 'Austin', 'Austin, TX, USA');
  await byHand(page, { '#inp-resume': RESUME_FILE });
  await wait(1500); // the reader's veil
}
async function edits(page) {
  await retype(page, '#inp-last_name', '');
  await retype(page, '#inp-phone', '+15125550199');
  await place(page, 'Round', 'Round Rock, TX, USA');
}

export default [
  {
    name: 'Vincere — one job of an agency', url: APPLY, page: vincere(), expect: EXPECT, blank: NEVER, human: person,
    // The agency's name stands in the address only (kestrelford.vincere.io); "Vincere" is the system.
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: JOB, company: AGENCY }),
  },
  { name: 'Vincere — starts by itself', url: APPLY, page: vincere(), auto: true, expect: EXPECT, blank: NEVER, human: person },
  {
    name: 'Vincere — the general form without a job', url: GENERAL, page: vincere('general'), expect: EXPECT, blank: NEVER, human: person,
    steps: (tab, { problems }) => mustKnow(tab, problems, { company: AGENCY }),
  },
  {
    name: 'Vincere — a new number, an emptied box and another town stay that way', url: APPLY, page: vincere(),
    expect: { ...EXPECT, full_phone: '+15125550199', location: 'Round Rock, TX, USA', city: 'Round Rock', last_name: '' }, blank: NEVER,
    human: async (page) => { await person(page); await edits(page); },
    steps: async (tab) => { await wait(1200); await edits(tab.page); await wait(2500); await tab.fill(); },
  },
  {
    // "New Job Opening: …" names the job; the only <h1> closes the job description with the agency's name. The banner is about cookies.
    name: 'Vincere — source list, cover letter, a heading in the description, a cookie banner', url: APPLY, page: vincere('second'),
    expect: { ...EXPECT, source: 'LinkedIn' }, blank: [...NEVER, 'cover_letter', 'cookies'],
    human: async (page) => { await person(page); await byHand(page, { '#inp-candidate_source': 'LinkedIn' }); },
    steps: async (tab, { problems }) => {
      await mustKnow(tab, problems, { title: JOB });
      for (const r of (await tab.summary()).report) if (/statistics|necessary/i.test(r.label)) problems.push(`the assistant lists the cookie banner's tick box "${r.label}" (${r.reason}) among the questions`);
    },
  },
  {
    // The title holds the agency's address and no job. The first heading (h1 to h3) on the page is "Our use of cookies".
    name: 'Vincere — the general form under a cookie banner', url: GENERAL, page: vincere('general-cookies'), expect: EXPECT, blank: [...NEVER, 'cookies'], human: person,
    steps: (tab, { problems }) => mustKnow(tab, problems, { title: /^(?!.*cookie)/i }),
  },
];
