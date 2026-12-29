/**
 * symplr / HealthcareSource: pm.healthcaresource.com/CS/<employer>/#/…. The site refused our visit (403, December 2026), so nothing of
 * its form is known for certain: the boxes below are a plain stand-in. This page only tests what the ADDRESS says, whose pattern is
 * certain: the employer's short name is the piece behind "CS", and the part behind "#/" names the page. ("preApply/<number>" is from memory.)
 *  #0 the employer in the applicant's list of applications: the name from the address or nothing, never the name of the system;
 *  #1 a host that carries nothing but applications: filling starts by itself when the applicant has switched that on.
 * Note for the list of boards: "cs" looks like a language code (Czech) at the start of a path.
 */
import { htmlPage } from '../../harness/pages.mjs';

const box = (id, label, type = 'text') => `<p><label for="${id}">${label}</label><br><input id="${id}" name="${id}" type="${type}" required></p>`;
const base = {
  url: 'https://pm.healthcaresource.com/CS/harborview/#/preApply/34871',
  page: () => htmlPage(`<form>${box('firstName', 'First Name')}${box('lastName', 'Last Name')}${box('email', 'Email Address', 'email')}<button type="button">Continue</button></form>
    <script>window.__answers = () => Object.fromEntries([...document.querySelectorAll('input')].map((i) => [i.name, i.value]));</script>`, { title: 'Careers' }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' },
  async human(page) { for (const [k, v] of Object.entries({ firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' })) { await page.click(`#${k}`, { count: 3 }); await page.keyboard.type(v); } },
};
export default [
  { ...base, name: 'HealthcareSource — employer for the list of applications',
    async steps(tab, { problems }) {
      const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
      if (info.company && info.company !== 'Harborview') problems.push(`saved application, company: expected "Harborview" (or nothing), got "${info.company}"`);
      if (!info.url.includes('34871')) problems.push(`saved application, address without the job: ${info.url}`);
    } },
  { ...base, name: "HealthcareSource — fills by itself on the system's own address", auto: true },
];
