/**
 * Node side of the simulated Greenhouse board: builds a page from a small
 * config (the same information the board's public API publishes for a job),
 * answers its requests (schools, places, uploads) and holds the mouse/keyboard
 * helpers used by the fairness checks.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const source = ['_board.jsx', '_phone.js'].map((f) => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8')).join('');
/** The bundler caches by entry text only, so the entry carries a fingerprint of the files it imports. */
export const FINGERPRINT = crypto.createHash('sha256').update(source).digest('hex').slice(0, 12);

/** What the board's own style sheet does to the parts that decide visibility. */
export const HEAD = `<style>
  body { font: 16px/1.4 sans-serif; margin: 0 } main { max-width: 760px; margin: auto; padding: 24px } label, legend { display: block } fieldset { border: 0; padding: 0; margin: 0; min-width: 0 }
  .field-wrapper, .select, .text-input-wrapper { margin: 0 0 16px } .input { width: 100%; box-sizing: border-box; height: 40px } textarea.input { height: auto } .icon-button { width: 24px; height: 24px; padding: 0; border: 0; background: none }
  .phone-input { display: flex; gap: 12px } .phone-input__country { flex: 0 0 140px } .phone-input__phone { flex: 1 } .date-row, .education--date-container { display: grid; grid-template-columns: 1fr 1fr; gap: 12px }
  .checkbox__wrapper { display: flex; gap: 8px } .checkbox__input { position: relative; width: 16px; height: 16px } .checkbox__input input { position: absolute; inset: 0; width: 16px; height: 16px; margin: 0; opacity: .01 }
  .visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0) } .required { color: #b00 }
  .iti { position: relative; display: block } .iti__hide { display: none } .iti__dropdown-content { position: absolute; background: #fff; border: 1px solid #ccc; z-index: 2 } .iti__a11y-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) }
  .iti__country-container { position: absolute; inset: 0 auto 0 0 } .iti__tel-input { padding-left: 44px } .iti__country-list { max-height: 200px; overflow: auto } .file-upload__progressbar { height: 8px; background: #eee } .button-container { display: flex; gap: 8px }
</style>`;

/** A page function for a fixture. `cfg` is described by App in _board.jsx; `more` goes to appPage (a second page needs its own `src`). */
export const board = (cfg, more) => () => appPage(
  `import { mount } from './fixtures/greenhouse/_board.jsx'; mount(${JSON.stringify({ job: 'Senior Data Analyst', board: 'acme', ...cfg })}); // ${FINGERPRINT}`,
  { title: `Job Application for ${cfg.job ?? 'Senior Data Analyst'} at ${cfg.company ?? 'Acme'}`, head: HEAD, ...more });

// ── the board's own services ────────────────────────────────────────────────

const json = (data, more) => ({ body: JSON.stringify(data), type: 'application/json', ...more });

/** School search: a plain substring search on Greenhouse's own spelling, 100 per page, like the public endpoint. */
export const SCHOOLS = ['Aalborg University', 'Aalto University', 'Aarhus University', 'Abertay University', 'Austin College', 'Boston College', 'Boston University', 'Texas A&M University', 'Texas State University', 'Texas Tech University',
  'University of California - Berkeley', 'University of California - Davis', 'University of California - Los Angeles', 'University of California - San Diego', 'University of Illinois - Chicago', 'University of Illinois - Urbana-Champaign',
  'University of Michigan', 'University of Michigan - Dearborn', 'University of Texas - Arlington', 'University of Texas - Austin', 'University of Texas - Brownsville', 'University of Texas - Dallas', 'University of Texas - El Paso', 'Other'];
