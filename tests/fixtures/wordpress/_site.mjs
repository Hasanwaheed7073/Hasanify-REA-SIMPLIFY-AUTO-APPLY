/**
 * Shared by the pages of form builders and website plug-ins: a small employer's website around the form,
 * what a form would send, and a person who fills it with mouse and keyboard.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

/** The resume as a file on this computer, for uploads by hand. */
export function cv() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  return file;
}

const today = () => new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).format(new Date()).split('/');
/** Beside a signature today's date does no harm, any other text does. (month, day, year: parts 0, 1, 2) */
export const dayOfSigning = (v) => !v || v === today().join('/');
export const partOfToday = (n) => (v) => !v || v === today()[n];

/** A calendar that is still sliding in covers the box it belongs to: a person waits that moment. */
const still = (page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), { timeout: 3000 }).catch(() => {});

/** Changes an answer the way a person does: select the old text, type the new one (or nothing), leave the box. */
export async function retype(page, at, text) {
  await still(page);
  await page.click(at, { count: 3 });
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

/** Real mouse and keyboard. todo: { selector: text | true (click it) | cv() for an upload }; lists by the words of the option. */
export async function byHand(page, todo) {
  for (const [at, want] of Object.entries(todo)) {
    const el = await page.waitForSelector(at, { timeout: 4000 });
    const kind = await el.evaluate((e) => (e.tagName === 'SELECT' ? 'select' : e.type));
    if (want === true) await el.click();
    else if (kind === 'select') await el.select(await el.evaluate((e, t) => [...e.options].find((o) => o.text.trim() === t)?.value ?? t, want));
    else if (kind === 'file') await el.uploadFile(want);
    else await retype(page, at, want).catch((e) => { throw new Error(`${at}: ${e.message}`); });
  }
}

/** window.__answers(): what the form would send, under short names. map: { short: 'name in the form' } */
export const sends = (map, form = 'form.the-form, main form, form') => `<script>window.__answers = () => {
  const data = new FormData(document.querySelector(${JSON.stringify(form)})), out = {};
  for (const [short, name] of Object.entries(${JSON.stringify(map)})) { const v = data.getAll(name).map((x) => (x instanceof File ? x.name : x)).filter((x) => x !== ''); out[short] = v.length > 1 ? v : v[0] ?? ''; }
  return out;
};</script>`;

/**
 * Dropzone the way WPForms and Formidable bring it along (5.9.3, checked in their public scripts): the file box it hangs
 * at the end of <body> has no label and belongs to no form. The installed version 6 gives it both. Goes before the library.
 */
export const DROPZONE_5 = `<script>new MutationObserver(() => document.querySelectorAll('.dz-hidden-input[aria-label]').forEach((box) => { box.removeAttribute('aria-label'); box.removeAttribute('form'); })).observe(document.body, { childList: true });</script>`;

/** The assistant's list "needs you" must name these questions. */
export async function mustAskAbout(tab, problems, rx, why) {
  const listed = (await tab.summary()).report.filter((r) => r.action);
  if (!listed.some((r) => rx.test(r.label))) problems.push(`${why}: ${rx} is not on the list of things that need the applicant (${listed.map((r) => r.label).join(' · ').slice(0, 200) || 'empty list'})`);
}

/** Company and job title as the tracker would note them. want: { company, title } (text, RegExp, or null for "don't care"). */
export async function mustKnow(tab, problems, want) {
  const [got] = await tab.engine((e) => e.about());
  for (const [k, w] of Object.entries(want)) if (w != null && !(w instanceof RegExp ? w.test(got[k]) : w === got[k])) problems.push(`${k}: expected ${w}, got ${JSON.stringify(got[k])}`);
}

const CSS = `<style>body{font:15px/1.4 sans-serif;margin:0}header.site-header{padding:12px 24px;background:#eee}main{max-width:820px;margin:0 auto;padding:16px}input,select,textarea{font:inherit;padding:5px;margin:2px 0}
input[type=text],input[type=email],input[type=tel],input[type=url],textarea{width:260px}label{display:inline-block}.screen-reader-text,.sr-only{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(1px,1px,1px,1px)}</style>`;
const search = (n) => `<form role="search" method="get" class="search-form" action="/"><label><span class="screen-reader-text">Search for:</span><input type="search" class="search-field" placeholder="Search …" value="" name="s" id="s${n}"></label><input type="submit" class="search-submit" value="Search"></form>`;

/** A WordPress page: header with menu and search, one heading, the form, a footer. */
export const wordpress = ({ site, title, h1 = title, intro = '', body, foot = '', head = '', widgets = '' }) => htmlPage(`<div id="page" class="site"><header id="masthead" class="site-header"><p class="site-title"><a href="/" rel="home">${site}</a></p>
<nav id="site-navigation" class="main-navigation" aria-label="Primary"><ul class="menu"><li class="menu-item"><a href="/services/">Services</a></li><li class="menu-item"><a href="/about/">About</a></li><li class="menu-item"><a href="/contact/">Contact</a></li></ul></nav>${search(1)}</header>
<main id="main" class="site-main"><article class="page type-page hentry"><header class="entry-header"><h1 class="entry-title">${h1}</h1></header><div class="entry-content">${intro}${body}</div></article></main>
<footer id="colophon" class="site-footer">${widgets}<p>© ${site}</p></footer></div>${foot}`, { title: `${title} - ${site}`, head: `<meta name="generator" content="WordPress 6.8"><meta property="og:site_name" content="${site}"><meta property="og:title" content="${title} - ${site}">${CSS}${head}` });
