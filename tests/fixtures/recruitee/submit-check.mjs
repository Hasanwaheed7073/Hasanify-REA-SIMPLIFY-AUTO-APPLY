import { sleep } from '../../harness/browser.mjs';
import { answer, person, recruitee } from './_app.mjs';

/**
 * Pressing the page's real send button. Two promises are kept there: an answer
 * that names another employer is held back until the applicant has looked at it,
 * and an application that goes out is noted in the tracker. The button says
 * "Send" on English pages and "Senden" on German ones; everything else is equal.
 */
const WRONG = 'I would love to help Globex Industries understand its customers.';
const RIGHT = 'I would love to help Acme understand its customers.';
const send = '#offer-application-form button[type="submit"]';

const page = ({ name, url, why, ...cfg }) => ({
  name, url,
  submits: true, // this test presses the button itself
  page: recruitee({ ...cfg, questions: [{ key: 'why', kind: 'longtext', label: why }] }),
  storage: { 'hasanify.companies': ['Globex Industries'] }, // an earlier application
  profile: { customAnswers: [{ question: why, answer: WRONG, isRegex: false }] },
  expect: { name: /^Jordan (Lee )?Testwell$/, phone: '+15125550143', why: RIGHT },
  async steps(tab, { check, problems }) {
    const sent = () => tab.page.evaluate(() => window.__submitted ?? 0);
    const press = async () => { await tab.page.click(send); await sleep(900); };
    await check({ expect: { why: WRONG } }, 'saved answer used');
    // The applicant completes the phone number and sends without reading the rest.
    await tab.page.click('[name="candidate.phone"]', { count: 3 });
    await tab.page.keyboard.type('+15125550143');
    await press();
    if (await sent()) problems.push('sent with an answer that names another employer, without asking');
    // Told about it, the applicant corrects the answer and sends again.
    await tab.page.click('textarea', { count: 3 });
    await tab.page.keyboard.type(RIGHT);
    const before = await sent();
    await press();
    if ((await sent()) !== before + 1) problems.push(`second press: expected the application to go out, the site received ${(await sent()) - before}`);
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].company !== 'Acme') problems.push(`tracker: expected this application at Acme, got ${JSON.stringify(apps.map((a) => [a.company, a.title]))}`);
  },
  async human(p) {
    await person(p);
    await answer(p, why, RIGHT);
    await p.click(send);
    if ((await p.evaluate(() => window.__submitted)) !== 1) throw new Error('the site did not receive the application');
  },
});

export default [
  page({ name: 'Recruitee — the "Send" button is checked and the application is tracked', url: 'https://acme.recruitee.com/o/data-analyst-3/c/new', dial: '1', why: 'Why would you like to join us?' }),
  page({
    name: 'Recruitee — the same on a German page ("Senden")', url: 'https://acme-berlin.recruitee.com/o/data-analyst-mwd-2/c/new', lang: 'de', dial: '49', title: 'Data Analyst (m/w/d)', why: 'Warum möchtest du bei uns arbeiten?',
    t: { info: 'Meine Daten', name: 'Vor- und Nachname', email: 'E-Mail-Adresse', phone: 'Telefonnummer', cv: 'Lebenslauf', cover: 'Anschreiben', questions: 'Fragen', send: 'Senden', needed: 'Dieses Feld ist erforderlich und darf nicht leer gelassen werden.' },
  }),
];
