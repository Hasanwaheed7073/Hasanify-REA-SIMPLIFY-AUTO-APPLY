import { ME, NEXT, LAST, answer, callable, choose, click, list, person, retype, softgarden } from './_form.mjs';

const questions = [{ name: 'start', label: 'Wann kannst du bei uns starten?' }, { name: 'salary', label: 'Was sind deine Gehaltsvorstellungen?' }, { name: 'remote', label: 'Möchtest du mobil arbeiten?', type: 'radio', options: ['ja', 'nein'] }];
const box = (k) => `[name="applicationData.${k}"]`;
const edit = async (p) => {
  await retype(p, box('firstname'), 'Jo');
  await retype(p, box('phone'), '');            // cleared on purpose
  await list(p, 'Wie haben Sie diesen Job gefunden?', 'StepStone');
  await retype(p, answer(1), '95000');
  await choose(p, 2, 'nein');
};
const mine = { ...ME, firstname: 'Jo', phone: '', source: 'StepStone', salary: '95000', remote: 'nein', start: /15\.0?3\.2027|2027-03-15/ };

export default [{
  name: 'softgarden — what the applicant changed, chose or cleared stays that way, also after filling again',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68340021',
  page: softgarden({ questions, source: ['Karriereseite', 'LinkedIn', 'StepStone', 'XING'] }),
  async steps(tab, { check }) {
    for (const step of [NEXT, LAST]) { await click(tab.page, step); await tab.settle({ quiet: 1800 }); }
    await check({ expect: { ...ME, source: 'LinkedIn' } }, 'filled');
    await edit(tab.page);
    await new Promise((r) => setTimeout(r, 2500));
    await check({ expect: mine }, 'after a while');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
  },
  expect: mine,
  blank: ['consent', 'attachments', 'captcha'],
  async human(p) { await person(p, { source: 'LinkedIn' }); await p.click(answer(0)); await p.keyboard.type('15.03.2027'); await edit(p); },
}, {
  // The cookie window stands in front, and the form behind it can't be used ("inert") until it is answered.
  name: 'softgarden — the form behind an open cookie window is filled once the window is closed',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=68340022',
  page: softgarden({ onePage: true, cookies: true, source: ['Karriereseite', 'LinkedIn'] }),
  async steps(tab, { check, problems }) {
    await check({ blank: ['firstname', 'email', 'cv', 'cookieSocial'] }, 'window open');
    const { report } = await tab.summary();
    if (report.length) problems.push(`assistant: asks the applicant about the cookie window: ${JSON.stringify(report.map((r) => r.label))}`);
    await tab.page.click('#ccm-no');
    await new Promise((r) => setTimeout(r, 3500));
    await tab.settle({ quiet: 1800 });
  },
  expect: { ...ME, source: 'LinkedIn', phone: callable },
  blank: ['cookieSocial', 'consent', 'attachments'],
  async human(p) { await p.click('#ccm-no'); await person(p, { onePage: true, source: 'LinkedIn' }); },
}];
