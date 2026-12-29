/**
 * Paycom's own form controls ("uiLib"), as its applicant portal renders them. Markup of
 * the text boxes, the phone box and the yes/no buttons copied from a live first step;
 * lists, dates and the editor rebuilt from the portal's public script.
 *
 * The awkward part: the portal puts EVERY form inside <div aria-hidden="true">, although
 * people see and use it normally (the wrapper only listens for the Enter key).
 */
export const UILIB = `
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
const store = { data: {}, listeners: new Set() };
const set = (k, v) => { store.data = { ...store.data, [k]: v }; store.listeners.forEach((f) => f()); };
const useStore = () => { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); store.listeners.add(f); return () => store.listeners.delete(f); }, []); return store.data; };
window.__answers = () => Object.fromEntries(Object.entries(store.data).filter(([, v]) => v != null && v !== ''));
const later = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

const Form = ({ children }) => <div aria-hidden="true" onKeyDown={() => {}}>{children}</div>;
const Line = ({ children }) => <div className="css-lxpjiz" style={{ marginTop: 14 }}>{children}</div>;
const Bold = ({ children }) => <p data-testid="typography" className="uiLibTypography ui-typography-body2" style={{ fontWeight: 700 }}>{children}</p>;
const Shell = ({ id, label, required, children }) => (
  <span data-testid="anchor-for--tooltip"><div className={'jssPortal210 jssPortal213 css-0 uiLibInput ui-input-outlined ui-input-text' + (required ? ' ui-input-required' : '')}>
    <label className="jssPortal225 css-1t62jm uiLibInputLabel ui-input-hasnoError" data-shrink="false" htmlFor={id}>{label}{required && <span className="jssPortal231 css-1j28w4o"> *</span>}</label>
    <div className="jssPortal245 jssPortal232 css-1fawecg"><fieldset aria-hidden="true" className="jssPortal262 css-dvkl6n" style={{ position: 'absolute', border: 0, pointerEvents: 'none' }}><legend style={{ width: 0.01 }}><span>​</span></legend></fieldset>{children}</div></div></span>
);
/** Text box of the first step: the site's state follows every keystroke. */
function Text({ id, label, required, noPaste, autoComplete = 'on', max = 50 }) {
  const data = useStore();
  return <Line><Shell id={id} label={label} required={required}><input autoComplete={autoComplete} className="jssPortal255 jssPortal240 css-1e1hc3o" id={id} name={id} required={required} type="text" maxLength={max} tabIndex="0" inputMode="text" data-testid={id} value={data[id] ?? ''} onChange={(e) => set(id, e.target.value)} onPaste={noPaste ? (e) => e.preventDefault() : undefined} /></Shell></Line>;
}
/** Text box of the later steps: uncontrolled, the site stores the text 750 ms after the last key or on blur. */
function Late({ id, label, max = 60, placeholder }) {
  const save = useRef(later((v) => set(id, v), 750)).current;
  return <Line><Shell id={id} label={label}><input autoComplete="on" className="jssPortal255 jssPortal240 css-1e1hc3o" id={id} name={id} aria-label={label} placeholder={placeholder} type="text" maxLength={max} tabIndex="0" inputMode="text" data-testid={id} defaultValue="" onChange={(e) => save(e.target.value)} onBlur={(e) => set(id, e.target.value)} /></Shell></Line>;
}
/** National number box behind a flag button; digits are grouped while typing. */
function Phone({ id, label, required }) {
  const data = useStore(), digits = data[id] ?? '';
  const shown = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join(' ');
  return <Line><div aria-hidden="true"><div aria-label={label} role="textbox"><div className={'uiLibIntPhone ui-intphone-outlined' + (required ? ' ui-intphone-required' : '')}><div className="uiLibCountryListContainer css-1s8lrg8">
    <span className="css-1i4cs34">{label}</span><div className="css-1080af4" style={{ display: 'flex' }}>
      <div data-testid="dropdown"><button className="uiLibButton ui-btn-text" tabIndex="0" type="button" aria-expanded="false" data-testid="international-phone-button"><span><div data-testid="us-countryflag"></div><p data-testid="typography" className="uiLibTypography">+1</p></span></button></div>
      <div className="css-17d89xc"><span data-testid="anchor-for--tooltip"><div className="uiLibInput ui-input-tel ui-input-text"><div><input autoComplete="on" className="jssPortal255 jssPortal274 css-1dpknd" id={id} name={id} placeholder="xxx xxx xxxx" type="text" tabIndex="0" inputMode="tel" data-testid={id + 'internationalphonenumbers'} aria-label={label} required={required} value={shown} onChange={(e) => set(id, e.target.value.replace(/\\D/g, '').slice(0, 10))} /></div></div></span></div>
    </div></div></div></div></div></Line>;
}
/** Yes/no buttons. The ids of the inputs are random and change on every render; the visible words are aria-hidden. */
function YesNo({ id, question, aria, preset, values = ['Yes', 'No'] }) {
  const data = useStore(), value = data[id] ?? preset;
  useEffect(() => { if (preset && store.data[id] == null) set(id, preset); }, []);
  return <Line><p data-testid="typography" className="uiLibTypography ui-typography-body1">{question}</p><div id={id}><div className="uiLibFormGroup"><fieldset className="jssPortal210" style={{ width: '100%', border: 0 }}><legend className="jssPortal225"><div tabIndex="-1"></div></legend>
    <div><div role="radiogroup" aria-label={aria ?? question} aria-required="false" className="uiLibRadioGroup" style={{ display: 'flex' }}>{['Yes', 'No'].map((text, i) => { const key = crypto.randomUUID(); return (
      <div data-testid={text[0] + '-radio'} className="uiLibRadio ui-radio-lg" key={text}><label data-testid={text + ' label element'} htmlFor={key} className="uiLibRadioLabel css-1kkg8za" style={{ display: 'flex' }}><div className="jssPortal60 uiLibRadioButtonBase" tabIndex="0" aria-labelledby={key}><span className="uiLibRadioBase"><span className="uiLibRadioIcon"><input type="radio" className="uiLibRadioInput css-kft7tl" name={id} id={key} aria-disabled="false" aria-label={text + ' ' + (i + 1) + ' of 2. '} value={values[i]} checked={value === values[i]} onChange={() => set(id, values[i])} /></span></span></div>
        <span><span data-testid="anchor-for--tooltip"><span><p data-testid="typography" aria-hidden="true" className="uiLibTypography ui-typography-body2">{text}</p></span></span></span></label></div>); })}</div></div></fieldset></div></div></Line>;
}
/**
 * "LazySelect": looks like a list, is a plain text box without role or list attributes.
 * It opens when its box is clicked. Text typed while it is closed is dropped, because
 * the box always shows the chosen label. Options are chosen by a click.
 */
function LazySelect({ id, label, options }) {
  const data = useStore(), [open, setOpen] = useState(false), box = useRef(), menu = useRef();
  const chosen = options.find((o) => o[0] === data[id])?.[1] ?? '';
  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!menu.current?.contains(e.target) && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out);
  }, [open]);
  const r = box.current?.getBoundingClientRect();
  return <Line><div aria-hidden="true"><div className="select-generator" aria-label={label} role="listbox"><div data-testid={id} role="group" aria-label={label} className="uiLibNonNativeSelect ui-nonNative-select-outlined"><div className="uiLibLazySelect"><span><span style={{ cursor: 'pointer' }}>
    <div id={id} style={{ display: 'none' }}>{label}</div><span id={id + '-selected-value'} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{chosen}</span>
    <Shell id={id + '-input'} label={label}><div ref={box} style={{ display: 'inline-block' }} onClick={() => setOpen((o) => !o)}><input id={id + '-input'} aria-label={label} aria-describedby={id + '-selected-value'} type="text" inputMode="none" autoComplete="off" value={chosen} onChange={() => {}} /></div></Shell></span></span>
    {open && createPortal(<div className="uiLibPaper" style={{ position: 'absolute', zIndex: 1400, background: '#fff', border: '1px solid #ccc', left: r.left + scrollX, top: r.bottom + scrollY, minWidth: 200, maxHeight: 220, overflowY: 'auto' }} onMouseDown={(e) => e.preventDefault()}>
      <div ref={menu} id={id + '-dropdown'} aria-label="Start of dropdown" role="listbox" tabIndex="0"><div><div>{options.map(([v, t]) => <div key={v}><div role="option" aria-label={t} tabIndex="0" style={{ padding: 8 }} onClick={() => { set(id, v); setOpen(false); }}>{t}</div></div>)}</div></div></div></div>, document.body)}
  </div></div></div></div></Line>;
}
/** A date is three boxes (month, day, year); each hands the focus to the next one when it is full. */
function DateBoxes({ id, label }) {
  const refs = { month: useRef(), day: useRef(), year: useRef() }, last = useRef({ month: '', day: '', year: '' }), order = ['month', 'day', 'year'];
  const part = (name, next) => <input key={name} ref={refs[name]} inputMode="numeric" id={id + '-' + name} placeholder={{ month: 'MM', day: 'DD', year: 'YYYY' }[name]} pattern={name === 'year' ? '^[0-9]{0,4}$' : '^[0-9]{0,2}$'} aria-label={label + ' - Date ' + name[0].toUpperCase() + name.slice(1)} style={{ width: name === 'year' ? 42 : 28 }} onFocus={(e) => e.currentTarget.select()}
    onInput={(e) => { const el = e.currentTarget; if (!el.checkValidity()) { el.value = last.current[name]; return; } last.current[name] = el.value;
      const { month: m, day: d, year: y } = last.current; set(id, /^\\d{4}$/.test(y) && +m > 0 && +m < 13 && +d > 0 && +d < 32 ? y + '-' + m.padStart(2, '0') + '-' + d.padStart(2, '0') : undefined);
      if (next && /^\\d{2}$/.test(el.value)) { refs[next].current.focus(); refs[next].current.select(); } }} />;
  return <Line><div id={id} aria-label={label} role="textbox" data-floating-error-notice-type="date"><Shell id={id} label={label}><span className="uiLibDateInputContainer">{order.map((n, i) => <React.Fragment key={n}>{i > 0 && <span>/</span>}{part(n, order[i + 1])}</React.Fragment>)}</span></Shell></div></Line>;
}
/** CKEditor: the text lives in the editable body of a small frame. */
function Editor({ id, label }) {
  const frame = useRef();
  const wire = () => { const b = frame.current.contentDocument.body; b.contentEditable = 'true'; b.style.cssText = 'margin:8px;min-height:60px'; b.className = 'cke_editable cke_editable_themed'; b.setAttribute('role', 'textbox'); b.setAttribute('aria-label', 'Rich Text Editor'); b.addEventListener('input', () => set(id, b.textContent)); };
  return <Line><div id={id} data-floating-error-notice-type="ckeditor"><p data-testid="typography" className="uiLibTypography ui-typography-body1">{label}</p><div className="cke cke_reset"><iframe ref={frame} className="cke_wysiwyg_frame cke_reset" title="Rich Text Editor" srcDoc="<p></p>" onLoad={wire} style={{ height: 90 }}></iframe></div></div></Line>;
}
const USA_STATES = [['AK', 'Alaska'], ['CA', 'California'], ['KS', 'Kansas'], ['NY', 'New York'], ['TX', 'Texas'], ['WA', 'Washington']];
const COUNTRIES = [['CAN', 'Canada'], ['MEX', 'Mexico'], ['GBR', 'United Kingdom'], ['USA', 'United States of America']];
const mount = (el) => createRoot(document.getElementById('root')).render(el);
`;

export const url = 'https://www.paycomonline.net/v4/ats/web.php/portal/0123456789ABCDEF0123456789ABCDEF/jobs/98765';

/** What a person does. */
export const type = async (page, id, text) => { await page.click(`#${id}`); await page.keyboard.type(text); await page.keyboard.press('Tab'); };
export async function choose(page, id, text) {
  await page.click(`#${id}-input`);
  const option = await page.waitForSelector(`::-p-xpath(//*[@id="${id}-dropdown"]//*[@role="option"][normalize-space(.)=${JSON.stringify(text)}])`, { visible: true });
  await option.click();
}
export const tick = async (page, id, text) => { const l = await page.waitForSelector(`#${id} label[data-testid="${text} label element"]`); await l.click(); };
export const date = async (page, id, mmddyyyy) => { await page.click(`#${id}-month`); await page.keyboard.type(mmddyyyy); };
