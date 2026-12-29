import { ME, list, person, softgarden } from './_form.mjs';

/**
 * A list the extension can't answer is opened, read and closed again. The applicant then goes through the form with
 * the Tab key: that must neither open the list nor choose something in it (in react-select, Tab takes the option an
 * open list has under its cursor).
 */
const LABEL = 'Wie haben Sie diesen Job gefunden?';
const tab1 = async (p) => { await p.keyboard.press('Tab'); await new Promise((r) => setTimeout(r, 250)); };
const menu = (p) => p.evaluate(() => !!document.querySelector('.Select__menu'));
export default {
  name: 'softgarden — going through the form with the Tab key leaves an open list empty',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68340031',
  page: softgarden({ onePage: true, source: ['Plakat', 'Jobmesse', 'Radiowerbung'] }),
  async steps(tab, { problems }) {
    const p = tab.page;
    if (await menu(p)) problems.push('a list is left hanging open over the page');
    await p.click('[name="applicationData.phone"]');
    await tab1(p);
    if (await menu(p)) problems.push('the list opens by itself when the applicant tabs into it');
    await tab1(p);
  },
  expect: ME,
  blank: ['source', 'consent', 'attachments', 'captcha'],
  async human(p) {
    await person(p, { onePage: true });
    await list(p, LABEL, 'Plakat'); await p.click('[aria-label="Clear select"]');
    await p.click('[name="applicationData.phone"]'); await tab1(p);
    if (await menu(p)) throw new Error('the list opens by itself');
    await tab1(p);
  },
};
