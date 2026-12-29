/**
 * Ashby fixtures are lists of questions:
 *   { key, type, title, description, options, required, path,
 *     want: what the site must have stored (value, RegExp or function); leave it out → the question must stay blank,
 *     enter: what the person in human() enters when that isn't `want` itself }
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const SOURCE = ['_form.jsx', '_page.jsx'].map((f) => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8')).join('\n');

/** Ashby names its fields after the question's uuid. */
const uuid = (key) => crypto.createHash('md5').update(key).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-4$3-a$4-$5');
const named = (list) => list?.map((q) => ({ path: uuid(q.key), ...q }));

/** What the server knows. Place names are written like Ashby's own (path of the place, smallest first). */
const SERVER = {
  ApiAutocompleteGeoLocation: ['Austin, Texas, United States', 'Austin, Minnesota, United States', 'Austin, Manitoba, Canada', 'Round Rock, Texas, United States', 'Denver, Colorado, United States'],
  ApiAutocompleteSchool: ['University of Texas at Austin', 'University of Texas at Dallas', 'Texas State University', 'Texas Tech University', 'Austin Community College'],
};
const routes = {
  '/api/non-user-graphql': (req) => {
    const { operationName, variables } = JSON.parse(req.postData());
    const words = variables.text.toLowerCase().split(/[\s,]+/).filter(Boolean);
    const result = words.length ? SERVER[operationName].filter((s) => words.every((w) => s.toLowerCase().includes(w))).map((label) => ({ label })) : [];
    return { delay: 120, type: 'application/json', body: JSON.stringify({ data: { result } }) };
  },
};

const SYSTEM = { name: '_systemfield_name', email: '_systemfield_email', resume: '_systemfield_resume', location: '_systemfield_location', gender: '_systemfield_eeoc_gender', race: '_systemfield_eeoc_race', veteran: '_systemfield_eeoc_veteran_status' };
export const system = (key, rest) => ({ key, path: SYSTEM[key], ...rest });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Click the element that says exactly `text`, inside the question's own block. */
async function clickText(page, scope, selector, text) {
  const el = (await page.evaluateHandle((s, sel, t) => [...document.querySelector(s).querySelectorAll(sel)].find((x) => x.getClientRects().length && x.textContent.trim() === t), scope, selector, text)).asElement();
  if (!el) throw new Error(`nothing says "${text}" in ${scope} ${selector}`);
  await el.click();
}

/** One question answered with mouse and keyboard. */
async function answer(page, q) {
  const scope = `[data-field-path="${q.path}"]`, value = q.enter ?? q.want;
  if (value === undefined || value === null) return;
  if (q.type === 'yesno') await clickText(page, scope, 'button', value ? 'Yes' : 'No');
  else if (q.type === 'file') {
    const dir = path.join(os.tmpdir(), 'hasanify-test-files');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, RESUME.fileName), Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await (await page.$(`${scope} input[type=file]`)).uploadFile(path.join(dir, RESUME.fileName));
    await wait(300);
  } else if (q.type === 'checks' || (q.type === 'select' && q.options.length <= 8)) for (const v of [].concat(value)) await clickText(page, scope, 'label', v);
  else if (q.type === 'select' || q.type === 'location') {
    await page.type(`${scope} input[role=combobox]`, value.split(',')[0]);
    await page.waitForSelector('[role=option]');
    await clickText(page, 'body', '[role=option]', value);
  } else if (q.type === 'date') { await page.type(`${scope} input`, value); await page.keyboard.press('Enter'); }
  else await page.type(`${scope} input, ${scope} textarea`, String(value));
  await wait(60);
}

/** For human() on pages that are filled automatically: the runner leaves automatic filling on, so switch it off and start over. */
export async function withoutExtension(page, tab) {
  await tab.chrome.background(async () => {
    const key = 'hasanify.settings', all = await chrome.storage.local.get(key);
    await chrome.storage.local.set({ [key]: { ...all[key], autoFillOnKnownATS: false } });
    await chrome.storage.session.clear();
  });
  await page.reload({ waitUntil: 'load' });
}

/** A `steps` check: a question left for the applicant has to show up, in words they recognize, in the assistant's list. */
export const mustList = (...patterns) => async (tab, { problems }) => {
  const listed = (await tab.summary()).report.filter((r) => !r.answered).map((r) => r.label);
  for (const p of patterns) if (!listed.some((t) => p.test(t))) problems.push(`assistant: does not list the open question ${p}; it lists ${JSON.stringify(listed)}`);
};

/** A complete fixture. `extra`: anything else the fixture runner accepts. */
export function ashby({ name, url = 'https://jobs.ashbyhq.com/acme/3f6c1d52-8a0e-4c57-9b1e-52d0c1a7e6f4/application', questions, survey, embed, delay, parsed = {}, extra = {} }) {
  const all = { questions: named(questions), survey: named(survey) };
  const list = [...all.questions, ...(all.survey ?? [])];
  const consents = list.map((q) => q.smsConsent).filter(Boolean);
  const byPath = Object.fromEntries(Object.entries(parsed).map(([key, v]) => [list.find((q) => q.key === key).path, v]));
  const data = JSON.stringify({ ...all, embed, delay, parsed: byPath }, (k, v) => (k === 'want' || k === 'enter' ? undefined : v));
  const { expect, blank, ...rest } = extra;
  return {
    name, url,
    page: () => appPage(`${SOURCE}\ncreateRoot(document.getElementById('root')).render(<JobPage {...${data}} />);`, { title: 'Senior Data Analyst @ Acme', head: '<meta property="og:site_name" content="Acme">' }),
    routes,
    expect: { ...Object.fromEntries(list.filter((q) => q.want !== undefined).map((q) => [q.key, q.want])), ...expect },
    // Without a box for the resume itself, the site's own "Autofill from resume" is the only place for it.
    blank: [...(list.some((q) => q.type === 'file') ? ['autofillUploader'] : []), ...consents, ...list.filter((q) => q.type === 'date').map((q) => `${q.key}Calendar`), ...list.filter((q) => q.want === undefined && q.type !== 'education').map((q) => q.key), ...(blank ?? [])],
    human: async (page) => { for (const q of list) await answer(page, q); await wait(800); },
    ...rest,
  };
}
