/**
 * "Answer it once" (learning set to save by itself): the applicant answers questions the
 * profile knows nothing about, and later opens another company's form that asks the same.
 * The board shows them as a dropdown, a dropdown with several answers, a row of
 * checkboxes or a text box; every answer must be remembered and reused.
 *   1. a calm applicant: each answer is saved before the next one is given
 *   2. a quick applicant: several answers are saved at the same moment, none may get lost
 */
import { BASICS, basics, board, choose, services, sleep, tick, write } from './_board.mjs';

const NEXT = 'https://job-boards.greenhouse.io/northpeak/jobs/5550112002';
const several = (...want) => Object.assign((v) => [].concat(v ?? []).slice().sort().join() === want.join(), { toString: () => JSON.stringify(want) });
const QUESTIONS = {
  office: { label: 'Which office would you like to work from?', type: 'select', options: ['Berlin', 'Dublin', 'Remote'],
    want: 'Dublin', by: (page, id) => choose(page, `${id}`, 'Dublin') },
  topics: { label: 'Which subjects interest you most? (select all that apply)', type: 'multi', options: ['Climate', 'Maps', 'Routes', 'Traffic', 'Tides', 'Trails', 'Weather'],
    want: several('Maps', 'Weather'), by: async (page, id) => { for (const x of ['Maps', 'Weather']) await choose(page, `${id}[]`, x); } },
  days: { label: 'Which days suit you for a first call?', type: 'boxes', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    want: several('Thursday', 'Tuesday'), by: async (page, id) => { for (const n of [1, 3]) await tick(page, `${id}[]_2400${n}`); } },
  hours: { label: 'How many hours a week would you like to work?', type: 'text', want: '40', by: (page, id) => write(page, `${id}`, '40') },
  start: { label: 'Which shift suits you best?', type: 'select', options: ['Early', 'Late', 'Night'], want: 'Early', by: (page, id) => choose(page, `${id}`, 'Early') },
};

const twoCompanies = (name, n, keys, pause) => {
  const ids = (from) => Object.fromEntries(keys.map((k, i) => [k, from + i]));
  const ask = (from) => keys.map((k) => ({ key: k, id: ids(from)[k], label: QUESTIONS[k].label, type: QUESTIONS[k].type, options: QUESTIONS[k].options, required: true }));
  const byHand = async (page, from) => {
    for (const k of keys) { await QUESTIONS[k].by(page, ids(from)[k]); await page.click('h1'); await sleep(pause); }
  };
  const expect = Object.fromEntries(keys.map((k) => [k, QUESTIONS[k].want]));
  return {
    name: `Greenhouse — ${name}`, url: `https://job-boards.greenhouse.io/acme/jobs/555011200${n}`,
    page: async () => {
      const first = await board({ resume: false, questions: ask(49000001) })();
      const second = await board({ resume: false, company: 'Northpeak', board: 'northpeak', questions: ask(49000101) }, { src: '/__next.js' })();
      return { html: first.html, routes: { ...first.routes, ...second.routes, [NEXT]: { body: second.html, type: 'text/html; charset=utf-8' } } };
    },
    routes: services(), settings: { learningMode: 'auto' }, expect: { ...BASICS, ...expect },
    steps: async (tab, { check }) => {
      await check({ blank: keys }, 'first company, before the applicant answers');
      await byHand(tab.page, 49000001);
      await sleep(1500);
      await check({ expect }, 'first company, answered by hand');
      await tab.page.goto(NEXT, { waitUntil: 'load' });
      await tab.waitForEngine();
      await tab.fill();
    },
    human: async (page) => { await page.goto(NEXT, { waitUntil: 'load' }); await basics(page); await byHand(page, 49000101); },
  };
};

export default [
  twoCompanies('answers given once are reused at the next company', 1, ['office', 'topics', 'days', 'hours'], 1100),
  twoCompanies('answers given in quick succession are all reused', 3, ['office', 'days', 'hours', 'start'], 0),
];
