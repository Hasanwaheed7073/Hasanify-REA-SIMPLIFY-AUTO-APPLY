import { ME, NEXT, LAST, answer, callable, choose, click, person, softgarden } from './_form.mjs';

const YES_NO = ['Ja', 'Nein', 'Keine Angabe'];
/** Seen live: the start date stood above the question about a disability, and filling the date pressed "Ja" there. */
const questions = [
  { name: 'start', label: 'Wann kannst du bei uns starten?' },
  { name: 'salary', label: 'Was sind deine Gehaltsvorstellungen?' },
  { name: 'source', label: 'Wie bist du auf uns aufmerksam geworden?' },
  { name: 'disability', label: 'Liegt eine Schwerbehinderung vor?', type: 'pick', options: YES_NO },
];

/** The applicant goes on by hand; what they filled stays on the page. */
const goOn = async (tab) => { for (const step of [NEXT, LAST]) { await click(tab.page, step); await tab.settle({ quiet: 1800 }); } };

export default {
  name: 'softgarden — three steps on one page, start date beside a yes/no question made of buttons',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68341120',
  page: softgarden({ questions }),
  steps: goOn,
  expect: {
    ...ME, cv_files: 1, phone: callable, start: /15\.0?3\.2027|2027-03-15|15\. ?März 2027/, salary: /^110[.,']?000(?!\d)/, source: /LinkedIn/i,
    disability: (v) => v !== 'Ja' && v !== 'Keine Angabe', // "Nein" is right, empty is honest, anything else is made up
  },
  blank: ['attachments', 'consent', 'captcha', 'resumeUploaded', 'allowApplied', 'cookieSocial', 'xing'],
  async human(page) {
    await person(page);
    for (const [i, text] of ['15.03.2027', '110.000 USD', 'LinkedIn'].entries()) { await page.click(answer(i)); await page.keyboard.type(text); }
    await choose(page, 3, 'Nein');
  },
};
