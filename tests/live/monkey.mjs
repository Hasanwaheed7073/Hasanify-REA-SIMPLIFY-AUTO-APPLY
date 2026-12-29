/**
 * An applicant who does things at any moment: types, clears, picks, unticks, looks into lists, while the form is being filled and after it.
 * In the end every question they answered must say what they left there, and the others what the profile says.
 *
 *   node live/monkey.mjs [first seed] [how many] [lanes] [--lib radix] [--trace]
 */
import { launch } from '../harness/browser.mjs';
import { formOf, LISTS, person, QUESTIONS, RIGHT, sleep } from '../harness/lists.mjs';

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args.splice(i, args[i + 1]?.startsWith('--') || args[i + 1] == null || n === 'trace' ? 1 : 2)[1] ?? true; };
const only = flag('lib'), trace = !!flag('trace'), [from = 1, count = 40, width = 4] = args.map(Number);

const TEXTS = { last: ['Last name', 'Testwell'], email: ['Email', 'jordan.testwell@example.com'], phone: ['Phone number', /512\D*555\D*0143/], city: ['City', 'Austin'], linkedin: ['LinkedIn profile', /linkedin\.com\/in\/jordan-testwell/], title: ['Current job title', 'Senior Data Analyst'] };
const RADIOS = { auth: ['Are you legally authorized to work in the United States?', ['Yes', 'No'], 'Yes'], adult: ['Are you at least 18 years of age?', ['Yes', 'No'], 'Yes'], remote: ['Have you worked here before?', ['Yes', 'No'], null] };
const text = ([q, [label]]) => `<div data-q="${q}" style={{ margin: 12 }}><label htmlFor="${q}" style={{ display: 'block' }}>${label}</label><input id="${q}" value={a.${q} ?? ''} onChange={(e) => put('${q}', e.target.value)} /></div>`;
const radio = ([q, [label, list]]) => `<fieldset data-q="${q}"><legend>${label}</legend>${list.map((t) => `<label style={{ marginRight: 20 }}><input type="radio" name="${q}" value="${t}" checked={a.${q} === '${t}'} onChange={() => put('${q}', '${t}')} /> ${t}</label>`).join('')}</fieldset>`;
const OTHERS = Object.entries(TEXTS).map(text), CHOICES = Object.entries(RADIOS).map(radio);
const LIST_KEYS = ['sponsor', 'source', 'degree', 'gender', 'notice', 'veteran', 'relocate', 'salary'];

