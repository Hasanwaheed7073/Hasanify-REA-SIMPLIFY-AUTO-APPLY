/**
 * Tally (tally.so/r/<id>). Markup read on four live forms; the behaviour of the phone box was tried out by keyboard on one.
 *
 *  • React keeps the answers; nothing has a name. A question is an <h3 id="label_…"> in one block, its box stands in the
 *    next block and points back to it (aria-labelledby). Classes are generated, only "tally-…" ones have a meaning.
 *  • The phone box is <input type="tel" role="combobox" aria-haspopup="listbox">. On focus the calling code of the visitor's
 *    country appears in it (+92, Pakistan), with a mask "___ _______" drawn beside it in two <span>s. Only digits count: a
 *    number without "+" belongs to the present country (+92 51 25550143), "+1 512-555-0143" in one go is understood. Once
 *    the box was emptied by hand only "+" is left, and "5125550143" becomes a number in Peru.
 *  • Behind the flag button (there only when the box holds something) is a list of countries.
 *  • Uploads are react-dropzone; the chosen file is sent right away.
 *  • "Next" takes the whole page away and draws the next one. The employer's name stands only in the title of the form.
 *  • From memory: what choosing a country does to the number, how an uploaded file is shown, the thank-you page.
 */
import { appPage } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const pages = [[
  { id: 'e6f1a0c2', key: 'name', q: 'Full name', ph: 'Your full name', req: 1 }, { id: '5cae8b11', key: 'email', t: 'email', q: 'Email', ph: 'name@example.com', req: 1 }, { id: '9d17f1ce', key: 'phone', t: 'phone', q: 'Phone number', ph: '+1234567890', req: 1 },
  { id: 'ad4ff263', key: 'linkedin', t: 'link', q: 'LinkedIn profile link', req: 1 }, { id: '6fcf5d74', key: 'resume', t: 'file', q: 'Upload your CV (PDF only)', req: 1 },
  { id: '6ad41d61', key: 'role', t: 'choice', q: 'Which role are you applying for?', options: ['Backend Engineer', 'Creator Partnerships Lead', 'Video Editor', 'Other role'], req: 1 },
  { id: 'eb7162df', key: 'place', q: 'City and state', req: 1 }, { id: '7866e0b6', key: 'notice', q: 'What is your notice period?', ph: 'e.g., 2 weeks, immediate', req: 1 },
], [
  { id: 'c1d0e7aa', key: 'authorized', t: 'choice', q: 'Are you authorized to work in the United States?', options: ['Yes', 'No'], req: 1 }, { id: 'c2d0e7ab', key: 'sponsorship', t: 'choice', q: 'Will you need visa sponsorship now or in the future?', options: ['Yes', 'No'], req: 1 },
  { id: 'c3d0e7ac', key: 'source', t: 'boxes', q: 'How did you hear about us?', options: ['LinkedIn', 'X (Twitter)', 'A friend', 'Other'] }, { id: 'c4d0e7ad', key: 'why', t: 'textarea', q: 'Why do you want to work with us?', req: 1 },
]];
const app = `import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import { useDropzone } from 'react-dropzone'; import { AsYouType, isValidPhoneNumber } from 'libphonenumber-js';
const PAGES = ${JSON.stringify(pages)}, sent = {};
const write = (d) => (!d ? '+' : /^1\\d{10}$/.test(d) ? '+1 ' + d.slice(1, 4) + '-' + d.slice(4, 7) + '-' + d.slice(7) : new AsYouType().input('+' + d));
const LANDS = [['US', 'United States of America', '1'], ['CA', 'Canada', '1'], ['PK', 'Pakistan', '92'], ['PE', 'Peru', '51'], ['GB', 'United Kingdom', '44']];
const Block = ({ kind, children }) => <div className={'sc-23bff209-6 dJkTVQ tally-block tally-block-' + kind}>{children}</div>;
const Title = ({ f }) => <Block kind="title"><div className="sc-c6d5bdd9-0"><div className="sc-c6d5bdd9-1 cEDhvG title-content"><h3 id={'label_' + f.id} className="sc-c6d5bdd9-2 iquDOF">{f.q}</h3>{f.req && <div aria-hidden="true" className="sc-e3e82704-0 kXmGUY tally-required-indicator"><span>*</span><div className="sc-1f034be0-0 fHSBVH tooltip"><span>Required</span></div></div>}</div></div></Block>;
const Box = ({ children }) => <div className="sc-a5c04a2b-0 bKkWLQ"><div className="sc-d6793100-3 sc-a5c04a2b-1 hmnNVt">{children}</div></div>;
const said = (f) => ({ id: f.id, placeholder: f.ph, required: !!f.req, 'aria-labelledby': 'label_' + f.id, 'aria-required': !!f.req, className: 'sc-aa0c898d-0 hMRNo' });
function Phone({ f, v, put }) {
  const [bad, setBad] = useState(false), [open, setOpen] = useState(false), [here, setHere] = useState(false), [code, setCode] = useState('92'), d = v.replace(/\\D/g, '');
  const change = (raw) => { const digits = raw.replace(/\\D/g, ''); if (!digits) setCode(''); const all = digits && !raw.includes('+') && code ? code + digits : digits, land = LANDS.find((l) => all.startsWith(l[2])); if (land) setCode(land[2]); put(write(all)); };
  return <Block kind="input-phone-number"><Box><div className="sc-aa6a0f03-1 ikMIpv"><input {...said(f)} autoComplete="tel" type="tel" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-invalid={bad} value={v} onFocus={() => { setHere(true); if (!v && code) put('+' + code); }} onChange={(e) => change(e.target.value)} onBlur={() => { setHere(false); if (d.length < 3) put(''); setBad(d.length > 2 && !isValidPhoneNumber('+' + d)); }} />
    {here && <div className="sc-aa6a0f03-5 mask"><span>{v}</span><span>{'___ _______'.slice(Math.max(0, v.length - 3))}</span></div>}
    {v && <button type="button" aria-label="Country" aria-haspopup="listbox" aria-expanded={open} className="sc-aa6a0f03-0 qzQlA" onClick={() => setOpen(!open)}><span className="sc-be09e144-0 irySTK flag"><img alt={(LANDS.find((l) => l[2] === code)?.[0] ?? '') + ' flag'} width="20" height="14" src="data:image/gif;base64,R0lGODlhAQABAIAAAGaZzAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==" /></span></button>}
    {open && <><div className="sc-3c80356f-2 gUeDxq tally-context-menu-overlay" onClick={() => setOpen(false)} /><div className="sc-3c80356f-0 jjYRPJ tally-context-menu" aria-hidden="false"><div className="sc-3c80356f-1 gZtRHW"><div role="listbox" aria-label="Country" className="sc-4fd54eb6-1 hjhMZI"><div role="presentation">{LANDS.map(([iso, n, c]) => <div key={iso} id={iso} role="option" aria-selected="false" className="sc-e94d10d0-1 kwrtSe list-item" onClick={() => { put(write(c + (code && d.startsWith(code) ? d.slice(code.length) : ''))); setCode(c); setOpen(false); document.getElementById(f.id).focus(); }}><div title={n}><span>{n}</span></div><div>+{c}</div></div>)}</div></div></div></div></>}</div>
    {bad && <div id={'error_' + f.id} className="tally-error" role="alert">Please enter a valid phone number</div>}</Box></Block>;
}
function Upload({ f, v, put }) {
  const [busy, setBusy] = useState(false), { getRootProps, getInputProps, open } = useDropzone({ maxFiles: 1, multiple: false, accept: { 'application/pdf': ['.pdf'] }, noClick: true, onDrop: async ([file]) => { if (!file) return; setBusy(true); const r = await fetch('/api/forms/w8Kq2M/files', { method: 'POST', body: file }).then((x) => x.json()); setBusy(false); put(file.name + '#' + r.id); } });
  return <Block kind="file-upload"><div className="sc-e0d80bf-0 iURTGH">{v ? <div className="sc-e0d80bf-9 uploaded"><span>{v.split('#')[0]}</span><button type="button" aria-label="Remove file" onClick={() => put('')}>×</button></div> : <div {...getRootProps({ role: 'presentation', className: 'sc-e0d80bf-1 kXlgy' })}><input {...getInputProps({ 'aria-label': 'file upload', 'aria-labelledby': 'label_' + f.id, 'aria-required': true, 'aria-invalid': false, tabIndex: 0 })} /><button type="button" tabIndex={-1} className="sc-7738f227-6 gxNarl" onClick={open}><span className="sc-7738f227-2 fbxEXd">{busy ? 'Uploading…' : 'Click to choose a file or drag here'}</span></button><div className="sc-e0d80bf-7 bqNVGU">Size limit: 10 MB</div></div>}</div></Block>;
}
function Field({ f, v, put }) {
  if (f.t === 'phone') return <Phone f={f} v={v ?? ''} put={put} />;
  if (f.t === 'file') return <Upload f={f} v={v} put={put} />;
  if (f.t === 'textarea') return <Block kind="textarea"><Box><textarea {...said(f)} value={v ?? ''} onChange={(e) => put(e.target.value)} /></Box></Block>;
  if (f.options) return <fieldset aria-labelledby={'label_' + f.id} className="sc-23bff209-1 boJXRG">{f.options.map((o, i) => { const many = f.t === 'boxes', id = (many ? 'checkbox_' : 'choice_') + f.id + '-' + i, on = many ? (v ?? []).includes(o) : v === o;
    return <Block key={o} kind={many ? 'checkbox' : 'multiple-choice-option'}><div className={(many ? 'tally-checkbox ' : 'tally-multiple-choice-option ') + (on ? (many ? 'tally-checkbox-selected' : 'tally-multiple-choice-option-selected') : '')}><div className="sc-4c216e4-2 fbQmrG">{!many && <div className="sc-ca1b42d0-0 ixLeNV tally-enumeration-badge tally-alphabet-badge">{'ABCDEF'[i]}</div>}<input id={id} type={many ? 'checkbox' : 'radio'} name={many ? undefined : 'multiple_choice_' + f.id} required={!!f.req} checked={on} onChange={() => put(many ? (on ? v.filter((x) => x !== o) : [...(v ?? []), o]) : o)} /><label htmlFor={id}>{o}</label></div></div></Block>; })}</fieldset>;
  return <Block kind={'input-' + (f.t ?? 'text')}><Box><input {...said(f)} type={f.t === 'email' ? 'email' : f.t === 'link' ? 'url' : 'text'} autoComplete={f.t === 'email' ? 'email' : undefined} aria-invalid="false" value={v ?? ''} onChange={(e) => put(e.target.value)} /></Box></Block>;
}
function App() {
  const [at, go] = useState(0), [v, set] = useState({}), [missing, setMissing] = useState([]);
  window.__answers = () => ({ ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? x.join('|') : k === 'phone' ? '+' + x.replace(/\\D/g, '') : x])), page: at + 1 });
  if (at === PAGES.length) return <main><section className="tally-page tally-page-default-thank-you"><h1>Thanks for completing this form!</h1></section></main>;
  const next = (e) => { e.preventDefault(); const bad = PAGES[at].filter((f) => f.req && !v[f.key]); setMissing(bad.map((f) => f.id)); if (!bad.length) { go(at + 1); scrollTo(0, 0); } };
  return <main className="sc-5227d566-1 fVBXkm"><span role="status" aria-live="polite" aria-atomic="true" /><section key={at} className={'sc-d6793100-2 dASBSZ tally-page tally-page-' + (at + 1)}><form noValidate onSubmit={next}><progress max={PAGES.length} value={at + 1} aria-label="Form progress" aria-valuetext={'Page ' + (at + 1) + ' of ' + PAGES.length} />
    <div className="sc-23bff209-0 eSbqJh"><Block kind="form-title"><h1 className="sc-83488966-0 idKfCE">Apply to Brightwater Labs</h1></Block><Block kind="text"><div className="sc-321d611-0 diRSi tally-text">We are a small team. This form takes about 10 minutes.</div></Block>
      {PAGES[at].map((f) => <React.Fragment key={f.id}><Title f={f} /><Field f={f} v={v[f.key]} put={(x) => set((o) => ({ ...o, [f.key]: x }))} />{missing.includes(f.id) && <div id={'error_' + f.id} className="tally-error" role="alert">Please fill out this field</div>}</React.Fragment>)}</div>
    <div className="sc-d7550beb-2 PCCVq tally-submit-button"><div><button type="submit" tabIndex={0} className="sc-7738f227-6 igAgQK"><span className="sc-7738f227-2 fbxEXd">{at === PAGES.length - 1 ? 'Submit' : 'Next'}</span></button></div><div className="tally-powered"><a href="https://tally.so">Made with Tally</a></div></div></form></section></main>;
}
createRoot(document.getElementById('__next')).render(<App />);`;

