/**
 * Jobs, schools and languages as entries: which one is meant, which ones are there already, adding, saving, deleting.
 *
 *   node --test specs/entries.test.mjs
 *   ONLY="dialog|shared" node --test specs/entries.test.mjs
 *
 * What counts is the site's own list (window.__answers().jobs), not what stands in the boxes.
 */
import assert from 'node:assert/strict';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';
import { appPage, htmlPage } from '../harness/pages.mjs';

const HERE = 'https://careers.example.com/apply';
const NORTHWIND = 'Northwind Analytics / Senior Data Analyst / 03/2021-', CONTOSO = 'Contoso Retail / Data Analyst / 06/2018-02/2021';
const tests = [];
/** `run(tab)` after the page was opened. `fill: false`: the test presses Autofill itself. */
const add = (name, page, run, { fill = true, ...more } = {}) => tests.push({
  name,
  run: async (chrome) => {
    const doc = await (typeof page === 'function' ? page() : page), tab = await chrome.open({ url: HERE, ...(typeof doc === 'string' ? { html: doc } : doc), ...more });
    try { if (fill) await tab.fill(); await run(tab, chrome); } finally { await tab.close(); }
  },
});
/** The site's list becomes this, and stays so. */
async function becomes(tab, wanted, { ms = 6000, stays = 2500 } = {}) {
  const jobs = async () => (await tab.answers()).jobs;
  await poll(async () => JSON.stringify(await jobs()) === JSON.stringify(wanted), ms, 150);
  assert.deepEqual(await jobs(), wanted);
  await sleep(stays);
  await tab.settle();
  assert.deepEqual(await jobs(), wanted, `${stays / 1000} s later`);
}
/** What waits for the applicant, in the words they read. */
const waits = async (tab) => (await tab.summary()).report.filter((r) => r.action).map((r) => `${r.label}: ${r.reason}`);
const press = async (tab, css, nth = 0) => { const el = (await tab.page.$$(css))[nth]; await el.evaluate((n) => n.scrollIntoView({ block: 'center' })); await el.click(); };