const FILLER = Array.from({ length: 140 }, (_, i) => `Aberdeen College ${String(i + 1).padStart(3, '0')}`);
const DEGREES = ['High School', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Master of Business Administration (M.B.A.)', 'Juris Doctor (J.D.)', 'Doctor of Medicine (M.D.)', 'Doctor of Philosophy (Ph.D.)', "Engineer's Degree", 'Other'];
const DISCIPLINES = ['Accounting', 'Applied Mathematics', 'Biology', 'Computer Science', 'Economics', 'Engineering', 'Finance', 'Mathematics', 'Physics', 'Psychology', 'Statistics & Decision Theory', 'Other'];

export function education({ board: token = 'acme', delay = 60 } = {}) {
  const lists = { schools: [...FILLER, ...SCHOOLS].sort((a, b) => (a === 'Other') - (b === 'Other') || a.localeCompare(b)), degrees: DEGREES, disciplines: DISCIPLINES };
  return Object.fromEntries(Object.entries(lists).map(([type, all]) => [`https://boards.greenhouse.io/v1/boards/${token}/education/${type}`, (req, url) => {
    const term = (url.searchParams.get('term') ?? '').toLowerCase(), page = Number(url.searchParams.get('page') ?? 1);
    const hits = all.map((text, i) => ({ id: 10850000 + i, text })).filter((x) => x.text.toLowerCase().includes(term));
    return json({ items: hits.slice((page - 1) * 100, page * 100), meta: { total_count: hits.length, per_page: 100 } }, { delay });
  }]));
}

/** City search: names that start with (a word of) what was typed, best known place first. */
const CITIES = ['Austin, Texas, United States', 'Austintown, Ohio, United States', 'Austin, Minnesota, United States', 'Austin, Indiana, United States', 'Port Austin, Michigan, United States', 'Berlin, Germany', 'Berlin, New Hampshire, United States',
  'Columbus, Ohio, United States', 'Columbus, Georgia, United States', 'Columbus, Indiana, United States', 'London, England, United Kingdom', 'London, Ontario, Canada', 'Portland, Oregon, United States', 'Portland, Maine, United States'];
export const cities = ({ delay = 120 } = {}) => ({ 'https://geocoder.example.com/v1/autocomplete': (req, url) => {
  const words = (url.searchParams.get('text') ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  const hits = CITIES.filter((c) => { const have = c.toLowerCase().split(/[\s,]+/); return words.every((w) => have.some((h) => h.startsWith(w))); });
  return json({ features: hits.map((label, i) => ({ properties: { id: `whosonfirst:locality:${1000 + i}`, label } })) }, { delay });
} });
export const uploads = { '/uploads': () => ({ status: 201, body: '<PostResponse/>', type: 'application/xml', delay: 250 }) };
export const services = (o = {}) => ({ ...education(o), ...cities(o), ...uploads });

// ── a careful person with a mouse and a keyboard ────────────────────────────

const at = (id) => `[id="${id}"]`;
/** Open a dropdown with one click, type if it is a search, click the option once the list has stopped changing. `where` is a page or a frame. */
export async function choose(where, id, option, search = '') {
  const keys = (where.page?.() ?? where).keyboard;
  const el = await where.waitForSelector(at(id));
  await el.click();
  if (search) await keys.type(search, { delay: 15 });
  for (let tries = 1; ; tries++) {
    const hit = await where.waitForFunction((anchor, want) => {
      const shell = document.getElementById(anchor)?.closest('.select-shell');
      const list = [...(shell?.querySelectorAll('[role="option"]') ?? [])], now = list.map((o) => o.textContent).join('|');
      const calm = window.__shownOptions === now;
      window.__shownOptions = now;
      return calm && list.find((o) => o.textContent.replace(/\s+/g, ' ').trim() === want);
    }, { timeout: 5000, polling: 60 }, id, option);
    try { await hit.asElement().click(); break; } catch (err) { if (tries > 4 || !/detached|clickable/i.test(err.message)) throw err; } // redrawn under the mouse
  }
  await sleep(40);
}
export async function write(where, id, text) {
  await where.click(at(id));
  await (where.page?.() ?? where).keyboard.type(text);
}
export const tick = (where, id) => where.click(at(id));

const FILE = path.join(os.tmpdir(), 'hasanify-test-files', RESUME.fileName);
export async function upload(where, id, file = FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await (await where.$(at(id))).uploadFile(file);
  await where.waitForFunction((name) => [...document.querySelectorAll('.file-upload__filename')].some((e) => e.textContent.includes(name)), {}, path.basename(file));
}
export async function basics(where) {
  await write(where, 'first_name', 'Jordan');
  await write(where, 'last_name', 'Testwell');
  await write(where, 'email', 'jordan.testwell@example.com');
  await choose(where, 'country', 'United States +1', 'United States');
  await write(where, 'phone', '5125550143');
}
/** For answers the applicant should double-check: this value, or nothing at all. */
export const maybe = (v) => Object.assign((got) => !got || got === v, { toString: () => `"${v}" or nothing` });
export const BASICS = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', country: 'us', phone: '+15125550143' };
