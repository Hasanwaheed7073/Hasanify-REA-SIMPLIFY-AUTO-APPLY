/**
 * Runs the REAL extension in REAL Chrome.
 *
 *   const chrome = await launch();
 *   const tab = await chrome.open({ url: 'https://boards.greenhouse.io/acme/jobs/1', html: '<form>…' });
 *   await tab.fill();                       // same path as the toolbar button
 *   assert.equal((await tab.answers()).first_name, 'Jordan');
 *
 * Pages are answered from memory through request interception, so a fixture can
 * live on the job board's real hostname (hostname rules in the extension apply)
 * and nothing ever leaves this computer. Unknown requests are aborted.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { PROFILE, SETTINGS, withOverrides } from './profile.mjs';
import { acquireSlot } from './slots.mjs';

export const REPO = path.resolve(import.meta.dirname, '..', '..');
const EXTENSION_FILES = ['manifest.json', 'background.js', 'content.js', 'icons', 'options', 'popup', 'shared', 'sidepanel', 'ui'];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chromePath() {
  const found = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    `${process.env.LOCALAPPDATA ?? ''}/Google/Chrome/Application/chrome.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].find((p) => p && fs.existsSync(p));
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH to the browser to test with.');
  return found;
}

/** Copy only what ships, so a test never sees half-saved edits or test files. */
function copyExtension(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-ext-'));
  for (const f of EXTENSION_FILES) fs.cpSync(path.join(source, f), path.join(dir, f), { recursive: true });
  if (process.env.HASANIFY_DEBUG) traceEverything(dir);
  return dir;
}

/** HASANIFY_DEBUG=1: the engine says what it does, and so does every list it opens. Printed by the Tab. */
function traceEverything(dir) {
  const change = (file, fn) => { const p = path.join(dir, file); if (fs.existsSync(p)) fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
  change('content.js', (s) => s.replace('DEBUG: false', 'DEBUG: true'));
  change('shared/calendar.js', (s) => s
    .replace("      const here = list.find(", "      console.debug('[hasanify]', '   · calendar shows', sig, 'cells', list[0].cells.length);\n      const here = list.find(")
    .replace("      way[1]();", "      console.debug('[hasanify]', '   · calendar goes by', way[0], way[2]);\n      way[1]();"));
  change('shared/controls.js', (s) => `${s}
{ const C = globalThis.HasanifyControls, say = (v) => (v && v.rows ? { rows: v.rows.length, first: v.rows.slice(0, 6).map((r) => r.text), loading: v.loading, empty: v.empty } : v && v.text ? v.text : v);
  const trace = (what, args, out) => console.debug('[hasanify]', '   ·', what, JSON.stringify(args.map(say)), '→', JSON.stringify(say(out)));
  globalThis.HasanifyControls = { ...C, openMenu(field) { const menu = C.openMenu(field); return new Proxy(menu, { get(t, k) { const v = Reflect.get(t, k, t); if (typeof v !== 'function') return v;
    return (...a) => { const out = v.apply(t, a); if (['open', 'search', 'everything', 'pick', 'close', 'taken'].includes(k)) Promise.resolve(out).then((r) => trace(String(k), a, r)); return out; }; } }); } }; }
`);
}

/**
 * @param {object} [opts]
 * @param {string} [opts.source]  Folder to load the extension from (default: this repo).
 * @param {boolean} [opts.headless]
 */
export async function launch({ source = process.env.HASANIFY_EXT_DIR || REPO, headless = !process.env.HEADFUL } = {}) {
  const release = await acquireSlot();
  const dir = copyExtension(source);
  let browser;
  const cleanup = () => {
    release();
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* Windows may still hold a file: temp folder */ }
  };
  try {
    browser = await puppeteer.launch({
      executablePath: chromePath(), headless, pipe: true, enableExtensions: true, protocolTimeout: 180000, // a computer that is busy with other things needs its time
      defaultViewport: { width: 1280, height: 1000 }, downloadBehavior: { policy: 'deny' }, // an export in a test must not end in somebody's Downloads folder
      args: ['--no-first-run', '--no-default-browser-check', '--window-size=1280,1000', '--lang=en-US', '--disable-search-engine-choice-screen',
        '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
        '--disable-gpu', '--disable-software-rasterizer', '--disable-features=SpareRendererForSitePerProcess,HttpsFirstBalancedModeAutoEnable', '--disk-cache-size=1048576'], // 190 MB per browser instead of 340. And no warning of Chrome's own in front of pages without encryption
    });
    const ext = await browser.installExtension(dir);
    const target = await browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().includes(ext.id), { timeout: 60000 });
    const worker = await target.worker();
    return new Chrome(browser, ext.id, worker, cleanup, dir);
  } catch (err) {
    await browser?.close().catch(() => {});
    cleanup();
    throw err;
  }
}

