import { appPage } from '../../harness/pages.mjs';
import { sleep } from '../../harness/browser.mjs';
import { BREEZY, STYLE, typeModel } from './_breezy.mjs';

/**
 * Breezy's dropdowns have a blank first entry only while unanswered. Once "Yes"
 * is chosen the blank entry is gone and "Yes" is the entry at index 0: chosen,
 * stored and valid, although nothing comes before it.
 */
const QUESTIONS = {
  authorized: { type: 'dropdown', required: true, text: 'Are you authorized to work in the following country: United States', options: ['Yes', 'No'] },
  sponsorship: { type: 'dropdown', required: true, text: 'Will you require sponsorship for employment visa status?', options: ['No', 'Yes'] },
  adult: { type: 'dropdown', required: true, text: 'Are you at least 18 years old?', options: ['Yes', 'No'] },
};

const app = `${BREEZY}
window.__changes = {};
addEventListener('change', (e) => { if (e.target.matches('select')) window.__changes[e.target.name] = (window.__changes[e.target.name] || 0) + 1; }, true);
function Apply() {
  const [a, set] = useApplication();
  return <form name="form" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <div className="section"><h2 className="polygot">Personal Details</h2>
      <Heading text="Full Name" required /><Box model="candidate.name" name="cName" placeholder="Full Name" required value={a.name ?? ''} set={(v) => set('name', v)} /><Err>A full name is required</Err><Line />
    </div>
    <Questions id="1700" section={${JSON.stringify(QUESTIONS)}} a={a} set={set} />
    <ul className="navigation-buttons"><li className="apply-button"><button className="button green" type="button"><T>Submit Application</T></button></li></ul>
  </form>;
}
mount(Apply);
`;

export default {
  name: 'Breezy — the right answer is the first entry of the dropdown',
  url: 'https://acme.breezy.hr/p/2f0c11ab77de-data-analyst/apply',
  page: () => appPage(app, { title: 'Data Analyst', head: STYLE }),
  expect: { name: /^Jordan( Lee)? Testwell$/, authorized: 'Yes', sponsorship: 'No', adult: 'Yes' },
  async steps(tab, { problems }) {
    await sleep(14000); // past the extension's own re-checks (1.5, 4 and 9 seconds after a fill)
    await tab.settle();
    const s = await tab.summary();
    const n = Object.keys(QUESTIONS).length;
    const asked = [...s.report, ...s.attention].filter((r) => /authorized|sponsorship|18 years/i.test(r.label ?? ''));
    if (asked.length) problems.push(`assistant: asks for ${n} answered questions again: ${asked.map((r) => `"${r.label.slice(0, 40)}" (${r.reason})`).join(', ')}`);
    const changes = await tab.page.evaluate(() => window.__changes);
    const again = Object.entries(changes).filter(([, c]) => c > 1);
    if (again.length) problems.push(`page: the same answer was written more than once: ${again.map(([k, c]) => `${k} × ${c}`).join(', ')}`);
  },
  async human(page) {
    await typeModel(page, 'candidate.name', 'Jordan Testwell');
    for (const [i, v] of ['Yes', 'No', 'Yes'].entries()) await page.select(`[name="section_1700_question_${i}"]`, v);
  },
};
