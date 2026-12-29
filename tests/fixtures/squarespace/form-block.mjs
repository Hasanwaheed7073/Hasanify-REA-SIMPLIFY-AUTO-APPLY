/**
 * The form block of Squarespace (<site>.squarespace.com or the employer's own domain), rebuilt from the live page of a
 * staffing company.
 *
 *  • A React form: what counts is its state, not what a box shows. The phone box writes its digits as "(512) 555-0143 ".
 *  • The parts of the form are opened by <div role="separator" class="form-item section"><div class="title">EMERGENCY CONTACT</div></div>,
 *    not by a heading. Everything below is one flat list of fields until the next separator.
 *  • Boxes have ids like "text-yui_…-field" and no name; lists of answers have the question as legend.
 *  • The trap is a box "Message" outside of the visible area.
 */
import { appPage } from '../../harness/pages.mjs';
import { byHand, dayOfSigning, mustKnow, retype } from '../wordpress/_site.mjs';

const YN = ['Yes', 'No'];
const job = (n) => [
  { id: `company${n}`, q: 'Company', req: 1 }, { id: `jobPhone${n}`, q: 'Phone Number', req: 1 }, { id: `jobAddress${n}`, q: 'Address', req: 1 }, { id: `boss${n}`, q: 'Supervisor', req: 1 }, { id: `dates${n}`, q: 'From - To' },
  { id: `title${n}`, q: 'Job Title', req: 1 }, { id: `duties${n}`, t: 'textarea', q: 'Responsibilities', req: 1 }, { id: `why${n}`, t: 'textarea', q: 'Reasons for leaving', req: 1 }, { id: `contact${n}`, t: 'checkbox', q: 'May we contact this employer?', options: YN },
];
const fields = [
  { id: 'name', t: 'name' }, { id: 'address', t: 'address' }, { id: 'phone', t: 'phone', q: 'Phone', req: 1 }, { id: 'email', q: 'Email', type: 'email', req: 1 },
  { id: 'start', q: 'Date Available', req: 1 }, { id: 'salary', q: 'Desired Salary', req: 1 }, { id: 'days', t: 'checkbox', q: 'Days Available', options: ['Weekdays', 'Saturday', 'Sunday'] },
  { id: 'authorized', t: 'radio', q: 'Are you legally authorized to work in the U.S.?', options: YN, req: 1 }, { id: 'transport', t: 'radio', q: 'Do you have reliable transportation?', options: YN, req: 1 },
  { t: 'line', q: 'EDUCATION' }, { id: 'degree', t: 'select', q: "What's your highest Level of education?", options: ['High school', 'Technical school', 'Some college', "Bachelor's degree", 'Masters Degree'], req: 1 },
  { t: 'line', q: 'REFERENCES', note: 'Please list two professional references' }, { id: 'reference', t: 'textarea', q: 'Name, Relationship, Company and Phone Number', req: 1 },
  { t: 'line', q: 'EMERGENCY CONTACT' }, { id: 'sosName', q: 'Name', req: 1 }, { id: 'sosRelation', q: 'Relationship', req: 1 }, { id: 'sosPhone', q: 'Phone:', req: 1 },
  { t: 'line', q: 'PREVIOUS EMPLOYMENT' }, ...job(1), ...job(2),
  { t: 'line', q: 'DISCLAIMER AND SIGNATURE', note: 'I certify that my answers are true and complete to the best of my knowledge.' }, { id: 'signature', q: 'Signature', req: 1 }, { id: 'signedOn', q: 'Date', type: 'date', req: 1 },
];
const app = `import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';
const FIELDS = ${JSON.stringify(fields)}, STATES = { country: 'US', degree: 'High school' };
const mask = (v) => { const d = v.replace(/\\D/g, '').slice(0, 10); return d ? '(' + d.slice(0, 3) + (d.length > 3 ? ') ' + d.slice(3, 6) : '') + (d.length > 6 ? '-' + d.slice(6) + ' ' : '') : ''; };
const Star = ({ req }) => (req ? <span className="description required">(required)</span> : null);
const Edge = () => <span className="form-input-effects" aria-hidden="true"><span className="form-input-effects-border" /></span>;
function Form() {
  const [v, set] = useState({ ...STATES }); window.__answers = () => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? x.join('|') : k === 'phone' ? x.trim() : x]));
  const put = (k) => (e) => set((o) => ({ ...o, [k]: k === 'phone' ? mask(e.target.value) : e.target.value }));
  const toggle = (k, o) => () => set((s) => ({ ...s, [k]: (s[k] ?? []).includes(o) ? s[k].filter((x) => x !== o) : [...(s[k] ?? []), o] }));
  const yui = (f, kind) => kind + '-yui_3_17_2_1_16159_' + f.id;
  const small = (f, part, label, k, auto, req = true) => <div className={'field ' + part}><label className="caption" htmlFor={yui(f, f.t) + '-' + part + '-field'}><div className="caption-text">{label}<Star req={req} /></div></label><input aria-invalid="false" aria-label={f.t === 'address' ? label : undefined} aria-required={req} autoComplete={auto} id={yui(f, f.t) + '-' + part + '-field'} name={f.t === 'name' ? part : undefined} type="text" value={v[k] ?? ''} onChange={put(k)} /><Edge /></div>;
  const title = (f) => <div className="title"><div className="s9"><span>{f.q}</span><Star req={f.req} /></div></div>;
  return <form autoComplete="on" className="react-form-contents" noValidate onSubmit={(e) => e.preventDefault()}><div tabIndex={-1} /><div className="field-list">{FIELDS.map((f, n) => {
    if (f.t === 'line') return <div key={n} role="separator" id={'section-yui_' + n} className="form-item section line-field underline"><div className="title">{f.q}</div>{f.note && <div className="description">{f.note}</div>}</div>;
    if (f.t === 'name') return <fieldset key={n} className="form-item fields name" id={yui(f, 'name')}><legend><div className="title"><div className="s9"><span>First Name</span></div></div></legend>{small(f, 'fname', 'First Name', 'first', 'given-name')}{small(f, 'lname', 'Last Name', 'last', 'family-name')}</fieldset>;
    if (f.t === 'address') return <fieldset key={n} className="form-item fields address" id={yui(f, 'address')}><legend><div className="title"><div className="s9"><span>Address</span><Star req /></div></div></legend><div className="field"><label className="caption" htmlFor={yui(f, 'address') + '-country-field'}><div className="caption-text">Country</div></label><div className="country-select"><select id={yui(f, 'address') + '-country-field'} aria-label="Country" value={v.country} onChange={put('country')}>{[['CA', 'Canada'], ['MX', 'Mexico'], ['AE', 'United Arab Emirates'], ['GB', 'United Kingdom'], ['US', 'United States'], ['UM', 'United States Minor Outlying Islands']].map(([c, t]) => <option key={c} value={c}>{t}</option>)}</select><Edge /></div></div>{small(f, 'line1', 'Address Line 1', 'street', 'address-line1')}{small(f, 'line2', 'Address Line 2', 'apt', 'address-line2', false)}{small(f, 'city', 'City', 'city', 'address-level2')}{small(f, 'state', 'State', 'state', 'address-level1')}{small(f, 'zip', 'ZIP Code', 'zip', 'postal-code')}</fieldset>;
    if (f.t === 'phone') return <fieldset key={n} className="form-item fields phone" id={yui(f, 'phone')}><legend id={yui(f, 'phone') + '-field-wrapper'}>{title(f)}</legend><div><div className="field"><label className="caption" htmlFor={yui(f, 'phone') + '-input-field'}><div className="caption-text" /></label><input inputMode="numeric" id={yui(f, 'phone') + '-input-field'} autoComplete="tel-national" aria-labelledby={yui(f, 'phone') + '-field-wrapper'} aria-required="true" type="text" value={v.phone ?? ''} onChange={put('phone')} /><Edge /></div></div></fieldset>;
    if (f.t === 'radio' || f.t === 'checkbox') return <fieldset key={n} className={'form-item field ' + f.t} id={yui(f, f.t)}><legend id={yui(f, f.t) + '-field-wrapper'}>{title(f)}</legend>{f.options.map((o) => <div className="option" key={o}><label><input name={yui(f, f.t) + '-field'} type={f.t} value={o} checked={f.t === 'radio' ? v[f.id] === o : (v[f.id] ?? []).includes(o)} onChange={f.t === 'radio' ? put(f.id) : toggle(f.id, o)} />{f.t === 'radio' ? <><span className="radio-label">{o}</span><span className="radio-mark" /><span className="radio-outline" /></> : <span>{o}</span>}</label></div>)}</fieldset>;
    const kind = f.t ?? (f.type === 'date' ? 'date' : f.type ?? 'text'), id = yui(f, kind) + '-field', shared = { id, 'aria-invalid': false, value: v[f.id] ?? '', onChange: put(f.id) };
    return <div key={n} className={'form-item field ' + kind + (f.req ? ' required' : '')} id={yui(f, kind)}><label htmlFor={id} className="title"><div className="kb"><div className="sp"><span>{f.q}</span><Star req={f.req} /></div></div></label>{f.t === 'select' ? <div><select {...shared} aria-label={f.q} required>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select></div> : f.t === 'textarea' ? <textarea {...shared} aria-required={!!f.req} placeholder="" /> : <input {...shared} aria-required={!!f.req} autoComplete="false" placeholder="" type={f.type ?? 'text'} />}<Edge /></div>;
  })}<div style={{ position: 'absolute', left: -9999, top: -9999 }} aria-hidden="true"><label htmlFor="message-field">Message</label><input id="message-field" name="message-yui_3_17_2_1" type="text" tabIndex={-1} autoComplete="off" value={v.trap ?? ''} onChange={put('trap')} /></div></div><div className="form-button-wrapper"><button className="button sqs-system-button sqs-editable-button" type="submit">Submit</button></div></form>;
}
createRoot(document.getElementById('form')).render(<Form />);`;
const at = (id, kind = 'text') => `#${kind}-yui_3_17_2_1_16159_${id}-field`, part = (kind, p) => `#${kind}-yui_3_17_2_1_16159_${kind}-${p}-field`;

