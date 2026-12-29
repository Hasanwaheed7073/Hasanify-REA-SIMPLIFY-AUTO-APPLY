/**
 * TalentLyft: what follows "Submit your application". The site's script (job.js) hides the form, shows the block .job-applied that
 * was in the page all the time, and lets the address end in /applied. Block and words are those of the real pages, read there in
 * their hidden state (nothing was ever sent). Hasanify has to list the application, and to understand that it has arrived.
 */
import { by, talentlyft } from './_form.mjs';

const COMPANY = 'Acme Analytics', JOB = 'Data Analyst', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const src = talentlyft({ company: COMPANY, title: JOB, place: 'Austin, United States', personal: [{ key: 'phone', name: 'Phone', type: 'phone', label: 'Phone number', required: true }] });
const page = { ...src, html: src.html.replace('</body>', `<script>document.getElementById('btnSubmit').addEventListener('click', () => setTimeout(() => {
  const a = window.__answers(); if (!['first', 'last', 'email', 'phone', 'resume', 'privacy'].every((k) => a[k])) return;
  history.replaceState({}, '', location.pathname.replace(/\\/new$/, '/applied') + location.search);
  document.querySelector('.application-form-container').style.display = 'none'; document.querySelector('.job-applied').style.display = 'block'; }, 600));</script></body>`) };

async function send(p) {
  await p.click('#chbPPConsent .checkmark'); await wait(300); // the box itself: the sentence is mostly a link that opens a new tab
  await p.click('#btnSubmit');
  await p.waitForFunction(() => document.querySelector('.job-applied').getClientRects().length > 0 && location.pathname.endsWith('/applied'), { timeout: 8000 });
}
export default {
  name: 'TalentLyft — the application has arrived',
  url: 'https://acme-analytics.talentlyft.com/jobs/data-analyst-c9Rt/new', page, submits: true, // the applicant presses the button
  expect: { first: 'Jordan', last: 'Testwell', resume: 'Jordan_Testwell_Resume.pdf' },
  async steps(tab, { problems }) {
    await send(tab.page); await wait(1500);
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].title !== JOB || apps[0].company !== COMPANY) problems.push(`the list of applications holds ${JSON.stringify(apps.map((a) => [a.title, a.company]))}`);
    if (!(await tab.engine(() => globalThis.HasanifyPage.thanks())).flat().length) problems.push(`after sending: "Thank you! All done! Your application for the ${JOB} position has been submitted successfully." is not taken for a confirmation`);
  },
  async human(p) {
    const { pickResume } = await import('../bamboohr/_person.mjs');
    for (const [n, v] of Object.entries({ FirstName: 'Jordan', LastName: 'Testwell', Email: 'jordan.testwell@example.com', Phone: '+1 512 555 0143' })) await by.type(p, n, v);
    await pickResume(p, '[name=Resume]'); await wait(300); await send(p);
  },
};
