/**
 * iCIMS, the education and work blocks of the candidate profile. Blocks are numbered by their
 * legend ("Professional Experience (1)"), "Add More" puts the next one below it a moment later.
 * School, Degree and Major are iCIMS's own lists (see _icims.mjs); dates are a month list, a day
 * list and a year box. "Is this your current employer?" is a plain yes/no list.
 */
import { area, block, date, frame, inner, list, put, ready, row, section, select, site, text, url, wait, JOB } from './_icims.mjs';

const E = 'CandProfileFields.Education', W = 'rcf3211';
/** One block; n is its number, or "{n}" in the template the page adds later ones from. */
const school = (n, add) => { const id = (f) => `-${n}_CandProfileFields.${f}`, b = { block: [E, n] }, own = (f, label, o) => row(id(f), label, list(id(f), label, o), b);
  return block(E, n, 'College Education', own('School', 'School', { name: 'lists.school' }) + row(id('Minor'), 'If your school was not listed, enter it here', text(id('Minor')), b) + own('Degree', 'Degree', { name: 'lists.school.degree', search: 0 }) + own('Major', 'Major', { name: 'lists.school.major' }) + row(id('GraduationDate'), 'Graduation Date', date(id('GraduationDate')), { ...b, own: 'date' }), add); };
const job = (n, add) => { const id = (f) => `-${n}_PersonProfileFields.${f}`, b = { block: [W, n] };
  return block(W, n, 'Professional Experience', row(id('rcf3212'), 'Employer', text(id('rcf3212')), b) + row(id('rcf3213'), 'Title', text(id('rcf3213')), b) + row(id('rcf3214'), 'Start Date', date(id('rcf3214')), { ...b, own: 'date' }) + row(id('rcf3215'), 'End Date', date(id('rcf3215')), { ...b, own: 'date' }) + row(id('rcf3219'), 'Description', area(id('rcf3219')), b) + row(id('rcf3269'), 'Is this your current employer?', select(id('rcf3269'), 'Is this your current employer?', ['Yes', 'No'], { none: '' }), b), add); };
const page = () => site('candidate?from=profilebuilder&resumeSubmitted=1&hrs=1&eem=a1b2c3', { candidate: (req) => (req.method() === 'POST' ? 'A person has to press Submit Profile' : frame(0, `<h1 class="iCIMS_Header">Candidate Profile</h1>
  <form id="profileForm" name="profileForm" method="post" accept-charset="utf-8" enctype="multipart/form-data" action="${JOB}/candidate?from=login&amp;in_iframe=1">
  ${section('Education', school(1, 2))}${section('Work Experience', job(1, 2))}
  <div class="iCIMS_ButtonRow"><input type="submit" id="cp_form_submit_i" class="iCIMS_PrimaryButton" name="profileButton" value="Submit Profile"></div></form>`, { more: { [E]: school('{n}'), [W]: job('{n}') } })) });

const SCHOOLS = [['University of Texas at Austin', "Master's", 'Statistics', 'May', '2018'], ['Texas State University', "Bachelor's", 'Mathematics', 'May', '2016']];
const JOBS = [['Northwind Analytics', 'Senior Data Analyst', 'Mar', '2021', '', '', 'Built dashboards and forecasting models for the retail team.', 'Yes'], ['Contoso Retail', 'Data Analyst', 'Jun', '2018', 'Feb', '2021', 'Owned weekly sales reporting and A/B test analysis.', 'No']];
const answers = (n) => {
  const s = Object.fromEntries(['School', 'Degree', 'Major', 'GraduationDate_Month', 'GraduationDate_Year'].map((f, i) => [`-${n}_CandProfileFields.${f}`, SCHOOLS[n - 1][i]]));
  const j = Object.fromEntries(['rcf3212', 'rcf3213', 'rcf3214_Month', 'rcf3214_Year', 'rcf3215_Month', 'rcf3215_Year', 'rcf3219', 'rcf3269'].map((f, i) => [`-${n}_PersonProfileFields.${f}`, JOBS[n - 1][i]]));
  return { ...s, ...j };
};
// The profile holds no days: a blank day is right, the first of the month acceptable. The box for a school that is not in the list may repeat the school.
const spec = (n) => ({ expect: { ...answers(n), [`-${n}_CandProfileFields.Minor`]: new RegExp(`^(${SCHOOLS[n - 1][0]})?$`), ...Object.fromEntries([`-${n}_CandProfileFields.GraduationDate_Date`, `-${n}_PersonProfileFields.rcf3214_Date`, `-${n}_PersonProfileFields.rcf3215_Date`].map((k) => [k, /^1?$/])) } });
/** The applicant presses "Add More", unless Hasanify has done it already (the button is gone then). */
const addMore = async (page) => { for (const c of [E, W]) { const b = await inner(page).$(`[id="${c}Button_-1"]`); if (await b?.isVisible()) { await b.click(); await wait(600); } } };

export default {
  name: 'iCIMS — education and work blocks, "Add More" for the second ones', url, page, before: ready,
  expect: { ...spec(1).expect, ...spec(2).expect },
  async steps(tab, { check }) {
    await tab.settle({ quiet: 5500 });
    await check(spec(1), 'as opened');
    await addMore(tab.page);
    await tab.settle({ quiet: 5500 });
  },
  async human(page) {
    await addMore(page);
    for (const n of [1, 2]) for (const [id, v] of Object.entries(answers(n))) if (v) await put(page, id, v);
  },
};
