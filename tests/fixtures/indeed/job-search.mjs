/**
 * Indeed's home page, opened in the tab in which the applicant has just filled an application on a company's own site. For 20
 * minutes the extension follows the tab onto pages that "look like an application"; a job board's search form (a job-like title and
 * two boxes that sound like profile fields) must not count as one. Nobody asked for filling here: the boxes must stay empty.
 *
 * Indeed refused the visit. Ids and button class of the search form are those used by three public scripts (text-input-what,
 * text-input-where, yosegi-InlineWhatWhere-primaryButton); the texts in the boxes and the rest of the page are from memory.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { sleep } from '../../harness/browser.mjs';

const HOME = 'https://www.indeed.com/';
const box = (id, name, label, text) => `<div class="css-field"><label id="label-${id}" for="${id}" class="visually-hidden">${label}</label><div><input type="text" id="${id}" name="${name}" aria-label="${text === label ? label : `${label}: ${text}`}" placeholder='${text}' autocomplete="off" value=""></div></div>`;
const home = htmlPage(`<header><nav><a href="/">Home</a><a href="/companies">Company reviews</a><a href="/salaries">Find salaries</a><a href="/account/login">Sign in</a></nav></header>
<main><form id="jobsearch" class="yosegi-InlineWhatWhere" action="/jobs" role="search"><div class="yosegi-InlineWhatWhere-inputsWrapper">
${box('text-input-what', 'q', 'What', 'Job title, keywords, or company')}${box('text-input-where', 'l', 'Where', 'City, state, zip code, or &quot;remote&quot;')}
<button class="yosegi-InlineWhatWhere-primaryButton" type="submit">Search</button></div></form><p>Your next job starts here</p></main>
<script>window.__answers = () => ({ what: document.querySelector('#text-input-what').value, where: document.querySelector('#text-input-where').value });</script>`, { title: 'Job Search | Indeed', head: '<style>.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style>' });

const FIELDS = [['firstName', 'First name', 'Jordan'], ['lastName', 'Last name', 'Testwell'], ['email', 'Email', 'jordan.testwell@example.com']];

export default {
  name: 'Indeed — the home page opened after an application elsewhere',
  url: 'https://larkspur-outfitters.example/careers/data-analyst/apply',
  page: htmlPage(`<h1>Apply: Data Analyst</h1><form>${FIELDS.map(([k, q]) => `<p><label for="${k}">${q}</label><input id="${k}" name="${k}"></p>`).join('')}<button>Send application</button></form>`, { title: 'Data Analyst | Larkspur Outfitters careers' }),
  routes: { [HOME]: home },
  expect: {},
  blank: ['what', 'where'],
  async steps(tab, { check }) {
    await check({ expect: Object.fromEntries(FIELDS.map(([k, , v]) => [k, v])) }, 'the application');
    await tab.page.goto(HOME, { waitUntil: 'load' });
    await tab.waitForEngine();
    await sleep(6000);
    await tab.settle();
  },
  async human(page) {
    for (const [k, , v] of FIELDS) { await page.click(`#${k}`); await page.keyboard.type(v); }
    await page.goto(HOME, { waitUntil: 'load' });
    await sleep(500);
  },
};
