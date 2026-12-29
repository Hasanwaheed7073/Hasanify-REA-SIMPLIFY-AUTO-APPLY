/**
 * Ashby's application form (jobs.ashbyhq.com/<company>/<id>/application).
 *
 * Tags, classes, ids, names and data attributes are those of live forms, the
 * behaviour is that of the site's public script. The site never reads its form
 * back from the DOM: each answer lives in React and is posted on its own
 * (ApiSetFormValue {path, value}). `saved` stands for what was posted.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const FORM = '7c1d4c9a-2f0b-4b4e-9a55-0f7f3b1f6c21';
const saved = {}, keys = {};
const save = (path, value) => { saved[path] = value; };
window.__answers = () => Object.fromEntries(Object.entries(keys).map(([path, key]) => [key, saved[path] ?? null]));

const api = (operationName, variables) => fetch(`/api/non-user-graphql?op=${operationName}`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operationName, variables }),
}).then((r) => r.json()).then((r) => r.data.result);

/** One question. Long menus and option lists sit in a fieldset, everything else in a div. The star is drawn by CSS. */
function Entry({ q, fieldset, children }) {
  keys[q.path] = q.key;
  const inner = <>
    <label className={`_heading_f7cvd_52 ${q.required === false ? '' : '_required_f7cvd_91'} _label_1jxsh_42 ashby-application-form-question-title`} htmlFor={q.path}>{q.title}</label>
    {q.description && <div className="_description_1jxsh_48 ashby-application-form-question-description"><p>{q.description}</p></div>}
    {children}</>;
  const ids = { 'data-field-path': q.path, 'data-field-entry-id': `${FORM}_${q.path}` };
  return fieldset
    ? <div {...ids}><fieldset className={`${fieldset[0]} _fieldEntry_1jxsh_28 ${fieldset[1] ?? ''}`}>{inner}</fieldset></div>
    : <div className="_fieldEntry_1jxsh_28 ashby-application-form-field-entry" {...ids}>{inner}</div>;
}

/** Typed text: in React at once, posted half a second later or when the box loses focus. */
function useText(path) {
  const [value, setValue] = useState(saved[path] ?? '');
  const latest = useRef(value), timer = useRef(0);
  const store = () => { clearTimeout(timer.current); save(path, latest.current); };
  const onChange = (e) => { latest.current = e.target.value; setValue(e.target.value); clearTimeout(timer.current); timer.current = setTimeout(store, 500); };
  return { value, onChange, onBlur: store };
}

const PLACEHOLDER = { email: 'hello@example.com...', url: 'https://example.com...', tel: '1-415-555-1234...' };
function TextBox({ q }) {
  const text = useText(q.path), type = q.type === 'phone' ? 'tel' : q.type;
  const input = <input placeholder={PLACEHOLDER[type] ?? 'Type here...'} name={q.path} required={q.required !== false} id={q.path} type={type} className="_input_80epu_28 _input_1jxsh_32 ashby-application-form-input-text" {...text} />;
  return <Entry q={q}>{type === 'tel' ? input : <div>{input}</div>}{q.smsConsent && <SmsConsent path={q.smsConsent} />}</Entry>;
}

function LongText({ q }) {
  return <Entry q={q}><textarea placeholder="Type here..." required={q.required !== false} name={q.path} id={q.path} className="_input_zf0lr_28 _input_1jxsh_32  ashby-application-form-input-textarea" rows="4" {...useText(q.path)} /></Entry>;
}

/** Below the phone box when the employer sends text messages. */
function SmsConsent({ path }) {
  keys[path] = path;
  const [value, setValue] = useState(saved[path] ?? null);
  const rich = (content) => <div className="   _editor_wgzey_37"><div contentEditable={false} role="textbox" translate="no" className="tiptap ProseMirror">{content}</div></div>;
  const option = (v, content) => <label className="_label_1rwuy_6"><input className="_radio_1rwuy_12" type="radio" name="communicationConsent" value={v} checked={value === v} onChange={() => { setValue(v); save(path, v); }} /><div className="_consentRadioLabel_q1pga_38">{rich(content)}</div></label>;
  return <div className="_phoneNumberConsentLegalText_q1pga_1 ashby-application-form-texting-consent-description">
    <div className="_consentBody_q1pga_8">{rich(<><p>Check <strong>Yes</strong> or <strong>No</strong> to indicate whether Acme may send you text messages about your application.</p><p>View our privacy policy here: <a href="/privacy">Privacy Policy</a></p></>)}</div>
    <div className="_container_1rwuy_1 _consentRadioGroup_q1pga_13">
      {option('given', <p><strong>Yes</strong> - I consent to receiving text messages</p>)}
      {option('notGiven', <p><strong>No</strong> - I do not consent to receiving text messages</p>)}
    </div></div>;
}

