import { select, sleep, write } from '../jobylon/_tools.mjs';
import { START, START_ME, startByHand, startUrl } from './application.mjs';

const mine = { 'start-date': '1/4/2027', notice: '1 month' };
async function edit(p) { await write(p, '#start-date-day', '1'); await write(p, '#start-date-month', '4'); await select(p, '#notice', '1 month'); }
const human = async (p) => { await startByHand(p); await edit(p); };

export default [{
  name: 'NHS Jobs — another start date and notice period stay while the assistant re-checks its work',
  url: startUrl, page: START, expect: { ...mine, 'start-date': /^0?1\/0?4\/2027$/ }, human,
  async steps(tab, { check }) { await check({ expect: START_ME }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
}, {
  // The day is emptied and left empty: half a date is the applicant's business.
  name: 'NHS Jobs — an emptied day stays empty after pressing Autofill again',
  url: startUrl, page: START, expect: { 'start-date': /^\/0?3\/2027$/, notice: '2 weeks' }, human: async (p) => { await startByHand(p); await write(p, '#start-date-day', ''); },
  async steps(tab, { check }) { await check({ expect: START_ME }, 'filled'); await write(tab.page, '#start-date-day', ''); await sleep(4500); await tab.fill(); },
}];