class Chrome {
  constructor(browser, id, worker, cleanup, dir) {
    Object.assign(this, { browser, id, worker, cleanup, dir });
  }

  /** Wait until the install handler has seeded storage and opened its welcome tab, then clear both. */
  async ready() {
    if (this.isReady) return;
    await poll(() => this.worker.evaluate(async () => !!(await chrome.storage.local.get('hasanify.settings'))['hasanify.settings']), 30000);
    await sleep(150);
    for (const p of await this.browser.pages()) if (p.url().startsWith('chrome-extension://')) await p.close().catch(() => {});
    this.isReady = true;
  }

  /** Run code in the extension's background service worker. */
  async background(fn, ...args) {
    this.worker ??= await (await this.browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().includes(this.id), { timeout: 10000 })).worker();
    return this.worker.evaluate(fn, ...args);
  }

  /** What Chrome does after half a minute without work: the worker is gone, with all it only kept in memory. The next message starts it again. */
  async stopWorker() {
    const worker = this.worker, gone = new Promise((resolve) => { this.browser.once('targetdestroyed', resolve); });
    this.worker = null;
    await worker.close();
    await Promise.race([gone, sleep(2000)]);
  }

  /** The extension is updated: it starts anew, and the scripts in pages that are open lose their connection. (chrome.runtime.reload() leaves the new worker paused here.) */
  async update() {
    const old = this.browser.targets().find((t) => t.type() === 'service_worker' && t.url().includes(this.id));
    const gone = old && new Promise((resolve) => { this.browser.on('targetdestroyed', (t) => t === old && resolve()); });
    this.worker = this.sender = null;
    await this.browser.installExtension(this.dir);
    await Promise.race([gone, sleep(3000)]); // for a moment the old one still answers
    await poll(() => this.background(() => !!self.HasanifyStore), 8000);
  }

  /** The switch of the extension in chrome://extensions. Switched on again its worker stays paused here: installed anew it runs. */
  async turn(on) {
    this.worker = this.sender = null;
    const page = await this.browser.newPage();
    await page.goto('chrome://extensions');
    await page.evaluate((id, yes) => new Promise((done) => { chrome.management.setEnabled(id, yes, done); }), this.id, on);
    await page.close();
    if (on) await this.update();
  }

  /** One of the extension's own screens in a tab: 'options/options.html#documents'. */
  async screen(path, { viewport } = {}) {
    const page = noteErrors(await this.browser.newPage());
    if (viewport) await page.setViewport(viewport);
    await page.goto(`chrome-extension://${this.id}/${path}`, { waitUntil: 'load' });
    return page;
  }

  /** The real popup of the toolbar button, over the tab in front. */
  async popup(tab) {
    await tab?.page.bringToFront();
    const coming = this.#opens('popup/popup.html');
    await this.background(() => chrome.action.openPopup());
    return coming;
  }

  /** The real side panel, beside the tab in front, opened with the button in the popup. */
  async sidePanel(tab) {
    const popup = await this.popup(tab), coming = this.#opens('sidepanel/sidepanel.html');
    await popup.click('#quickCopy');
    return coming;
  }

  async #opens(path) {
    const target = await this.browser.waitForTarget((t) => t.type() === 'page' && t.url().includes(`${this.id}/${path}`), { timeout: 8000 });
    const page = noteErrors(await target.asPage());
    await poll(() => page.evaluate(() => document.readyState === 'complete'), 5000);
    return page;
  }

  /** Send messages to the worker as one of those screens does. Several at once: they really arrive together. */
  async send(...messages) {
    this.sender ??= await this.screen('manifest.json');
    const all = await this.sender.evaluate((list) => Promise.all(list.map((m) => chrome.runtime.sendMessage(m))), messages);
    return messages.length === 1 ? all[0] : all;
  }

  storage(keys = null) {
    return this.background((k) => chrome.storage.local.get(k), keys);
  }

  /** Fresh extension state: this profile, these settings, no history. */
  async reset({ profile, settings, storage } = {}) {
    await this.ready();
    await this.background(async (p, s, extra) => {
      await chrome.storage.local.clear();
      await chrome.storage.session.clear();
      await chrome.storage.local.set({ 'hasanify.profile': p, 'hasanify.settings': s, ...extra });
    }, withOverrides(PROFILE, profile), withOverrides(SETTINGS, settings), storage ?? {});
  }

  /**
   * Open a page with the extension running on it.
   * @param {object} o
   * @param {string} o.url      Address the page pretends to live at.
   * @param {string} [o.html]   Its document. Or put everything in `routes`.
   * @param {object} [o.routes] URL (with or without origin, no query) → body string | {body,type,status} | (request, url) => either
   * @param {object} [o.profile] / [o.settings] / [o.storage] overrides on top of the test applicant
   * @param {boolean} [o.keep]  Keep the extension's state from the previous page
   */
  async open({ url, html, routes = {}, profile, settings, storage, keep = false, viewport }) {
    if (!keep) await this.reset({ profile, settings, storage });
    const before = await this.background(async () => (await chrome.tabs.query({})).map((t) => t.id));
    const page = await this.browser.newPage();
    const [tabId] = await this.background(async (old) => (await chrome.tabs.query({})).map((t) => t.id).filter((id) => !old.includes(id)), before);
    if (viewport) await page.setViewport(viewport);
    const tab = new Tab(this, page, tabId);
    const table = html == null ? routes : { [stripQuery(url)]: { body: html, type: 'text/html; charset=utf-8' }, ...routes };
    await tab.serve(table);
    await page.goto(url, { waitUntil: 'load' });
    await tab.waitForEngine();
    return tab;
  }

  async close() {
    await this.browser.close().catch(() => {});
    this.cleanup();
  }
}

