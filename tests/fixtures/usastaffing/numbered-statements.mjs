import { act } from '../taleo/_act.mjs';
import { questionnaire, pick } from './_questionnaire.mjs';

/**
 * Federal assessments are long lists of tasks to rate, without a question mark: "10. Prepares briefing papers for
 * managers." with the same five answers for every task. The number stands in a box of its own beside the words.
 * The applicant rates task 10 and 11 of one job, lets the extension remember it, and opens the questionnaire of
 * another job, where task 10 and 11 are something else. The five answers are the government's usual ones, shortened.
 */
const LEVELS = ['A- I have not had education, training, or experience in performing this task.', 'B- I have had education or training in performing the task, but have not yet performed it on the job.', 'C- I have performed this task on the job, with close supervision.', 'D- I have performed this task as a regular part of a job, independently.', 'E- I am considered an expert in performing this task.'];
const tasks = (list) => [['Assessment 1', [['', 'text', 'For each task, choose the response that most accurately describes your training and experience.'], ...list.map((t, i) => [`task${i + 1}`, 'radio', t, LEVELS])]]];
const FIRST = tasks(['Gathers data on program costs.', 'Reviews travel vouchers.', 'Drafts standard operating procedures.', 'Presents findings to managers.', 'Maintains a register of contracts.', 'Tracks the progress of projects.', 'Trains new employees.', 'Answers inquiries from the public.', 'Checks reports for errors.', 'Builds charts and dashboards from large sets of data.', 'Writes queries against a database.']);
const SECOND = tasks(['Inspects cargo manifests.', 'Interviews passengers.', 'Seizes prohibited goods.', 'Writes incident reports.', 'Operates a patrol boat.', 'Handles detector dogs.', 'Testifies in court.', 'Uses a radio.', 'Secures a crime scene.', 'Carries a firearm on duty.', 'Conducts body searches.']);

const url = 'https://apply.usastaffing.gov/ViewQuestionnaire/13100742', other = 'https://apply.usastaffing.gov/ViewQuestionnaire/13100999';
const html = (body) => ({ body, type: 'text/html; charset=utf-8' });
const rate = async (page) => { await pick(page, 'task10', LEVELS[4]); await pick(page, 'task11', LEVELS[3]); };
const open = (page) => page.goto(other, { waitUntil: 'load' }).then(() => page.waitForSelector('[data-of=task11]'));

export default {
  name: 'USA Staffing — numbered tasks, the ratings for one job are no answers for the next',
  url,
  page: () => questionnaire(FIRST, { title: 'Management and Program Analyst', agency: 'Office of Harbor Statistics' }),
  routes: { '/ViewQuestionnaire/13100999': () => html(questionnaire(SECOND, { title: 'Port Security Officer', agency: 'Office of Harbor Statistics' })) },
  settings: { learningMode: 'auto' }, // "save what I answer" without asking; with "ask" it is the same after pressing Save
  blank: Array.from({ length: 11 }, (_, i) => `task${i + 1}`),
  async human(page) { await rate(page); await open(page); },
  async steps(tab, { check }) {
    await check({ blank: this.blank }, 'first job');
    await rate(tab.page);
    await tab.settle();
    await act(tab, () => open(tab.page));
    await tab.fill();
  },
};
