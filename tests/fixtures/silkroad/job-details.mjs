/**
 * SilkRoad: which job is this, and at which employer? Every portal lives at jobs.silkroad.com/<Company>/<Site>/…, the job
 * stands in the heading of the form, the employer in the page title ("Apply to <job> - <place> - <employer> - page 1") and in a
 * heading that only small screens show. The tracker and {company} in the applicant's saved answers depend on it.
 */
import { accept, area, portal, put, url, COMPANY, TITLE } from './_silkroad.mjs';

const answer = (company) => `I want to help ${company} make better use of its data.`;
export default {
  name: 'SilkRoad — job title and employer', url, page: () => portal([{ body: area('why', 'Why would you like to join us?') }]),
  before: async (tab) => { await accept(tab.page); await tab.settle(); },
  profile: { customAnswers: [{ question: 'Why would you like to join', answer: answer('{company}') }] },
  expect: { why: answer(COMPANY) },
  async steps(tab, { problems }) {
    const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
    if (info.title !== TITLE) problems.push(`saved application, title: expected "${TITLE}", got "${info.title}"`);
    if (info.company !== COMPANY) problems.push(`saved application, company: expected "${COMPANY}", got "${info.company}"`);
  },
  human: async (page) => { await accept(page); await put(page, 'why', answer(COMPANY)); },
};
