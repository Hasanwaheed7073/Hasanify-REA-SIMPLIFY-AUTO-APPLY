/**
 * PeopleFluent, work history and education. "Add" sends the whole page to the server, which answers with the same page and one
 * more section; "Delete" does the same with one less. Dates are lists of months and years. "I currently work here" switches
 * the end date off and empties it; without it the end date is required. The school is a search box: the key behind the name is
 * only written when the box is left after a row was chosen.
 * #0 both jobs and both schools, #1 the applicant changes the first job and deletes the second, #2 the form has room for one job
 * (heading and layout from memory). The applicant has typed the title before pressing "Autofill": "Lead Data Analyst" is the newest
 * job by another name, but it also contains the title of the older one. Right is the newest job or nothing, never the older one.
 */
import { act } from '../taleo/_act.mjs';
import { box, choose, date, find, next, repeater, search, select, site, text, tick, type, url, wait } from './_peoplefluent.mjs';

const P = 'com.peopleclick.cp.formdata.', ended = (p) => (v) => !!v[`${p}CP_WH_CURRENT`];
const SCHOOLS = [['1041', 'Texas A&M University'], ['1052', 'Texas State University'], ['1053', 'Texas Tech University'], ['1077', 'University of Texas at Arlington'], ['1078', 'University of Texas at Austin'], ['1079', 'University of Texas at Dallas'], ['1080', 'University of Texas at El Paso']];
export const lookup = (field, query) => (/SCHOOL/.test(field) ? SCHOOLS.filter(([, s]) => s.toLowerCase().includes(query.toLowerCase())) : []);

