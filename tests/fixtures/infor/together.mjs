/**
 * Infor CloudSuite: an applicant who does not wait until Hasanify is done. Lists on this site report a choice through jQuery, so there is
 * no event of the browser that tells an extension about it, only the click itself. One list closes when another one opens.
 *  #0 quick: while Hasanify looks for the country they open a list of the survey, type, click the row;
 *  #1 slow: they open that list, read it for some seconds, click the row. Nobody else may type into it, choose from it or close it;
 *  #2 after the filling: they choose at the very moment Hasanify looks at the page again (it does so whenever a list has opened).
 *     The site is busy for a fifth of a second then, as big sites are, so the click and the look come right after one another.
 * In each case their choice must stand.
 */
import { codes, COUNTRY, GENDER, RACE, same } from './application.mjs';
import { choose, idOf, openList, section, site, url, wait } from './_infor.mjs';

const THEIRS = 'Two or More Races', id = idOf('Ethnicity'), survey = section('Voluntary Self-Identification', GENDER, RACE), row = `[id="${id}-listbox"] li:not(.hidden)[data-val="6"]`;
const long = () => site({ body: section('Contact Information', COUNTRY) + survey, codes }), short = () => site({ body: survey });

const quick = async (p) => { const closed = await choose(p, 'Ethnicity', THEIRS); return closed ? `${closed} time(s) the list was closed while the applicant was choosing from it` : ''; };
const slow = async (p) => {
  const own = () => p.$eval(`[id="${id}-search"]`, (b) => b.value).catch(() => null);
  await wait(700); if (!await openList(p, 'Ethnicity')) return 'the applicant could not open the list';
  const first = await own(); // the site puts the present answer there
  for (let i = 0; i < 40; i++) { await wait(100); const now = await own(); if (now == null) return 'the list the applicant was reading was closed'; if (now !== first) return `"${now}" was typed into the list the applicant was reading`; }
  await p.click(row); return '';
};
/** Open the list and click the row half a second later, while the site is busy (Hasanify looks again 450 ms after the last change of the list). */
const atOnce = async (p, field, nr) => {
  const list = idOf(field), li = `[id="${list}-listbox"] li[data-val="${nr}"]`; await wait(250);
  await p.evaluate(() => new MutationObserver((l, o) => { if (!document.querySelector('.dropdown-list')) return; o.disconnect(); window.__opened = performance.now(); setTimeout(() => { for (const end = performance.now() + 200; performance.now() < end;); }, 400); }).observe(document.body, { childList: true }));
  await p.click(`[id="${list}-dropdown"]`);
  const at = await p.$eval(li, (n) => { n.scrollIntoView({ block: 'nearest' }); const b = n.getBoundingClientRect(); return { x: b.left + 30, y: b.top + b.height / 2, since: performance.now() - window.__opened }; });
  await p.mouse.move(at.x, at.y); await wait(450 - at.since); await Promise.all([p.mouse.down(), p.mouse.up()]); await wait(3500);
};

let person;
const meanwhile = (how) => async (tab) => { person = tab.page.waitForSelector('.dropdown-list', { timeout: 15000 }).then(() => wait(600)).then(() => how(tab.page)).catch((e) => `the applicant could not answer: ${e.message}`); };
const base = { url, expect: { Gender: 'Female', Ethnicity: THEIRS } };
const byHand = (how) => async (p) => { await choose(p, 'Gender', 'Female'); const said = await how(p); if (said) throw new Error(said); };
export default [
  ...[[quick, 'the applicant answers meanwhile'], [slow, 'the applicant reads a list meanwhile']].map(([how, name]) => ({ ...base, page: long, name: `Infor CloudSuite — ${name}`, before: meanwhile(how), human: byHand(how),
    async steps(tab, { problems }) { const said = await person; if (said) problems.push(said); await tab.settle({ quiet: 1500 }); await same(tab, problems, 'end'); } })),
  { ...base, page: short, name: 'Infor CloudSuite — the applicant chooses while Hasanify looks at the page again', expect: { Gender: 'Male', Ethnicity: THEIRS },
    async steps(tab, { check, problems }) { await check({ expect: { Gender: 'Female', Ethnicity: 'Asian' } }, 'filled'); await atOnce(tab.page, 'Gender', 2); await atOnce(tab.page, 'Ethnicity', 6); await tab.settle(); await same(tab, problems, 'end'); },
    async human(p) { await choose(p, 'Gender', 'Female'); await atOnce(p, 'Gender', 2); await atOnce(p, 'Ethnicity', 6); } },
];