const randomOf = (seed) => { let a = seed * 0x9e3779b9 | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

async function run(chrome, seed) {
  const rnd = randomOf(seed), any = (list) => list[Math.floor(rnd() * list.length)], lib = only || LISTS[seed % LISTS.length];
  const react = !['select2', 'chosen', 'jquery ui', 'tom select'].includes(lib);
  const keys = LIST_KEYS.filter(() => rnd() < 0.75), anew = react && rnd() < 0.25 ? 'answer' : '';
  const also = react ? OTHERS.slice(0, 3).join('') + CHOICES.join('') + OTHERS.slice(3).join('') : '';
  const tab = await chrome.open({ url: 'https://careers.example.com/apply', ...await formOf(lib, keys, { anew, also }) }), me = person(tab.page, lib), { page } = tab, { keyboard } = page;
  const said = [], log = (s) => { said.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`); if (trace) console.log(said.at(-1)); };
  const now = async (q) => (await tab.answers())[q] || null;
  const left = {}; // what the person left there
  const slips = [];
  const textKeys = react ? ['first', ...Object.keys(TEXTS)] : ['first'], radioKeys = react ? Object.keys(RADIOS) : [];
  const boxOf = (q) => (q === 'first' ? '#fn' : `#${q}`);
  const can = ['react-select', 'antd', 'mui autocomplete', 'select2', 'chosen', 'tom select'].includes(lib);
  const DO = {
    async replace() { const q = any(textKeys), to = any(['Something else', 'Zed', '12345', 'mine@example.org']); await me.write(boxOf(q), to); await keep(q, to, 'write'); },
    async empty() { const q = any(textKeys); await me.write(boxOf(q), ''); await keep(q, null, 'empty'); },
    async half() { const q = any(textKeys); await me.click(boxOf(q)); await keyboard.press('End'); const n = 2 + Math.floor(rnd() * 5), had = await now(q); for (let i = 0; i < n; i++) { await keyboard.press('Backspace'); await sleep(30 + rnd() * 90); } const has = await now(q); if (had) { left[q] = has; log(`half ${q}: ${had} → ${has}`); } else log(`half ${q}: nothing there`); },
    async append() { const q = any(textKeys); await me.click(boxOf(q)); await keyboard.press('End'); await keyboard.type(' xy', { delay: 40 + rnd() * 120 }); left[q] = await now(q); log(`append ${q} → ${left[q]}`); if (!left[q]?.endsWith('xy')) slips.push(`append ${q}: ${left[q]}`); },
    async pick() { const q = any(keys); if (!q) return; const to = any(QUESTIONS[q][1]); try { await me.pick(q, to); } catch (err) { log(`pick ${q} ${to}: ${err.message}`); slips.push(`pick ${q}: ${err.message}`); left[q] = await now(q); return; } await sleep(120); await keep(q, to, 'pick'); },
    async clear() { const q = any(keys); if (!q || !can || !(await now(q))) return; try { await me.clear(q); } catch (err) { log(`clear ${q}: ${err.message}`); return; } await sleep(60); await keep(q, null, 'clear'); },
    async radio() { const q = any(radioKeys); if (!q) return; const to = any(['Yes', 'No']); await me.click(`input[value="${to}"]`, { q }); await keep(q, to, 'radio'); },
    async look() { const q = any(keys); if (!q || lib === 'native') return; await me.click(LOOK[lib] ?? 'button', { q }).catch(() => {}); await sleep(200 + rnd() * 1800); await keyboard.press('Escape'); log(`look ${q}`); },
    async rest() { await sleep(rnd() * 2500); },
    async tab() { for (let i = 0; i < 1 + rnd() * 4; i++) { await keyboard.press('Tab'); await sleep(60 + rnd() * 200); } log('tab'); },
  };
  const LOOK = { 'react-select': '[class*="-control"]', antd: '.ant-select', mui: '[role="combobox"]', 'mui autocomplete': 'input', downshift: '[role="combobox"]', select2: '.select2-selection', chosen: '.chosen-container', 'jquery ui': '.ui-selectmenu-button', 'tom select': '.ts-control' };
  async function keep(q, to, how) { const has = await now(q); left[q] = to; log(`${how} ${q} → ${to}${has === to ? '' : ` (the page says ${has})`}`); if (has !== to) { slips.push(`${how} ${q}: wanted ${to}, the page says ${has}`); left[q] = has; } }

  const t0 = Date.now(), acts = Object.keys(DO), weights = { replace: 2, empty: 2, half: 2, append: 1, pick: 4, clear: 2, radio: 2, look: 1, rest: 2, tab: 1 }, bag = acts.flatMap((a) => Array(weights[a]).fill(a));
  const running = tab.fill({ timeout: 90000 }).catch((err) => log(`fill: ${err.message}`));
  await sleep(rnd() * 2500);
  const steps = 4 + Math.floor(rnd() * 8);
  for (let i = 0; i < steps; i++) { await DO[any(bag)](); await sleep(rnd() ** 2 * 1500); }
  await running;
  await sleep(1500);
  const wrong = async (when) => {
    const all = await tab.answers(), out = [];
    for (const [q, to] of Object.entries(left)) if ((all[q] || null) !== (to || null)) out.push(`${when}: ${q} was ${JSON.stringify(to)}, now ${JSON.stringify(all[q] ?? null)}`);
    return out;
  };
  let bad = await wrong('after the run');
  if (!bad.length) { await tab.fill({ timeout: 90000 }); await sleep(2600); bad = await wrong('after pressing again'); }
  const all = await tab.answers(), missing = [];
  for (const q of keys) if (!(q in left) && all[q] !== RIGHT[q]) missing.push(`${q}: ${JSON.stringify(all[q] ?? null)}`);
  for (const q of textKeys) if (!(q in left)) { const want = q === 'first' ? /^Jo(?:rdan)?$/ : TEXTS[q][1]; if (!(want.test ? want.test(all[q] ?? '') : all[q] === want)) missing.push(`${q}: ${JSON.stringify(all[q] ?? null)}`); }
  for (const q of radioKeys) if (!(q in left) && RADIOS[q][2] && all[q] !== RADIOS[q][2]) missing.push(`${q}: ${JSON.stringify(all[q] ?? null)}`);
  await tab.close();
  return { seed, lib, anew: !!anew, bad, missing, slips, said };
}

const seeds = Array.from({ length: count }, (_, i) => from + i), results = [], t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(width, count) }, async () => {
  let chrome = await launch(); await chrome.reset();
  while (seeds.length) {
    const seed = seeds.shift();
    let r;
    try { r = await run(chrome, seed); } catch (err) { r = { seed, bad: [], missing: [], slips: [], said: [], crash: err.stack.split('\n').slice(0, 3).join(' ⏎ ') }; await chrome.close().catch(() => {}); chrome = await launch(); await chrome.reset(); }
    results.push(r);
    const state = r.crash ? '☠' : r.bad.length ? '✖' : r.missing.length ? '…' : '✔';
    console.log(`${state} ${r.seed} ${r.lib ?? ''}${r.anew ? ' (drawn anew)' : ''}${r.crash ? ` ${r.crash}` : ''}${r.bad.length ? `\n    CHANGED ${r.bad.join('\n    CHANGED ')}` : ''}${r.missing.length ? `\n    missing ${r.missing.join('; ')}` : ''}${r.slips.length ? `\n    slip ${r.slips.join('; ')}` : ''}${r.bad.length || r.missing.length || r.slips.length ? `\n    ${r.said.join('\n    ')}` : ''}`);
  }
  await chrome.close();
}));
const n = (f) => results.filter(f).length;
console.log(`\n${results.length} runs in ${Math.round((Date.now() - t0) / 1000)} s: ${n((r) => r.bad.length)} with a changed answer, ${n((r) => r.missing.length)} with something missing, ${n((r) => r.slips.length)} where the person slipped, ${n((r) => r.crash)} crashed`);
process.exit(0);