const work = {
  path: 'jobApp/workHistory.html', heading: 'Employment History', items: [repeater('CP_WH', 'Employment History', (p) => [
    text(`${p}CP_WH_EMPLOYER`, 'Employer Name', { required: 1 }), text(`${p}CP_WH_JOB_TITLE`, 'Job Title', { required: 1 }), text(`${p}CP_WH_CITY`, 'City'),
    date(`${p}CP_WH_START_DATE`, 'Start Date', { required: 1, day: false, to: 1970 }),
    tick(`${p}CP_WH_CURRENT`, 'I currently work here', ` value="1" onclick="toggleEndDate('${P}${p}CP_WH_CURRENT', ${p.split('.')[2]});"`),
    date(`${p}CP_WH_END_DATE`, 'End Date', { day: false, to: 1970, off: ended(p) }),
    text(`${p}CP_WH_DUTIES`, 'Responsibilities', { area: 1, max: 2000 }), text(`${p}CP_WH_REASON`, 'Reason for Leaving'),
  ])],
  check: (v) => Object.fromEntries(Object.keys(v).filter((k) => k.endsWith('CP_WH_EMPLOYER')).map((k) => k.slice(0, -14)).filter((p) => !v[`${p}CP_WH_CURRENT`] && !v[`${p}CP_WH_END_DATE__YEAR`]).map((p) => [`${p}CP_WH_END_DATE__YEAR`, 'Please enter an end date.'])),
};
const school = {
  path: 'jobApp/education.html', heading: 'Education', items: [repeater('CP_EDU', 'Education', (p) => [
    search(`${p}CP_EDU_SCHOOL`, 'School', { required: 1 }), select(`${p}CP_EDU_DEGREE`, 'Degree', [['HS', 'High School Diploma or GED'], ['AS', "Associate's Degree"], ['BS', "Bachelor's Degree"], ['MS', "Master's Degree"], ['PHD', 'Doctorate']], { required: 1 }),
    text(`${p}CP_EDU_MAJOR`, 'Major'), date(`${p}CP_EDU_START_DATE`, 'Start Date', { day: false, to: 1970 }), date(`${p}CP_EDU_END_DATE`, 'End Date', { day: false, to: 1970 }), text(`${p}CP_EDU_GPA`, 'GPA', { max: 5 }),
  ])],
};
const jobs = (n, employer, title, city, from, to, duties) => ({
  [`repeater.CP_WH.${n}.CP_WH_EMPLOYER`]: employer, [`repeater.CP_WH.${n}.CP_WH_JOB_TITLE`]: title, [`repeater.CP_WH.${n}.CP_WH_CITY`]: city,
  [`repeater.CP_WH.${n}.CP_WH_START_DATE__MONTH`]: from[0], [`repeater.CP_WH.${n}.CP_WH_START_DATE__YEAR`]: from[1], [`repeater.CP_WH.${n}.CP_WH_CURRENT`]: to ? '' : '1',
  [`repeater.CP_WH.${n}.CP_WH_END_DATE__MONTH`]: to?.[0] ?? '', [`repeater.CP_WH.${n}.CP_WH_END_DATE__YEAR`]: to?.[1] ?? '', [`repeater.CP_WH.${n}.CP_WH_DUTIES`]: duties, [`repeater.CP_WH.${n}.CP_WH_REASON`]: '',
});
const first = jobs(0, 'Northwind Analytics', 'Senior Data Analyst', 'Austin', ['3', '2021'], null, 'Built dashboards and forecasting models for the retail team.');
const second = jobs(1, 'Contoso Retail', 'Data Analyst', 'Dallas', ['6', '2018'], ['2', '2021'], 'Owned weekly sales reporting and A/B test analysis.');
const degree = (n, key, level, major, from, to, gpa) => ({
  [`repeater.CP_EDU.${n}.CP_EDU_SCHOOL`]: key, [`repeater.CP_EDU.${n}.CP_EDU_DEGREE`]: level, [`repeater.CP_EDU.${n}.CP_EDU_MAJOR`]: major, [`repeater.CP_EDU.${n}.CP_EDU_START_DATE__MONTH`]: from[0], [`repeater.CP_EDU.${n}.CP_EDU_START_DATE__YEAR`]: from[1],
  [`repeater.CP_EDU.${n}.CP_EDU_END_DATE__MONTH`]: to[0], [`repeater.CP_EDU.${n}.CP_EDU_END_DATE__YEAR`]: to[1], [`repeater.CP_EDU.${n}.CP_EDU_GPA`]: gpa,
});
const schools = { ...degree(0, '1078', 'MS', 'Statistics', ['8', '2016'], ['5', '2018'], '3.8'), ...degree(1, '1052', 'BS', 'Mathematics', ['8', '2012'], ['5', '2016'], '3.6') };

const MONTH = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const press = (page, name, last = false) => Promise.all([page.waitForNavigation(), page.$$(`button[value="${name}"]`).then((l) => l.at(last ? -1 : 0).click())]);
async function month(page, code, m, y) { await choose(page, `${code}__MONTH`, MONTH[m]); await choose(page, `${code}__YEAR`, String(y)); }
async function job(page, n, v) {
  const p = `repeater.CP_WH.${n}.CP_WH_`;
  for (const k of ['EMPLOYER', 'JOB_TITLE', 'CITY', 'DUTIES']) await type(page, p + k, v[p + k]);
  await month(page, `${p}START_DATE`, v[`${p}START_DATE__MONTH`], v[`${p}START_DATE__YEAR`]);
  if (v[`${p}CURRENT`]) await page.click(`${box(`${p}CURRENT`)}[type="checkbox"]`); else await month(page, `${p}END_DATE`, v[`${p}END_DATE__MONTH`], v[`${p}END_DATE__YEAR`]);
}
async function study(page, n, v, typed, name, level) {
  const p = `repeater.CP_EDU.${n}.CP_EDU_`;
  await find(page, `${p}SCHOOL`, typed, name); await choose(page, `${p}DEGREE`, level); await type(page, `${p}MAJOR`, v[`${p}MAJOR`]); await type(page, `${p}GPA`, v[`${p}GPA`]);
  await month(page, `${p}START_DATE`, v[`${p}START_DATE__MONTH`], v[`${p}START_DATE__YEAR`]); await month(page, `${p}END_DATE`, v[`${p}END_DATE__MONTH`], v[`${p}END_DATE__YEAR`]);
}
const pages = () => site([work, school], { lookup }), ready = (tab) => tab.page.waitForSelector(box('repeater.CP_WH.0.CP_WH_EMPLOYER'));
const both = async (page) => { await page.waitForSelector(box('repeater.CP_WH.0.CP_WH_EMPLOYER')); await job(page, 0, first); await press(page, 'Add'); await job(page, 1, second); };

