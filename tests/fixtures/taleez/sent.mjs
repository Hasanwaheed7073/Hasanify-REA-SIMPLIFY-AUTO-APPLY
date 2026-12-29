/**
 * Two buttons of Taleez' form that say "Envoyer": "Envoyer ma candidature" sends the application. "Envoyer par email", at the top of the
 * same page in windows from 769 to 1030 px, only opens the mail program with a reminder of the offer (mailTo() in the site's script).
 * The list of applications must get an entry from the first and none from the second.
 */
import { press, sleep } from '../jobylon/_tools.mjs';
import { ME, person, taleez } from './_form.mjs';

const url = 'https://taleez.com/apply/data-analyst-f-h-nantes-valdor-materiaux-cdi-3/applying';
const { phone, ...NAMES } = ME; // the number has its own page in apply.mjs
const noted = async (tab) => JSON.stringify(((await tab.chrome.storage('hasanify.applications'))['hasanify.applications'] ?? []).map((a) => [a.title, a.company, a.status]));
const remind = async (page) => { await press(page, 'button', 'Envoyer par email'); if (!(await page.evaluate(() => window.__mail ?? '')).startsWith('mailto:?subject=Rappel')) throw new Error('the reminder was not opened'); };
const send = (page) => press(page, 'button', 'Envoyer ma candidature');

export default [{
  name: 'Taleez — "Envoyer par email" is a reminder for oneself, no application was sent',
  url, page: taleez({ width: 1000 }), expect: NAMES,
  async steps(tab, { problems }) {
    await remind(tab.page); await sleep(4000);
    if (await noted(tab) !== '[]') problems.push(`only the reminder was pressed, and the list of applications says ${await noted(tab)}`);
  },
  human: async (page) => { await person(page); await remind(page); },
}, {
  name: 'Taleez — "Envoyer ma candidature" goes into the list of applications',
  url, page: taleez({}), expect: NAMES, submits: true,
  async steps(tab, { problems }) {
    await send(tab.page); await sleep(4000);
    if (await noted(tab) !== '[["Data analyst F/H","VALDOR MATERIAUX","applied"]]') problems.push(`after sending, the list of applications says ${await noted(tab)}`);
  },
  human: async (page) => { await person(page); await send(page); if ((await page.evaluate(() => window.__submitted ?? 0)) !== 1) throw new Error('the site did not receive the application'); },
}];
