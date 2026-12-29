/** HireHive: the form with an uploader in a shadow root, the start on its own, and answers (and a file) the applicant changed. */
import { pickResume } from '../bamboohr/_person.mjs';
import { hirehive } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (k) => (k.startsWith('q') ? `#Application_Answers_${k.slice(1)}__Answer` : `#Candidate_${k}`);
const type = async (p, k, text) => { await p.click(at(k)); await p.keyboard.type(text); };
const retype = async (p, k, text) => { await p.click(at(k)); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
/** The list starts with "United States": the first line, or the first letters of another country. */
const country = async (p, name) => { await p.focus(at('CountryId')); await p.keyboard.press('Home'); if (name !== 'United States') await p.keyboard.type(name); await p.keyboard.press('Tab'); };
const tick = async (p, i, text) => (await p.evaluateHandle((n, t) => [...document.querySelectorAll(`[name="Application.Answers[${n}].Answer"]`)].find((x) => x.value === t), i, text)).asElement().click();
const upload = async (p) => { await pickResume(p, 'hh-file-upload >>> input'); await p.waitForFunction(() => document.getElementById('Application_Resume_BlobName').value); };
const person = { FirstName: 'Jordan', LastName: 'Testwell', Location: '1200 Barton Springs Rd, Austin, TX 78704', CurrentCompany: 'Northwind Analytics', CurrentTitle: 'Senior Data Analyst', Email: 'jordan.testwell@example.com', Phone: '+1 512 555 0143' };
const byHand = async (p, words = person, land = 'United States') => { for (const [k, v] of Object.entries(words)) if (v) await type(p, k, v); await country(p, land); };

const expect = {
  FirstName: 'Jordan', LastName: 'Testwell', Location: /1200 Barton Springs Rd|Austin/, CountryId: 'United States', CurrentCompany: 'Northwind Analytics', CurrentTitle: 'Senior Data Analyst', Email: 'jordan.testwell@example.com',
  Phone: /^\+?1?\D*512\D*555\D*0143$/, Resume: 'Jordan_Testwell_Resume.pdf', CoverLetter: (v) => !v || /Dear Hiring Team/.test(v),
};
const readAs = async (tab, problems, company, title) => {
  const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
  if (info.company !== company || info.title !== title || !info.ats) problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
};
const questions = [
  { key: 'permit', type: 'radio', label: 'Do you have the right to work in Ireland?', required: true, options: ['Yes', 'No'] },
  { key: 'notice', type: 'text', label: 'What is your notice period?', required: true },
  { key: 'source', type: 'radio', label: 'How did you hear about us?', options: ['LinkedIn', 'Indeed', 'A friend', 'Other'] },
  { key: 'tools', type: 'checkbox', label: 'Which of these tools have you worked with?', required: true, options: ['SQL', 'Python', 'Power BI', 'SAS'] },
  { key: 'why', type: 'area', label: 'Tell us why you would be a great asset to the team?', required: true },
];

export default [
  {
    name: 'HireHive — a job in Cork: resume through a web component, questions without linked labels',
    ...hirehive({ company: 'Acme Robotics', job: 'Data Analyst', city: 'Cork', country: 'Ireland', code: 'fVDsSg', questions }),
    expect: { ...expect, notice: /2 weeks|14 days/i, source: 'LinkedIn', tools: (v) => !v || String([v].flat().sort()) === 'Python,SQL' }, blank: ['permit', 'why'],
    steps: async (tab, { problems }) => readAs(tab, problems, 'Acme Robotics', 'Data Analyst'),
    async human(p) { await byHand(p); await upload(p); await type(p, 'q1', '2 weeks'); await tick(p, 2, 'LinkedIn'); await tick(p, 3, 'SQL'); await tick(p, 3, 'Python'); },
  },
  {
    name: 'HireHive — starts by itself when "fill on known job boards" is on', auto: true,
    ...hirehive({ company: 'Maple Harbor', job: 'Office Manager', city: 'Austin', country: 'United States', code: 'a1B2c3' }),
    expect,
    async human(p) { await byHand(p); await upload(p); },
  },
  {
    name: 'HireHive — what the applicant changed, emptied or removed stays that way, the file as well',
    ...hirehive({ company: 'Acme Robotics', job: 'Data Analyst', city: 'Cork', country: 'Ireland', code: 'fVDsSg', questions: questions.slice(1, 3) }),
    expect: { FirstName: 'Jo', LastName: 'Testwell', CountryId: 'Canada', CurrentTitle: 'Head of Data', Email: 'jordan.testwell@example.com', notice: '1 month', source: 'A friend' }, blank: ['Phone', 'Resume', 'CoverLetter'],
    async steps(tab, { check }) {
      const p = tab.page;
      await tab.settle();
      await check({ expect: { ...expect, notice: /2 weeks|14 days/i, source: 'LinkedIn' } }, 'first fill');
      await retype(p, 'FirstName', 'Jo'); await retype(p, 'Phone', ''); await retype(p, 'CurrentTitle', 'Head of Data'); await retype(p, 'q0', '1 month'); await tick(p, 1, 'A friend'); await country(p, 'Canada');
      await p.click('#Application_CoverLetter'); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace');
      await p.click('hh-file-upload >>> button');
      const mine = { expect: { FirstName: 'Jo', CountryId: 'Canada', CurrentTitle: 'Head of Data', notice: '1 month', source: 'A friend' }, blank: ['Phone', 'Resume', 'CoverLetter'] };
      await wait(2500); await check(mine, 'two seconds later, nobody pressed Autofill');
      await tab.fill(); await tab.settle({ quiet: 1500 });
    },
    async human(p) { await byHand(p, { ...person, FirstName: 'Jo', CurrentTitle: 'Head of Data', Phone: '' }, 'Canada'); await upload(p); await p.click('hh-file-upload >>> button'); await type(p, 'q0', '1 month'); await tick(p, 1, 'A friend'); },
  },
];
