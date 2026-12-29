/**
 * Paperform (<name of the form>.paperform.co). Markup read on two live job applications; the page is a rich text document with questions in it.
 *
 *  • React keeps the answers. A question is div.LiveField > label#field-label-…[for=field-…] + div.LiveField__answer; the name of a box is the whole
 *    question. The headings between the questions are ordinary paragraphs ("EMPLOYMENT REFERENCES", "Digital Signature"), only a few are <h2>.
 *  • Dropdowns are react-select version 1: a mouse press opens the list, options are taken on mousedown; the chosen answer stands in
 *    span.Select-value-label[role=option] while the real <input role="combobox"> stays empty. Behaviour from the source of that library.
 *  • Yes / No and choices are <div role="radio"> and <div role="checkbox">; a date is three number boxes month, day, year; the upload is a
 *    <span role="button"> with the file box in it; "Submit" is a <span role="button">.
 *  • Every change is saved with a PUT a moment later. The first part of the address is the name of the form, not the employer.
 *  • From memory: how the uploaded file is shown and that the date under the signature starts with today.
 */
import { appPage } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const referee = (n) => [{ id: `e7ts${n}`, key: `ref${n}`, t: 'area', q: 'Name, Title, Company', req: 1 }, { id: `ccac${n}`, key: `ref${n}Email`, t: 'area', q: 'Contact Email', req: 1 }, { id: `eb4${n}`, key: `ref${n}Phone`, t: 'area', q: 'Phone Number', req: 1 }];
const PARTS = [
  { h2: 'Job Application for ' }, { h2: 'Program Coordinator' }, { p: 'Please enter your information and make your selection to complete the form.' },
  { fields: [{ id: '32u77', key: 'name', q: 'Full Name', req: 1 }, { id: '1pvmq', key: 'email', t: 'email', q: 'Email Address', req: 1 }, { id: 'eaf1b', key: 'phone', t: 'phone', q: 'Phone Number', req: 1 }, { id: '8u96n', key: 'address', t: 'area', q: 'Address', req: 1 },
    { id: 'f4m2n', key: 'gender', t: 'dropdown', q: 'Gender', options: ['Male', 'Female', 'Prefer not to say'], req: 1 }, { id: 'k2w9d', key: 'level', t: 'dropdown', q: 'Highest level of education', options: ['High school diploma', 'Associate degree', 'Bachelor’s degree', 'Master’s degree', 'Doctorate'], req: 1 },
    { id: 'd8ak0', key: 'authorized', t: 'yesNo', q: 'Are you legally authorized to work in the United States?', req: 1 }, { id: '7sbcx', key: 'status', t: 'choices', q: 'Current Employment Status', options: ['Employed', 'Unemployed', 'Self-Employed', 'Student'] }] },
  { p: 'RELEVANT JOB EXPERIENCE' }, { fields: [{ id: '3tm76', key: 'resume', t: 'file', q: 'Please upload your Resume', req: 1 }, { id: 'emhpo', key: 'linkedin', q: 'Please share a link to your LinkedIn Profile (if applicable)' }] },
  { p: 'EMPLOYMENT REFERENCES' }, { p: 'Please include two past or current employment references.' }, { fields: [...referee(1), ...referee(2)] },
  { fields: [{ id: '4od98', key: 'source', t: 'area', q: 'How did you hear about this position?', req: 1 }] },
  { p: 'CERTIFICATION' }, { p: 'I certify that my answers are true and complete to the best of my knowledge.' }, { p: 'Digital Signature' }, { fields: [{ id: 'p4u4', key: 'signed', t: 'area', q: 'Name', req: 1 }, { id: '3fu7q', key: 'signedOn', t: 'date', q: 'Date', today: 1, req: 1 }] },
];
const page = () => appPage(`import React, { useState, useRef } from 'react'; import { createRoot } from 'react-dom/client';
const PARTS = ${JSON.stringify(PARTS)}, sent = {};
const Draft = ({ children, tag: T = 'div', className = '' }) => <T className={className}><div className="public-DraftStyleDefault-block public-DraftStyleDefault-ltr"><span><span>{children}</span></span></div></T>;
const Editor = ({ id, children }) => <div><div className="DraftEditor-root"><div className="DraftEditor-editorContainer"><div aria-describedby={'placeholder-' + id + '_title'} className="public-DraftEditor-content" contentEditable={false} spellCheck="false"><div>{children}</div></div></div></div></div>;
/** react-select 1.x, as used here: single, searchable, not clearable. */
class Select extends React.Component {
  state = { inputValue: '', isOpen: false, isFocused: false, at: 0 };
  box = React.createRef(); menu = React.createRef();
  shown = () => this.props.options.filter((o) => o.toLowerCase().includes(this.state.inputValue.toLowerCase()));
  focus = () => this.box.current?.focus();
  down = (e) => { if (e.button !== 0) return; if (e.target.tagName === 'INPUT') { if (!this.state.isFocused) { this.openNext = true; this.focus(); } else if (!this.state.isOpen) this.setState({ isOpen: true }); return; } e.preventDefault(); if (this.state.isFocused) { this.focus(); this.setState({ isOpen: true }); } else { this.openNext = true; this.focus(); } };
  arrow = (e) => { if (e.button !== 0) return; if (this.state.isOpen) { e.stopPropagation(); e.preventDefault(); this.setState({ isOpen: false, inputValue: '' }); } };
  onFocus = () => { const isOpen = this.state.isOpen || !!this.openNext; this.openNext = false; this.setState({ isFocused: true, isOpen }); };
  onBlur = () => { if (this.menu.current?.contains(document.activeElement)) { this.focus(); return; } this.setState({ inputValue: '', isFocused: false, isOpen: false }); };
  pick = (o) => this.setState({ inputValue: '', isOpen: false }, () => this.props.onChange(o));
  move = (n) => { const list = this.shown(); if (!this.state.isOpen) { this.setState({ isOpen: true, inputValue: '' }); return; } this.setState({ at: (this.state.at + n + list.length) % (list.length || 1) }); };
  keys = (e) => { const list = this.shown(); if (e.key === 'Tab') { if (this.state.isOpen && !e.shiftKey) { e.preventDefault(); if (list[this.state.at]) this.pick(list[this.state.at]); } } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (this.state.isOpen) { if (list[this.state.at]) this.pick(list[this.state.at]); } else this.move(1); } else if (e.key === 'Escape') this.setState({ isOpen: false, inputValue: '' }); else if (e.key === 'ArrowDown') { e.preventDefault(); this.move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); this.move(-1); } };
  render() {
    const { id, value } = this.props, { inputValue, isOpen, isFocused, at } = this.state, p = 'react-select-' + id + '-', list = this.shown();
    return <div className={['Select LiveField__input', value && 'has-value', isFocused && 'is-focused', isOpen && 'is-open', 'is-searchable Select--single'].filter(Boolean).join(' ')}><div className="Select-control" onMouseDown={this.down}><div className="Select-multi-value-wrapper" id={p + '-value'}>
      {value && !inputValue ? <div className="Select-value"><span className="Select-value-label" role="option" aria-selected="true" id={p + '-value-item'}>{value}</span></div> : !value && !inputValue ? <div className="Select-placeholder">Please select an option</div> : null}
      <div className="Select-input" style={{ display: 'inline-block' }}><input ref={this.box} id={'field-dropdown-' + id} aria-invalid="false" aria-required="true" aria-activedescendant={isOpen ? p + '-option-' + at : p + '-value'} aria-describedby={'field-description-dropdown-' + id + ' '} aria-expanded={isOpen} aria-haspopup={isOpen} aria-labelledby={'field-label-dropdown-' + id} aria-owns={isOpen ? p + '-list' : ''} role="combobox" value={inputValue} style={{ width: 5 + inputValue.length * 8, opacity: isFocused ? 1 : 0 }} onChange={(e) => this.setState({ inputValue: e.target.value, isOpen: true, at: 0 })} onFocus={this.onFocus} onBlur={this.onBlur} onKeyDown={this.keys} /><div style={{ position: 'absolute', visibility: 'hidden' }}>{inputValue}</div></div></div><span className="Select-arrow-zone" onMouseDown={this.arrow}><span className="Select-arrow"></span></span></div>
      {isOpen && <div className="Select-menu-outer" ref={this.menu}><div className="Select-menu" role="listbox" id={p + '-list'} tabIndex={-1} onMouseDown={(e) => { if (e.button !== 0) return; e.stopPropagation(); e.preventDefault(); this.focus(); }}>{list.length ? list.map((o, i) => <div key={o} role="option" aria-label={o} id={p + '-option-' + i} className={'Select-option' + (i === at ? ' is-focused' : '') + (o === value ? ' is-selected' : '')} onMouseEnter={() => this.setState({ at: i })} onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); this.pick(o); }}>{o}</div>) : <div className="Select-noresults">No results found</div>}</div></div>}</div>;
  }
}
const today = new Date(), part = (n) => String(n).padStart(2, '0');
function Answer({ f, v, put }) {
  const id = 'field-' + (f.t === 'area' ? 'text' : f.t ?? 'text') + '-' + f.id, said = { name: f.q, autoComplete: 'on', className: 'LiveField__input', id, 'aria-labelledby': 'field-label-' + id.slice(6), 'aria-required': !!f.req, 'aria-invalid': false, 'aria-describedby': 'field-description-' + id.slice(6) + ' ', value: v ?? '', onChange: (e) => put(e.target.value) }, box = useRef();
  if (f.t === 'area') return <textarea {...said} rows={1} />;
  if (f.t === 'dropdown') return <div><Select id={f.id} options={f.options} value={v} onChange={put} /></div>;
  if (f.t === 'yesNo') return <div className="YesNo" role="radiogroup" aria-labelledby={said['aria-labelledby']} aria-invalid="false" aria-required="true">{['Yes', 'No'].map((o, i) => <div key={o} tabIndex={i ? -1 : 0} className={'btn-raised YesNo__button ' + (v === o ? 'btn-primary' : 'btn-default')} role="radio" aria-checked={v === o} onClick={() => put(o)}>{o}</div>)}</div>;
  if (f.t === 'choices') return <div role="group" aria-labelledby={said['aria-labelledby']} aria-invalid="false"><div className="ChoicesQuestion Choices ">{f.options.map((o) => <div key={o} aria-label={o} role="checkbox" aria-checked={v === o} tabIndex={0} className="Choices__choice btn-raised btn-default" onClick={() => put(v === o ? '' : o)}><i className="MaterialIcon material-icons"></i><div className="Choices__label">{o}</div></div>)}</div></div>;
  if (f.t === 'file') return <div className="File">{v ? <div className="File__item"><span>{v}</span></div> : <span aria-required="true" aria-invalid="false" aria-label={f.q + '. Choose a file.'} role="button" id={id} aria-controls={id} className="btn-raised btn-default" tabIndex={0} onClick={(e) => { if (e.target !== box.current) box.current.click(); }}><input ref={box} type="file" id={id} style={{ display: 'none' }} onChange={async (e) => { const [file] = e.target.files; if (!file) return; await fetch('/api/v1/form/653ae5/upload', { method: 'POST', body: file }); put(file.name); }} /><div className="File__label">Choose a file</div></span>}</div>;
  if (f.t === 'date') { const now = v ?? { month: part(today.getMonth() + 1), day: part(today.getDate()), year: String(today.getFullYear()) }; return <div><div className="PaperDateInput" role="group" aria-labelledby={said['aria-labelledby']} aria-invalid="false"><div className="PaperDateInput_container">{[['month', 'MM'], ['day', 'DD'], ['year', 'YYYY']].map(([k, ph], i) => <div key={k} className="PaperDateInput__wrapper"><input className="LiveField__input PaperDateInput__input" name={k} pattern="[0-9]*" placeholder={ph} type="tel" aria-label={k} aria-required="true" aria-invalid="false" value={now[k]} onChange={(e) => put({ ...now, [k]: e.target.value })} />{i < 2 && <span className="PaperDateInput__separator">/</span>}</div>)}</div></div><div role="button" aria-label="toggle calendar" aria-pressed="false" className="BtnV2 BtnV2--raised BtnV2--sm" tabIndex={0}><span><i className="MaterialIcon material-icons"></i></span></div></div>; }
  return <input {...said} type={f.t === 'email' ? 'email' : f.t === 'phone' ? 'tel' : 'text'} />;
}
function App() {
  const [v, set] = useState({}), later = useRef();
  window.__answers = () => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'object' ? Object.values(x).join('/') : x]));
  const put = (k) => (x) => { set((o) => ({ ...o, [k]: x })); clearTimeout(later.current); later.current = setTimeout(() => fetch('/api/v1/form/653ae5/partial', { method: 'PUT', body: '{}' }), 600); };
  return <div className=""><div className="editor editor--live Paperform__Container" id="richEditor">{PARTS.map((s, i) => { const block = ' alignment--left paperform__page paperform__page--0'; if (s.h2) return <Draft key={i} tag="h2" className={'__header-two' + block}>{s.h2}</Draft>; if (s.p) return <Draft key={i} className={'__unstyled paragraph' + block}>{s.p}</Draft>;
    return <figure key={i} className={'fieldSection' + block}><form className="LiveFieldSection Paperform__QuestionBlock" onSubmit={(e) => e.preventDefault()}>{s.fields.map((f) => { const kind = (f.t === 'area' ? 'text' : f.t ?? 'text') + '-' + f.id; return <div key={f.id} className={'LiveField Paperform__Question Paperform__Question--' + f.id + (f.req ? ' LiveField--required' : '')}><div className="LiveField__container"><label className="LiveField__header" htmlFor={'field-' + kind} id={'field-label-' + kind}><Editor id={f.id}><Draft>{f.q}</Draft></Editor></label><div className="LiveField__answer"><Answer f={f} v={v[f.key]} put={put(f.key)} /></div></div><div className="LiveField__error" id={'field-error-' + kind}></div><div className="sr-only" id={'field-description-' + kind}></div></div>; })}</form></figure>; })}
    <div className="SubmitButton__container"><span role="button" tabIndex={0} className="SubmitButton btn-raised btn-primary">Submit</span></div></div><a target="_blank" href="https://paperform.example/" className="Footer"><span className="Footer__poweredby">Powered By Paperform</span></a></div>;
}
createRoot(document.getElementById('root')).render(<App />);`, { title: 'Job Application: Program Coordinator', head: '<style>body{font:16px sans-serif;max-width:720px;margin:auto}figure{margin:12px 0}.LiveField{margin:14px 0}.LiveField__header{display:block}.sr-only{position:absolute;left:-9999px}.btn-raised{display:inline-block;padding:6px 12px;border:1px solid #888;margin:3px;cursor:pointer}.PaperDateInput__wrapper{display:inline-block}.Select{position:relative}.Select-control{border:1px solid #999;height:34px;cursor:pointer}.Select-value,.Select-placeholder{position:absolute;padding:6px}.Select-input input{border:0;outline:0;background:none;height:28px}.Select-arrow-zone{position:absolute;right:0;top:0;width:24px;height:34px}.Select-menu-outer{position:absolute;background:#fff;border:1px solid #999;width:100%;z-index:5;max-height:180px;overflow:auto}.Select-option{padding:8px}</style>' });

