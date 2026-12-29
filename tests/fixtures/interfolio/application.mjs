import { act } from '../taleo/_act.mjs';
import { readAs, retype } from '../hirebridge/_webforms.mjs';
import { POSITION, dossier, form, personal, question } from './_dossier.mjs';

/**
 * Interfolio: "Personal Information" (the highest degree, where from, and a date that has to be chosen from a calendar
 * or typed as "May 1, 2018"), then the forms of the institution, one after the other. Boxes, labels and behaviour are
 * the site's own (see _dossier.mjs); the questions are invented, worded as universities put them.
 */
const own = form('Applicant Questionnaire', [
  question(301, 'How did you learn about this position?'),
  question(302, 'Are you legally authorized to work in the United States?', 'one', ['Yes', 'No']),
  question(303, 'Will you now or in the future require sponsorship for an employment visa?', 'one', ['Yes', 'No']),
  question(304, 'Current Position/Title'), question(305, 'Current Institution'), question(306, 'Name of your dissertation advisor'), question(307, "Advisor's Email Address"),
  question(308, 'How much experience do you have with each of the following?', 'grid', ['Grant writing', 'Survey design'], ['None', 'Some', 'Extensive']),
  question(309, 'Please describe your experience in working with a diverse student body.', 'area'),
  question(310, 'Which of these areas have you taught?', 'some', ['Statistics', 'Computer Science', 'None of these']),
]);
const NO_ANSWER = 'I choose not to disclose';
const eeo = form('Equal Employment Opportunity Survey', [
  question(401, 'Gender', 'one', ['Female', 'Male', 'Non-binary', NO_ANSWER]), question(402, 'Are you Hispanic or Latino?', 'one', ['Yes', 'No', NO_ANSWER]),
  question(403, 'Race (select all that apply)', 'some', ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Native Hawaiian or Other Pacific Islander', 'White', NO_ANSWER]),
  question(404, 'Veteran Status', 'one', ['I identify as one or more of the classifications of protected veteran', 'I am not a protected veteran', NO_ANSWER]),
]);
const page = dossier([{ title: 'Dossier Application - Personal Information - Dossier - Interfolio', html: personal }, { title: 'Dossier Application - Forms - Dossier - Interfolio', html: own }, { title: 'Dossier Application - Forms - Dossier - Interfolio', html: eeo }]);

const URL = 'https://dossier.interfolio.com/facultysearch/applications/2204817?section=edu';
const oneOf = (...ok) => (v) => ok.includes(v ?? '');
const degree = { highest_degree_id: 'MS', highest_degree_school: 'University of Texas at Austin', highest_degree_date: /^2018-05-\d\d$/ };
const asked = { 301: 'LinkedIn', 302: 'Yes', 303: 'No', 304: 'Senior Data Analyst', 305: oneOf('', 'Northwind Analytics') };
const left = ['306', '307', '308.Grant writing', '308.Survey design', '309', '310.Statistics', '310.Computer Science', '310.None of these'];
const self = { 401: 'Female', 402: 'No', '403.Asian': 'yes', 404: 'I am not a protected veteran' };

/** The calendar as a person uses it: click the box, the title twice for the years, back if need be, then year, month, day. */
async function pickDate(p, y, month, day) {
  const press = async (words) => (await p.waitForSelector(`xpath///*[contains(@class,"uib-datepicker-popup")]//td/button[normalize-space()="${words}" and not(span[@class="text-muted"])]`)).click();
  await p.click('[uib-datepicker-popup]');
  await (await p.waitForSelector('.uib-title')).click(); await (await p.waitForSelector('.uib-monthpicker .uib-title')).click(); await p.waitForSelector('.uib-yearpicker');
  while (!(await p.$eval('.uib-title', (el, want) => { const [a, b] = el.textContent.split(' - ').map(Number); return a <= want && want <= b; }, y))) await p.click('.uib-left');
  await press(String(y)); await press(month); await press(day);
  await p.waitForSelector('.uib-datepicker-popup', { hidden: true });
}
const go = (p) => p.click('[data-go="1"]').then(() => p.waitForFunction(() => !document.querySelector('#step :disabled')));
async function educated(p) { await p.focus('#degree-select'); await p.keyboard.type('MS'); await p.keyboard.press('Tab'); await p.type('#receiving-institution', 'University of Texas at Austin'); await pickDate(p, 2018, 'May', '20'); }

export default [
  {
    name: 'Interfolio — highest degree, a date from a calendar, two forms of the institution', url: URL, page, expect: { ...degree, ...asked, ...self }, blank: ['opt_out', 'highest_degree_other_degree', ...left],
    async human(p) {
      const text = (id, words) => p.type(`#question-${id}`, words), tick = (id, i, el = 'mc') => p.click(`label[for="${el}-${id}-${i}"]`);
      await educated(p); await new Promise((r) => setTimeout(r, 400)); await go(p); await p.waitForSelector('#question-301');
      await text(301, 'LinkedIn'); await tick(302, 0); await tick(303, 1); await text(304, 'Senior Data Analyst'); await text(305, 'Northwind Analytics'); await new Promise((r) => setTimeout(r, 400)); await go(p);
      await p.waitForSelector('#mc-401-0'); await tick(401, 0); await tick(402, 1); await tick(403, 1, 'chk'); await tick(404, 1);
    },
    async steps(tab, { check, problems }) {
      await readAs(tab, problems, { title: POSITION, company: /^Larkmoor University/, ats: 'Interfolio' });
      await check({ expect: degree, blank: ['opt_out', 'highest_degree_other_degree'] }, 'highest degree');
      await act(tab, () => go(tab.page)); await check({ expect: asked, blank: left }, 'questionnaire');
      await act(tab, () => go(tab.page));
    },
  },
  {
    name: 'Interfolio — the applicant takes another date from the calendar, another degree, and goes back and forth', url: URL, page,
    expect: { highest_degree_id: 'MEd', highest_degree_school: 'Texas State University', highest_degree_date: '2016-05-14', 301: 'LinkedIn' },
    async change(p) { await p.focus('#degree-select'); await p.keyboard.type('MEd'); await p.keyboard.press('Tab'); await retype(p, '#receiving-institution', 'Texas State University'); await pickDate(p, 2016, 'May', '14'); },
    async human(p) { await educated(p); await this.change(p); await new Promise((r) => setTimeout(r, 400)); await go(p); await p.type('#question-301', 'LinkedIn'); await new Promise((r) => setTimeout(r, 400)); },
    async steps(tab, { check }) {
      const changed = Object.fromEntries(Object.entries(this.expect).filter(([k]) => k.startsWith('highest')));
      await this.change(tab.page); await tab.settle(); await tab.fill(); await check({ expect: changed }, 'filled again');
      await act(tab, () => go(tab.page));
      await act(tab, async () => { await tab.page.click('[data-go="-1"]'); await tab.page.waitForSelector('#degree-select:not(:disabled)'); });
    },
  },
];
