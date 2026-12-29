/** Node side of the simulated Eightfold form: builds the page from a list of questions and holds the mouse/keyboard helpers. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';

/** The bundler caches by entry text only, so the entry carries a fingerprint of the file it imports. */
const print = crypto.createHash('sha256').update(fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'))).digest('hex').slice(0, 12);
const HEAD = `<style>
  body { font: 16px/1.4 sans-serif } .applyFormContainer-23OP4 { max-width: 760px; margin: auto } fieldset { border: 0; padding: 0; margin: 0; min-width: 0 } .field-3Ez-x { margin: 0 0 16px } label, legend { display: block }
  .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0) } .required-3upJY::after { content: " *"; color: #b00 } .dropdown-module_main-wrapper__Q-inC { position: relative }
  .dropdown-module_dropdown-wrapper__x5wpS { position: absolute; top: 100%; left: 0; z-index: 4; background: #fff; border: 1px solid #999; min-width: 320px } .menu-module_menu-container__daPuY { max-height: 240px; overflow: auto } .menu-module_menu-container__daPuY ul { list-style: none; margin: 0; padding: 0 }
  .menuItem-module_menu-item__mV8Xn { display: block; width: 100%; text-align: left; padding: 6px; border: 0; background: none } input[type=text], input:not([type]) { width: 320px; height: 32px; box-sizing: border-box } .phoneRow { display: flex; gap: 12px }
  .radio-module_selector__tTwv3 { position: relative; display: inline-block; margin-right: 12px } .radio-module_selector__tTwv3 input { position: absolute; opacity: 0; width: 100%; height: 100%; margin: 0; z-index: 1 } .upload-resume-dropzone input[type=file] { display: none }
  .dialog-module_dialog-backdrop__a1 { position: fixed; inset: 0; background: #0006; z-index: 9 } .dialog-module_dialog__b2 { background: #fff; width: 420px; margin: 120px auto; padding: 20px } [data-hasanify] { outline: 0 }
</style>`;

export const form = (sections, job = 'Senior Data Analyst') => () => appPage(
  `import { mount } from './fixtures/eightfold/_form.jsx'; mount(${JSON.stringify({ sections, job })}); // ${print}`, { title: `${job} | Acme Careers`, head: HEAD });

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const idOf = (sections, key) => {
  for (const s of sections) for (const q of s.questions) {
    const id = `${s.title}_${q.id}`.replace(/[^A-Za-z0-9_]/g, '_');
    if (q.key === key) return [q.type ?? 'text', id];
    if (q.codeKey === key) return ['select', `${id}-country-code`];
  }
  throw new Error(`no question ${key}`);
};
/** Answer the listed questions like a person: click, type, wait for the list, click the option. */
export async function answer(page, sections, values) {
  for (const [key, value] of Object.entries(values)) {
    const [type, id] = idOf(sections, key);
    const css = `[id="${id}"]`;
    await page.waitForSelector(css);
    if (type === 'radio') await page.click(`${css} [id="${id}-${value.toLowerCase()}"]`);
    else if (type === 'select') {
      await page.click(`${css} input`);
      await page.waitForSelector(`${css} [role=option]`);
      await page.keyboard.type(value.replace(/^[^A-Za-z]+/, '').slice(0, 24));
      await wait(60);
      const option = await page.waitForFunction((s, t) => [...document.querySelectorAll(`${s} [role=option]`)].find((o) => o.textContent === t), {}, css, value);
      await option.click();
      await page.waitForFunction((s) => !document.querySelector(`${s} [role=listbox]`), {}, css);
    } else await page.type(css, value);
  }
}

/** Dial codes as this board writes them, sorted by country code (AG before US). */
export const CODES = ['🇦🇩 (+376) Andorra', '🇦🇪 (+971) United Arab Emirates', '🇦🇬 (+1 268) Antigua and Barbuda', '🇦🇮 (+1 264) Anguilla', '🇦🇺 (+61) Australia', '🇧🇸 (+1 242) Bahamas', '🇨🇦 (+1) Canada', '🇩🇪 (+49) Germany', '🇬🇧 (+44) United Kingdom', '🇮🇳 (+91) India', '🇲🇽 (+52) Mexico', '🇵🇰 (+92) Pakistan', '🇺🇸 (+1) United States'];
export const COUNTRIES = ['Afghanistan', 'Albania', 'Australia', 'Canada', 'Germany', 'India', 'Mexico', 'Pakistan', 'United Arab Emirates', 'United Kingdom', 'United States', 'United States Minor Outlying Islands'];
export const STATES = { 'United States': ['AK', 'AL', 'AR', 'AZ', 'CA', 'CO', 'DC', 'KS', 'LA', 'ME', 'NM', 'NV', 'NY', 'OK', 'OR', 'TN', 'TX', 'UT', 'VA', 'WA', 'WY'], Canada: ['AB', 'BC', 'MB', 'ON', 'QC'] };
