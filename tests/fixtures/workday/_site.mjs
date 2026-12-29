/** Turns step definitions into a page, and gives the tests a pair of hands: every action below is real mouse and keyboard input. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sleep } from '../../harness/browser.mjs';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';
import { questionName } from './_pages.mjs';

export const URL = 'https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply/applyManually';

const CSS = `<style>
body{font:14px Arial;margin:24px 24px 400px;width:760px} abbr{color:#b00;text-decoration:none} fieldset{border:0;margin:0;padding:0} .field{margin:14px 0} .field>label,legend{display:block;margin-bottom:4px}
input[type=text],textarea{width:300px;height:34px;box-sizing:border-box} ol{display:flex;gap:16px;padding:0;list-style:none} .panel{border:1px solid #ccc;padding:0 12px;margin:8px 0} .bar{display:flex;justify-content:space-between;align-items:center}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)} .tick{position:relative;display:flex;gap:8px;margin:6px 0} .tick input{position:absolute;opacity:0;width:18px;height:18px;margin:0;z-index:1} .tick span{width:16px;height:16px;border:1px solid #555} .tick input:checked+span{background:#07c}
.select button{width:300px;height:36px;text-align:left;background:#fff;border:1px solid #888} .menu{background:#fff;border:1px solid #888;box-shadow:0 4px 12px #0003} .menu ul{max-height:200px;overflow:auto;margin:0;padding:0;list-style:none} .menu li{padding:8px} .menu li.at{background:#def}
.prompt{width:300px;border:1px solid #888;min-height:36px;position:relative} .prompt input{border:0;width:240px;height:30px} .prompt ul{margin:0;padding:4px;list-style:none} .prompt [role=option]{display:flex;gap:6px;align-items:center;background:#eef;margin:2px} .prompt p{margin:0} [data-automation-id=promptIcon]{position:absolute;right:4px;bottom:4px;width:24px;height:24px;cursor:pointer}
[data-automation-id=promptLeafNode]{display:flex;align-items:center;gap:8px;height:100%;padding:0 8px;cursor:pointer}
.date{display:flex;gap:8px;align-items:center;border:1px solid #888;width:180px;height:36px;padding:0 8px} .parts{display:flex;gap:4px;flex:1} .part{position:relative} .part input{position:absolute;left:0;top:0;border:0;color:rgba(255,255,255,.01);transform:scale(.01);width:1px;z-index:-1000} .calendar{width:16px;height:16px;border:1px solid #888}
[data-automation-id=file-upload-drop-zone]{border:1px dashed #888;padding:16px;width:300px} .dialog{position:fixed;inset:200px 300px auto;background:#fff;border:1px solid #333;padding:16px;z-index:50}
</style>`;

/** The bundle cache of the harness keys on this source text only, so the text has to change when the shared files do. */
const version = createHash('sha256').update(fs.readFileSync(path.join(import.meta.dirname, '_app.jsx'))).update(fs.readFileSync(path.join(import.meta.dirname, '_widgets.jsx'))).digest('hex').slice(0, 12);

/** @param config { steps, saved, start, uid, uidStep, delays } — see start() in _app.jsx */
export const workday = (config) => () => appPage(`/* ${version} */ import { start } from './fixtures/workday/_app.jsx'; start(${JSON.stringify({ job: 'Senior Data Analyst', ...config })});`, { title: 'Senior Data Analyst - Acme Careers', head: CSS });

function resumeOnDisk(name) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), name);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  return file;
}

const dashed = (text) => text.replace(/\s+/g, '-');

