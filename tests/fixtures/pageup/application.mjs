/**
 * PageUp: personal details, pre-screening questions and the last page, each a page of the server.
 *  #0 the way through: a compulsory "Title" (Mr, Ms, Dr …) and the date of birth are the applicant's to answer, so is the declaration;
 *     "What is your current employment status with <employer>?" is about THIS employer, not about the applicant's present job.
 *  #1 the setting "autofill by itself" is on (its default): the address is the board's own, so filling has to start alone.
 *  #2 the applicant changes answers, forgets the title and the essay, and gets both pages back: the changes must survive.
 *  #3 what is remembered about employer and job. The window title ends with the employer's name.
 * What is known and what is from memory: see _pageup.mjs.
 */
import { act } from '../taleo/_act.mjs';
import { area, BASE, choose, COMPANY, date, group, HOST, html, list, next, radio, site, text, tick, type, wait } from './_pageup.mjs';

const STATES = ['Arizona', 'California', 'Colorado', 'Florida', 'New York', 'Tennessee', 'Texas', 'Virginia', 'Washington'], COUNTRIES = ['Australia', 'Canada', 'Mexico', 'New Zealand', 'United Kingdom', 'United States of America'];
const NEVER = `I have never been employed by ${COMPANY}`;
const personal = { path: 'personalDetails.asp?sMode=Profile&sRedirect=personaldetails', title: `Edit profile - Personal details - ${COMPANY}`, heading: 'Personal details', items: [
  group('Your details', [list('lTitleID', 'Title', ['Dr', 'Miss', 'Mr', 'Mrs', 'Ms', 'Mx', 'Professor'], { required: 1 }), text('sFirstName', 'First name', { required: 1 }), text('sLastName', 'Last name', { required: 1 }), text('sPreferredName', 'Preferred name'),
    list('lPronounID', 'Pronouns', ['He/Him/His', 'She/Her/Hers', 'They/Them/Theirs', 'Prefer not to say']), date('dtBirth', 'Date of birth', { from: 2012 })]),
  group('Contact details', [text('sEmail', 'Email', { required: 1, type: 'email' }), text('sMobile', 'Mobile number', { required: 1, type: 'tel', max: 25 }), radio('bSms', `May ${COMPANY} send you text messages about your application?`, ['Yes', 'No']),
    text('sAddress1', 'Address', { required: 1 }), text('sSuburb', 'City', { required: 1 }), list('lStateID', 'State', STATES, { required: 1 }), text('sPostcode', 'Zip code', { required: 1, max: 10 }), list('lCountryID', 'Country', COUNTRIES, { required: 1 })]),
  group(`Employment with ${COMPANY}`, [list('lEmploymentStatus', `What is your current employment status with ${COMPANY}?`, [`I am currently an employee of ${COMPANY}`, `I am currently a contractor of ${COMPANY}`, `I am a former employee of ${COMPANY}`, `I am a former contractor of ${COMPANY}`, NEVER], { required: 1 }), text('sEmployeeID', 'Employee ID', { max: 12, note: 'Only for present and former employees.' })]),
] };
const questions = { path: 'applicationQuestions.asp', title: `Pre-screening questions - ${COMPANY}`, heading: 'Pre-screening questions', items: [
  radio('q_4101', 'Are you legally authorized to work in the United States?', ['Yes', 'No'], { required: 1 }), radio('q_4102', 'Will you now or in the future require sponsorship for employment visa status?', ['Yes', 'No'], { required: 1 }),
  list('q_4103', 'What is the highest level of education you have completed?', ['High school or equivalent', "Bachelor's degree", "Master's degree", 'Doctorate'], { required: 1 }), text('q_4104', 'What are your salary expectations?', { required: 1 }), text('q_4105', 'How much notice do you have to give?'),
  date('q_4106', 'When could you start?', { required: 1, to: 2026 }), area('q_4107', 'Tell us about a report that changed a decision.', { required: 1 }),
] };
const last = { path: 'submitApplication.asp', title: `Submit application - ${COMPANY}`, heading: 'Submit application', button: 'Submit application', items: [
  list('lSourceID', 'How did you hear about this opportunity?', ['Employee referral', 'Indeed', 'Job fair', 'LinkedIn', 'Our website', 'Other'], { required: 1 }),
  html('<p>I declare that everything I have entered is true and complete.</p>'), text('sDeclarationName', 'Enter your full name to sign the declaration', { required: 1 }), date('dtDeclaration', "Today's date", { required: 1, to: 2026 }),
] };

const url = HOST + BASE + personal.path, ESSAY = 'A weekly report showed which stores ran out first.';
const me = { sFirstName: 'Jordan', sLastName: 'Testwell', sPreferredName: 'Jo', lPronounID: 'They/Them/Theirs', sEmail: 'jordan.testwell@example.com', sMobile: /^(\+?1[ -]?)?\(?512\)?[ -]?555[ -]?0143$/, sAddress1: /^1200 Barton Springs R/, sSuburb: 'Austin', lStateID: 'Texas', sPostcode: '78704', lCountryID: 'United States of America', lEmploymentStatus: NEVER };
const mine = { q_4101: 'Yes', q_4102: 'No', q_4103: "Master's degree", q_4104: /^\$?110,?000/, q_4105: /^2 weeks$/i, q_4106_day: '15', q_4106_month: 'Mar', q_4106_year: '2027' };
const own = ['dtBirth_day', 'dtBirth_month', 'dtBirth_year', 'bSms', 'sEmployeeID'], today = { dtDeclaration_day: (v) => !v || +v === new Date().getDate(), dtDeclaration_year: (v) => !v || +v === new Date().getFullYear() }; // beside a signature today's date is harmless, the name is not
const pages = () => site([personal, questions, last]), quiet = (tab) => tab.settle({ quiet: 1500 });
const press = (tab) => { let said; return act(tab, async () => { said = await next(tab.page); }).then(() => said); };
const info = async (tab) => (await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId)).info;

