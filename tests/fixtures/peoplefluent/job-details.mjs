/**
 * PeopleFluent: which job is this, and at which employer? The job page says it all in the tab: "<employer> - <job> - <place>",
 * and its address holds the number of the job. "Apply Now" sends a form to …/jobDetails/startJobApp.html: from there on every
 * job of the employer has the same addresses, the tab only says what the step is called, and the employer is left as the short
 * name in "client_<short name>". Seen on a real job page; the sign-in between the two pages is left out here.
 */
import { libPage } from '../../harness/pages.mjs';
import { act } from '../taleo/_act.mjs';
import { BASE, box, COMPANY, html, next, site, text, TITLE, type } from './_peoplefluent.mjs';

const JOB = 34871, url = `https://careers.peopleclick.com${BASE}jobDetails/jobDetail.html?jobPostId=${JOB}&localeCode=en-us`, PLACE = 'Boston MA 02110';
const answer = (company) => `I want to help ${company} make better use of its data.`;
const contact = { path: 'jobApp/contactInfo.html', heading: 'Contact Information', items: [html('<p>Fields marked with an asterisk are required.</p>'), text('CP_FIRST_NAME', 'First Name', { required: 1 }), text('CP_LAST_NAME', 'Last Name', { required: 1 }), text('CP_EMAIL', 'E-mail Address', { required: 1 }), text('CP_CITY', 'City')] };
const why = { path: 'jobApp/additionalInfo.html', heading: 'Additional Information', items: [text('CP_WHY', 'Why would you like to join us?', { area: 1, max: 2000 })] };
async function page(decoys = false) {
  const { routes } = site([contact, why], { decoys });
  const job = await libPage({ title: `${COMPANY} - ${TITLE} - ${PLACE}`, head: `<meta name="title" property="og:title" content="${TITLE}"><script>window.__answers = () => ({});</script>`, scripts: ['jquery/dist/jquery.min.js'], body: `<div class="container-fluid"><header><a href="../search/search.html">Careers</a></header>
    <form name="jobDetails" method="post" id="jobDetails" action="#"><input type="hidden" name="jobPostId" value="${JOB}"><div class="pf-rwd-detailsOfJob" role="region"><div id="jobDetailsTitleFieldsContainer"><h1 class="pf-rwd-h1-title">${TITLE}</h1></div>
    <p>Location: ${PLACE}</p><p>Category: Information Technology</p><div>The analyst keeps the data of the institute in order and answers the questions of its departments.</div></div>
    <button type="submit" name="input" value="Save" class="btn">Save</button> <button type="submit" name="input" value="Apply Now" onclick="jQuery(this).closest('form').attr('action', '../jobDetails/startJobApp.html');" id="applyNowButton" class="btn pf-rwd-primarybutton">Apply Now</button></form></div>` });
  return { routes: { ...job.routes, ...routes, [`${BASE}jobDetails/jobDetail.html`]: () => job.html } };
}
const apply = (p) => Promise.all([p.waitForNavigation(), p.click('#applyNowButton')]);
const info = async (tab) => (await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId)).info;

const details = {
  name: 'PeopleFluent — job title, employer and address', url, page: () => page(), settings: { preSubmitCheck: false },
  profile: { customAnswers: [{ question: 'Why would you like to join', answer: answer('{company}') }] },
  expect: { CP_FIRST_NAME: 'Jordan', CP_LAST_NAME: 'Testwell', CP_WHY: (v) => [COMPANY, 'Harborview', 'your company'].some((c) => v === answer(c)) || !v }, // better no name than a wrong one
  async before(tab) { this.atJob = await info(tab); await apply(tab.page); await tab.page.waitForSelector(box('CP_EMAIL')); await tab.waitForEngine(); },
  async steps(tab, { problems }) {
    const say = (where, got) => { if (got.title !== TITLE) problems.push(`${where}, title: expected "${TITLE}", got "${got.title}"`); if (!/^harborview/i.test(got.company)) problems.push(`${where}, company: expected "${COMPANY}", got "${got.company}"`); };
    say('job page', this.atJob);
    await act(tab, async () => { const said = await next(tab.page); if (said !== true) problems.push(`the site sent the page back: ${said}`); });
    const got = await info(tab); say('saved application', got);
    if (!got.url.includes(String(JOB))) problems.push(`saved application, address: expected job number ${JOB} in it, got "${got.url}"`);
  },
  async human(p) {
    await p.waitForSelector('#applyNowButton'); await apply(p); await p.waitForSelector(box('CP_EMAIL')); await type(p, 'CP_FIRST_NAME', 'Jordan'); await type(p, 'CP_LAST_NAME', 'Testwell'); await type(p, 'CP_EMAIL', 'jordan.testwell@example.com');
    const said = await next(p); if (said !== true) throw new Error(said); await type(p, 'CP_WHY', answer(COMPANY));
  },
};
/** A step where only a saved answer fits, with the invisible password box of the sign-in form in it. */
const decoy = {
  ...details, name: 'PeopleFluent — a step with one question and an invisible password box', page: () => page(true),
  expect: { CP_WHY: (v) => /^I want to help .+ make better use of its data\.$/.test(v) },
  async steps(tab, { problems }) { await act(tab, async () => { const said = await next(tab.page); if (said !== true) problems.push(`the site sent the page back: ${said}`); }); },
};
export default [details, decoy];