const box = (label, id, attrs = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${attrs}></div>`;
const job = (company, title, startDate, endDate, more = {}) => ({ company, title, location: 'Austin, TX', employmentType: 'Full-time', startDate, endDate, current: !endDate, description: `Work at ${company}.`, ...more });
const many = (n) => ({ experience: Array.from({ length: n }, (_, i) => job(`Company ${'ABCDEFGH'[i]}`, `Analyst ${'ABCDEFGH'[i]}`, `${2024 - 2 * i}-01`, i ? `${2025 - 2 * i}-12` : '')) });
const asLine = (e) => `${e.company} / ${e.title} / ${e.startDate.slice(5)}/${e.startDate.slice(0, 4)}-${e.endDate ? `${e.endDate.slice(5)}/${e.endDate.slice(0, 4)}` : ''}`;

// ── Which job do the words mean? ────────────────────────────────────────────
const [N, S, C, D] = ['Northwind Analytics', 'Senior Data Analyst', 'Contoso Retail', 'Data Analyst'];
/** Questions one below the other ("# …" is a heading), with nothing but their words to tell the jobs apart. `wanted` in their order. */
const words = (name, heading, labels, wanted, more) => add(`which one: ${name}`, htmlPage(`<h1>Apply</h1><form>${heading && `<h2>${heading}</h2>`}${labels.map((l, i) => (l.startsWith('# ') ? `<h3>${l.slice(2)}</h3>` : box(l, `q${i}`))).join('')}</form>`), async (tab) => {
  const got = await tab.answers();
  assert.deepEqual(Object.fromEntries(labels.map((l, i) => [`${i} ${l}`, got[`q${i}`] ?? ''])), Object.fromEntries(labels.map((l, i) => [`${i} ${l}`, wanted[i]])));
}, more);
const ONE = { profile: { experience: [job(C, D, '2018-06', '2021-02')] } }, STILL = { profile: { experience: [job(N, S, '2021-03', '')] } };
words('current and previous employer', '', ['First name', 'Current employer', 'Current job title', 'Previous employer', 'Previous job title'], ['Jordan', N, S, C, D]);
words('current and previous employer, under a heading', 'Employment history', ['Current employer', 'Current job title', 'Previous employer', 'Previous job title'], [N, S, C, D]);
words('the previous employer alone', 'Employment', ['Previous employer', 'Job title', 'Reason for leaving'], [C, D, '']);
words('previous employer, by somebody still in the first job', 'Employment', ['Current employer', 'Current job title', 'Previous employer', 'Previous job title'], [N, S, '', ''], STILL);
words('last and second to last employer', 'Employment', ['Last employer', 'Job title', 'Second to last employer', 'Job title'], [N, S, C, D]);
words('numbers', 'Employment', ['Employer 1', 'Position 1', 'Employer 1 start date (MM/YYYY)', 'Employer 2', 'Position 2', 'Employer 2 start date (MM/YYYY)', 'Employer 3', 'Position 3'], [N, S, '03/2021', C, D, '06/2018', '', '']);
words('numbers in brackets', 'Work experience', ['Employer (1)', 'Position (1)', 'Employer (2)', 'Position (2)'], [N, S, C, D]);
words('numbers with a sign, no heading', '', ['First name', 'Company #1', 'Title #1', 'Company #2', 'Title #2'], ['Jordan', N, S, C, D]);
words('numbers first', 'Employment', ['1. Employer', '1. Position', '2. Employer', '2. Position'], [N, S, C, D]);
words('first the employers, then the titles', 'Employment', ['Employer 1', 'Employer 2', 'Job title 1', 'Job title 2'], [N, C, S, D]);
words('three employers, one job in the profile', 'Employment', ['Employer 1', 'Position 1', 'Employer 2', 'Position 2', 'Employer 3', 'Position 3'], [C, D, '', '', '', ''], ONE);
words('schools by number', 'Education', ['School 1', 'Degree 1', 'Major 1', 'School 2', 'Degree 2', 'Major 2'], ['University of Texas at Austin', 'Master of Science', 'Statistics', 'Texas State University', 'Bachelor of Science', 'Mathematics']);
words('schools by level, each with its major', 'Education', ['Undergraduate school', 'Degree', 'Major', 'Graduate school', 'Degree', 'Major'], ['Texas State University', 'Bachelor of Science', 'Mathematics', 'University of Texas at Austin', 'Master of Science', 'Statistics']);
words('headings that say which job', 'Employment', ['# Previous employer', 'Company', 'Job title', '# Current employer', 'Company', 'Job title'], ['', C, D, '', N, S]);
words('the heading of the whole list says nothing about the first job', '', ['# Previous employment', 'Company', 'Job title'], ['', N, S]);
words('headings that say which school', 'Education', ['# High School', 'School name', 'City', '# College', 'School name', 'City', '# Graduate School', 'School name', 'City'], ['', '', '', '', 'Texas State University', 'San Marcos', '', 'University of Texas at Austin', 'Austin']);
words('dates below an employer, no heading', '', ['First name', 'Employer', 'Job title', 'Start date', 'End date', 'Employer', 'Job title', 'Start date', 'End date', 'When could you start?'], ['Jordan', N, S, '03/2021', '', C, D, '06/2018', '02/2021', 'March 15, 2027']);
words('from and to below a school, no heading', '', ['School', 'Degree', 'From', 'To', 'Earliest start date'], ['University of Texas at Austin', 'Master of Science', '08/2016', '05/2018', 'March 15, 2027']);
words('a start date below the job title, and no end date: when they could begin', '', ['First name', 'Current company', 'Current job title', 'Start date'], ['Jordan', N, S, 'March 15, 2027']);
words('a number that counts something else', 'Employment', ['Employer', 'Job title', 'How many people did you manage? (max. 2)'], [N, S, '']);
words('two times the same words', 'Employment', ['Employer', 'Job title', 'Employer', 'Job title'], [N, S, C, D]);
add('which one: the employer they wrote decides about the title beside it', htmlPage(`<h1>Apply</h1><form>${box('First name', 'fn')}${['Employer 1', 'Position 1', 'Employer 2', 'Position 2'].map((l, i) => box(l, `q${i}`)).join('')}</form>`), async (tab) => {
  await tab.page.type('#q2', 'Fabrikam');
  await tab.page.keyboard.press('Tab');
  await tab.fill();
  const { q0, q1, q2, q3 } = await tab.answers();
  assert.deepEqual([q0, q1, q2, q3], [N, S, 'Fabrikam', '']);
}, { fill: false });

// ── Lists of jobs, drawn by React ───────────────────────────────────────────
const STYLE = '<style>body{font:14px sans-serif} .field{margin:8px 0} .job{border:1px solid #ccc;padding:8px;margin:8px 0} .modal{border:2px solid #333;padding:10px;position:fixed;top:40px;left:40px;background:#fff} svg{width:14px;height:14px}</style>';
const react = (app) => () => appPage(`import React, { useEffect, useRef, useState } from 'react'; import { createRoot } from 'react-dom/client';
let seq = 0; const blank = (o = {}) => ({ id: ++seq, company: '', title: '', from: '', to: '', ...o });
const Box = ({ job, set, k, label, ...more }) => <div className="field"><label htmlFor={k + job.id}>{label}</label><input id={k + job.id} value={job[k]} onChange={(e) => set({ ...job, [k]: e.target.value })} {...more} /></div>;
const Fields = ({ job, set, end = false }) => <><Box job={job} set={set} k="company" label="Company *" required /><Box job={job} set={set} k="title" label="Job title *" required />
  <Box job={job} set={set} k="from" label="Start date *" placeholder="MM/YYYY" required /><Box job={job} set={set} k="to" label={end ? 'End date *' : 'End date'} placeholder="MM/YYYY" required={end} /></>;
const say = (j) => [j.company, j.title, j.from + '-' + j.to].join(' / '), full = (j) => j && j.company && j.title && j.from;
${app}
createRoot(document.getElementById('root')).render(<App />);`, { head: STYLE });

/** Every job is a block of boxes; "Add another job" brings up the next one. */
const inline = ({ start = 1, max = 99, add: say = 'Add another job', head = 'Job {i + 1}', help = '', remove = '<button type="button" className="x" onClick={() => drop(j)}>Remove</button>', more = '' } = {}) => react(`
function App() { const [jobs, setJobs] = useState(() => Array.from({ length: ${start} }, () => blank()));
  window.__answers = () => ({ jobs: jobs.map(say) });
  const set = (n) => setJobs((l) => l.map((x) => (x.id === n.id ? n : x))), drop = (j) => setJobs((l) => l.filter((x) => x.id !== j.id));
  ${more}
  return <form onSubmit={(e) => e.preventDefault()}><h2>Work experience</h2>${help}{jobs.map((j, i) => <div className="job" key={j.id}><h3>${head}</h3>{!j.closed && <Fields job={j} set={set} />}${remove}</div>)}
    {jobs.length < ${max} && <button type="button" id="add" onClick={() => setJobs([...jobs, blank()])}>${say}</button>}</form>; }`);
/** Every job is written in a window with a button of its own to save it, and is a line of text afterwards. */
const dialog = ({ wait = 0, add: say = 'Add work experience', save = 'Save', busy = '', refuse = 'false', end = false, extra = '', help = '', card = '<h3>{j.title}</h3><p>{j.company}, {j.from}</p>', start = '[]' } = {}) => react(`
function App() { const [list, setList] = useState(${start}), [d, setD] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  window.__answers = () => ({ jobs: list.map(say), open: d ? say(d) : '' });
  const keep = () => { if (!full(d) || ${refuse}) return setError('Please fill in all required fields'); setError(''); setBusy(true); setTimeout(() => { setList((l) => [...l, d]); setD(null); setBusy(false); }, ${wait}); };
  return <form onSubmit={(e) => e.preventDefault()}><h2>Work experience</h2>${help}{list.map((j) => <div key={j.id} className="job">${card}<button type="button">Edit</button></div>)}
    <button type="button" id="add" onClick={() => setD(blank())}>${say}</button>
    {d && <div role="dialog" aria-modal="true" aria-label="Work experience" className="modal"><h3>Work experience</h3><Fields job={d} set={setD} end={${end}} />${extra}{error && <p role="alert">{error}</p>}
      <button type="button" onClick={() => setD(null)}>Cancel</button><button type="button" id="save" ${busy === 'disabled' ? 'disabled={busy}' : ''} onClick={keep}>${busy === 'words' ? `{busy ? 'Saving…' : '${save}'}` : save}</button>${busy === 'spinner' ? '{busy && <span role="progressbar" className="spinner">…</span>}' : ''}</div>}</form>; }`);
/** One set of boxes for all jobs: "Add" moves what is typed there into the list above, and empties the boxes. */
const shared = ({ add: say = 'Add', guard = true } = {}) => react(`
function App() { const [list, setList] = useState([]), [d, setD] = useState(() => blank());
  window.__answers = () => ({ jobs: list.map(say), typed: full(d) ? say(d) : '' });
  return <form onSubmit={(e) => e.preventDefault()}><h2>Work experience</h2><ul>{list.map((j) => <li key={j.id}>{j.title} at {j.company}, {j.from}</li>)}</ul><div className="job"><Fields job={d} set={setD} />
    <button type="button" id="add" disabled={${guard} && !full(d)} onClick={() => { setList([...list, d]); setD(blank()); }}>${say}</button></div></form>; }`);

// ── There already, or only a name in some text? ─────────────────────────────
add('there already: the heading of every block shows what is typed in it', inline({ head: '{j.title ? j.title + " at " + j.company : "New job"}' }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
add('there already: the heading shows the employer, no block at first', inline({ start: 0, head: '{j.company || "New job"}' }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
const SELF = [job('Self-employed', 'Data Consultant', '2022-01', ''), job(C, D, '2018-06', '2021-12')];
const HELP = '<p>List your jobs, newest first. If you were self-employed, write "Self-employed" as the company.</p>';
add('there already: the help text names "Self-employed"', inline({ help: HELP }), (tab) => becomes(tab, SELF.map(asLine)), { profile: { experience: SELF } });
const TWICE = [job(C, 'Team Lead', '2022-01', ''), job(C, D, '2018-06', '2021-12')];
add('there already: two jobs at one employer, written into blocks', inline(), (tab) => becomes(tab, TWICE.map(asLine)), { profile: { experience: TWICE } });
add('there already: two jobs at one employer, each saved in a window', dialog(), (tab) => becomes(tab, TWICE.map(asLine)), { profile: { experience: TWICE } });
const CARD = (company, title, from, to = '') => `[{ id: 900, company: '${company}', title: '${title}', from: '${from}', to: '${to}' }]`;
add('there already: one job is saved on the site, the other one is added', dialog({ start: CARD(N, S, '03/2021') }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
add('there already: the help text names "Self-employed", beside a job that is saved', dialog({ help: HELP, start: CARD(C, D, '06/2018', '12/2021') }), (tab) => becomes(tab, SELF.map(asLine).reverse()), { profile: { experience: SELF } });
add('there already: the older of two jobs at one employer is saved', dialog({ start: CARD(C, D, '06/2018', '12/2021') }), (tab) => becomes(tab, [asLine(TWICE[1]), asLine(TWICE[0])]), { profile: { experience: TWICE } });
add('there already: the site only shows the name of the employer, beside its own Edit button', dialog({ start: CARD(N, S, '03/2021'), card: '<h3>{j.company}</h3>' }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
for (const [how, gone] of [['gone', true], ['hidden', false]]) {
  add(`there already: the boxes of a closed job are ${how}`, react(`
function App() { const [jobs, setJobs] = useState(() => [blank()]), [open, setOpen] = useState(0);
  window.__answers = () => ({ jobs: jobs.map(say) });
  const set = (n) => setJobs((l) => l.map((x) => (x.id === n.id ? n : x)));
  return <form onSubmit={(e) => e.preventDefault()}><h2>Work experience</h2>{jobs.map((j, i) => <div className="job" key={j.id}><h3><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{j.title || 'New position'} {j.company && 'at ' + j.company}</button></h3>${gone ? '{open === i && <div><Fields job={j} set={set} /></div>}' : '<div style={{ display: open === i ? "block" : "none" }}><Fields job={j} set={set} /></div>'}</div>)}
    <button type="button" id="add" onClick={() => { setJobs([...jobs, blank()]); setOpen(jobs.length); }}>Add position</button></form>; }`), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
}
const DEGREES = { education: [{ school: 'Texas State University', degree: 'Master of Science', fieldOfStudy: 'Statistics', minor: '', gpa: '', location: '', startDate: '2016-08', endDate: '2018-05', current: false }, { school: 'Texas State University', degree: 'Bachelor of Science', fieldOfStudy: 'Mathematics', minor: '', gpa: '', location: '', startDate: '2012-08', endDate: '2016-05', current: false }] };
add('there already: two degrees of one school', react(`
function App() { const [list, setList] = useState([]), [d, setD] = useState(null);
  window.__answers = () => ({ jobs: list.map((j) => j.company + ' / ' + j.title) });
  return <form onSubmit={(e) => e.preventDefault()}><h2>Education</h2>{list.map((j) => <div key={j.id} className="job"><b>{j.company}</b><div>{j.title}</div><button type="button">Edit</button></div>)}
    {d ? <div className="job"><Box job={d} set={setD} k="company" label="School *" required /><Box job={d} set={setD} k="title" label="Degree *" required /><button type="button" onClick={() => setD(null)}>Cancel</button><button type="button" onClick={() => { setList([...list, d]); setD(null); }}>Save</button></div>
      : <button type="button" id="add" onClick={() => setD(blank())}>Add education</button>}</form>; }`), (tab) => becomes(tab, ['Texas State University / Master of Science', 'Texas State University / Bachelor of Science']), { profile: DEGREES });

// ── Saving an entry ─────────────────────────────────────────────────────────
for (const save of ['Save', 'Add', 'Save Work Experience', 'Save this job', 'Tätigkeit speichern', 'Berufserfahrung speichern', 'Enregistrer l’expérience']) add(`saved with "${save}"`, dialog({ save }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
for (const [busy, how] of [['disabled', 'its button is greyed out'], ['words', 'its button says "Saving…"'], ['spinner', 'a wheel turns beside it'], ['', 'nothing shows it']]) {
  add(`saving takes 5 s, ${how}: the next job is added`, dialog({ wait: 5000, busy }), (tab) => becomes(tab, [NORTHWIND, CONTOSO], { ms: 16000 }));
}
add('the site refuses a job: it is listed, and the next one comes when the applicant has saved it', dialog({ refuse: '!window.__ok' }), async (tab) => {
  await sleep(500);
  const { jobs, open } = await tab.answers();
  assert.deepEqual([jobs, open], [[], NORTHWIND]);
  assert.deepEqual(await waits(tab), ['1 more job to add: Save the open job. Then the next one is added.']);
  await tab.page.evaluate(() => { window.__ok = true; });
  await press(tab, '#save');
  await becomes(tab, [NORTHWIND, CONTOSO], { ms: 9000 });
  assert.deepEqual(await waits(tab), []);
});
add('a required question in the job that only the applicant can answer', dialog({ extra: '<div className="field"><label htmlFor="why">Reason for leaving *</label><input id="why" required value={d.why ?? ""} onChange={(e) => setD({ ...d, why: e.target.value })} /></div>', refuse: '!d.why' }), async (tab) => {
  assert.deepEqual((await tab.answers()).jobs, []);
  assert.ok((await waits(tab)).includes('1 more job to add: Save the open job. Then the next one is added.'), JSON.stringify(await waits(tab)));
  await tab.page.type('#why', 'More data');
  await press(tab, '#save');
  await poll(async () => (await tab.answers()).open === CONTOSO, 9000);
  const { jobs, open } = await tab.answers();
  assert.deepEqual([jobs, open], [[NORTHWIND], CONTOSO]);
});
add('the job they still have, and the site wants an end date: listed, not saved', dialog({ end: true, refuse: '!d.to' }), async (tab) => {
  const { jobs, open } = await tab.answers();
  assert.deepEqual([jobs, open], [[], NORTHWIND]);
  assert.ok((await waits(tab)).some((t) => t === 'End date: Your present job has no end date. What does this site want here?'), JSON.stringify(await waits(tab)));
  await tab.page.type('[id^=to]', '12/2026');
  await press(tab, '#save');
  await becomes(tab, [`${NORTHWIND}12/2026`, CONTOSO], { ms: 9000 });
});

// ── One set of boxes for all jobs ───────────────────────────────────────────
for (const say of ['Add', 'Add job', 'Add to list', 'Save and add another']) {
  for (const guard of [true, false]) add(`one form for all jobs, "${say}"${guard ? '' : ', never greyed out'}: the last one is added as well`, shared({ add: say, guard }), (tab) => becomes(tab, [NORTHWIND, CONTOSO]));
}
add('one form for all jobs, and only one job in the profile', shared({ add: 'Add to list' }), (tab) => becomes(tab, [asLine(ONE.profile.experience[0])]), ONE);
add('one form for all jobs, one job, a button that says nothing more than "Add": listed', shared({ add: 'Add' }), async (tab) => {
  const { jobs, typed } = await tab.answers();
  if (jobs.length) return assert.deepEqual(jobs, [CONTOSO]);
  assert.equal(typed, CONTOSO);
  assert.equal((await waits(tab)).length, 1, JSON.stringify(await waits(tab)));
}, ONE);
add('blocks of boxes and one job: nothing more is added, and nothing is asked', inline({ add: 'Add job' }), async (tab) => { await becomes(tab, [CONTOSO]); assert.deepEqual(await waits(tab), []); }, ONE);

// ── More jobs than the page takes, or the same ones twice ───────────────────
add('the page takes three jobs, the profile has six: that is said', inline({ max: 3 }), async (tab) => {
  await becomes(tab, many(3).experience.map(asLine));
  assert.deepEqual(await waits(tab), ['3 more jobs in your profile: This page takes no more than 3.']);
}, { profile: many(6) });
/** The site reads the resume, and adds the jobs it found to those that are there. */
const reads = (ms, sign) => react(`
function App() { const [jobs, setJobs] = useState(() => [blank()]), [file, setFile] = useState(''), [busy, setBusy] = useState(false), [n, setN] = useState('');
  window.__answers = () => ({ jobs: jobs.filter((j) => j.company).map((j) => j.company), n, read: !!file && !busy });
  const set = (n) => setJobs((l) => l.map((x) => (x.id === n.id ? n : x)));
  const take = (e) => { const f = e.target.files[0]; if (!f) return; setFile(f.name); setBusy(true); setTimeout(() => { setBusy(false); setJobs((l) => [...l.filter((j) => j.company), blank({ company: '${N}', title: '${S}', from: '03/2021' }), blank({ company: '${C}', title: '${D}', from: '06/2018', to: '02/2021' })]); }, ${ms}); };
  return <form onSubmit={(e) => e.preventDefault()}><div className="field"><label htmlFor="r">Resume *</label>{file ? <span>{file} ${sign}</span> : <input type="file" id="r" onChange={take} />}</div><div className="field"><label htmlFor="fn">First name *</label><input id="fn" value={n} onChange={(e) => setN(e.target.value)} /></div>
    <h2>Work experience</h2>{jobs.map((j, i) => <div className="job" key={j.id}><h3>Job {i + 1}</h3><Fields job={j} set={set} /></div>)}<button type="button" id="add" onClick={() => setJobs([...jobs, blank()])}>Add another job</button></form>; }`);
for (const [how, sign] of [['says "Reading your resume…"', "{busy && 'Reading your resume…'}"], ['shows a wheel', '{busy && <i className="spinner" role="progressbar" />}']]) {
  add(`the site ${how} for 6 s, then adds the jobs itself: they are there once`, reads(6000, sign), async (tab) => {
    assert.equal((await tab.answers()).n, 'Jordan', 'the other questions don’t wait');
    assert.ok(await poll(async () => (await tab.answers()).read, 9000), 'the site has read the resume');
    await becomes(tab, [N, C], { ms: 12000, stays: 3500 });
  });
}
add('the site adds the jobs itself, and nothing announced it: the doubles are named', reads(5000, ''), async (tab) => {
  assert.ok(await poll(async () => (await tab.answers()).read, 9000), 'the site has read the resume');
  await sleep(1500);
  await tab.settle();
  assert.deepEqual((await tab.answers()).jobs, [N, C, N, C]);
  assert.deepEqual(await waits(tab), [`${N}: This job is here twice. Delete one of the two.`, `${C}: This job is here twice. Delete one of the two.`]);
});

// ── Deleted by the applicant ────────────────────────────────────────────────
const ICON = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="black" /></svg>', bin = (inner, attrs = '') => `<button type="button" className="x" ${attrs} onClick={() => drop(j)}>${inner}</button>`;
for (const [how, button] of [['"Remove"', bin('Remove')], ['a cross', bin('×')], ['an icon without a name', bin(ICON)], ['the picture of a bin', bin('<i className="fa fa-trash" />')]]) {
  for (const nth of [0, 1]) {
    add(`the ${nth ? 'second' : 'first'} job is deleted with ${how}: it doesn’t come back`, inline({ remove: button }), async (tab) => {
      await becomes(tab, [NORTHWIND, CONTOSO], { stays: 300 });
      await press(tab, '.x', nth);
      await sleep(3500);
      const left = [NORTHWIND, CONTOSO].filter((_, i) => i !== nth);
      assert.deepEqual((await tab.answers()).jobs, left);
      await tab.fill();
      assert.deepEqual((await tab.answers()).jobs, left, 'after Autofill was pressed again');
    });
  }
}
add('a job that is only folded up with an arrow counts as there', inline({ remove: `<button type="button" className="x" onClick={() => set({ ...j, closed: !j.closed })}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" stroke="black" fill="none" /></svg></button>` }), async (tab) => {
  await becomes(tab, [NORTHWIND, CONTOSO], { stays: 300 });
  await press(tab, '.x', 1);
  await sleep(2500);
  await tab.fill();
  assert.deepEqual((await tab.answers()).jobs, [NORTHWIND, CONTOSO]);
  await press(tab, '.x', 1);
  await sleep(1500);
  assert.deepEqual((await tab.answers()).jobs, [NORTHWIND, CONTOSO]);
});

