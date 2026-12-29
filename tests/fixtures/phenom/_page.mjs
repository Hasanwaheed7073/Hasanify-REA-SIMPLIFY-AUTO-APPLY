/** Node side of the simulated Phenom wizard: the page, its server, and a person's hands. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';

/** The bundler caches by entry text only, so the entry carries a fingerprint of the file it imports. */
const print = crypto.createHash('sha256').update(fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'))).digest('hex').slice(0, 12);
const HEAD = '<style>body { font: 15px/1.4 sans-serif } .sr-only { position: absolute; left: -9999px } .resume-upload-wrapper input[type=file] { display: none } .row { display: flex; flex-wrap: wrap } .col-md-6 { width: 50% } .col-md-12 { width: 100% } .form-control { width: 90% } .control-label { display: block } fieldset { border: 0; padding: 0 } .react-datepicker-popper { position: absolute; background: #fff; border: 1px solid #999; z-index: 5; width: 230px } .react-datepicker__day, .react-datepicker__month-text { display: inline-block; width: 30px; cursor: pointer }</style>';
export const wizard = (cfg) => () => appPage(`import { mount } from './fixtures/phenom/_form.jsx'; mount(${JSON.stringify(cfg)}); // ${print}`, { title: 'Apply', head: HEAD });
export const URL_ = (step = 1, name = 'personalInformation') => `https://careers.acme.com/us/en/apply?jobSeqNo=ACMEUS1001EXTERNALENUS&step=${step}&stepname=${name}`;

export const COUNTRIES = [['11777', 'Argentina'], ['11779', 'Australia'], ['11785', 'Canada'], ['11800', 'Germany'], ['11810', 'India'], ['11820', 'Mexico'], ['11837', 'United Kingdom'], ['11838', 'United States'], ['39141', 'Viet Nam']];
const REGIONS = { 11838: ['Alabama', 'California', 'Colorado', 'Kansas', 'New York', 'Oklahoma', 'Texas', 'Utah'], 11785: ['Alberta', 'Ontario', 'Quebec'] };
/** The site's one endpoint: lists that follow the country, and the steps as they are finished. */
export const server = { '/applySubmit': (req) => {
  const { ddoKey, country } = JSON.parse(req.postData());
  const regions = (REGIONS[country] ?? []).map((t, i) => [`${country}${10 + i}`, t]);
  return { type: 'application/json', delay: ddoKey === 'applySubmit' ? 700 : 400, body: JSON.stringify(ddoKey === 'applySubmit' ? { applySubmit: { response: { status: 'success' } } } : { lists: { ready: true, region: regions, 'cntryFields.region': regions } }) };
} };
/** Answers by the text on screen: lists keep codes. */
export const text = (options) => (v) => options.find(([code]) => code === v)?.[1] ?? v;

const css = (id) => `[id="${id}"]`;
/** A person: { id: text } — types into boxes, chooses from lists, clicks through calendars ("03/2021" or "03/15/2027"). */
export async function fillIn(p, values) {
  for (const [id, value] of Object.entries(values)) {
    const e = await p.waitForSelector(css(id), { visible: true });
    const kind = await e.evaluate((n) => (n.tagName === 'SELECT' ? 'list' : n.closest('.react-datepicker-wrapper') ? 'date' : 'text'));
    if (kind === 'text') { await e.click(); await e.type(value); } else if (kind === 'list') {
      const v = await (await p.waitForFunction((s, t) => [...(document.querySelector(s)?.options ?? [])].find((o) => o.text.trim() === t)?.value, {}, css(id), value)).jsonValue();
      await p.select(css(id), v);
      await p.waitForFunction((s, x) => document.querySelector(s).value === x, {}, css(id), v);
      if (id === 'country') await new Promise((r) => setTimeout(r, 900)); // the site takes the country and loads what depends on it
    } else {
      const [m, ...rest] = value.split('/'), year = rest.pop(), day = rest[0];
      await e.click();
      await p.waitForSelector('.react-datepicker');
      if (day) { await p.select('.react-datepicker__month-select', String(+m - 1)); await p.select('.react-datepicker__year-select', year); await p.click(`.react-datepicker__day--0${day}`); } else { await p.select('.range-select', year); await p.click(`.react-datepicker__month-${+m - 1}`); }
    }
  }
}
