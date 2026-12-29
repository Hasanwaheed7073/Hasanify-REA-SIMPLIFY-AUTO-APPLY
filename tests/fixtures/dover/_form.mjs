/**
 * Dover fixtures are lists of questions:
 *   { key, type: text|long|choice|many, title, options, max, required,
 *     showIf: { key, options } (only in the page while that question has one of these answers),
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
/** Questions are named by uuid: name="answers.<uuid>". */
const uuid = (key) => crypto.createHash('md5').update(`dover ${key}`).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-4$3-a$4-$5');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The fields every Dover form has. */
const STANDARD = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', linkedinUrl: /^https:\/\/(www\.)?linkedin\.com\/in\/jordan-testwell-example\/?$/, phoneNumber: /512.?555.?0143/, resume: RESUME.fileName };

async function human(page, questions, survey) {
  for (const [name, value] of Object.entries({ firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', linkedinUrl: 'https://www.linkedin.com/in/jordan-testwell-example', phoneNumber: '512 555 0143' })) await page.type(`#application-${name}`, value);
  const dir = path.join(os.tmpdir(), 'hasanify-test-files');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, RESUME.fileName), Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await (await page.$$('input[type=file]'))[1].uploadFile(path.join(dir, RESUME.fileName));
  const press = async (group, text) => (await page.evaluateHandle((g, t) => [...document.querySelector(`[aria-labelledby="${g}"]`).querySelectorAll('label')].find((l) => l.textContent === t), group, text)).click();
  for (const q of [...questions, ...(survey ?? [])]) {
    const value = q.enter ?? q.want;
    if (value === undefined) continue;
    const id = q.id ? `application-answers.${q.id}` : `eeo-${q.key}`;
    if (q.options) for (const v of [].concat(value)) await press(`${id}-label`, v);
    else await page.type(`[id="${id}"]`, value);
    await wait(80);
  }
}

/** A complete fixture. `extra`: anything else the fixture runner accepts. */
export function dover({ name, url = 'https://jobs.dover.com/acme/0b7e6a52-91d4-4f0e-8c33-5a1f2d9c7e10?src=app', questions, survey, extra = {} }) {
  const list = questions.map((q) => ({ id: uuid(q.key), ...q })), all = [...list, ...(survey ?? [])];
  const options = survey?.map((q) => ({ ...q, options: q.options.map((label, i) => ({ key: `${q.key}_${i}`, label })) }));
  const data = JSON.stringify({ questions: list, survey: options }, (k, v) => (k === 'want' || k === 'enter' ? undefined : v));
  return {
    name, url,
    page: () => appPage(`${SOURCE}\ncreateRoot(document.getElementById('root')).render(<Application {...${data}} />);`, { title: 'Apply for Senior Data Analyst at Acme' }),
    expect: { ...STANDARD, ...Object.fromEntries(all.filter((q) => q.want !== undefined).map((q) => [q.key, q.want])) },
    blank: ['autofillUploader', 'captcha', 'notify', ...all.filter((q) => q.want === undefined).map((q) => q.key)],
    human: (page) => human(page, list, survey),
    ...extra,
  };
}
