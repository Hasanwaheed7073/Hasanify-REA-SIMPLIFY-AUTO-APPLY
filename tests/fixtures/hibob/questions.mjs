/** HiBob's questionnaire: radio buttons and tick boxes under a plain <div class="label">, text areas, and consent as a real tick box. */
import { pickResume } from '../bamboohr/_person.mjs';
import { hibob } from './_form.mjs';

const questions = [
  { id: 88101, key: 'authorized', type: 'yes_no', label: 'Are you legally authorized to work in the United States?', required: true },
  { id: 88102, key: 'sponsor', type: 'yes_no', label: 'Will you now or in the future require sponsorship for an employment visa?', required: true },
  { id: 88103, key: 'source', type: 'one', label: 'How did you hear about this position?', options: ['Company website', 'LinkedIn', 'Indeed', 'Referral', 'Other'], required: true },
  { id: 88104, key: 'years', type: 'one', label: 'How many years of professional experience do you have?', options: ['0-2 years', '3-5 years', '6-9 years', '10+ years'], required: true },
  { id: 88105, key: 'tools', type: 'many', label: 'Which of these tools do you work with?', description: 'Select all that apply', options: ['SQL', 'Python', 'Looker', 'Tableau'] },
  { id: 88106, key: 'salary', type: 'open_text', label: 'What are your salary expectations (gross per year)?', required: true },
  { id: 88107, key: 'notice', type: 'open_text', label: 'What is your notice period?', required: true },
  { id: 88108, key: 'why', type: 'open_text', label: 'Why do you want to join us?' },
  { id: 88109, key: 'evenings', type: 'yes_no', label: 'Are you able to work evening shifts twice a month?' },
];
const url = 'https://acme-analytics.careers.hibob.com/jobs/7c1e3d52-90ab-4f6e-8b1d-2f4a6c8e0b13/apply';
const page = hibob({ title: 'Senior Data Analyst', pro: ['resume'], questions, consent: true });
const me = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /555.?0143$/, resume: 'Jordan_Testwell_Resume.pdf' };
const at = (p) => `[id="${p}"]`;
const press = async (p, id, text) => { const l = await p.evaluateHandle((i, t) => [...document.querySelectorAll(`[class*="/question/${i}"] label`)].find((x) => x.textContent.trim() === t), id, text); await l.asElement().click(); };
const type = async (p, path, text) => { await p.waitForSelector(at(path)); await p.click(at(path), { count: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type(text); };

async function person(p) {
  for (const [k, v] of Object.entries({ firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143' })) await type(p, `/candidate/${k}`, v);
  await p.click('careers-ui-upload-document-control button'); await pickResume(p, '.uppy-Dashboard-input');
  await p.waitForSelector('#done', { visible: true }); await p.click('#done');
  await press(p, 88101, 'Yes'); await press(p, 88102, 'No'); await press(p, 88103, 'LinkedIn'); await press(p, 88104, '6-9 years');
  for (const t of ['SQL', 'Python', 'Tableau']) await press(p, 88105, t);
  await type(p, '/question/88106', '110000 USD'); await type(p, '/question/88107', '2 weeks');
}
const right = { ...me, authorized: 'Yes', sponsor: 'No', source: 'LinkedIn', years: '6-9 years', tools: (v) => v.every((t) => ['SQL', 'Python', 'Tableau'].includes(t)), salary: /110[,.]?000/, notice: /^2 weeks$/i };

export default [{
  name: 'HiBob — questionnaire: radio buttons, tick boxes and text areas without linked labels, consent left alone',
  url, page, expect: right, blank: ['why', 'evenings', 'consent', 'keep'], human: person,
}, {
  name: 'HiBob — questionnaire: answers the applicant changed or emptied stay that way',
  url, page, expect: { ...right, sponsor: 'Yes', source: 'Referral', salary: '95000', notice: '' }, blank: ['why', 'evenings', 'consent', 'keep'],
  async steps(tab, { check }) {
    const p = tab.page;
    await check({ expect: { sponsor: 'No', source: 'LinkedIn', notice: /^2 weeks$/i } }, 'filled');
    await press(p, 88102, 'Yes'); await press(p, 88103, 'Referral');
    await type(p, '/question/88106', '95000'); await p.click(at('/question/88107'), { count: 3 }); await p.keyboard.press('Backspace');
    await new Promise((r) => setTimeout(r, 1500));
    await tab.fill();
  },
  async human(p) { await person(p); await press(p, 88102, 'Yes'); await press(p, 88103, 'Referral'); await type(p, '/question/88106', '95000'); await p.click(at('/question/88107'), { count: 3 }); await p.keyboard.press('Backspace'); },
}];
