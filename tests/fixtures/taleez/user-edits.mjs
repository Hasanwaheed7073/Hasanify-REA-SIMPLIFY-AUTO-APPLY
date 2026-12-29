import { sleep, write } from '../jobylon/_tools.mjs';
import { LEVEL, ME, YEARS, answer, dial, fromMenu, number, person, pick, taleez } from './_form.mjs';

const GENDER = { key: 'gender', label: 'Genre', type: 'radio', options: ['Femme', 'Homme', 'Ne souhaite pas répondre'] };
const base = {
  url: 'https://taleez.com/apply/business-analyst-h-f-lyon-atelier-corvane-cdi-1/applying',
  page: taleez({ job: 'Business analyst H/F', company: 'ATELIER CORVANE', city: 'Lyon', slug: 'business-analyst-h-f-lyon-atelier-corvane-cdi-1', questions: [{ key: 'linkedin', label: 'Profil LinkedIn', required: false }, { key: 'start', label: 'Disponibilité', type: 'date' }, GENDER, LEVEL, YEARS] }),
};
const filled = { firstName: ME.firstName, lastName: ME.lastName, mail: ME.mail, start: '2027-03-15', linkedin: /linkedin\.com\/in\/jordan/ };
async function edit(page) {
  await write(page, 'input[name="fname"]', 'Jo');
  await dial(page, 'États-Unis', 1); await number(page, '7375550188');
  await answer(page, 'Profil LinkedIn', ''); // cleared on purpose
  await answer(page, 'Disponibilité', '01/04/2027');
  await pick(page, 'Genre', 'Ne souhaite pas répondre');
  await fromMenu(page, LEVEL.label, LEVEL.options[4]); // other answers than the profile's
  await fromMenu(page, YEARS.label, YEARS.options[7]);
}
const mine = { firstName: 'Jo', lastName: ME.lastName, mail: ME.mail, phone: '+17375550188', start: '2027-04-01', gender: GENDER.options[2], level: LEVEL.options[4], years: YEARS.options[7] };
const byHand = async (page) => { await person(page); await answer(page, 'Profil LinkedIn', 'https://www.linkedin.com/in/jordan-testwell-example'); await edit(page); };

export default [{
  name: 'Taleez — changed and cleared answers stay that way while the assistant re-checks its work',
  ...base, expect: mine, blank: ['linkedin', 'tracking'],
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
  human: byHand,
}, {
  name: 'Taleez — changed answers stay after pressing Autofill again',
  ...base, expect: mine, blank: ['tracking'], // the emptied link may come back when the applicant asks for filling again
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
  human: byHand,
}];
