import { ME, answer, jobylon, person, pick } from './_form.mjs';
import { sleep, write } from './_tools.mjs';

const questions = [
  { key: 'relocate', label: 'Are you willing to relocate?', type: 'radio', options: ['Yes', 'No'] },
  { key: 'where', label: 'Which cities would you move to?', parent: ['relocate', 'Yes'] }, // opens below "Yes"
  { key: 'source', label: 'How did you hear about us?' },
];
const base = { url: 'https://emp.jobylon.com/applications/jobs/900419/create/', page: jobylon({ lang: 'en', geo: 'us', job: 'Data Analyst', company: 'Northbridge Labs', questions }) };
const edit = async (page) => {
  await write(page, '#id_first_name', 'Jo');
  await write(page, '#id_ln_url', ''); // cleared on purpose
  await write(page, '#id_phone_number', '7375550188');
  await pick(page, 'relocate', 'Yes');
  await sleep(400);
  await answer(page, 'where', 'Denver');
  await answer(page, 'source', '');
};
const mine = { first_name: 'Jo', last_name: ME.last_name, email: ME.email, phone_number: '+17375550188', cv: ME.cv, relocate: 'Yes', where: 'Denver' };
const filled = { ...ME, relocate: 'No', source: /LinkedIn/ };
const byHand = async (page) => { await person(page); await pick(page, 'relocate', 'No'); await answer(page, 'source', 'LinkedIn'); await edit(page); };

export default [{
  name: 'Jobylon — changed and cleared answers stay that way while the assistant re-checks its work',
  ...base, expect: mine, blank: ['ln_url', 'source', 'terms'],
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
  human: byHand,
}, {
  name: 'Jobylon — changed answers stay after pressing Autofill again',
  ...base, expect: mine, blank: ['terms'],
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
  human: byHand,
}];
