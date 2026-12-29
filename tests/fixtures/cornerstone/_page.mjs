/** Node side of the simulated Cornerstone application: the page, the site's resume reader, and a person's hands. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

/** The bundler caches by entry text only, so the entry carries a fingerprint of the file it imports. */
const print = crypto.createHash('sha256').update(fs.readFileSync(path.join(import.meta.dirname, '_player.jsx'))).digest('hex').slice(0, 12);
const HEAD = '<style>body { font: 15px/1.4 sans-serif } fieldset { border: 0; padding: 0 } .p-gridlayout { display: flex; flex-wrap: wrap; gap: 8px } .p-gridcol { width: 100% } .col-6-device-sm { width: 48% } .col-5-device-sm { width: 40% } .col-3-device-sm { width: 23% } .col-2-device-sm { width: 5% } input:not([type=radio]):not([type=checkbox]), select, textarea { width: 90% } .PhoneInput { display: flex } .PhoneInputCountrySelect { width: 60px !important } .hidden { position: absolute; width: 1px; height: 1px; opacity: 0 } .p-calendar::after { content: "\\25A6"; cursor: pointer } .p-calendar-panel { position: absolute; background: #fff; border: 1px solid #999; width: 220px; z-index: 5 } .DayPicker-Day { display: inline-block; width: 28px; cursor: pointer } .p-loading { position: fixed; inset: 0; background: rgba(255,255,255,.7); z-index: 9 } .p-button, a[role=button] { cursor: pointer }</style>';
const BODY = `<div id="cs-root"></div><apply-widget></apply-widget><script>document.querySelector('apply-widget').attachShadow({ mode: 'open' }).innerHTML = '<div id="__apply-widget-ce"><div class=""></div></div>';</script>`;
export const URL_ = 'https://acme.csod.com/ux/ats/careersite/2/requisition/1001/application?c=acme&jobboardid=0#1';
export const player = (cfg) => () => appPage(`import { mount } from './fixtures/cornerstone/_player.jsx'; mount(${JSON.stringify(cfg)}); // ${print}`, { title: 'Data Analyst', head: HEAD, body: BODY });
export const COUNTRIES = [['', 'Please Select'], ['AFG', 'Afghanistan'], ['AUS', 'Australia'], ['CAN', 'Canada'], ['DEU', 'Germany'], ['IND', 'India'], ['MEX', 'Mexico'], ['ARE', 'United Arab Emirates'], ['GBR', 'United Kingdom'], ['USA', 'United States'], ['UMI', 'United States Minor Outlying Islands']];

/** The site's two requests after an upload; `found` is what its reader makes of the resume. */
export const reader = (found = {}) => ({
  '/uploader/Upload.ashx': () => ({ type: 'application/json', delay: 500, body: '{"files":[]}' }),
  '/Services/API/ATS/Resume/ParseResumeDocument': () => ({ type: 'application/json', delay: 2500, body: JSON.stringify(found) }),
});

export const idle = (p) => p.waitForFunction(() => !document.querySelector('.p-loading'));
/** Next, and the new step is there. */
export async function next(p) {
  const n = await p.evaluate(() => Number(document.querySelector('.p-viewSF-applicationworkflowstepprogress').textContent.match(/\d+/)[0]));
  await p.click('.p-button.primary');
  await p.waitForFunction((k) => document.querySelector('.p-viewSF-applicationworkflowstepprogress').textContent.startsWith(`Step ${k + 1} `), {}, n);
}
export async function upload(p) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('.p-file-upload .p-button')]);
  await chooser.accept([file]);
  await p.waitForSelector('.p-loading'); await idle(p);
}
/** Types, picks or ticks by the label a person reads; `entry` of `section` when a label is repeated. */
export async function fillIn(p, values, { section, entry = 0 } = {}) {
  for (const [label, value] of Object.entries(values)) {
    const el = (await p.evaluateHandle((want, title, n) => {
      const root = title ? [...document.querySelectorAll('h2')].find((h) => h.textContent === title).closest('.p-p-v-md').querySelectorAll('.p-divider')[n].parentElement : document;
      const said = [...root.querySelectorAll('label, .checkbox-label')].find((l) => l.textContent.replace('*', '').trim() === want);
      const box = said.closest('.p-textbox, .p-dropdownlist, .p-checkbox');
      return box.querySelector('input[type=tel]') ?? box.querySelector('input, textarea, select');
    }, label, section, entry)).asElement();
    const kind = await el.evaluate((n) => (n.tagName === 'SELECT' ? 'list' : n.type));
    if (kind === 'list') await el.select(await el.evaluate((n, t) => [...n.options].find((o) => o.text === t).value, value));
    else if (kind === 'checkbox') await el.click();
    else { await el.click(); await p.keyboard.press('End'); await el.type(value); await p.keyboard.press('Tab'); }
  }
}
/** Clicks an answer below the question with this id. */
export async function choose(p, id, text) {
  await (await p.evaluateHandle((q, t) => [...document.querySelectorAll(`[aria-labelledby="${q}"] label`)].find((l) => l.textContent.trim() === t), id, text)).asElement().click();
}
