/**
 * Gem fixtures are lists of questions:
 *   { key, system (one of Gem's standard fields), type: text|long|radio|checks|dropdown|file, title, description, options, required,
 *     want: what the site must have stored (value, RegExp or function); leave it out → the question must stay blank,
 *     enter: what the person in human() enters when that isn't `want` itself }
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const SOURCE = fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'), 'utf8');

const field = (key, title, want, rest) => ({ key, system: true, type: 'text', title, want, ...rest });
/** Gem's standard fields, in its own order. */
export const STANDARD = [
  field('firstName', 'First name', 'Jordan'), field('lastName', 'Last name', 'Testwell'), field('email', 'Email', 'jordan.testwell@example.com'),
  field('linkedin', 'LinkedIn URL', /linkedin\.com\/in\/jordan-testwell-example/, { required: false, enter: 'https://www.linkedin.com/in/jordan-testwell-example' }),
  field('phone', 'Phone number', /512.?555.?0143/, { enter: '5125550143' }),
  field('location', 'Location', /^Austin, (Texas|TX)/, { enter: 'Austin, Texas' }),
  field('company', 'Company', 'Northwind Analytics', { required: false }), field('jobTitle', 'Job title', 'Senior Data Analyst', { required: false }),
  field('resume', 'Resume', RESUME.fileName, { type: 'file' }),
];

/** The government survey Gem adds for American employers. */
export const EEOC = [
  { key: 'gender', title: 'Gender', want: 'Female', options: ['Male', 'Female', 'Decline to self-identify'] },
  { key: 'race', title: 'Race', want: 'Asian (Not Hispanic or Latino)', options: ['Hispanic or Latino', 'White (Not Hispanic or Latino)', 'Black or African American (Not Hispanic or Latino)', 'Native Hawaiian or Other Pacific Islander (Not Hispanic or Latino)', 'Asian (Not Hispanic or Latino)', 'American Indian or Alaskan Native (Not Hispanic or Latino)', 'Two or more races (Not Hispanic or Latino)', 'Decline to self-identify'] },
  { key: 'veteran', title: 'Veteran status', want: 'I am not a protected veteran', options: ['I identify as one or more of the classifications of a protected veteran listed above', 'I am not a protected veteran', 'I decline to self-identify for protected veteran status'] },
  { key: 'disability', title: 'Disability status', want: 'No, I do not have a disability and have not had one in the past', options: ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I decline to self-identify for disability status'] },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The control a person sees next to `title`: the smallest block that holds both. */
const control = async (page, title, selector) => (await page.evaluateHandle((t, sel) => {
  const heading = [...document.querySelectorAll('.bodyImportant-13')].find((n) => n.firstChild.textContent === t);
  let box = heading;
  while (!box.querySelector(sel)) box = box.parentElement;
  return box.querySelector(sel);
}, title, selector)).asElement();

/** One question answered with mouse and keyboard. */
async function answer(page, q) {
  const value = q.enter ?? q.want;
  if (value === undefined) return;
  if (q.type === 'text' || q.type === 'long') await (await control(page, q.title, 'input, textarea')).type(value);
  else if (q.type === 'file') {
    const dir = path.join(os.tmpdir(), 'hasanify-test-files');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, RESUME.fileName), Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await (await control(page, q.title, 'input[type=file]')).uploadFile(path.join(dir, RESUME.fileName));
  } else if (q.type === 'radio' || q.type === 'checks') {
    const box = await control(page, q.title, 'label');
    const list = await box.evaluateHandle((l) => l.closest('.flex-9'));
    for (const v of [].concat(value)) await (await list.evaluateHandle((n, t) => [...n.querySelectorAll('label')].find((l) => l.textContent === t), v)).click();
  } else {
    await (await control(page, q.title, 'button')).click();
    await page.waitForSelector('menu');
    await (await page.evaluateHandle((t) => [...document.querySelectorAll('menu li')].find((l) => l.textContent === t), value)).click();
  }
  await wait(60);
}

/** A complete fixture. `extra`: anything else the fixture runner accepts. */
export function gem({ name, url = 'https://jobs.gem.com/acme/am9icG9zdDpBY21lVGVzdFBvc3Q/application', questions, survey, extra = {} }) {
  const list = [...questions, ...(survey ?? [])];
  const data = JSON.stringify({ questions, survey }, (k, v) => (k === 'want' || k === 'enter' ? undefined : v));
  return {
    name, url,
    page: () => appPage(`${SOURCE}\ncreateRoot(document.getElementById('content')).render(<Application {...${data}} />);`, { title: 'Senior Data Analyst', body: '<div id="content"></div>' }),
    expect: Object.fromEntries(list.filter((q) => q.want !== undefined).map((q) => [q.key, q.want])),
    blank: list.filter((q) => q.want === undefined).map((q) => q.key),
    human: async (page) => { for (const q of list) await answer(page, q); await wait(300); },
    ...extra,
  };
}