/** What a person does on the page. `n` is the position of the entry (1 = "Work Experience 1"). */
export function person(page) {
  const field = async (name, n = 1, inner = '') => {
    const row = await page.waitForFunction((css, i) => document.querySelector(`[aria-labelledby$="-${i}-panel"] ${css}`) ?? (document.querySelector(`[aria-labelledby$="-panel"] ${css}`) ? null : document.querySelector(css)),
      { timeout: 5000 }, `[data-automation-id="formField-${name}"]`, n).catch(() => { throw new Error(`there is no field "${name}" in entry ${n}`); });
    const el = inner ? await row.waitForSelector(inner, { timeout: 5000 }) : row;
    await el.evaluate((x) => x.scrollIntoView({ block: 'center' }));
    return el;
  };
  const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); };
  const button = (scope, text) => page.evaluateHandle((s, t) => [...document.querySelectorAll(`${s} button`)].find((b) => b.textContent.trim() === t), scope, text);
  /** Click a row of the open search list by its text, scrolling through the list if the row is not drawn yet. */
  const row = async (text) => {
    const css = `[data-automation-id=activeListContainer] [data-automation-id=promptOption][data-automation-label="${text}"]`;
    await page.waitForSelector('[data-automation-id=activeListContainer] [data-automation-id=promptOption]', { timeout: 5000 });
    for (let i = 0; i < 80 && !(await page.$(css)); i++) { await page.$eval('[data-automation-id=activeListContainer]', (l) => { l.scrollTop += 320; }); await sleep(40); }
    await (await page.waitForSelector(css, { timeout: 3000 })).click();
    await sleep(150);
  };
  const me = {
    type: async (name, text, n) => { await (await field(name, n, 'input, textarea')).click({ count: 3 }); await press('Backspace'); await page.keyboard.type(text); await press('Tab'); await sleep(50); },
    choose: async (name, option, n) => {
      const b = await field(name, n, 'button');
      for (let i = 0; i < 20; i++) { // the list may still be on its way: look again, as a person would
        await b.click();
        await page.waitForSelector('ul[role=listbox] li[role=option]', { timeout: 3000 });
        const li = await page.evaluateHandle((t) => [...document.querySelectorAll('ul[role=listbox] li[role=option]')].find((x) => x.textContent === t), option);
        if (li.asElement()) { await li.asElement().click(); return sleep(300); }
        await press('Escape'); await sleep(400);
      }
      throw new Error(`"${option}" is not offered in ${name}`);
    },
    /** Open folder after folder: browse('source', ['Job Board', 'LinkedIn']) */
    browse: async (name, way, n) => { await (await field(name, n, '[data-automation-id=promptIcon]')).click(); for (const label of way) { await sleep(300); await row(label); } },
    /** Type, press Enter, take the row (a single hit is taken by the site itself). */
    search: async (name, words, label = words, n = 1) => {
      await (await field(name, n, 'input:not([type])')).click(); await sleep(300);
      await page.keyboard.type(words); await press('Enter'); await sleep(400);
      if (!(await me.pills(name, n)).includes(label)) await row(label);
      await me.leave();
    },
    /** Click on an empty part of the page. */
    leave: async () => { await page.mouse.click(1000, 500); await sleep(50); },
    pills: async (name, n) => (await field(name, n)).$$eval('[data-automation-id=selectedItem] p', (l) => l.map((x) => x.textContent)),
    removePill: async (name, label, n) => { await (await field(name, n, `[data-automation-id=selectedItem][title="${label}"] [data-automation-id=DELETE_charm]`)).click(); await sleep(100); },
    /** Digits only, the box moves on by itself; the second Tab passes the calendar button. */
    date: async (name, digits, n) => { await (await field(name, n, '.part > div')).click(); await sleep(50); await page.keyboard.type(digits, { delay: 15 }); await press('Tab', 'Tab'); await sleep(50); },
    /** Empty every part of a date, then leave it. */
    emptyDate: async (name, n) => {
      const parts = await (await field(name, n)).$$('.part > div:first-child');
      await parts[0].click(); await sleep(50);
      for (const _ of parts) { await press('Backspace', 'ArrowRight'); await sleep(30); }
      await press('Tab', 'Tab'); await sleep(50);
    },
    tick: async (name, n) => { await (await field(name, n, 'input[type=checkbox]')).click(); await sleep(300); },
    pick: async (name, text) => { const l = await page.evaluateHandle((c, t) => [...document.querySelectorAll(`${c} label`)].find((x) => x.textContent === t), `[data-automation-id="formField-${name}"]`, text); await l.click(); await sleep(50); },
    add: async (title) => { await (await page.waitForSelector(`[aria-labelledby="${dashed(title)}-section"] [data-automation-id=add-button]`)).click(); await sleep(120); },
    /** Delete "Work Experience 2" */
    remove: async (entry) => { await (await button(`[aria-labelledby="${dashed(entry)}-panel"]`, 'Delete')).click(); await sleep(150); },
    upload: async (name = RESUME.fileName) => { const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('[data-automation-id=select-files]')]); await chooser.accept([resumeOnDisk(name)]); await sleep(500); },
    removeFile: async (name) => { await page.click(`[data-automation-id=delete-file][aria-label="Delete ${name}"]`); await sleep(100); },
    /** "Save and Continue" / "Back" (leaving unsaved changes behind), then wait for the step to be there. */
    next: async () => { const was = await me.step(); await page.click('[data-automation-id=pageFooterNextButton]'); await me.arrive(was, 'Save and Continue'); },
    back: async () => {
      const was = await me.step();
      await page.click('[data-automation-id=pageFooterBackButton]'); await sleep(150);
      const leave = await page.$('[data-automation-id=discardButton]'); if (leave) await leave.click();
      await me.arrive(was, 'Back');
    },
    /** A customer's own question has a meaningless name on the page: look it up by the key it has in _pages.mjs. */
    answer: async (key, how) => how(questionName(key)),
    /** Give the answers that are still missing: { 'job1.startDate': () => me.date('startDate', '032021') } */
    complete: async (todo) => { for (const [key, answer] of Object.entries(todo)) if (/^(false|0)?$/.test((await page.evaluate(() => window.__answers()))[key] ?? '')) await answer(); },
    step: () => page.$eval('[data-automation-id=applyFlowPage] h3', (h) => h.textContent),
    arrive: async (was, what) => {
      const ok = await page.waitForFunction((w) => { const h = document.querySelector('[data-automation-id=applyFlowPage] h3'); return h && h.textContent !== w; }, { timeout: 8000 }, was).catch(() => null);
      if (!ok) throw new Error(`"${what}" did not leave "${was}": ${(await page.evaluate(() => window.__answers().errors)).join(' / ')}`);
    },
  };
  return me;
}

