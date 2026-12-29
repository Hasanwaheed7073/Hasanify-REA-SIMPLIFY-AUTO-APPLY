/** Apploi, the short application ("APPLY INSTANTLY") beside the job: seen and filled live. Boxes with placeholders only, one tick that is a consent. */
import { at, quick, write, sleep } from './_form.mjs';
import { readAs, retype } from '../fountain/_tools.mjs';
import { resumeFile } from '../harri/_apply.mjs';

const page = quick({ job: 'Certified Nursing Assistant (CNA)', company: 'Willow Creek Care Center' });
const BASIC = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143', resume: 'Jordan_Testwell_Resume.pdf' };
const hand = async (p) => {
  for (const [k, v] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email Address', 'jordan.testwell@example.com'], ['Phone Number (optional)', '512-555-0143']]) await write(p, `input[placeholder="${k}"]`, v);
  await (await p.$('#fileInput')).uploadFile(resumeFile()); await sleep(50);
};
const change = async (p) => { await retype(p, 'input[placeholder="First Name"]', 'Jo'); await retype(p, 'input[placeholder="Phone Number (optional)"]', ''); };
const { phone, ...REST } = BASIC;

export default [
  { name: 'Apploi — short application', url: at('view/10001748896'), page, expect: BASIC, blank: ['terms'], human: hand },
  {
    name: 'Apploi — which job at which employer', url: at('view/10001748896'), page, expect: { first: 'Jordan' }, human: hand,
    steps: (tab, { problems }) => readAs(tab, problems, { company: 'Willow Creek Care Center', title: /^Certified Nursing Assistant/, ats: 'Apploi' }),
  },
  {
    name: 'Apploi — the applicant\'s corrections stay', url: at('view/10001748897'), page, expect: { ...REST, first: 'Jo' }, blank: ['phone', 'terms'],
    steps: async (tab, { check, problems }) => {
      await check({ expect: BASIC }, 'filled'); await change(tab.page); await sleep(10500); await tab.fill();
      const n = await tab.page.evaluate(() => window.__uploads); if (n !== 1) problems.push(`the resume was handed over ${n} times`);
    },
    human: async (p) => { await hand(p); await change(p); },
  },
];