async function details(page) {
  for (const [k, v] of [['sFirstName', 'Jordan'], ['sLastName', 'Testwell'], ['sPreferredName', 'Jo'], ['sEmail', 'jordan.testwell@example.com'], ['sMobile', '5125550143'], ['sAddress1', '1200 Barton Springs Rd'], ['sSuburb', 'Austin'], ['sPostcode', '78704']]) await type(page, k, v);
  for (const [k, v] of [['lPronounID', 'They'], ['lStateID', 'Texas'], ['lCountryID', 'United States'], ['lEmploymentStatus', 'I have never']]) await choose(page, k, v);
}
async function screening(page) {
  await tick(page, 'q_4101', 'Yes'); await tick(page, 'q_4102', 'No'); await choose(page, 'q_4103', 'Master'); await type(page, 'q_4104', '110000'); await type(page, 'q_4105', '2 weeks');
  await choose(page, 'q_4106_day', '15'); await choose(page, 'q_4106_month', 'Mar'); await choose(page, 'q_4106_year', '2027');
}
const onward = async (page) => { const said = await next(page); if (said !== true) throw new Error(said); };
/** The applicant's own words on both pages. */
const changes = [async (page) => { await type(page, 'sMobile', '7375550199'); await choose(page, 'lPronounID', 'She'); await type(page, 'sPreferredName', ''); }, async (page) => { await type(page, 'q_4104', '125000'); await choose(page, 'q_4103', 'Doc'); await choose(page, 'q_4106_month', 'May'); }];
const changed = [{ sMobile: '7375550199', lPronounID: 'She/Her/Hers', sPreferredName: '' }, { q_4104: '125000', q_4103: 'Doctorate', q_4106_month: 'May' }];

const walk = {
  name: 'PageUp — personal details, questions and declaration', url, page: pages, settings: { preSubmitCheck: false }, expect: { ...me, ...mine, ...today, lTitleID: 'Ms', q_4107: ESSAY, lSourceID: 'LinkedIn' }, blank: [...own, 'sDeclarationName'],
  async steps(tab, { check, problems }) {
    const go = async () => { const said = await press(tab); if (said !== true) problems.push(`the site sent the page back: ${said}`); };
    await quiet(tab); await check({ expect: me, blank: ['lTitleID', ...own] }, 'personal details'); await choose(tab.page, 'lTitleID', 'Ms'); await go();
    await quiet(tab); await check({ expect: mine, blank: ['q_4107'] }, 'questions'); await type(tab.page, 'q_4107', ESSAY); await go(); await quiet(tab);
  },
  async human(page) { await details(page); await choose(page, 'lTitleID', 'Ms'); await onward(page); await screening(page); await type(page, 'q_4107', ESSAY); await onward(page); await choose(page, 'lSourceID', 'LinkedIn'); },
};
export default [walk,
  { name: "PageUp — starts by itself on the board's own address", url, page: pages, auto: true, expect: me, blank: ['lTitleID', ...own], human: details },
  { name: 'PageUp — pages the site sends back after the applicant changed answers', url, page: pages, settings: { preSubmitCheck: false }, expect: { ...me, ...mine, ...changed[0], ...changed[1], lTitleID: 'Ms' }, blank: [...own, 'q_4107'],
    async steps(tab, { check, problems }) {
      const refused = async () => { if ((await press(tab)) === true) problems.push('the page should have come back'); };
      for (const [i, name] of ['personal details', 'questions'].entries()) {
        await quiet(tab); await changes[i](tab.page); await wait(1200); await check({ expect: changed[i] }, `${name}, just changed`);
        await refused(); await quiet(tab); await check({ expect: changed[i] }, `${name}, back again`); await tab.fill(); await quiet(tab); await check({ expect: changed[i] }, `${name}, filled again`);
        if (!i) { await choose(tab.page, 'lTitleID', 'Ms'); if ((await press(tab)) !== true) problems.push('the site did not take the personal details'); }
      }
    },
    async human(page) { await details(page); await changes[0](page); if ((await next(page)) === true) throw new Error('expected a refusal'); await choose(page, 'lTitleID', 'Ms'); await onward(page); await screening(page); await changes[1](page); if ((await next(page)) === true) throw new Error('expected a refusal'); } },
  { name: 'PageUp — employer of the saved application', url, page: pages, expect: { sFirstName: 'Jordan' },
    async steps(tab, { problems }) { const got = await info(tab); if (!/^harborview/i.test(got.company)) problems.push(`company: expected "${COMPANY}", got "${got.company}"`); if (/edit profile|personal details|harborview/i.test(got.title)) problems.push(`title: the job is not named on this page, got "${got.title}"`); },
    async human(page) { await type(page, 'sFirstName', 'Jordan'); } },
];
