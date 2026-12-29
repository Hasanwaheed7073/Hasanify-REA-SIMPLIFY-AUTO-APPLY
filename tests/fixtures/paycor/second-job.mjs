import { choose, CONTACT, DATA_JOB, expected, formPage, questions, routes, typeContact } from './_paycor.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Paycor — job page, application form, and then the application for another employer in the same tab.
 * Every employer and every job has the same path on this site: only clientId=… and id=… tell them apart.
 *  - the job page ("Position: …") follows a live one; the form itself names neither job nor employer
 *    except in the page title and the footer, as on five live forms;
 *  - a new form is empty: the first one's answers are kept per employer.
 */
const OTHER = { client: '8a7883c60000bbbb0188000000000002', company: 'Bright Harbor', job: { id: '8a78859f0000bbbb0188000000000022', title: 'Reporting Analyst' } };
const FIRST = { client: '8a7883c60000aaaa0188000000000001', company: 'Halden Grid', job: DATA_JOB };
const names = {};
const body = questions(names, [{ key: 'authorized', label: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], required: 1 }]);
const url = (page, { client, job }) => `https://recruitingbypaycor.com/career/${page}.action?clientId=${client}&id=${job.id}&lang=en`;
const row = (id, inner) => `<tr><td${id ? ` id="${id}"` : ''}> ${inner} </td></tr>`;
const jobPage = (at) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${at.company}</title></head><body><div id="gnewtonCareerBody" class="gnewtonCareerBodyClass"><form id="gravityApplyJob" method="post" action="${url('SubmitResume', at)}"><input type="hidden" id="lang" name="lang" value="en"></form>
<div id="highlight"><table id="gnewtonJobDescription"><tbody>${row('gnewtonJobPosition', `<b>Position:</b> ${at.job.title}`)}${row('', '<table><tbody><tr><td id="gnewtonJobLocation"><b>Location:</b></td><td id="gnewtonJobLocationInfo">Austin, TX<br></td></tr></tbody></table>')}${row('gnewtonJobID', '<b>Job Id:</b> 563')}
${row('gnewtonJobDescriptionText', '<h1>About us</h1><div>We keep power stations running.</div><h1>What you will do</h1><div>Keep our dashboards honest.</div>')}</tbody></table></div>
<a href="${url('SubmitResume', at)}" class="gnewtonBlueBtn" id="gnewtonApplyLink">Apply for this Position</a></div><div id="footerwrap"><h4> ${at.company} </h4></div></body></html>`;
const pick = (u) => (u.searchParams.get('clientId') === OTHER.client ? OTHER : FIRST);
const site = () => ({ routes: { ...routes, [`/career/api/${OTHER.client}/duplicate-check`]: { body: '{"hasDuplicate":false}', type: 'application/json' }, '/career/JobIntroduction.action': (req, u) => jobPage(pick(u)), '/career/SubmitResume.action': (req, u) => formPage({ body, names, ...pick(u) }) } });
const squash = (s) => String(s).replace(/\W/g, '').toLowerCase();

async function named(tab, at, problems, where) {
  const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
  if (squash(info.company) !== squash(at.company)) problems.push(`[${where}] company: expected "${at.company}", got "${info.company}"`);
  if (info.title && squash(info.title) !== squash(at.job.title)) problems.push(`[${where}] job title: expected "${at.job.title}", got "${info.title}"`);
}
const apply = async (page) => { await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#gnewtonApplyLink')]); };

export default [{
  name: 'Paycor — job page and form: whose job is it?',
  url: url('SubmitResume', FIRST), page: site,
  expect: {}, // about the names only
  async steps(tab, { problems }) {
    await named(tab, FIRST, problems, 'form');
    await tab.page.goto(url('JobIntroduction', FIRST), { waitUntil: 'load' });
    await tab.waitForEngine();
    await named(tab, FIRST, problems, 'job page');
  },
  async human(page) { // a person reads both on the job page
    await page.goto(url('JobIntroduction', FIRST), { waitUntil: 'load' });
    const seen = await page.evaluate(() => document.body.innerText);
    if (!/Position: Data Analyst/.test(seen) || !/Halden Grid/.test(seen)) throw new Error('the page does not say whose job it is');
  },
}, {
  name: 'Paycor — back to the job page and to the same form again: the file box is empty, the resume goes in again',
  url: url('SubmitResume', FIRST), page: site,
  expect: expected({ ...CONTACT, authorized: 'Yes' }),
  async steps(tab, { check }) {
    await check({ expect: expected({ ...CONTACT, authorized: 'Yes' }) }, 'first time');
    await tab.page.goto(url('JobIntroduction', FIRST), { waitUntil: 'load' });
    await tab.waitForEngine();
    await apply(tab.page);
    await tab.waitForEngine();
    await tab.fill();
  },
  async human(page) {
    await typeContact(page); await choose(page, `[name=${names.authorized}]`, 'Yes');
    await page.goto(url('JobIntroduction', FIRST), { waitUntil: 'load' });
    await apply(page);
    await pickResume(page, '#transcript'); // everything else is still there
  },
}, {
  name: 'Paycor — the next job in the same tab gets the resume and all answers too',
  url: url('SubmitResume', FIRST), page: site,
  expect: expected({ ...CONTACT, preferred: 'Jo', authorized: 'Yes' }),
  async steps(tab, { check }) {
    await check({ expect: expected({ ...CONTACT, authorized: 'Yes' }) }, 'first employer');
    await tab.page.click('#preferredName', { count: 3 }); await tab.page.keyboard.press('Backspace'); // not wanted here
    await tab.settle({ quiet: 1500 });
    await tab.page.goto(url('JobIntroduction', OTHER), { waitUntil: 'load' });
    await tab.waitForEngine();
    await apply(tab.page);
    await tab.waitForEngine();
    await tab.fill();
  },
  async human(page) {
    await typeContact(page);
    await page.goto(url('JobIntroduction', OTHER), { waitUntil: 'load' });
    await apply(page);
    await typeContact(page); await choose(page, `[name=${names.authorized}]`, 'Yes');
  },
}];