/** What the applicant does afterwards: another title, no city, and the second job goes. */
async function change(page) {
  await type(page, 'repeater.CP_WH.0.CP_WH_JOB_TITLE', 'Lead Data Analyst'); await type(page, 'repeater.CP_WH.0.CP_WH_CITY', ''); await wait(1200); await press(page, 'Delete', true);
}
const kept = { ...first, 'repeater.CP_WH.0.CP_WH_JOB_TITLE': 'Lead Data Analyst', 'repeater.CP_WH.0.CP_WH_CITY': '', 'repeater.CP_WH.1.CP_WH_EMPLOYER': undefined };

/** One job, without "Add" and "Delete". */
const one = { ...work, heading: 'Most Recent Employment', items: [{ ...work.items[0], html: (...all) => work.items[0].html(...all).replace(/<button type="submit" name="input" value="(?:Add|Delete)".*?<\/button>/g, '') }] };
const title = 'repeater.CP_WH.0.CP_WH_JOB_TITLE', newest = { [title]: 'Lead Data Analyst', ...Object.fromEntries(['EMPLOYER', 'CITY', 'CURRENT', 'DUTIES'].map((k) => `repeater.CP_WH.0.CP_WH_${k}`).map((k) => [k, new RegExp(`^(?:${first[k]})?$`)])) };

export default [{
  name: 'PeopleFluent — two jobs, then two schools', url, page: pages, before: ready, settings: { preSubmitCheck: false }, expect: { ...first, ...second, ...schools },
  async steps(tab, { check, problems }) {
    await tab.settle({ quiet: 2500, timeout: 25000 }); await check({ expect: { ...first, ...second } }, 'the jobs');
    let said; await act(tab, async () => { said = await next(tab.page); }); if (said !== true) { problems.push(`the site sent the page back: ${said}`); return; }
    await tab.settle({ quiet: 2500, timeout: 25000 });
  },
  async human(page) {
    await both(page); let said = await next(page); if (said !== true) throw new Error(said);
    await study(page, 0, schools, 'university of texas', 'University of Texas at Austin', 'Master'); await press(page, 'Add'); await study(page, 1, schools, 'texas state', 'Texas State University', 'Bachelor');
  },
}, {
  name: 'PeopleFluent — the applicant changes the first job and deletes the second', url, page: pages, before: ready, expect: kept,
  async steps(tab, { check, problems }) {
    await tab.settle({ quiet: 2500, timeout: 25000 });
    if (!(await tab.page.$(box('repeater.CP_WH.1.CP_WH_EMPLOYER')))) { problems.push('the second job was never added'); await act(tab, () => press(tab.page, 'Add')); await tab.settle({ quiet: 2500, timeout: 25000 }); }
    await change(tab.page); await wait(6000); await check({ expect: kept }, 'a moment later');
    await tab.fill(); await tab.settle({ quiet: 2500, timeout: 25000 });
  },
  async human(page) { await both(page); await change(page); },
}, {
  name: 'PeopleFluent — one job, its title was typed by the applicant', url, page: () => site([one], { lookup }), expect: newest,
  async before(tab) { await ready(tab); await type(tab.page, title, 'Lead Data Analyst'); await wait(1500); },
  async steps(tab, { check }) { await tab.settle({ quiet: 1500 }); await check({ expect: newest }, 'filled'); await tab.fill(); await tab.settle({ quiet: 1500 }); },
  async human(page) { await page.waitForSelector(box(title)); await job(page, 0, { ...first, [title]: 'Lead Data Analyst' }); },
}];