// ── They write an entry themselves ──────────────────────────────────────────
/** A long form, so that the applicant adds an entry while it is being filled. */
const LONG = ['First name', 'Last name', 'Email', 'Phone', 'Website', 'LinkedIn profile', 'City', 'ZIP code', 'Desired salary (USD)', 'Notice period', 'Street address', 'State'].map((l, i) => box(l, `me${i}`)).join('') + [1, 2, 3, 4, 5, 6].map((i) => box(`Project ${i}: what did you build?`, `free${i}`)).join('');
const JOB = [['company', 'Company'], ['title', 'Job title'], ['from', 'Start date (MM/YYYY)'], ['to', 'End date (MM/YYYY)'], ['desc', 'Description']], [CO, TI, ...REST] = JOB;
const SCHOOL = [['school', 'School'], ['degree', 'Degree'], ['field', 'Field of study'], ['from', 'Start date (MM/YYYY)'], ['to', 'End date (MM/YYYY)']];
const byHand = (heading, boxes) => htmlPage(`<h1>Data Analyst at Acme</h1><form>${LONG}<section><h2>${heading}</h2><div id="list"></div><button type="button" id="add">+ Add ${heading.toLowerCase()}</button></section></form>
<script>let n = 0; document.getElementById('add').onclick = () => { const i = n++, d = document.createElement('div'); d.className = 'entry'; d.innerHTML = ${JSON.stringify(boxes)}.map(([k, l]) => '<div class="field"><label for="' + k + i + '">' + l + '</label><input id="' + k + i + '" name="' + k + i + '"></div>').join(''); document.getElementById('list').append(d); };</script>`);
const entry = (tab, boxes, i = 0) => tab.page.evaluate((ids) => ids.map((id) => document.getElementById(id).value), boxes.map(([k]) => k + i));
/** They press "+ Add" and write into its boxes: [[box, text, pause, over what is there, what stands in the entry then], …]; the same box twice goes on where it stopped. Then they leave it. */
const write = (what, heading, boxes, steps, wanted, more) => add(`written by hand: ${what}`, byHand(heading, boxes), async (tab) => {
  const { page } = tab, running = tab.fill();
  await press(tab, '#add');
  let last = '';
  for (const [k, text, pause = 0, all = false, seen] of steps) {
    if (k !== last || all) await page.click(`#${k}0`, { count: all ? 3 : 1 });
    await page.keyboard.type(text, { delay: 90 });
    await sleep(pause);
    if (seen) assert.deepEqual(await entry(tab, boxes), seen, `after ${k} and ${pause / 1000} s`);
    last = k;
  }
  await page.click('h1');
  await running;
  await sleep(4500);
  await tab.settle();
  assert.deepEqual(await entry(tab, boxes), wanted);
}, { fill: false, ...more });
write('"Contoso", a pause, " Health Group"', 'Work experience', JOB, [['company', 'Contoso', 1600], ['company', ' Health Group']], ['Contoso Health Group', '', '', '', '']);
write('the name of a job in the profile: the rest is filled in', 'Work experience', JOB, [['company', 'Contoso', 1600], ['company', ' Retail']], [C, D, '06/2018', '02/2021', 'Owned weekly sales reporting and A/B test analysis.']);
write('"Austin", a pause, " Community College"', 'Education', SCHOOL, [['school', 'Austin', 1600], ['school', ' Community College']], ['Austin Community College', '', '', '', '']);
write('title first: the exact title counts before a part of one', 'Work experience', [TI, CO, ...REST], [['title', D, 300]], [D, C, '06/2018', '02/2021', 'Owned weekly sales reporting and A/B test analysis.']);
write('title first, then an employer that is not in the profile: what was filled in beside the title goes again', 'Work experience', [TI, CO, ...REST], [['title', D, 200], ['desc', '', 2500, false, [D, C, '06/2018', '02/2021', '']], ['company', 'Fabrikam', 0, true]], [D, 'Fabrikam', '', '', '']);
write('they come back to the name and write on: what was filled in beside it goes again', 'Work experience', JOB, [['company', 'Contoso', 100], ['desc', '', 2500, false, ['Contoso', D, '06/2018', '02/2021', '']], ['company', 'Contoso Health Group', 0, true]], ['Contoso Health Group', '', '', '', '']);

