import { cvFile, readAs, sleep, write } from '../jobylon/_tools.mjs';
import { start } from './_form.mjs';

const url = (host) => `https://${host}.tribepad.com/members/?j=1651`;
export const ME = { name_first: /^Jordan$/, name_last: 'Testwell', username: 'jordan.testwell@example.com' };
export const LEFT = ['opt_ins[terms_and_conditions]', 'opt_ins[cookie_policy]', 'opt_ins[privacy_policy]'];
export async function person(p) {
  for (const [id, v] of [['firstname', 'Jordan'], ['lastname', 'Testwell'], ['email', 'jordan.testwell@example.com']]) await write(p, `#login-${id}`, v);
}
const cvBox = (p) => p.waitForSelector('#noEmailExists:not(.hide)', { visible: true });

export default [{
  name: 'Tribepad — first step: names and e-mail; terms, cookies and privacy are left',
  url: url('kestrelhousing'), page: start(), expect: ME, blank: LEFT, human: person,
}, {
  // The CV box is on the page from the start, hidden, and appears once the site knows that the address is new.
  name: 'Tribepad — first step: the CV goes into the box that appears after the e-mail address',
  url: url('brindlecarecharity'), page: start({ employer: 'Brindle Care Charity' }), expect: { ...ME, cv_file_upload: 'Jordan_Testwell_Resume.pdf' }, blank: LEFT,
  async human(p) { await person(p); await cvBox(p); await (await p.$('#cv_file_upload')).uploadFile(cvFile()); },
}, {
  name: 'Tribepad — first step: company, job title and job board',
  url: url('kestrelhousing'), page: start({ job: 'Senior Data Analyst' }), expect: { name_last: 'Testwell' }, human: person,
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Senior Data Analyst', company: /^kestrel ?housing$/i, ats: true }),
}];

const mine = { name_first: 'Jo', name_last: 'Testwell', username: 'jo@work.example.com' };
async function edit(p) { await write(p, '#login-firstname', 'Jo'); await write(p, '#login-email', 'jo@work.example.com'); }
export const edits = [{
  name: 'Tribepad — first step: another name and address stay while the assistant re-checks its work',
  url: url('kestrelhousing'), page: start({ known: ['jo@work.example.com'] }), expect: mine, blank: LEFT, human: async (p) => { await person(p); await edit(p); },
  async steps(tab, { check }) { await check({ expect: ME }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  name: 'Tribepad — first step: another name and address stay after pressing Autofill again',
  url: url('kestrelhousing'), page: start({ known: ['jo@work.example.com'] }), expect: mine, blank: LEFT, human: async (p) => { await person(p); await edit(p); },
  async steps(tab, { check }) { await check({ expect: ME }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
}];
