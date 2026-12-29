/**
 * Wufoo, a form on two pages. From memory (the live forms had one page each; the button "Next Page" was seen on one of them):
 * the form is posted to its own address and the server answers with the next page, so the whole document is new.
 * On the way the applicant corrects one answer and empties another; both must survive the second page and a second press of Autofill.
 */
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { wufoo } from './_form.mjs';

const host = 'thistlebakery.wufoo.com', slug = 'baker-application', url = `https://${host}/forms/${slug}/`;
const one = [{ n: 1, t: 'name', q: 'Name', req: true }, { n: 3, t: 'text', type: 'email', q: 'Email', req: true }, { n: 4, t: 'text', q: 'City you live in', req: true }, { n: 5, t: 'text', q: 'LinkedIn profile' }];
const two = [{ n: 10, t: 'radio', q: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], req: true }, { n: 11, t: 'text', q: 'Current employer' }, { n: 12, t: 'text', q: 'Current job title' }];
const map = { first: 'Field1', last: 'Field2', email: 'Field3', city: 'Field4', linkedin: 'Field5', authorized: 'Field10', employer: 'Field11', title: 'Field12' };
const next = '<input id="nextPageButton" name="nextPageButton" class="btTxt submit" type="submit" value="Next Page" onmousedown="doSubmitEvents();">';
/** What the server keeps between the pages stands in sessionStorage here; every button loads a new document. */
const goTo = (page) => `
  const kept = () => JSON.parse(sessionStorage.form ?? '{}');
  addEventListener('submit', (e) => { e.preventDefault(); const f = kept(); for (const [k, v] of new FormData(document.getElementById('form41'))) if (typeof v === 'string' && /^Field/.test(k)) f[k] = v; sessionStorage.form = JSON.stringify(f); if (${page === 3}) window.__submitted = 1; location.assign('/forms/${slug}/${page}'); });
  addEventListener('DOMContentLoaded', () => { const own = window.__answers; window.__answers = () => { const f = kept(), out = own(); for (const [k, n] of Object.entries(${JSON.stringify(map)})) if (!document.getElementsByName(n).length) out[k] = f[n] ?? ''; return out; }; });`;
const page = (n, items, button) => wufoo({ host, slug, logo: 'Thistle Bakery', title: 'Baker Application', page: n, items, map, button, script: goTo(n + 1) });
const thanks = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Baker Application</title></head><body id="public"><div id="container" class="ltr"><h1 id="logo"><a>Thistle Bakery</a></h1><form id="form41" class="wufoo"><header id="header" class="info"><h2>Great! Thanks for filling out my form!</h2></header></form></div>
<script>window.__answers = () => { const f = JSON.parse(sessionStorage.form); return Object.fromEntries(Object.entries(${JSON.stringify(map)}).map(([k, n]) => [k, f[n] ?? ''])); };</script></body></html>`;

export default {
  name: 'Wufoo — two pages with a full page load; corrected and emptied answers stay so',
  url, submits: true,
  page: page(1, one, next),
  routes: { [`/forms/${slug}/2`]: page(2, two, '<input id="previousPageButton" name="previousPageButton" class="btTxt submit" type="button" value="Previous Page" onclick="history.back()"><input id="saveForm" name="saveForm" class="btTxt submit" type="submit" value="Submit">'), [`/forms/${slug}/3`]: thanks },
  expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', city: 'Round Rock', linkedin: '', authorized: 'Yes', employer: 'Northwind Analytics', title: 'Senior Data Analyst' },
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', city: 'Austin', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' } }, 'page 1');
    await mustKnow(tab, problems, { company: /^Thistle ?bakery$/i, title: /^Baker$/ });
    await retype(p, '#Field4', 'Round Rock');
    await retype(p, '#Field5', '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { city: 'Round Rock', linkedin: '' } }, 'page 1, Autofill pressed again');
    await Promise.all([p.waitForNavigation(), p.click('#nextPageButton')]);
    await tab.waitForEngine();
    await tab.waitForRun().catch((e) => problems.push(`page 2: ${e.message}`));
    await tab.settle();
    await check({ expect: { authorized: 'Yes', employer: 'Northwind Analytics', title: 'Senior Data Analyst' } }, 'page 2, by itself');
    await Promise.all([p.waitForNavigation(), p.click('#saveForm')]);
    await new Promise((r) => setTimeout(r, 1500));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1) problems.push(`tracker: expected one application, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { '#Field1': 'Jordan', '#Field2': 'Testwell', '#Field3': 'jordan.testwell@example.com', '#Field4': 'Round Rock' });
    await Promise.all([p.waitForNavigation(), p.click('#nextPageButton')]);
    await byHand(p, { '#Field10_0': true, '#Field11': 'Northwind Analytics', '#Field12': 'Senior Data Analyst' });
    await Promise.all([p.waitForNavigation(), p.click('#saveForm')]);
  },
};