/** The applicant's required answers on "My Experience" for me.complete(). `jobs` and `schools` say which entry of the profile stands where. */
export function experience(me, { jobs = [0, 1], schools = [0, 1] } = {}) {
  const todo = {};
  jobs.forEach((which, i) => {
    const [title, company, from, to] = [['Senior Data Analyst', 'Northwind Analytics', '032021'], ['Data Analyst', 'Contoso Retail', '062018', '022021']][which], n = i + 1;
    todo[`job${n}.jobTitle`] = () => me.type('jobTitle', title, n);
    todo[`job${n}.companyName`] = () => me.type('companyName', company, n);
    if (!to) todo[`job${n}.currentlyWorkHere`] = () => me.tick('currentlyWorkHere', n);
    todo[`job${n}.startDate`] = () => me.date('startDate', from, n);
    if (to) todo[`job${n}.endDate`] = () => me.date('endDate', to, n);
  });
  schools.forEach((which, i) => {
    const [school, degree] = [['University of Texas at Austin', "Master's Degree"], ['Texas State University', "Bachelor's Degree"]][which], n = i + 1;
    todo[`school${n}.school`] = () => me.search('school', school, school, n);
    todo[`school${n}.degree`] = () => me.choose('degree', degree, n);
  });
  return todo;
}

/** Any of these answers is right, and so is leaving the question to the applicant. */
export const orBlank = (...right) => new RegExp(`^(${right.map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})?$`);

/** Long enough for every later look the extension takes at a page (up to 9 seconds after a run). */
export const laterLooks = async (tab) => { await sleep(11000); await tab.settle(); };
/** For pages of one step: what counts is what stands there after all those looks, not a second after filling. */
export const finalState = { steps: laterLooks };
/** A new step has been drawn: wait until the extension is through with it. */
export const stepFilled = (tab) => tab.settle({ quiet: 2500 });
