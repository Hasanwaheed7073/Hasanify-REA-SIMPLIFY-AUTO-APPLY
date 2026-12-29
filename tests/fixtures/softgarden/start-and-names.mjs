import { withoutExtension } from '../ashby/_form.mjs';
import { ME, NEXT, LAST, answer, click, person, softgarden } from './_form.mjs';

const questions = [{ name: 'why', label: 'Warum möchtest du bei uns arbeiten?' }];
/** A saved answer with the employer's name in it shows which name the page was read as. */
const profile = { customAnswers: [{ question: 'warum möchtest du bei uns arbeiten', answer: 'Weil {company} gute Produkte macht.', isRegex: false }] };
const goOn = async (tab) => { for (const step of [NEXT, LAST]) { await click(tab.page, step); await tab.settle({ quiet: 1800 }); } };
const byHand = async (page) => { await person(page); await page.click(answer(0)); await page.keyboard.type('Weil Nordlicht Medien gute Produkte macht.'); };
const why = /^Weil Nordlicht Medien(?: GmbH)? gute Produkte macht\.$/;
const readAs = (ats) => async (tab, { problems }) => {
  await goOn(tab);
  const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
  if (info.title !== 'Datenanalyst (m/w/d)' || !/^Nordlicht Medien(?: GmbH)?$/.test(info.company) || info.ats !== ats) problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
};

/** What every form of softgarden loads, also at an employer's own address (seen on a real one). */
const assets = `<link rel="stylesheet" href="https://pcw-fontcdn.softgarden.de/font-face?family=Roboto"><link rel="preconnect" href="https://pcw-cdn.softgarden.de/"><link rel="preconnect" href="https://static.softgarden.de/"><link rel="stylesheet" href="https://ccm.softgarden.io/ccm19/public/app.css">`;

export default [{
  name: 'softgarden — company and job title from the application form',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68340011',
  page: softgarden({ questions, assets }), profile, steps: readAs('softgarden'),
  expect: { ...ME, why }, blank: ['consent', 'attachments'], human: byHand,
}, {
  name: 'softgarden — the form at career.softgarden.de is filled without pressing the button',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68340012',
  auto: true, page: softgarden({ questions, assets }), profile, steps: goOn,
  expect: ME, blank: ['consent', 'attachments'], human: async (page, tab) => { await withoutExtension(page, tab); await byHand(page); },
}, {
  name: 'softgarden — the same form at the employer\'s own address is recognized',
  url: 'https://jobs.nordlicht-medien.de/application/?jobId=68340013',
  page: softgarden({ questions, assets }), profile, steps: readAs('softgarden'),
  expect: { ...ME, why }, blank: ['consent', 'attachments'], human: byHand,
}];
