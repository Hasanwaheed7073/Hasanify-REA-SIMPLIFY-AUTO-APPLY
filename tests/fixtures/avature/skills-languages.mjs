/**
 * Avature — skills and languages. Skills are a select2 box: the list is asked
 * from the server while typing, the options appear in a layer at the end of the
 * page, one is taken on mouse-up and becomes a tag, and the box empties for the
 * next one. Taking a skill that is already chosen removes it again, as in select2.
 * Languages are rows of three lists (language, written, spoken).
 */
import { wizard, enterAll, wait } from './_wizard.mjs';

const LEVELS = [[15, 'Basic'], [13, 'Fluent'], [14, 'Intermediate'], [12, 'Native']];
const languages = { id: 227, title: 'Languages', items: [{ id: 228, label: 'Languages', columns: [
  { column: 1, label: 'Language', kind: 'SelectFormField', options: [[25, 'Chinese'], [21, 'English'], [24, 'French'], [23, 'German'], [22, 'Spanish']] },
  { column: 2, label: 'Written level', kind: 'SelectFormField', options: LEVELS }, { column: 3, label: 'Spoken level', kind: 'SelectFormField', options: LEVELS } ] }] };
const skills = { id: 2003, title: 'Skills', items: [{ id: 2004, label: 'Skills', kind: 'MultipleSelectFormField', skills: true }] };
const names = { skills: 2004, language: '228-1-0', written: '228-2-0', spoken: '228-3-0' };

const SKILLS = ['Business Intelligence', 'Customer Service', 'Data Analysis', 'Java', 'Microsoft Excel', 'MySQL', 'Python', 'R', 'SQL', 'SQL Server', 'Tableau', 'Team Leadership'].map((text, i) => ({ id: 900 + i, text }));
const routes = { '/careers/_wizardPortalDatasetOptionsSearchApi': (req) => {
  const term = JSON.parse(req.postData()).term.toLowerCase();
  return { delay: 150, type: 'application/json', body: JSON.stringify({ results: SKILLS.filter((s) => s.text.toLowerCase().includes(term)).slice(0, 10) }) };
} };
const has = (...want) => (got) => { const list = String(got).split(' | '); return want.every((w) => list.includes(w)) && list.every((x) => ['SQL', 'Python', 'Tableau', 'Data Analysis', 'Business Intelligence'].includes(x)); };


/** Picks skills the way a person does. */
const pick = async (page, list) => {
  for (const s of list) {
    await page.click('.select2-selection');
    await page.keyboard.type(s);
    const option = await page.waitForFunction((t) => [...document.querySelectorAll('.select2-results__option--selectable')].find((o) => o.textContent === t), {}, s);
    await wait(350);
    await option.click();
    await wait(100);
  }
};
/** The engine looks again 1.5, 4 and 9 s after a fill: nothing in the box may get lost meanwhile. */
const steps = async (tab, { problems }) => {
  await wait(12000); await tab.settle();
  const removed = await tab.page.evaluate(() => window.__removed);
  if (removed.length) problems.push(`skills chosen earlier were taken away again: ${removed.join(', ')}`);
};
const url = 'https://acmepayments.avature.net/careers/Register?jobId=15003';

export default [{
  name: 'Avature — skills from a searched list, language rows',
  url, routes, steps,
  page: wizard({ sections: [languages, skills], names }),
  expect: { language: 'English', written: 'Native', spoken: 'Native', skills: has('SQL', 'Python', 'Tableau') },
  human: async (page) => {
    await enterAll(page, names, { language: 'English', written: 'Native', spoken: 'Native' });
    await pick(page, ['SQL', 'Python', 'Tableau']);
  },
}, {
  name: 'Avature — skills already in the box when the page opens (read from the resume)',
  url, routes, steps,
  page: wizard({ sections: [{ ...skills, items: [{ ...skills.items[0], chosen: [[908, 'SQL'], [906, 'Python']] }] }], names: { skills: 2004 } }),
  expect: { skills: has('SQL', 'Python') },
  human: (page) => pick(page, ['Tableau']),
}, {
  name: 'Avature — skills the applicant picked before pressing Autofill',
  url, routes, steps,
  page: wizard({ sections: [skills], names: { skills: 2004 } }),
  before: (tab) => pick(tab.page, ['SQL', 'Python']),
  expect: { skills: has('SQL', 'Python') },
  human: (page) => pick(page, ['SQL', 'Python']),
}];
