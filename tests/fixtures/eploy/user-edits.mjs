import { select, sleep, write } from '../jobylon/_tools.mjs';
import { ME, at, eploy, person, radio } from './_form.mjs';

const page = eploy({ rightToWork: true }), url = 'https://harrowgatebakeriesweb.eploy.net/registration.aspx';
async function edit(p) {
  await write(p, at('CanC_FirstName'), 'Jo');
  await write(p, at('CanC_Salutation'), ''); // cleared on purpose
  await write(p, at('CanC_Mobile$txtPhone'), '07700 900123');
  await p.click(radio('ctl17$CanC_IsEmployee', 0));
  await select(p, at('Question_9_1061'), 'Below');
}
const mine = { ...ME, CanC_FirstName: 'Jo', CanC_Mobile: '07700 900123', CanC_IsEmployee: 'Yes', Question_9_1061: 'Below' };
delete mine.CanC_Salutation;
const human = async (p) => { await person(p); await edit(p); };

export default [{
  name: 'Eploy — changed and cleared answers stay that way while the assistant re-checks its work',
  url, page, expect: mine, blank: ['CanC_Salutation', 'Question_3_1075'], human,
  async steps(tab, { check }) { await check({ expect: ME }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  name: 'Eploy — changed answers stay after pressing Autofill again',
  url, page, expect: mine, blank: ['Question_3_1075'], human,
  async steps(tab, { check }) { await check({ expect: ME }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
}];
