/**
 * Bullhorn: the short form nearly every agency uses: name, e-mail, mobile phone, resume; "Apply" stays grey until the
 * portal has registered all of it. The invisible decoy form of Bullhorn's trust snippet has to be left alone.
 */
import { openForm, portal } from './_portal.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from './_resume.mjs';

const AT = 'https://www.brightwaterstaffing.example/wp-content/plugins/bullhorn-oscp/#/jobs/30412';
const EXPECT = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\D*1?\D*512\D*555\D*0143$/, resume: 'Jordan_Testwell_Resume.pdf' };
const byPerson = async (page) => { await openForm(page); await byHand(page, { '#firstName': 'Jordan', '#lastName': 'Testwell', '#email': 'jordan.testwell@example.com', '#phone': '512 555 0143', 'input#resume': RESUME_FILE }); await page.waitForFunction(() => window.__answers().resume); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), CANCEL = '[data-automation-id=create-modal-cancel]', SEND = '[data-automation-id=apply-modal-save]';
const without = (o, k) => Object.fromEntries(Object.entries(o).filter(([key]) => key !== k));

export default [
  {
    name: 'Bullhorn — "Apply Now" window on the agency\'s own website', url: AT, ...portal(),
    before: (tab) => openForm(tab.page),
    expect: { ...EXPECT, canApply: 'yes' }, blank: ['decoys'], human: byPerson,
    steps: async (tab, { problems }) => {
      await mustKnow(tab, problems, { title: 'Senior Data Analyst', company: 'Brightwater Staffing' });
      const { report } = await tab.summary(); // nobody can see or tick the decoy: it is no question
      for (const r of report) if (/terms and conditions/i.test(r.label)) problems.push(`the assistant lists the invisible decoy box "${r.label}" (${r.reason})`);
    },
  },
  {
    // On an employer's own address filling may only start by itself once the applicant has pressed the button there: they did, for another job.
    name: 'Bullhorn — filled by itself on the agency\'s own website, the applicant has used the button there before', url: AT, auto: true, ...portal(),
    storage: { 'hasanify.siteNotes': { 'brightwaterstaffing.example': { pressed: true, at: Date.now() } } },
    before: (tab) => openForm(tab.page), expect: EXPECT, blank: ['decoys'], human: byPerson,
  },
  {
    name: 'Bullhorn — an answer the applicant changed or emptied stays that way', url: AT, ...portal({ consent: true }),
    before: (tab) => openForm(tab.page),
    expect: { ...without(EXPECT, 'phone'), firstName: 'Jo' }, blank: ['phone', 'consent', 'decoys'], human: async (page) => { await byPerson(page); await retype(page, '#firstName', 'Jo'); await retype(page, '#phone', ''); },
    steps: async (tab, { check }) => {
      await check({ expect: EXPECT, blank: ['consent'] }, 'first run');
      await retype(tab.page, '#firstName', 'Jo');
      await retype(tab.page, '#phone', '');
      await wait(1500);
      await tab.fill();
    },
  },
  {
    // "Apply Now" only opens the window. The list of applications gets its entry from "Apply", the button at the end of it.
    name: 'Bullhorn — opening the window again is no application, "Apply" is one', url: AT, ...portal(), submits: true,
    before: (tab) => openForm(tab.page), expect: EXPECT, human: async (page) => { await byPerson(page); await page.click(CANCEL); await byPerson(page); await page.click(SEND); await page.waitForFunction(() => /You will be contacted/.test(document.body.innerText), { timeout: 3000 }); },
    steps: async (tab, { problems }) => {
      const noted = async () => JSON.stringify(((await tab.chrome.storage('hasanify.applications'))['hasanify.applications'] ?? []).map((a) => [a.title, a.status]));
      await tab.page.click(CANCEL); await openForm(tab.page); await wait(5000);
      if (await noted() !== '[]') problems.push(`the window was only opened again, and the list says ${await noted()}`);
      await tab.fill(); await tab.page.click(SEND); await wait(5000);
      if (await noted() !== '[["Senior Data Analyst","applied"]]') problems.push(`after "Apply" the list says ${await noted()}`);
    },
  },
];
