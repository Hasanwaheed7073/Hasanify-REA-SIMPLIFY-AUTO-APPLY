/**
 * The applicant finishes the form and presses "Submit application". The assistant
 * checks the form at that moment: a complete application must go out at the first
 * press and end up in the tracker under the right employer. On the embedded form the
 * address is /embed/job_app?for=<company>, so the employer is not the first part of the path.
 */
import { BASICS, basics, board, choose, services, sleep, upload, write } from './_board.mjs';

const why = (company) => ({ key: 'why', id: 49100002, label: `Why ${company}?`, type: 'textarea', required: true });
const questions = [{ key: 'authorized', id: 49100001, label: 'Are you legally authorized to work in the United States?', required: true, options: ['Yes', 'No'] }];
const SUBMIT = '#application-form button[type="submit"]';
const sent = (page) => page.evaluate(() => window.__submitted ?? 0);

const finish = ({ name, url, company, token, text, earlier, embedded }) => ({
  name: `Greenhouse — ${name}`, url, submits: true, // this test presses the button itself
  page: board({ company, board: token, embedded, questions: [...questions, why(company)] }), routes: services({ board: token }),
  storage: earlier && { 'hasanify.companies': earlier },
  expect: { ...BASICS, resume: 'Jordan_Testwell_Resume.pdf', authorized: 'Yes', why: text },
  steps: async (tab, { check, problems }) => {
    await check({ blank: ['why'] }, 'after filling');
    await write(tab.page, '49100002', text); // the applicant writes this one
    await tab.page.click(SUBMIT);
    await sleep(900);
    if ((await sent(tab.page)) !== 1) problems.push(`the complete application was held back at the first press (the site received ${await sent(tab.page)})`);
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    const got = apps.map((a) => [a.company, a.title, a.ats]);
    if (JSON.stringify(got) !== JSON.stringify([[company, 'Senior Data Analyst', 'Greenhouse']])) problems.push(`tracker: expected ["${company}","Senior Data Analyst","Greenhouse"], got ${JSON.stringify(got)}`);
  },
  human: async (page) => {
    await basics(page);
    await upload(page, 'resume');
    await choose(page, '49100001', 'Yes');
    await write(page, '49100002', text);
    await page.click(SUBMIT);
    if ((await sent(page)) !== 1) throw new Error('the site did not receive the application');
  },
});

export default [
  finish({ name: 'a complete application goes out and is tracked', url: 'https://job-boards.greenhouse.io/acme/jobs/5550113001', company: 'Acme', token: 'acme', earlier: ['Globex'], text: 'Acme makes the tools I use every day.' }),
  finish({ name: 'embedded form at a company the applicant applied to before', url: 'https://job-boards.greenhouse.io/embed/job_app?for=northpeak&token=5550113002', company: 'Northpeak', token: 'northpeak', embedded: true, earlier: ['Northpeak'], text: 'Northpeak makes the maps I use every weekend.' }),
  // What the assistant remembers after any embedded form (see embed.mjs): an employer called "Embed".
  finish({ name: 'the everyday word "embed" after an embedded application', url: 'https://job-boards.greenhouse.io/acme/jobs/5550113003', company: 'Acme', token: 'acme', earlier: ['Embed'], text: 'I like to embed charts where people already work.' }),
];
