import { appPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * CATS careers form (<company>.catsone.com/careers/<n>/jobs/<id>/apply), a React page.
 * Labels, names, class names and options of the first block come from a live posting,
 * the behaviour from the page's public script:
 *  - boxes are uncontrolled (<input defaultValue>), the browser posts the form;
 *  - a file can be dropped on the dashed area as well, as long as none is on its way;
 *  - choosing a file empties the file box, sends the file to /portals/_upload?parse=true
 *    and shows a progress bar. When the upload worked, the SAME file box stays (hidden,
 *    class "file-input-hidden") but loses its `name`; two hidden boxes carry the file;
 *  - what the server read from the resume is put into the matching boxes by replacing
 *    those boxes with new ones that start on the read value;
 *  - "Add more history" adds a job; there is none at first;
 *  - veteran (VEVRAA) and disability (CC-305) blocks: a heading, a text, then a fieldset
 *    whose hidden legend says "Self-identification answer".
 * Invented: company, names of the boxes, the server's replies, option wording of the two
 * government forms (their usual texts, shortened). Left out: hCaptcha, page breaks.
 * One deliberate difference: after SIX uploads the page ignores further files, so that a
 * test can end. The real page has no limit.
 */
const APP = (extra) => `
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const CLEARANCE = [['518603', 'Unknown'], ['340351', 'None'], ['340354', 'Public Trust'], ['340360', 'Secret'], ['340363', 'Top Secret'], ['340366', 'TS/SCI'], ['340369', 'TS/SCI w/ Poly'], ['993929', 'Ineligible'], ['993932', 'Want A Clearance (Likely Eligible)']];
const VETERAN = [['1', 'I identify as one or more of the classifications of protected veteran listed above'], ['2', 'I am not a protected veteran'], ['3', 'I do not wish to answer']];
const DISABILITY = [['1', 'Yes, I have a disability, or have had one in the past'], ['2', 'No, I do not have a disability and have not had one in the past'], ['3', 'I do not want to answer']];
const FIELDS = [
  { name: 'nnfp9rm2e', type: 'file', mapping: 'resume', question: 'Upload Resume', required: true },
  { name: 'akdbzuxht7', mapping: 'firstname', question: 'First Name', required: true }, { name: '3so1keamsm9', mapping: 'lastname', question: 'Last Name', required: true }, { name: 'mpqbadn0b1', mapping: 'email', question: 'Email', required: true },
  { name: 'pm2d7xaj52a', type: 'select', question: 'Active US Clearance', required: true, options: CLEARANCE, comment: 'Please indicate whether you have an active U.S. Government security clearance.' },
  { name: '1k8w1g39deb', type: 'textarea', mapping: 'street', question: 'Address' }, { name: 'dbull6n3a', mapping: 'city', question: 'City' }, { name: '3kk4z8kooui', mapping: 'state', question: 'State' }, { name: '4g8aok4xsra', mapping: 'zip', question: 'Zip Code', required: true },
  { name: 'spm4mep10n', mapping: 'phone', question: 'Phone', required: true, sms: true }, { name: 'd06s9yts7g4', question: 'Best Time To Call' }, { name: '48qqzaa0pht', format: 'date', question: 'Date Available' }, { name: '686ls4n8lg6', question: 'Social Media' },
  ...(${extra} ? [{ name: 'wh7n2k9qpd', type: 'workhistory', question: 'Work History' }] : []),
  { name: 'xag7kzgz0fh', type: 'checkbox', question: 'Email opt in', required: true, comment: 'By registering you also acknowledge that you may receive messages promoting job openings and positions.' },
  ...(${extra} ? [{ name: 'vv3m8x1rta', type: 'vevraa', options: VETERAN }, { name: 'ds5p0c4wzk', type: '503', options: DISABILITY }] : []),
];
const register = (n, sub, idx) => { const name = n + (idx ? '[' + idx + ']' : '') + (sub ? '--' + sub : ''), f = FIELDS.find((x) => x.name === n); return { name, id: name, 'data-name': n, 'data-field': sub ?? '', 'data-idx': idx ?? '', ...(f.required && { required: true }) }; };
const Label = ({ f }) => <>{f.question} {f.required && <span>*</span>}</>;
window.__uploads = 0;
const send = (file, progress, signal) => new Promise((ok, no) => {
  const r = new XMLHttpRequest();
  r.upload.addEventListener('progress', (e) => { if (e.lengthComputable) progress(Math.round(e.loaded * 100 / e.total)); });
  r.onload = () => (r.status >= 200 && r.status < 300 ? ok(JSON.parse(r.responseText)) : no(new Error('Upload failed')));
  r.onerror = () => no(new Error()); signal.addEventListener('abort', () => { r.abort(); no(new DOMException('', 'AbortError')); });
  r.open('POST', '/portals/_upload?parse=true'); r.setRequestHeader('Content-Type', file.type); r.setRequestHeader('X-File-Name', encodeURIComponent(file.name)); r.send(file);
});

function Upload({ f, onParse }) {
  const [state, setState] = useState('idle'), [done, setDone] = useState(null), [pct, setPct] = useState(0), [error, setError] = useState('');
  const abort = useRef(null), box = useRef(null), reg = register(f.name, 'file'), open = state === 'idle' || state === 'error';
  const reset = () => { abort.current?.abort(); abort.current = null; setState('idle'); setError(''); setDone(null); setPct(0); if (box.current) box.current.value = ''; };
  const change = async (e) => {
    const file = e.target.files?.[0]; if (!file || window.__uploads >= 6) return;
    window.__uploads++; reset(); setState('uploading'); abort.current = new AbortController();
    try { const r = await send(file, setPct, abort.current.signal); if (r.parse) onParse(r.parse); setDone(r.file); setState('success'); }
    catch (err) { if (err.name === 'AbortError') return; setState('error'); setError('Failed to upload file. Please try again.'); } finally { abort.current = null; }
  };
  const hold = (e) => { e.preventDefault(); e.stopPropagation(); };
  return <div className="form-group">{done && <><input type="hidden" {...register(f.name, 'ref')} value={done.id} /><input type="hidden" {...register(f.name, 'name')} value={done.name} /></>}
    <label className="form-label" htmlFor={reg.id}><Label f={f} /></label>
    <div className={'file-input-container ' + (done ? 'has-file' : '')} {...(open && { onDragEnter: hold, onDragLeave: hold, onDragOver: hold, onDrop: (e) => { hold(e); if (e.dataTransfer.files.length) change({ target: { files: [e.dataTransfer.files[0]] } }); } })}><input ref={box} type="file" className={open ? 'file-input-overlay' : 'file-input-hidden'} onChange={change} disabled={state === 'uploading'} aria-busy={state === 'uploading'} {...(done ? {} : reg)} id={reg.id} />
      {open && <div className="file-dropzone"><p className="file-dropzone-text">Drop files here, paste or <span className="file-dropzone-browse">browse</span></p></div>}
      {state === 'uploading' && <div className="file-upload-progress"><progress value={pct} max={100} /><span>{pct}%</span><button type="button" aria-label="Cancel upload" onClick={reset}>x</button></div>}
      {done && <div className="file-upload-complete"><span className="file-upload-complete-name">{done.name}</span><button type="button" className="file-remove-btn" aria-label="Remove file" onClick={reset}>Remove</button></div>}</div>
    {state === 'error' && <div className="upload-error">{error}</div>}</div>;
}
const JOB = [['title', 'Job Title'], ['company', 'Company Name'], ['locationCity', 'City'], ['locationState', 'State'], ['supervisorName', 'Supervisor Name'], ['supervisorPhone', 'Supervisor Phone', 'tel'], ['startDate', 'Start Date', 'date'], ['endDate', 'End Date', 'date'], ['description', 'Summary', 'textarea'], ['reasonForLeaving', 'Reason for leaving', 'textarea']];
function History({ f }) {
  const [rows, setRows] = useState([]);
  return <fieldset className="form-group form-group-entries"><legend className="form-label"><Label f={f} /></legend>
    {rows.map((idx, i) => <fieldset key={idx} className="form-entry"><legend className="sr-only">Job {i + 1}</legend>{JOB.map(([sub, t, type]) => { const r = register(f.name, sub, idx); return <div key={sub} className="form-sub-group"><label className="form-label" htmlFor={r.id}>{t}</label>{type === 'textarea' ? <textarea {...r} /> : <input type={type ?? 'text'} {...r} />}</div>; })}<button type="button" onClick={() => setRows((old) => old.filter((x) => x !== idx))}>Remove</button></fieldset>)}
    <div className="form-entry-actions"><button type="button" className="add-entry" onClick={() => setRows((old) => [...old, Math.random().toString(36).substring(2, 15)])}>Add more history</button></div></fieldset>;
}
const Choice = ({ f }) => f.options.map(([v, t]) => <label key={v} className="form-option"><input type="radio" value={v} {...register(f.name)} id={f.name + '-' + v} />{t}</label>);
function Field({ f, value }) {
  if (f.type === 'workhistory') return <History f={f} />;
  if (f.type === 'vevraa') return <div className="form-vevraa"><h2 className="form-vevraa-title">Invitation to Self-Identify as a Veteran</h2><section><p>This employer is a Government contractor subject to the Vietnam Era Veterans' Readjustment Assistance Act of 1974, as amended.</p></section><fieldset className="form-choice-group"><legend className="sr-only">Self-identification answer</legend><Choice f={f} /></fieldset></div>;
  if (f.type === '503') return <div className="form-503"><h2 className="form-503-title">Voluntary Self-Identification of Disability</h2><section><p>We are a federal contractor or subcontractor required by law to provide equal employment opportunity to qualified people with disabilities.</p></section><section className="answers"><p><u>Please check one of the boxes below:</u></p><fieldset className="form-choice-group"><legend className="sr-only">Disability self-identification answer</legend><Choice f={f} /></fieldset></section></div>;
  if (f.type === 'checkbox') return <div className="form-group"><label className="form-label"><input type="checkbox" value="true" {...register(f.name)} /><Label f={f} /></label><div className="field-comment">{f.comment}</div></div>;
  return <div className="form-group"><label className="form-label" htmlFor={f.name}><Label f={f} /></label>
    {f.type === 'select' ? <select defaultValue={value} {...register(f.name)}><option value="" />{f.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select> : f.type === 'textarea' ? <textarea defaultValue={value} {...register(f.name)} /> : <input type={f.format ?? 'text'} defaultValue={value} {...register(f.name)} />}
    {f.sms ? <div className="field-comment"><div className="sms-opt-in-cta"><input type="checkbox" name="_sms_notifications_opt_in" id="_sms_notifications_opt_in" value="true" /><label className="form-label" htmlFor="_sms_notifications_opt_in">I would like to receive updates about my application sent to my mobile number. Message and data rates may apply.</label></div></div> : f.comment && <div className="field-comment">{f.comment}</div>}</div>;
}
function App() {
  const [rev, setRev] = useState({ n: 0, keys: {}, values: {} });
  const onParse = (p) => setRev((old) => { const n = old.n + 1, values = {}, keys = { ...old.keys }; for (const f of FIELDS) if (f.mapping && p[f.mapping]) { values[f.name] = p[f.mapping]; keys[f.name] = f.name + '-' + n; } return { n, keys, values }; });
  return <main><h1>Data Analyst</h1><form method="post" id="application" encType="multipart/form-data" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}><div className="break-field"><legend className="form-header-title">* - indicates a required field</legend></div>
    {FIELDS.map((f) => (f.type === 'file' ? <Upload key={f.name} f={f} onParse={onParse} /> : <Field key={rev.keys[f.name] ?? f.name} f={f} value={rev.values[f.name] ?? ''} />))}<button className="btn" type="submit">Submit Application</button></form></main>;
}
const KEYS = { akdbzuxht7: 'first', '3so1keamsm9': 'last', mpqbadn0b1: 'email', pm2d7xaj52a: 'clearance', '1k8w1g39deb': 'address', dbull6n3a: 'city', '3kk4z8kooui': 'state', '4g8aok4xsra': 'zip', spm4mep10n: 'phone', d06s9yts7g4: 'bestTime', '48qqzaa0pht': 'available', '686ls4n8lg6': 'social', xag7kzgz0fh: 'emailOptIn', _sms_notifications_opt_in: 'smsOptIn', 'nnfp9rm2e--name': 'resume', vv3m8x1rta: 'veteran', ds5p0c4wzk: 'disability' };
window.__answers = () => {
  const form = new FormData(document.querySelector('#application')), out = { uploads: window.__uploads };
  for (const [name, key] of Object.entries(KEYS)) out[key] = form.get(name) ?? '';
  const say = (list, v) => list.find(([x]) => x === v)?.[1] ?? ''; out.clearance = say(CLEARANCE, out.clearance); out.veteran = say(VETERAN, out.veteran); out.disability = say(DISABILITY, out.disability);
  [...document.querySelectorAll('.form-entry')].forEach((row, i) => { for (const el of row.querySelectorAll('input, textarea')) out['job' + (i + 1) + '.' + el.dataset.field] = el.value; });
  return out;
};
createRoot(document.getElementById('root')).render(<App />);`;

const LINK = 'https://www.linkedin.com/in/jordan-testwell-example';
const expect = {
  uploads: 1, resume: 'Jordan_Testwell_Resume.pdf', first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', clearance: 'None', address: /^1200 Barton Springs Rd,? (Apt|Unit|#) ?4B$/i, city: 'Austin', state: /^(TX|Texas)$/, zip: '78704', phone: /^\(?512\)?[ -]?555-?0143$/, available: '2027-03-15', social: (v) => v === '' || v === LINK,
};
const EXTRA = { veteran: 'I am not a protected veteran', disability: /^No, I do not have a disability/, 'job1.title': 'Senior Data Analyst', 'job1.company': 'Northwind Analytics', 'job1.locationCity': 'Austin', 'job1.locationState': /^(TX|Texas)$/, 'job1.startDate': /^2021-03/, 'job1.description': 'Built dashboards and forecasting models for the retail team.' };
const blank = ['bestTime', 'emailOptIn', 'smsOptIn'];
const upload = (reply) => ({ '/portals/_upload': () => ({ delay: 600, ...reply }) });
const WORKS = upload({ type: 'application/json', body: JSON.stringify({ file: { id: 'f81c', name: 'Jordan_Testwell_Resume.pdf' }, parse: { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '512-555-0143' } }) });
const HEAD = '<style>body{font:15px Arial;margin:0}main{max-width:640px;margin:20px auto}.form-group,.form-sub-group{margin:0 0 14px}.form-label{display:block;font-weight:700}.file-input-container{position:relative;border:1px dashed #888;padding:18px}.file-input-overlay{position:absolute;inset:0;width:100%;height:100%;opacity:0;z-index:2}.file-input-hidden{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0}.sr-only{border:0;clip:rect(0,0,0,0);height:1px;margin:-1px;overflow:hidden;padding:0;position:absolute;width:1px}.form-option{display:block;margin:6px 0}</style>';

const make = (name, { extra = false, works = true } = {}) => ({
  name, url: 'https://haldengrid.catsone.com/careers/4711/jobs/16600001-Data-Analyst/apply',
  page: () => appPage(APP(extra), { title: 'Apply to Data Analyst', head: HEAD }),
  routes: works ? WORKS : upload({ status: 500, body: 'error' }),
  expect: { ...expect, ...(extra && EXTRA), ...(works ? {} : { resume: '' }) },
  blank: extra ? [...blank, 'job1.endDate', 'job1.supervisorName', 'job1.supervisorPhone', 'job1.reasonForLeaving'] : blank,
  ...(extra && { before: (tab) => tab.page.click('.add-entry') }),
  ...(!works && {
    async steps(tab, { problems }) {
      const { uploads, attention } = await tab.summary(), box = uploads.find((u) => u.kind === 'resume');
      if (box?.done) problems.push(`assistant: says the resume is attached, but the page says "Failed to upload file" and the required box is empty (needs you: ${JSON.stringify(attention)})`);
    },
  }),
  async human(page) {
    await pickResume(page, '#nnfp9rm2e--file');
    await page.waitForSelector(works ? '.file-upload-complete' : '.upload-error');
    const put = async (label, text, scope = '#application') => {
      const id = await page.evaluate((s, l) => [...document.querySelectorAll(`${s} label`)].find((x) => x.textContent.replace('*', '').trim() === l).htmlFor, scope, label);
      const at = `[id="${id}"]`; await page.click(at, { count: 3 }); await page.type(at, text);
    };
    for (const [l, t] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email', 'jordan.testwell@example.com'], ['Address', '1200 Barton Springs Rd, Apt 4B'], ['City', 'Austin'], ['State', 'Texas'], ['Zip Code', '78704'], ['Phone', '5125550143']]) await put(l, t);
    await page.select('#pm2d7xaj52a', '340351');
    const date = async (at, text) => { await page.click(at, { offset: { x: 12, y: 10 } }); await page.keyboard.type(text); };
    await date('[id="48qqzaa0pht"]', '03152027');
    if (!extra) return;
    await page.click('.add-entry'); await page.waitForSelector('.form-entry');
    for (const [l, t] of [['Job Title', 'Senior Data Analyst'], ['Company Name', 'Northwind Analytics'], ['City', 'Austin'], ['State', 'TX'], ['Summary', 'Built dashboards and forecasting models for the retail team.']]) await put(l, t, '.form-entry');
    await date('.form-entry [data-field=startDate]', '03012021');
    await page.click('#vv3m8x1rta-2'); await page.click('#ds5p0c4wzk-2');
  },
});

export default [
  make('CATS — live question set, the upload works: the resume must be sent once'),
  make('CATS — the site refuses the upload', { works: false }),
  make('CATS — work history row opened by the applicant, veteran and disability blocks', { extra: true }),
];
