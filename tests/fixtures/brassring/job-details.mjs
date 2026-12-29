/**
 * BrassRing: which job is this, and at which employer? The job page ("<job> | <employer>" in the tab) and the application
 * are one document; while applying the tab says "<step> (<job>) - Apply" and the employer stands nowhere. Someone who comes
 * from the search page has the job only behind the "#": …/Home/Home?partnerid=…&siteid=…#jobDetails=<job>_<site>.
 */
import { apply, COMPANY, JOB, open, PARTNER, SITE, TITLE, type, nameFor, url, wait } from './_brassring.mjs';

const why = nameFor(5201, 'txa'), answer = (company) => `I want to help ${company} make better use of its data.`;
const questions = { title: 'Job questions', html: open(5201, 'Why would you like to join us?', { area: 1, max: 4000 }) };
const start = async (page) => { await page.waitForSelector('#applyFromDetailBtn'); await wait(700); await page.click('#applyFromDetailBtn'); await page.waitForSelector(`[name="${why}"]`); await wait(300); };
const make = (name, address) => ({
  name, url: address, page: () => apply([questions], { jobFirst: true }),
  before: (tab) => start(tab.page),
  profile: { customAnswers: [{ question: 'Why would you like to join', answer: answer('{company}') }] },
  expect: { [why]: (v) => [answer(COMPANY), answer('your company'), ''].includes(v) }, // better no name than a wrong one
  async steps(tab, { problems }) {
    const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
    if (info.title !== TITLE) problems.push(`saved application, title: expected "${TITLE}", got "${info.title}"`);
    if (info.company !== COMPANY) problems.push(`saved application, company: expected "${COMPANY}", got "${info.company}"`);
    if (!info.url.includes(String(JOB))) problems.push(`saved application, address: expected job number ${JOB} in it, got "${info.url}"`);
  },
  human: async (page) => { await start(page); await type(page, why, answer(COMPANY)); },
});
export default [
  make('BrassRing — job title and employer, from a link to the job', url),
  make('BrassRing — job title, employer and address, from the search page', `https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=${PARTNER}&siteid=${SITE}#jobDetails=${JOB}_${SITE}`),
];
