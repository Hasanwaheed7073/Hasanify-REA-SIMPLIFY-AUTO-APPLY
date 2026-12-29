import { select, sleep, write } from '../jobylon/_tools.mjs';
import { ME, at, person, talentsoft } from './_form.mjs';

const page = talentsoft({ more: [{ key: 'textboxCity', label: 'Ville', type: 'text' }, { key: 'textboxMobile', label: 'Téléphone portable', type: 'text' }] });
const url = 'https://valmorin-recrute.talent-soft.com/mon-compte/candidature/spontanee.aspx?LCID=1036';
const filled = { ...ME, cv: 'Jordan_Testwell_Resume.pdf', textboxCity: 'Austin' };
async function edit(p) {
  await write(p, at('textboxFirstName'), 'Jo');
  await write(p, at('textboxCity'), 'Dallas');
  await write(p, at('textboxMobile'), ''); // cleared on purpose
  await select(p, at('ddlProfile'), 'Analyste');
}
const mine = { ...filled, textboxFirstName: 'Jo', textboxCity: 'Dallas', ddlProfile: 'Analyste de données' };
const human = async (p) => { await person(p); await edit(p); };

export default [{
  name: 'Talentsoft — changed and cleared answers stay that way while the assistant re-checks its work',
  url, page, expect: mine, blank: ['textboxMobile'], human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  name: 'Talentsoft — changed answers stay after pressing Autofill again',
  url, page, expect: mine, human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
}];
