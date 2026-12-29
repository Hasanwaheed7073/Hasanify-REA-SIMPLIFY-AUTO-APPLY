/**
 * Rippling fixtures are the standard fields plus a list of the employer's questions:
 *   { key, type: text|long|dropdown|radio|checks|scale|date, title, description, options, max, required,
 *     want: what the site must have stored (value, RegExp or function); leave it out → the question must stay blank,
 *     enter: what the person in human() enters when that isn't `want` itself }
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const SOURCE = fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'), 'utf8');
const uuid = (key) => crypto.createHash('md5').update(`rippling ${key}`).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-4$3-a$4-$5');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const BASIC = [['first_name', 'First name', true], ['last_name', 'Last name', true], ['email', 'Email', true], ['pronouns', 'Pronouns'], ['current_company', 'Current company'],
  ['phone_number', 'Phone number', true], ['location', 'Location', true], ['linkedin_link', 'LinkedIn Link', true], ['website_link', 'Website link']].map(([oid, title, required]) => ({ oid, title, required: !!required }));

/** What the site must have for the standard fields. */
export const STANDARD = {
  resume: RESUME.fileName, first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', pronouns: 'They/them/theirs', current_company: 'Northwind Analytics',
  dial: '+1 US', phone_number: '512-555-0143', location: 'Austin, TX, USA', externalPlaceId: 'place-Austin, TX, USA',
  linkedin_link: /linkedin\.com\/in\/jordan-testwell-example/, website_link: /jordan\.example\.com|portfolio\.example\.com/,
};
/** The survey Rippling adds for American employers. */
export const SURVEY = { gender: 'Female', race: 'Asian', hispanicOrLatino: 'No', veteranStatus: 'I am not a protected veteran' };

const PLACES = ['Austin, TX, USA', 'Austin, MN, USA', 'Austin, Manitoba, Canada', 'Dallas, TX, USA', 'San Marcos, TX, USA'];
const words = (s) => s.toLowerCase().replace(/united states|\busa?\b/g, 'usa').replace(/texas/g, 'tx').split(/[\s,]+/).filter(Boolean);

async function human(page, questions, { survey, parse }) {
  const $ = async (selector) => { const el = await page.waitForSelector(selector); await el.evaluate((n) => n.scrollIntoView({ block: 'center' })); return el; };
  const says = async (scope, selector, text) => { await $(scope); const el = (await page.evaluateHandle((s, sel, t) => [...document.querySelector(s).querySelectorAll(sel)].find((n) => n.textContent === t), scope, selector, text)).asElement(); if (!el) throw new Error(`nothing says "${text}" in ${scope}`); await el.click(); };
  const type = async (testid, text) => { const box = await $(`[data-testid="${testid}"] input, [data-testid="${testid}"] textarea`); await box.click(); await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control'); await page.keyboard.type(text); };
  const pick = async (testid, text, search) => { await (await $(`[data-testid="${testid}"] [role=combobox], [data-testid="${testid}"] input`)).click(); if (search) await type(testid, search); await page.waitForSelector('[role=option]'); await wait(300); await says('[role=listbox]', '[role=option]', text); };
  const dir = path.join(os.tmpdir(), 'hasanify-test-files');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, RESUME.fileName), Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await (await page.$('[data-testid=input-resume]')).uploadFile(path.join(dir, RESUME.fileName));
  if (parse) { await page.waitForFunction(() => window.__parsed); await wait(2700); } // the notice covers the page for a moment
  for (const [id, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['current_company', 'Northwind Analytics'], ['phone_number', '5125550143'], ['linkedin_link', 'https://www.linkedin.com/in/jordan-testwell-example'], ['website_link', 'https://jordan.example.com']]) await type(id, text);
  await pick('pronouns_strategy', 'They/them/theirs', 'They');
  await pick('location', 'Austin, TX, USA', 'Austin');
  for (const q of questions) {
    const id = `customQuestions.6b0629abbdb399e4edbd9f95.${q.id}`, value = q.enter ?? q.want;
    if (value === undefined) continue;
    if (q.type === 'dropdown') await pick(id, value);
    else if (q.type === 'date') { const [y, m, d] = value.split('-'); for (const [k, v] of Object.entries({ month: m, day: d, year: y })) await (await $(`[data-testid="${id}"] [data-testid=input-${k}]`)).type(v); }
    else if (q.options || q.type === 'scale') for (const v of [].concat(value)) await says(`[data-testid="${id}"]`, '[role=radio], [role=checkbox]', v);
    else await type(id, value);
    await wait(60);
  }
  if (survey) for (const [k, v] of Object.entries(SURVEY)) await pick(`eeoc.${k}`, v);
}

/** A complete fixture. `parse`: what the site reads from the resume and writes over the form a moment later. */
export function rippling({ name, questions = [], survey = false, parse, expect = {}, extra = {} }) {
  const list = questions.map((q) => ({ id: uuid(q.key), ...q }));
  const data = JSON.stringify({ basic: BASIC, questions: list, survey, parse: !!parse }, (k, v) => (k === 'want' || k === 'enter' ? undefined : v));
  return {
    name, url: 'https://ats.rippling.com/acme/jobs/5a0f6c3e-7d21-4b98-9e54-1c2b3a4d5e6f/apply?step=application',
    page: () => appPage(`${SOURCE}\ncreateRoot(document.getElementById('__next')).render(<Application {...${data}} />);`, { title: 'Apply - Senior Data Analyst', body: '<div id="__next"></div>' }),
    routes: {
      '/places': (req, url) => ({ delay: 150, type: 'application/json', body: JSON.stringify(PLACES.filter((p) => words(url.searchParams.get('q')).every((w) => p.toLowerCase().includes(w)))) }),
      '/api/v1/board/acme/jobs/parse_resume': { delay: 6000, type: 'application/json', body: JSON.stringify(parse ?? {}) },
    },
    expect: { ...STANDARD, ...(survey ? SURVEY : {}), ...Object.fromEntries(list.filter((q) => q.want !== undefined).map((q) => [q.key, q.want])), ...expect },
    blank: ['sms_opt_in', 'aiOptOut', ...list.filter((q) => q.want === undefined).map((q) => q.key)],
    human: (page) => human(page, list, { survey, parse }),
    // Reading a resume takes some seconds. Look at the form only after that, and after the extension had time to notice.
    ...(parse ? { steps: async ({ page }) => { await page.waitForFunction(() => window.__parsed); await wait(10000); } } : {}),
    ...extra,
  };
}
