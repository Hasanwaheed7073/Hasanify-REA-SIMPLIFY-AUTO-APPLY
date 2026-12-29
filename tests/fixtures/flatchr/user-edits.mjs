import { sleep, write } from '../jobylon/_tools.mjs';
import { LETTER, ME, cv, flatchr, person } from './_form.mjs';

const page = flatchr();
const filled = { ...ME, cv: 'Jordan_Testwell_Resume.pdf', comment: LETTER };
async function edit(p) {
  await write(p, '#firstname', 'Jo');
  await write(p, '.PhoneInputInput', '+33612345678'); // the list of countries follows
  await write(p, '#github', ''); // cleared on purpose
  await write(p, '#comment', 'Bonjour, je suis disponible en mars.');
}
const mine = { ...ME, firstname: 'Jo', phone: '+33612345678', comment: 'Bonjour, je suis disponible en mars.' };
delete mine.github;
const human = async (p) => { await person(p); await cv(p); await edit(p); };

export default [{
  name: 'Flatchr — changed and cleared answers stay that way while the assistant re-checks its work',
  url: 'https://careers.flatchr.io/vacancy/w9e2q5lb7mo4zyda-controleur-de-gestion/apply/?partner=67', page, expect: mine, blank: ['github'], human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  name: 'Flatchr — changed answers stay after pressing Autofill again',
  url: 'https://careers.flatchr.io/vacancy/a1z6u3rn8xf2zyda-controleur-de-gestion/apply/?partner=67', page, expect: mine, human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
}];