// ── Languages, and rows that are there already ──────────────────────────────
const LEVELS = ['Basic', 'Conversational', 'Fluent', 'Native'];
const languages = (start) => react(`
function App() { const [rows, setRows] = useState(() => ${start}.map((l, i) => ({ id: i, l, p: '' })));
  window.__answers = () => ({ jobs: rows.map((r) => r.l + ' / ' + r.p) });
  const on = (r, k) => (e) => setRows((l) => l.map((x) => (x.id === r.id ? { ...x, [k]: e.target.value } : x)));
  return <form onSubmit={(e) => e.preventDefault()}><h2>Languages</h2>{rows.map((r) => <div className="job" key={r.id}><div><label htmlFor={'l' + r.id}>Language</label><input id={'l' + r.id} value={r.l} onChange={on(r, 'l')} /></div>
    <div><label htmlFor={'p' + r.id}>Proficiency</label><select id={'p' + r.id} value={r.p} onChange={on(r, 'p')}><option value="">Select…</option>${LEVELS.map((o) => `<option>${o}</option>`).join('')}</select></div><button type="button" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>Remove</button></div>)}
    <button type="button" id="add" onClick={() => setRows([...rows, { id: rows.length, l: '', p: '' }])}>Add another language</button></form>; }`);
add('languages: the second one is added', languages("['']"), (tab) => becomes(tab, ['English / Native', 'Spanish / Conversational']));
add('languages: Spanish is there already, without its level', languages("['Spanish', '']"), (tab) => becomes(tab, ['Spanish / Conversational', 'English / Native']));
add('languages: no row is there, none is asked for', languages('[]'), (tab) => becomes(tab, []));
const TABLE = (cells) => htmlPage(`<h1>Apply</h1><form>${box('First name', 'fn')}<h2>Employment history</h2><table><thead><tr>${cells.map(([h]) => `<th>${h}</th>`).join('')}</tr></thead><tbody id="rows">${[1, 2].map((n) => `<tr>${cells.map(([h, k]) => `<td><input name="${k}${n}" aria-label="${h}, Row ${n}"></td>`).join('')}</tr>`).join('')}</tbody></table>
  <button type="button" id="add">Add another job</button></form><script>let n = 2; document.getElementById('add').onclick = () => { n++; document.getElementById('rows').insertAdjacentHTML('beforeend', ${JSON.stringify(`<tr>${cells.map(([h, k]) => `<td><input name="${k}N" aria-label="${h}, Row N"></td>`).join('')}</tr>`)}.replaceAll('N"', n + '"').replaceAll('Row N', 'Row ' + n)); };
  window.__answers = () => ({ rows: document.querySelectorAll('#rows tr').length });</script>`);
add('a table with empty rows that nobody could read: "Add" isn’t pressed', TABLE([['Shift and station', 'a'], ['Foreman on duty', 'b']]), async (tab) => { await sleep(1500); assert.equal((await tab.answers()).rows, 2); });

lanes('entries', tests, { timeout: 90000 });
