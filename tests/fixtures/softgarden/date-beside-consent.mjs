import { ME, NEXT, LAST, answer, click, person, softgarden } from './_form.mjs';

/**
 * No question made of buttons here: the first thing with "icon" in its class name after the start date is the tick
 * mark inside the consent box. Seen live: filling the date ticked "Hiermit willige ich ein …".
 */
export default {
  name: 'softgarden — a start date above the consent box leaves the consent alone',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68341988',
  page: softgarden({ questions: [{ name: 'start', label: 'Ab wann bist du verfügbar?' }, { name: 'shift', label: 'Bist du bereit, im Schichtdienst zu arbeiten?', type: 'radio', options: ['ja', 'nein'] }] }),
  async steps(tab) { for (const step of [NEXT, LAST]) { await click(tab.page, step); await tab.settle({ quiet: 1800 }); } },
  expect: { ...ME, start: /15\.0?3\.2027|2027-03-15|15\. ?März 2027/ },
  blank: ['consent', 'shift', 'attachments', 'captcha'],
  async human(page) { await person(page); await page.click(answer(0)); await page.keyboard.type('15.03.2027'); },
};
