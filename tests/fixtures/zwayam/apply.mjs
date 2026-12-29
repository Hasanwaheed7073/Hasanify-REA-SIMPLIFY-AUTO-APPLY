/** Zwayam: the job form behind "Apply Now", whose resume reader overwrites what is there; the general application in a window; what the applicant changed; sending. */
import { clickText, pickResume } from '../bamboohr/_person.mjs';
import { zwayam } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const url = 'https://acmeretail.openings.co/job-view/senior-data-analyst-bengaluru?id=482913';
const COMPANY = 'Acme Retail', JOB = 'Senior Data Analyst';
/** The site's reader takes the city of an old job and counts only part of the years. */
const reads = { firstName: 'JORDAN', lastName: 'LEE TESTWELL', emailId: 'jordan.testwell@example.com', phoneNoWithoutCountryCode: '5125550143', location: 'Dallas', experience: 5.5 };
const box = (label) => `input[aria-label="${label}"]`;
const F = { first: box('First Name'), last: box('Last Name'), email: box('Email'), phone: box('Phone Number'), place: box('Current Location'), years: box('Total Experience in years'), birth: 'input[type=date]' };
const retype = async (p, css, text) => { await p.click(css); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
const birthday = async (p) => { await p.focus(F.birth); await p.keyboard.type('01151990'); };
const apply = async (p) => { await p.waitForSelector('.card button'); await clickText(p, 'button', 'Apply Now'); await p.waitForSelector(F.first); };
const read = async (p) => { await pickResume(p, '#resume-input'); await p.waitForFunction(() => window.__state().resume); await wait(200); };
const me = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, resume: 'Jordan_Testwell_Resume.pdf' };
const byHand = async (p) => { await apply(p); await read(p); await retype(p, F.first, 'Jordan'); await retype(p, F.last, 'Testwell'); await retype(p, F.place, 'Austin, Texas'); await retype(p, F.years, '8'); };

export default [
  {
    name: 'Zwayam — "Apply Now", then the site\'s resume reader puts an old city and half of the years in', url,
    page: () => zwayam({ company: COMPANY, job: JOB, reads, readsFor: 2500 }),
    before: async (tab) => apply(tab.page),
    expect: { ...me, first: /^jordan$/i, currentLocation: /^Austin/, totalExp: (v) => +v >= 7.5 && +v <= 9 }, blank: ['dateOfBirth'],
    async steps(tab, { problems }) {
      await tab.settle({ quiet: 2500 });
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (info.company !== COMPANY || info.title !== JOB || !info.ats) problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
      if (!(await tab.summary()).report.some((r) => /date of birth/i.test(r.label))) problems.push('the empty, required "Date of Birth" is not on the applicant\'s list');
    },
    human: byHand,
  },
  {
    name: 'Zwayam — the resume reader answers just after the location was filled in', url,
    page: () => zwayam({ company: COMPANY, job: JOB, reads, readsFor: 4000, unlucky: true }),
    before: async (tab) => apply(tab.page),
    expect: { ...me, first: /^jordan$/i, currentLocation: /^Austin/, totalExp: (v) => +v >= 7.5 && +v <= 9 },
    async steps(tab) { await tab.settle({ quiet: 2500 }); },
    human: byHand,
  },
  {
    name: 'Zwayam — what the applicant changed or emptied stays that way, the removed resume stays away', url,
    page: () => zwayam({ company: COMPANY, job: JOB }),
    before: async (tab) => apply(tab.page),
    expect: { first: 'Jo', last: 'Testwell', currentLocation: 'Bengaluru', totalExp: '6.5', dateOfBirth: '1990-01-15' }, blank: ['phone', 'resume'],
    async steps(tab, { check }) {
      const p = tab.page; await tab.settle({ quiet: 1500 });
      await check({ expect: { first: 'Jordan', resume: me.resume, currentLocation: /^Austin/ } }, 'first fill');
      await retype(p, F.first, 'Jo'); await retype(p, F.phone, ''); await retype(p, F.place, 'Bengaluru'); await retype(p, F.years, '6.5'); await birthday(p); await p.click('[aria-label="Remove file"]');
      await wait(2500); await check({ expect: { first: 'Jo', currentLocation: 'Bengaluru', totalExp: '6.5' }, blank: ['phone', 'resume'] }, 'two seconds later, nobody pressed Autofill');
      await tab.fill(); await tab.settle({ quiet: 1500 });
    },
    async human(p) { await apply(p); await retype(p, F.first, 'Jo'); await retype(p, F.last, 'Testwell'); await retype(p, F.place, 'Bengaluru'); await retype(p, F.years, '6.5'); await birthday(p); },
  },
  {
    name: 'Zwayam — the general application in a window: interests count only after Enter, the upload box goes once a file is chosen',
    url: 'https://acmeretail.openings.co/jobs', page: () => zwayam({ company: COMPANY, general: true }),
    before: async (tab) => { await clickText(tab.page, 'button', 'Submit General Application'); await tab.page.waitForSelector('[name=firstName]'); await wait(300); },
    // The server wants ten digits. "Areas of Interest" is the applicant's own choice; their skills would do, but not words that were typed and never added.
    expect: { ...me, phone: /^\D*512\D*555\D*0143$/, currentLocation: /^Austin/, totalExp: '8', interests: (v) => [].concat(v ?? []).every((x) => ['SQL', 'Python', 'Tableau', 'dbt'].includes(x)) }, blank: ['stillTyped'],
    async human(p) {
      await clickText(p, 'button', 'Submit General Application'); await p.waitForSelector('[name=firstName]'); await wait(300);
      for (const [n, v] of Object.entries({ firstName: 'Jordan', lastName: 'Testwell', email: me.email, phone: '5125550143', currentLocation: 'Austin, Texas', totalExp: '8' })) { await p.click(`[name=${n}]`); await p.keyboard.type(v); }
      await p.click('[placeholder^="Type and press Enter"]'); await p.keyboard.type('SQL'); await p.keyboard.press('Enter');
      await pickResume(p, '#general-resume-input'); await wait(300);
    },
  },
  {
    name: 'Zwayam — sent: a message for five seconds, and the form is gone', url, submits: true,
    settings: { preSubmitCheck: false }, // the years were counted from the work history: Hasanify would ask first
    page: () => zwayam({ company: COMPANY, job: JOB }),
    before: async (tab) => apply(tab.page),
    expect: { ...me, dateOfBirth: '1990-01-15' },
    async steps(tab, { problems }) {
      const p = tab.page; await tab.settle({ quiet: 1500 }); await birthday(p); await clickText(p, 'button', 'Submit Application');
      await p.waitForFunction(() => window.__sent, { timeout: 8000 }); await wait(1000);
      const said = (await tab.engine(() => globalThis.HasanifyPage.thanks())).flat();
      if (!said.length) problems.push('"Application Submitted Successfully! Thank you for applying. …" is not taken for a confirmation');
      const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
      if (apps.length !== 1 || apps[0].title !== JOB || apps[0].company !== COMPANY) problems.push(`the list of applications holds ${JSON.stringify(apps.map((a) => [a.title, a.company]))}`);
    },
    async human(p) { await byHand(p); await retype(p, F.email, me.email); await retype(p, F.phone, '5125550143'); await birthday(p); await clickText(p, 'button', 'Submit Application'); await p.waitForFunction(() => window.__sent, { timeout: 8000 }); },
  },
];