export default {
  name: 'Squarespace — form block with parts that no heading opens',
  url: 'https://harborstaffing.squarespace.com/apply-now',
  page: () => appPage(app, { title: 'Employment Application — Harbor Staffing', head: '<meta property="og:site_name" content="Harbor Staffing"><meta property="og:title" content="Employment Application — Harbor Staffing"><style>body{font:14px sans-serif}.title,.caption{display:block}fieldset{border:0}</style>',
    body: '<header id="header"><a href="/">Harbor Staffing</a><nav><a href="/apply-now">Apply</a></nav></header><main id="page"><div class="sqs-block html-block sqs-block-html"><div class="sqs-block-content"><h1 style="text-align:center;white-space:pre-wrap;">EMPLOYMENT APPLICATION</h1></div></div><div class="sqs-block form-block sqs-block-form"><div class="sqs-block-content"><div class="sqs-site-style-form"><div class="form-wrapper" id="form"></div></div></div></div></main>' }),
  expect: {
    first: 'Jordan', last: 'Testwell', country: 'US', street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: /^(Texas|TX)$/, zip: '78704', phone: '(512) 555-0143', email: 'jordan.testwell@example.com', start: /15.*2027|2027.*15/, salary: /110,?000/, authorized: 'Yes', degree: 'Masters Degree',
    company1: 'Northwind Analytics', dates1: /2021\b.*(present|current|now|today)/i, title1: 'Senior Data Analyst', duties1: /dashboards and forecasting/, company2: 'Contoso Retail', dates2: /2018\b.*2021/, title2: 'Data Analyst', duties2: /weekly sales reporting/, signedOn: (v) => dayOfSigning(v) || v === new Date().toLocaleDateString('sv'),
  },
  blank: ['days', 'transport', 'reference', 'sosName', 'sosRelation', 'sosPhone', 'jobPhone1', 'jobAddress1', 'boss1', 'why1', 'contact1', 'jobPhone2', 'jobAddress2', 'boss2', 'why2', 'contact2', 'signature', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Harbor Staffing', title: '' });
    await retype(tab.page, part('address', 'city'), 'Round Rock');
    await retype(tab.page, at('salary'), '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { city: 'Round Rock', salary: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, part('address', 'city'), 'Austin');
    await retype(tab.page, at('salary'), '110000');
  },
  human: (page) => byHand(page, {
    [part('name', 'fname')]: 'Jordan', [part('name', 'lname')]: 'Testwell', [part('address', 'line1')]: '1200 Barton Springs Rd', [part('address', 'line2')]: 'Apt 4B', [part('address', 'city')]: 'Austin', [part('address', 'state')]: 'Texas', [part('address', 'zip')]: '78704', [part('phone', 'input')]: '5125550143',
    [at('email', 'email')]: 'jordan.testwell@example.com', [at('start')]: '03/15/2027', [at('salary')]: '110000', '#radio-yui_3_17_2_1_16159_authorized label': true, [at('degree', 'select')]: 'Masters Degree',
    [at('company1')]: 'Northwind Analytics', [at('dates1')]: '03/2021 - present', [at('title1')]: 'Senior Data Analyst', [at('duties1', 'textarea')]: 'Built dashboards and forecasting models.', [at('company2')]: 'Contoso Retail', [at('dates2')]: '06/2018 - 02/2021', [at('title2')]: 'Data Analyst', [at('duties2', 'textarea')]: 'Owned weekly sales reporting.',
  }),
};
