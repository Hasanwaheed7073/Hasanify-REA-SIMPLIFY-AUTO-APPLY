import { applicationQuestions2, myExperience } from './_pages.mjs';
import { finalState, laterLooks, person, URL, workday } from './_site.mjs';

/**
 * Which job is this, and at which company? The h1 at the top is the name of the career site, the job stands in the h2 below it.
 * Many companies live at wd1/wd3/wd5.myworkdaysite.com/recruiting/<company>/…, where the host name says nothing about the company.
 * The answer to "Save application", and {company} in the applicant's saved answers, depend on both.
 */
const SITE = 'https://wd5.myworkdaysite.com/en-US/recruiting/acme/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply/applyManually';
const answer = (company) => `I want to help ${company} make better use of its data.`;

const details = (host, url) => ({
  name: `Workday — job title and company on ${host}`,
  url,
  page: workday({ steps: [applicationQuestions2()] }),
  profile: { customAnswers: [{ question: 'Why would you like to join', answer: answer('{company}') }] },
  human: (page) => { const me = person(page); return me.answer('why', (n) => me.type(n, answer('Acme'))); },
  async steps(tab, { problems }) {
    await laterLooks(tab);
    const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
    if (info.title !== 'Senior Data Analyst') problems.push(`saved application, title: expected "Senior Data Analyst", got "${info.title}"`);
    if (!/^acme\b/i.test(info.company)) problems.push(`saved application, company: expected "Acme", got "${info.company}"`);
  },
  expect: { why: answer('Acme') },
});

export default [
  details('acme.wd5.myworkdayjobs.com', URL),
  details('wd5.myworkdaysite.com', SITE),
  {
    name: 'Workday — wd5.myworkdaysite.com: filling starts by itself and adds the entries',
    url: SITE, auto: !process.argv.includes('--human'),
    page: workday({ steps: [myExperience()] }),
    human: async (page) => { const me = person(page); for (const s of ['Work Experience', 'Work Experience', 'Education', 'Education']) await me.add(s); },
    ...finalState,
    expect: { jobs: 2, schools: 2 },
  },
];