/** Two buttons and a checkbox that is never shown (display:none). Pressing the chosen button again clears the answer. */
function YesNo({ q }) {
  const [value, setValue] = useState(saved[q.path] ?? undefined);
  const change = (v) => { setValue(v); save(q.path, v); };
  const button = (v, text, next) => <button className={`_container_pjyt6_1 _option_1svni_32 ${value === v ? '_active_1svni_60' : ''} ashby-application-form-input-yesno-option`} type="button" aria-pressed={value === v} data-option={text.toLowerCase()} onClick={() => change(next)}>{text}</button>;
  return <Entry q={q}><div role="group" className="_container_1svni_28 _yesno_1jxsh_149  ashby-application-form-input-yesno">
    {button(true, 'Yes', value !== true || undefined)}{button(false, 'No', value === false ? undefined : false)}
    <input type="checkbox" className="_input_1svni_78" tabIndex={-1} name={q.path} checked={value ?? false} onChange={(e) => change(e.target.checked)} />
  </div></Entry>;
}

/** Up to eight options: a list of radios (or checkboxes) that are transparent, over a drawn circle. */
function OptionList({ q, many }) {
  const [value, setValue] = useState(saved[q.path] ?? (many ? [] : null));
  const id = `${FORM}_${q.path}`, kind = many ? 'checkbox' : 'radio';
  const change = (v) => { setValue(v); save(q.path, v); };
  const on = (o) => (many ? value.includes(o) : value === o);
  return <Entry q={q} fieldset={['_container_8c4kb_28', `ashby-application-form-input-${kind}-group`]}>
    {q.options.map((o, i) => <div key={o} className={`_option_8c4kb_34 ${on(o)} ashby-application-form-input-${kind}-group-option`}>
      {many
        ? <span className="ashby-application-form-input-checkbox-group-option-checkbox _container_1danv_28" data-disabled="false"><svg width="10" height="10" /><input type="checkbox" id={`${id}-labeled-checkbox-${i}`} name={o} checked={on(o)} onChange={(e) => change(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} /></span>
        : <span className={`_container_132c8_28 ${on(o) ? '_checked_132c8_90' : ''}`} data-disabled="false"><span className="_circle_132c8_77" /><input type="radio" id={`${id}-labeled-radio-${i}`} name={id} className="ashby-application-form-input-radio-group-option-radio" checked={on(o)} onChange={() => change(o)} onClick={() => on(o) && change(undefined)} /></span>}
      <label htmlFor={`${id}-labeled-${kind}-${i}`} className={`_label_8c4kb_42 ${on(o) ? '_checked_8c4kb_58' : ''} ashby-application-form-input-${kind}-group-option-label`}>{o}</label></div>)}
  </Entry>;
}

/** Rating: numbered boxes. The radio in each box has no size, and all of them repeat the question's uuid as name and id. */
function Scale({ q }) {
  const [value, setValue] = useState(saved[q.path] ?? null);
  const change = (v) => { setValue(v); save(q.path, v); };
  return <Entry q={q}><div>
    <div className="_values_1jkj9_66">{[1, 2, 3, 4, 5].map((n) => <label key={n} className={`_value_1jkj9_28 ${value === n ? '_valueSelected_1jkj9_55' : ''}`}><span>{n}</span><input className="_valueHiddenInput_1jkj9_70" type="radio" name={q.path} id={q.path} checked={value === n} onChange={() => change(n)} onClick={() => { if (value === n) change(null); }} /></label>)}</div>
    <div className="_labels_1jkj9_77"><div className="_label_1jkj9_77">Not at all</div><div className="_label_1jkj9_77">Very</div></div>
  </div></Entry>;
}

/** floating-ui: while a popup is open, everything outside it and its input is aria-hidden. */
function markOthers(keep) {
  const hidden = [];
  (function walk(parent) {
    for (const node of parent.children) {
      if (keep.includes(node)) continue;
      if (keep.some((k) => node.contains(k))) walk(node);
      else if (!node.hasAttribute('aria-hidden') && node.tagName !== 'SCRIPT') { node.setAttribute('aria-hidden', 'true'); hidden.push(node); }
    }
  })(document.body);
  return () => hidden.forEach((n) => n.removeAttribute('aria-hidden'));
}

/** The one autocomplete behind long menus, Location and School: typing opens it, only a picked result counts. */
function Autocomplete({ selected, onSelect, onSearch, results, loading = false, placeholder = 'Start typing...' }) {
  const [text, setText] = useState(selected ?? ''), [open, setOpen] = useState(false), [active, setActive] = useState(null);
  const box = useRef(null), popup = useRef(null);
  const input = () => box.current.firstElementChild;
  useEffect(() => { setText(selected ?? ''); }, [selected]);
  useEffect(() => {
    if (!open) return undefined;
    const restore = markOthers([input(), popup.current]);
    const outside = (e) => { if (!popup.current?.contains(e.target) && !input().contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { restore(); document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const pick = (r) => { onSelect(r); setActive(null); setOpen(false); onSearch(''); input().focus(); };
  const change = (e) => { const v = e.target.value; setText(v); if (v.trim()) { setOpen(true); setActive(0); } else onSelect(null); onSearch(v); };
  const press = (e) => {
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); pick(results[active]); }
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a == null ? 0 : (a + 1) % Math.max(results.length, 1))); }
  };
  // Leaving the box drops text that was not picked; the popup only closes when focus goes to something else.
  const blur = (e) => { setText(selected ?? ''); if (e.relatedTarget && !popup.current?.contains(e.relatedTarget)) setOpen(false); };
  const at = open && box.current.getBoundingClientRect();
  return <>
    <div className="_inputContainer_6x934_28" ref={box}>
      <input className="_input_6x934_28 ashby-application-form-input-autocomplete" placeholder={placeholder} aria-autocomplete="list" aria-expanded={open} aria-haspopup="listbox" aria-controls={open ? '_r_popup_' : undefined} role="combobox" value={text} onChange={change} onBlur={blur} onKeyDown={press} />
      <button className="_container_pjyt6_1 _toggleButton_6x934_32" type="button" onClick={() => { if (open) setOpen(false); else { setOpen(true); input().focus(); } }}><svg width="14" height="14" /></button>
    </div>
    {open && createPortal(<div data-floating-ui-portal=""><div ref={popup} id="_r_popup_" role="listbox" tabIndex={-1} className="_floatingContainer_6x934_106" style={{ position: 'absolute', left: at.left + scrollX, top: at.bottom + scrollY - 6, width: at.width }}>
      <div className="_resultContainer_6x934_119 ashby-application-form-input-autocomplete-popup">
        {loading ? <div className="_loading_6x934_96"><p>Loading...</p></div>
          : !results.length ? <div className="_noResults_6x934_101"><p>No results</p></div>
            : results.map((r, i) => <div key={r.label} role="option" id={`_r_${i}_`} aria-selected={active === i} className={`_result_6x934_110 ${active === i ? '_active_6x934_91' : ''} ashby-application-form-input-autocomplete-popup-result`} onClick={() => pick(r)}><span>{r.label}</span></div>)}
      </div></div></div>, document.body)}</>;
}

/** match-sorter, roughly: equal, starts with, word starts with, contains, letters in order. */
function matchSort(options, query) {
  const s = query.trim().toLowerCase();
  if (!s) return options;
  const rank = (o) => { const t = o.label.toLowerCase(); let i = 0; for (const c of t) if (c === s[i]) i++; return t === s ? 5 : t.startsWith(s) ? 4 : t.includes(` ${s}`) ? 3 : t.includes(s) ? 2 : i === s.length ? 1 : 0; };
  return options.map((o) => [rank(o), o]).filter(([r]) => r).sort((a, b) => b[0] - a[0]).map(([, o]) => o);
}

/** More than eight options: a menu you type in. */
function LongMenu({ q }) {
  const options = q.options.map((label) => ({ label }));
  const [value, setValue] = useState(saved[q.path] ?? null), [results, setResults] = useState(options);
  const change = (o) => { setValue(o?.label ?? null); save(q.path, o?.label); };
  return <Entry q={q} fieldset={['_container_wz442_28']}><Autocomplete selected={value} onSelect={change} onSearch={(t) => setResults(matchSort(options, t))} results={results} /></Entry>;
}

/** Search on the server, 300 ms after the last key. */
function Search({ operation, placeholder, selected, onSelect }) {
  const [text, setText] = useState(''), [found, setFound] = useState({ text: '', list: [] });
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) return undefined;
    let stale = false;
    const t = setTimeout(async () => { const list = await api(operation, { text }); if (!stale) setFound({ text, list }); }, 300);
    return () => { stale = true; clearTimeout(t); };
  }, [text]);
  return <Autocomplete placeholder={placeholder} selected={selected} onSelect={onSelect} onSearch={(t) => { typed.current = true; setText(t); }} results={found.list} loading={found.text !== text} />;
}

function Location({ q }) {
  const [value, setValue] = useState(saved[q.path] ?? null);
  return <Entry q={q}><Search operation="ApiAutocompleteGeoLocation" selected={value} onSelect={(r) => { setValue(r?.label ?? null); save(q.path, r?.label); }} /></Entry>;
}
