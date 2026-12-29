import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { ashby, system, withoutExtension } from './_form.mjs';

/** Ashby's job page is one single-page app: things that appear, or are built anew, without a page load. */
const questions = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' }),
  { key: 'phone', type: 'phone', title: 'Phone', want: /512.*555.*0143/, enter: '512-555-0143' },
  system('resume', { type: 'file', title: 'Resume', want: 'Jordan_Testwell_Resume.pdf' }),
  { key: 'linkedin', type: 'url', title: 'LinkedIn Profile', required: false, want: 'https://www.linkedin.com/in/jordan-testwell-example' },
  system('location', { type: 'location', title: 'Location', required: false, want: 'Austin, Texas, United States' }),
  { key: 'company', type: 'text', title: 'Current company', want: 'Northwind Analytics' },
];
const JOB = 'https://jobs.ashbyhq.com/acme/77c1b0f4-6a0d-4d0e-9d39-0e5a4b7c2d18';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The applicant arrives on "Overview" and opens the "Application" tab; the questions come from the server. */
const openTab = async (page) => { await page.click('#job-application-form'); };
const overview = ashby({ name: 'Ashby — opened from the Overview tab, filled automatically', url: JOB, questions, delay: 700, extra: { auto: true, before: (tab) => openTab(tab.page) } });
const fillIn = overview.human;
overview.human = async (page, tab) => { await withoutExtension(page, tab); await openTab(page); await page.waitForSelector('#_systemfield_name'); await fillIn(page, tab); };

/** The site's own "Autofill from resume" writes what it read into the form and mounts it anew. */
const parsed = { name: 'Jordan Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143' };
async function useSiteAutofill(page) {
  const file = path.join(os.tmpdir(), 'hasanify-test-files', RESUME.fileName);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await (await page.$('.ashby-application-form-autofill-input-root input')).uploadFile(file);
  await wait(1600);
}
const used = { blank: [], expect: { autofillUploader: RESUME.fileName } };
const withoutUploader = (fx) => ({ ...fx, blank: fx.blank.filter((k) => k !== 'autofillUploader') });

const siteFirst = withoutUploader(ashby({
  name: 'Ashby — after the site\'s own "Autofill from resume"', url: `${JOB}/application`, questions, parsed,
  extra: { ...used, before: (tab) => useSiteAutofill(tab.page) },
}));
const typeRest = siteFirst.human;
siteFirst.human = async (page, tab) => {
  await useSiteAutofill(page);
  for (const id of ['_systemfield_name', '_systemfield_email']) { await page.click(`#${id}`, { count: 3 }); await page.keyboard.press('Backspace'); }
  await page.click('input[type=tel]', { count: 3 });
  await page.keyboard.press('Backspace');
  await typeRest(page, tab);
};

/** The applicant removes two optional answers after the fill; later the form is mounted anew. They must stay empty. */
const clear = async (page, selector) => { await page.click(selector, { count: 3 }); await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); await wait(100); };
const removeTwo = async (page) => { await clear(page, 'input[type=url]'); await clear(page, '[data-field-path=_systemfield_location] input'); await useSiteAutofill(page); };
const cleared = withoutUploader(ashby({
  name: 'Ashby — answers the applicant removed stay removed', url: `${JOB}/application`, parsed,
  questions: questions.map((q) => (['linkedin', 'location'].includes(q.key) ? { ...q, want: undefined, enter: q.want } : q)),
  extra: { ...used, steps: async (tab) => { await removeTwo(tab.page); await tab.settle({ quiet: 2500 }); } },
}));
const typeAll = cleared.human;
cleared.human = async (page, tab) => { await typeAll(page, tab); await removeTwo(page); };

export default [overview, siteFirst, cleared];
