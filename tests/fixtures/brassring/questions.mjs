/**
 * BrassRing, two question pages: job questions, then the voluntary ones.
 *  - the question stands in <label fieldfor="…">; for a list and for radio buttons nothing else ties it to the answer
 *    (the <legend> repeats it for screen readers);
 *  - lists are jQuery UI selectmenus: the <select> is hidden, a role="button" shows the choice, the menu slides open;
 *  - the only real <label for> of the date box says "M/D/YYYY";
 *  - some answers bring up another question (class hiddenQB goes away).
 * The second page is the same with "fname" in every name (custom_5109_0_fname_txt_0_0), the way older BrassRing forms had
 * it as far as I remember: it is short for "field name" there, not for "first name". That part is NOT verified.
 */
import { apply, COMPANY, date, menu, nameFor, next, open, radios, type, url, wait } from './_brassring.mjs';

const YN = ['Yes', 'No'], q = (id, kind) => nameFor(id, kind);
export const job = { title: 'Job questions', html: `${radios(5101, 'Are you legally authorized to work in the United States?', YN, { required: 1 })}
  ${radios(5102, 'Will you now or in the future require sponsorship for an employment visa (e.g. H-1B)?', YN, { required: 1 })}
  ${menu(5103, 'How did you hear about this position?', ['Company career site', 'Employee referral', 'Indeed', 'Job fair', 'LinkedIn', 'Other'], { required: 1, kids: { 'Employee referral': '5104', Other: '5105' } })}
  ${open(5104, 'Name of the employee who referred you', { hidden: 1 })}${open(5105, 'Please specify', { hidden: 1 })}
  ${radios(5106, `Have you previously been employed by ${COMPANY}?`, YN, { required: 1, kids: { Yes: '5107' } })}${open(5107, 'If yes, please provide the dates and the location', { hidden: 1 })}
  ${menu(5108, 'What is the highest level of education you have completed?', ['Some high school', 'High school diploma or GED', 'Some college', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate'], { required: 1 })}
  ${date(5109, 'What date are you available to start?', { required: 1 })}
  ${open(5110, 'Desired annual salary', { required: 1, max: 20 })}
  ${radios(5111, 'Are you at least 18 years of age?', YN, { required: 1 })}
  ${open(5112, 'Describe a situation in which you changed the mind of a stakeholder.', { area: 1, max: 4000 })}` };
export const voluntary = { title: 'Voluntary self-identification', html: `${menu(6101, 'Gender', ['Female', 'Male', 'I choose not to disclose'])}
  ${menu(6102, 'Ethnicity/Race', ['American Indian or Alaska Native (Not Hispanic or Latino)', 'Asian (Not Hispanic or Latino)', 'Black or African American (Not Hispanic or Latino)', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander (Not Hispanic or Latino)', 'Two or More Races (Not Hispanic or Latino)', 'White (Not Hispanic or Latino)', 'I choose not to disclose'])}
  ${radios(6103, 'Veteran status', ['I identify as one or more of the classifications of a protected veteran', 'I am not a protected veteran', "I don't wish to answer"])}
  ${radios(6104, 'Disability status', ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'])}
  ${radios(6105, 'I certify that the information in this application is true and complete.', ['I agree'], { type: 'checkbox' })}
  ${open(6106, 'Electronic signature')}` };

const answers = {
  [q(5101, 'rad')]: 'Yes', [q(5102, 'rad')]: 'No', [q(5103, 'slt')]: 'LinkedIn', [q(5106, 'rad')]: 'No', [q(5108, 'slt')]: "Master's degree", [q(5109, 'txt')]: /^0?3\/15\/2027$/, [q(5110, 'txt')]: /^\$?110,?000$/, [q(5111, 'rad')]: 'Yes',
  [q(6101, 'slt')]: 'Female', [q(6102, 'slt')]: 'Asian (Not Hispanic or Latino)', [q(6103, 'rad')]: 'I am not a protected veteran', [q(6104, 'rad')]: /^No, I do not have/,
};
/** What the person sees on the buttons of the lists must be what the site would send. */
const shown = (page) => page.$$eval('select.ui-select.button', (l) => l.map((s) => [s.name, s.selectedOptions[0]?.text, document.getElementById(`${s.id}-button`)?.innerText.trim()]).filter(([, a, b]) => a !== b).map(([n, a, b]) => `${n}: the list says "${b}", but "${a}" would be sent`));
export const choose = async (page, id, words) => {
  const select = await page.$eval(`select[name^="custom_${id}_"]`, (el) => el.id); await page.click(`[id="${select}-button"]`); await wait(500);
  const row = await page.waitForFunction((m, t) => [...document.getElementById(m).querySelectorAll('.ui-menu-item-wrapper')].find((d) => d.innerText.trim() === t), { timeout: 3000 }, `${select}-menu`, words);
  await row.click(); await wait(450);
};
export const press = (page, id, n) => page.click(`label[for="${id}_rbt${n}"]`);

const make = (name, word) => {
  const w = (t) => t.replaceAll('_0_q_', `_0_${word}_`), n = (id, kind) => w(q(id, kind));
  return {
    name, url, page: () => apply([job, voluntary].map((p) => ({ ...p, html: w(p.html) }))), settings: { preSubmitCheck: false },
    before: (tab) => tab.page.waitForSelector(`[name="${n(5101, 'rad')}"]`),
    expect: Object.fromEntries(Object.entries(answers).map(([k, v]) => [w(k), v])), blank: [n(5104, 'txt'), n(5105, 'txt'), n(5107, 'txt'), n(5112, 'txa'), n(6105, 'chk'), n(6106, 'txt')],
    async steps(tab, { check, problems }) {
      await tab.settle({ quiet: 1500 }); problems.push(...await shown(tab.page)); await check({ expect: { [n(5109, 'txt')]: answers[q(5109, 'txt')] } }, 'first page');
      const since = Date.now();
      await next(tab.page, 1).catch(async () => { problems.push(`the site refused the page: ${await tab.page.$$eval('.fieldcontain.invalid', (l) => l.map((x) => `${x.querySelector('label').textContent} ${x.querySelector('.error')?.textContent}`).join(' | '))}`); });
      if (await tab.page.evaluate(() => window.__page) !== 1) { // the person corrects the date and goes on
        await type(tab.page, n(5109, 'txt'), '3/15/2027'); await tab.page.keyboard.press('Tab'); await next(tab.page, 1);
      }
      await tab.waitForRun({ after: since }).catch(() => problems.push('the second page was never filled')); await tab.settle({ quiet: 1500 }); problems.push(...await shown(tab.page));
    },
    async human(page) {
      await page.waitForSelector(`[name="${n(5101, 'rad')}"]`);
      await press(page, 5101, 0); await press(page, 5102, 1); await choose(page, 5103, 'LinkedIn'); await press(page, 5106, 1); await choose(page, 5108, "Master's degree");
      await type(page, n(5109, 'txt'), '3/15/2027'); await type(page, n(5110, 'txt'), '110000'); await press(page, 5111, 0); await next(page, 1);
      await choose(page, 6101, 'Female'); await choose(page, 6102, 'Asian (Not Hispanic or Latino)'); await press(page, 6103, 1); await press(page, 6104, 1);
      const wrong = await shown(page); if (wrong.length) throw new Error(wrong.join('\n'));
    },
  };
};
export default [make('BrassRing — job questions and voluntary questions', 'q'), make('BrassRing — the same questions, "fname" (field name) in every name', 'fname')];
