/**
 * The lists of Apploi (Semantic UI React), here with a label above them as other sites with the same building kit have them. Not an Apploi
 * page: Apploi's own lists have no label, which hides what this page shows. The kit draws what is chosen in <div role="alert"
 * aria-live="polite" class="divider text">, the same element that first shows the placeholder. Whoever leaves such elements out sees an
 * empty list where "Texas" stands, and warns of an empty required question when the application is sent.
 */
import { appPage } from '../../harness/pages.mjs';
import { CSS, SEMANTIC, at, press, sleep, write } from './_form.mjs';

const STATES = ['Alabama', 'Kansas', 'Kentucky', 'Oklahoma', 'Texas', 'Virginia', 'West Virginia', 'Wyoming'];
const page = (state, country, star = '') => () => appPage(`${SEMANTIC}
function Form() {
  const [d, set] = useState({ first: '', last: '', state: '${state}', country: '${country}' }), put = (k, v) => set((s) => ({ ...s, [k]: v })); window.__d = d;
  const box = (k, label) => <div className="field"><label>{label}</label><input type="text" value={d[k]} onChange={(e) => put(k, e.target.value)} /></div>;
  const list = (k, label, options) => <div className="field"><label>{label}</label><List placeholder="Choose" options={options} value={d[k]} onChange={(v) => put(k, v)} /></div>;
  return <div className="ui container"><h2>Your details</h2><form className="ui form" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>{box('first', 'First name')}{box('last', 'Last name')}{list('state', 'State${star}', ${JSON.stringify(STATES)})}
    {list('country', 'Country${star}', ['Canada', 'Mexico', 'United States'])}<button type="submit" className="ui button">Submit application</button></form></div>;
}
window.__answers = () => ({ ...window.__d, sent: String(window.__submitted ?? '') });
createRoot(document.getElementById('app')).render(<Form />);`, { title: 'Your details', body: '<div id="app"></div>', head: CSS });

/** By hand: open the n-th list, type, click the line. */
async function take(p, n, text) { await (await p.$$('.ui.dropdown'))[n].click(); await sleep(80); await p.keyboard.type(text); await sleep(80); await press(p, '.visible.menu .item', text); await sleep(120); }
const names = async (p) => { await write(p, '.field:nth-of-type(1) input', 'Jordan'); await write(p, '.field:nth-of-type(2) input', 'Testwell'); };
const NAME = { first: 'Jordan', last: 'Testwell' };

export default [
  {
    name: 'Semantic UI lists — empty ones are answered, a changed one stays', url: at('apply/10001748901'), page: page('', ''), expect: { ...NAME, state: 'Kansas', country: 'United States' },
    steps: async (tab, { check }) => {
      await check({ expect: { ...NAME, state: 'Texas', country: 'United States' } }, 'filled');
      await take(tab.page, 0, 'Kansas'); await sleep(10500); await tab.fill();
    },
    human: async (p) => { await names(p); await take(p, 0, 'Kansas'); await take(p, 1, 'United States'); },
  },
  {
    name: 'Semantic UI lists — what the applicant chose before the extension starts stays', url: at('apply/10001748902'), page: page('', ''), expect: { ...NAME, state: 'Kansas', country: 'Canada' },
    before: async (tab) => { await take(tab.page, 0, 'Kansas'); await take(tab.page, 1, 'Canada'); },
    human: async (p) => { await names(p); await take(p, 0, 'Kansas'); await take(p, 1, 'Canada'); },
  },
  {
    name: 'Semantic UI lists — an answered required list does not hold back the application', url: at('apply/10001748903'), page: page('', '', ' *'), submits: true,
    expect: { ...NAME, state: 'Texas', country: 'United States', sent: '1' },
    steps: async (tab, { check, problems }) => {
      await check({ expect: { ...NAME, state: 'Texas', country: 'United States' } }, 'filled');
      await tab.page.click('button[type="submit"]'); await sleep(1200);
      for (const d of tab.dialogs ?? []) problems.push(`held back with: ${d.replace(/\s+/g, ' ').slice(0, 140)}`);
    },
    human: async (p) => { await names(p); await take(p, 0, 'Texas'); await take(p, 1, 'United States'); await p.click('button[type="submit"]'); await sleep(100); },
  },
];