const at = (key) => `[id="${pages.flat().find((f) => f.key === key).id}"]`, pick = (key, n) => `[id="choice_${pages.flat().find((f) => f.key === key).id}-${n}"]`;
const LINKEDIN = 'https://www.linkedin.com/in/jordan-testwell-example', next = 'button[type="submit"]';

export default {
  name: 'Tally — application in two pages, the phone box starts with the visitor’s country',
  url: 'https://tally.so/r/w8Kq2M',
  page: () => appPage(app, { title: 'Apply to Brightwater Labs', body: '<div id="__next"></div>', head: '<style>body{font:15px sans-serif;margin:0}main{max-width:700px;margin:0 auto;padding:20px}input[type=text],input[type=email],input[type=tel],input[type=url],textarea{width:320px;font:inherit;padding:6px}fieldset{border:0;padding:0}h3{font-size:15px;display:inline-block;margin:14px 6px 4px 0}.tooltip{display:none}.tally-required-indicator{display:inline-block}.tally-alphabet-badge{display:inline-block;width:18px}input[type=file]{position:absolute;opacity:0;width:1px}.ikMIpv{position:relative}.mask{position:absolute;left:8px;top:7px;color:transparent;pointer-events:none}.mask span+span{color:#999;margin-left:4px}.tally-context-menu{border:1px solid #ccc;width:300px}</style>' }),
  routes: { '/api/forms/w8Kq2M/files': () => ({ body: '{"id":"f81"}', type: 'application/json', delay: 250 }) },
  expect: {
    name: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', linkedin: LINKEDIN, resume: 'Jordan_Testwell_Resume.pdf#f81', place: /^Austin, (TX|Texas)$/, notice: /^2 weeks$/i,
    authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', page: 2,
  },
  blank: ['why'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Brightwater Labs', title: '' });
    await check({ expect: { page: 1, phone: '+15125550143' }, blank: ['role'] }, 'after the first Autofill');
    await retype(tab.page, at('place'), 'Round Rock, Texas');
    await retype(tab.page, at('linkedin'), '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { place: 'Round Rock, Texas', linkedin: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, at('place'), 'Austin, Texas');
    await retype(tab.page, at('linkedin'), LINKEDIN);
    await tab.page.click(pick('role', 3));
    await tab.page.click(next);
    await tab.page.waitForSelector('.tally-page-2', { timeout: 4000 });
    await tab.settle();
  },
  async human(p) {
    await byHand(p, { [at('name')]: 'Jordan Lee Testwell', [at('email')]: 'jordan.testwell@example.com', [at('phone')]: true });
    await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control');
    await p.keyboard.press('Backspace');
    await p.keyboard.type('15125550143');
    await byHand(p, { [at('linkedin')]: LINKEDIN, [pick('role', 3)]: true, [at('place')]: 'Austin, Texas', [at('notice')]: '2 weeks' });
    const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('.tally-block-file-upload button')]);
    await chooser.accept([cv()]);
    await p.waitForSelector('.uploaded');
    await byHand(p, { [next]: true, [pick('authorized', 0)]: true, [pick('sponsorship', 1)]: true, '[id="checkbox_c3d0e7ac-0"]': true });
  },
};
