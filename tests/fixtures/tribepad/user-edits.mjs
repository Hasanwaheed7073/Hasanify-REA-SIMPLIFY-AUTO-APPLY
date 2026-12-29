import { edits } from './apply.mjs';
import { START, edit, filled, human, mine, sleep, url } from './questionnaire.mjs';

export default [...edits, {
  name: 'Tribepad — questionnaire: another day and notice period stay while the assistant re-checks its work',
  url, page: START, expect: mine, human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  name: 'Tribepad — questionnaire: another day and notice period stay after pressing Autofill again',
  url, page: START, expect: mine, human,
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
}];