const stripQuery = (u) => u.split(/[?#]/)[0];
/** What goes wrong in one of the extension's own screens, in `page.errors`. */
function noteErrors(page) {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(`console: ${m.text()}`));
  return page;
}

async function poll(fn, timeout = 5000, step = 50) {
  const end = Date.now() + timeout;
  for (;;) {
    let last;
    try { last = await fn(); } catch { last = null; }
    if (last) return last;
    if (Date.now() > end) return null;
    await sleep(step);
  }
}
export { poll };

/** One open application page. */
export class Tab {
  constructor(chrome, page, tabId) {
    Object.assign(this, { chrome, page, tabId, errors: [], requests: [], unknown: [] });
    page.on('pageerror', (e) => this.errors.push(String(e?.stack ?? e)));
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && this.errors.push(`console: ${m.text()}`));
    const t0 = Date.now();
    if (process.env.HASANIFY_DEBUG) page.on('console', (m) => m.text().startsWith('[hasanify]') && console.log(`  ${String(Date.now() - t0).padStart(6)} ${m.text().slice(11)}`));
    page.on('dialog', (d) => { (this.dialogs ??= []).push(d.message()); d.accept().catch(() => {}); });
  }

  async serve(table) {
    this.routes = table;
    await this.page.setRequestInterception(true);
    this.page.on('request', async (req) => {
      const u = new URL(req.url());
      if (u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'chrome-extension:') return req.continue();
      this.requests.push({ method: req.method(), url: req.url(), body: req.postData() });
      let hit = this.routes[u.origin + u.pathname] ?? this.routes[u.pathname];
      if (typeof hit === 'function') hit = await hit(req, u);
      if (hit == null) {
        if (!/favicon/.test(u.pathname)) this.unknown.push(`${req.method()} ${req.url()}`);
        return req.abort().catch(() => {});
      }
      if (typeof hit === 'string') hit = { body: hit };
      const type = hit.type ?? (/\.js$/.test(u.pathname) ? 'text/javascript' : /\.css$/.test(u.pathname) ? 'text/css' : /\.json$/.test(u.pathname) ? 'application/json' : 'text/html; charset=utf-8');
      if (hit.delay) await sleep(hit.delay);
      req.respond({ status: hit.status ?? 200, contentType: type, headers: { 'access-control-allow-origin': '*', ...hit.headers }, body: hit.body ?? '' }).catch(() => {});
    });
  }

  /** The extension's isolated world in every frame where its engine is running. */
  async realms() {
    const out = [];
    for (const frame of this.page.frames()) {
      for (const realm of frame.extensionRealms()) {
        const ok = await realm.evaluate(() => typeof globalThis.HasanifyEngine === 'object').catch(() => false);
        if (ok) { out.push({ frame, realm }); break; }
      }
    }
    return out;
  }

  /** Wait for the content script (document_idle) and track its runs so settle() knows when it is done. */
  async waitForEngine() {
    const ok = await poll(async () => {
      const list = await this.realms();
      return list.some(({ frame }) => frame === this.page.mainFrame());
    }, 20000);
    if (!ok) throw new Error(`Hasanify did not start on ${this.page.url()}`);
  }

  /** Run `fn(engine, ...args)` next to the engine in every frame; returns one result per frame. */
  async engine(fn, ...args) {
    const out = [];
    for (const { realm } of await this.realms()) {
      out.push(await realm.evaluate(`((...a) => (${fn})(globalThis.HasanifyEngine, ...a))(${args.map((a) => JSON.stringify(a)).join(',')})`));
    }
    return out;
  }

  /** Is a fill running anywhere on the page, and for how long has nothing happened? */
  async #activity() {
    let idle = Infinity, running = false, runs = 0;
    for (const { realm } of await this.realms()) {
      const s = await realm.evaluate(() => {
        if (!globalThis.__probe) {
          const p = globalThis.__probe = { running: false, runs: 0, at: performance.now() };
          const touch = () => { p.at = performance.now(); };
          const { events } = globalThis.HasanifyEngine;
          events.addEventListener('run-start', () => { p.running = true; touch(); });
          events.addEventListener('progress', touch);
          events.addEventListener('fields-changed', touch);
          events.addEventListener('run-end', () => { p.running = false; p.runs++; touch(); });
        }
        const { running, runs, at } = globalThis.__probe;
        return { running, runs, idle: performance.now() - at };
      }).catch(() => ({ running: true, runs: 0, idle: 0 })); // the frame is navigating
      idle = Math.min(idle, s.idle);
      running ||= s.running;
      runs += s.runs;
    }
    return { idle: idle === Infinity ? 0 : idle, running, runs };
  }

  /** Resolve once no fill is running and nothing has happened for `quiet` ms. */
  async settle({ quiet = 1500, timeout = 30000 } = {}) {
    // The silence has to be seen from here on: a step that was just opened is only looked at half a second later.
    const from = Date.now(), end = from + timeout;
    while (Date.now() < end) {
      const a = await this.#activity();
      if (!a.running && a.idle >= quiet && Date.now() - from >= quiet) return true;
      await sleep(80);
    }
    throw new Error(`Hasanify was still busy after ${timeout} ms on ${this.page.url()}`);
  }

  /** Wait until filling has started on its own (known job boards, later steps of an application). */
  async waitForRun({ after = 0, timeout = 12000 } = {}) {
    const ok = await poll(async () => { const a = await this.#activity(); return a.runs > after || a.running; }, timeout, 80);
    if (!ok) throw new Error(`Hasanify never started filling on ${this.page.url()}`);
  }

  /** Press the toolbar's "Autofill this page" and wait for everything it triggers. */
  async fill(opts) {
    await this.#activity(); // start tracking before the run
    const res = await this.chrome.background((id) => triggerFill(id), this.tabId);
    if (res?.ok === false) throw new Error(`Fill failed: ${res.error}`);
    await this.settle(res?.moved ? { quiet: 3000, timeout: 90000, ...opts } : opts); // the site loaded the page again, and may do so after every "Add"
    return res?.stats;
  }

  /**
   * What the site itself would submit. A fixture exposes its application state
   * as window.__answers(); otherwise the native form data is read. This is the
   * check that matters: a value can be visible in the box yet unknown to the site.
   */
  async answers() {
    const out = {};
    for (const frame of this.page.frames()) {
      const part = await frame.evaluate(() => {
        if (typeof window.__answers === 'function') return window.__answers();
        const data = {};
        const put = (k, v) => { if (k in data) data[k] = [].concat(data[k], v); else data[k] = v; };
        const files = (v) => (v instanceof File ? v.name : v);
        for (const form of document.forms) for (const [k, v] of new FormData(form)) put(k, files(v));
        for (const el of document.querySelectorAll('input, select, textarea')) {
          if (el.form || !(el.name || el.id)) continue;
          if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) continue;
          put(el.name || el.id, el.type === 'file' ? (el.files[0]?.name ?? '') : el.value);
        }
        return data;
      }).catch(() => null);
      Object.assign(out, part);
    }
    return out;
  }

  /** The numbers and lists the user sees in the assistant, summed over frames. */
  async summary() {
    const parts = await this.engine((e) => {
      const s = e.getSummary();
      return { filled: s.filled, matched: s.matched, seen: s.seen, todo: s.todo, review: s.review,
        report: s.report.map(({ el, ...r }) => r), attention: s.attention.map(({ el, ...r }) => r),
        uploads: s.uploads.map(({ el, ...r }) => r), mismatches: s.mismatches.map(({ el, ...r }) => r) };
    });
    const sum = { filled: 0, matched: 0, seen: 0, todo: 0, review: 0, report: [], attention: [], uploads: [], mismatches: [] };
    for (const p of parts) for (const k of Object.keys(sum)) sum[k] = Array.isArray(sum[k]) ? sum[k].concat(p[k]) : sum[k] + p[k];
    return sum;
  }

  /** The support diagnostics text of every frame (labels, kinds, what each field was matched to). */
  async diagnostics() {
    return (await this.engine((e) => e.diagnostics())).join('\n\n──── frame ────\n');
  }

  async close() {
    await this.page.close().catch(() => {});
  }
}
