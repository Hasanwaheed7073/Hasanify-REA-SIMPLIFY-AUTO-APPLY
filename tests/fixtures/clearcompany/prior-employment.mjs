import { apply, at, COMPANY, option, PRIOR, routes, url } from './_clearcompany.mjs';

/**
 * ClearCompany: an employer who asks about earlier work for this company first, under a heading of its own, and for the list of jobs after that.
 * "Prior Employment at …" is not the list: its first row is still for the present job.
 * The heading and its two questions are those of a live form of another system (Paycor); that somebody builds the same with ClearCompany's
 * form builder is an assumption. How the builder draws sections, questions and rows: see _clearcompany.mjs.
 */
const type = async (page, where, text) => { await page.click(where, { count: 3 }); await page.keyboard.type(text); await page.keyboard.press('Tab'); await page.mouse.click(3, 3); }; // the last click closes the calendar
const either = (...list) => Object.assign((v) => list.includes([v ?? ''].flat().join(' | ')), { toString: () => list.map((x) => `"${x}"`).join(' or ') });
const month = (m, name, y) => new RegExp(`^(?:0?${m}\\/\\d{1,2}\\/${y}|${name}\\w* \\d{1,2},? ${y})$`, 'i');
const ROWS = [['Northwind Analytics', 'Senior Data Analyst', '03/01/2021', ''], ['Contoso Retail', 'Data Analyst', '06/01/2018', '02/28/2021']];

export default {
  name: `ClearCompany — "Prior Employment at ${COMPANY}" stands before the list of jobs`, url, page: apply({ page: 0, pages: PRIOR }), routes,
  expect: {
    here: either('No', ''), employer: 'Northwind Analytics', position: 'Senior Data Analyst', from: month(3, 'Mar', 2021), to: 'Present',
    employer1: 'Contoso Retail', position1: 'Data Analyst', from1: month(6, 'Jun', 2018), to1: month(2, 'Feb', 2021),
  },
  blank: ['hereWhen', 'why', 'contact', 'why1', 'contact1', 'employer2'],
  async human(page) {
    await page.click(option('here', 'No'));
    for (const [i, [employer, position, from, to]] of ROWS.entries()) {
      const nth = i + 1;
      if (nth > 1) {
        await page.evaluate((s) => { document.querySelector(s).closest('.section-container').parentElement.querySelector('.add-row-button').id = 'add-now'; }, at('employer'));
        await page.click('#add-now'); await page.waitForSelector(at('employer', nth));
      }
      await type(page, at('employer', nth), employer); await type(page, at('position', nth), position); await type(page, at('from', nth), from);
      if (to) await type(page, at('to', nth), to); else await page.click(`.fieldItem:has(${at('to', nth)}) .present-date-option`);
    }
  },
};
