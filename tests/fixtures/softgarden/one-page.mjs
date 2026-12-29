import { ME, attach, callable, list, person, softgarden } from './_form.mjs';

const page = softgarden({ onePage: true, cover: 'Anschreiben *', salutation: ['Frau', 'Herr', 'Divers', 'Keine Angabe'], source: ['Karriereseite', 'LinkedIn', 'StepStone', 'XING', 'Empfehlung', 'Sonstiges'], job: 'Initiativbewerbung' });
const blank = ['attachments', 'consent', 'captcha', 'resumeUploaded', 'allowApplied'];
/** An open list has to be on the assistant's list; the pre-submit check looks at the same thing. */
const saysOpen = async (tab, { problems }) => {
  const { salutation } = await tab.answers(), { report } = await tab.summary();
  if (!salutation && !report.some((r) => /Anrede/.test(r.label) && !r.answered)) problems.push(`assistant: "Anrede" is empty and not listed as open; listed: ${JSON.stringify(report.map((r) => r.label.slice(0, 30)))}`);
};

export default [{
  name: 'softgarden — everything on one page, lists that show their own name twice',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=58210001',
  page,
  steps: saysOpen,
  expect: { ...ME, cv_files: 1, phone: callable, source: 'LinkedIn', coverLetter: /^Dear Hiring Team/, salutation: (v) => !v || v === 'Frau' },
  blank,
  async human(p) { await person(p, { onePage: true, source: 'LinkedIn' }); await p.click('textarea'); await p.keyboard.type('Dear Hiring Team, hello.'); await list(p, 'Anrede', 'Frau'); },
}, {
  // "oder Profil importieren": XING or LinkedIn brought the name along. The list is still empty then, whatever words stand in it.
  name: 'softgarden — name and e-mail came with an imported profile, the lists are still open',
  url: 'https://nordlichtmedien.career.softgarden.de/application/?jobId=58210002',
  page: softgarden({ onePage: true, source: ['Karriereseite', 'LinkedIn', 'StepStone', 'XING'], job: 'Datenanalyst (m/w/d)', imported: { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com' } }),
  expect: { ...ME, source: 'LinkedIn', phone: callable },
  blank,
  async human(p) { await attach(p); await p.click('[name="applicationData.phone"]'); await p.keyboard.type('+1 512 555 0143'); await list(p, 'Wie haben Sie diesen Job gefunden?', 'LinkedIn'); },
}];