const inList = async (page, id, text) => { await page.click(`#react-select-${id}--value`); await (await page.waitForSelector(`#react-select-${id}--list ::-p-text(${text})`)).click(); };
export default {
  name: 'Paperform — old react-select, references and a signature under plain paragraphs',
  url: 'https://programcoordinatorapplication.paperform.co/', page,
  routes: { '/api/v1/form/653ae5/upload': { body: '{"ok":true}', type: 'application/json' }, '/api/v1/form/653ae5/partial': { body: '{"ok":true}', type: 'application/json' } },
  expect: { name: 'Jordan Lee Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143$/, address: /1200 Barton Springs Rd.*78704/s, gender: 'Prefer not to say', level: 'Master’s degree', authorized: 'Yes', status: (v) => !v || v === 'Employed', resume: /Resume\.pdf$/, linkedin: '', source: 'LinkedIn' },
  blank: ['ref1', 'ref1Email', 'ref1Phone', 'ref2', 'ref2Email', 'ref2Phone', 'signed'],
  async steps(tab, { check, problems }) {
    const { page: p } = tab;
    await check({ expect: { linkedin: /jordan-testwell-example$/, gender: 'Female' } }, 'first Autofill');
    await mustKnow(tab, problems, { company: '', title: 'Program Coordinator' });
    const { attention } = await tab.summary();
    if (attention.some((a) => /gender|highest level/i.test(a.label))) problems.push(`it says it could not fill a list that shows the right answer: ${JSON.stringify(attention.find((a) => /gender|highest level/i.test(a.label)))}`);
    await retype(p, '#field-text-emhpo', '');
    await inList(p, 'f4m2n', 'Prefer');
    await tab.settle();
    await check({ expect: { linkedin: '', gender: 'Prefer not to say' } }, 'after the applicant changed two answers');
    await tab.fill();
  },
  async human(p) {
    await byHand(p, { '#field-text-32u77': 'Jordan Lee Testwell', '#field-email-1pvmq': 'jordan.testwell@example.com', '#field-phone-eaf1b': '5125550143', '#field-text-8u96n': '1200 Barton Springs Rd, Apt 4B, Austin, TX 78704', '#field-text-4od98': 'LinkedIn', 'input#field-file-3tm76': cv(), '[aria-labelledby^="field-label-yesNo"] [role="radio"]': true });
    await inList(p, 'f4m2n', 'Prefer');
    await inList(p, 'k2w9d', 'Master');
  },
};
