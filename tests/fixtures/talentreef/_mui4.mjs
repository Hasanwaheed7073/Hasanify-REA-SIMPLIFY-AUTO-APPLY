/**
 * Material-UI 4 controls (the version TalentReef and Fountain still run; only its successor is installed here), rebuilt from
 * the live DOM of both and from the published behaviour of @material-ui/core 4.12 and @material-ui/lab:
 *  - Select: a <div role="button" aria-haspopup="listbox"> that opens on mousedown or a key, never on click; while empty it shows a
 *    zero-width space. Its list is a popover at the end of <body>, the rest of the page is aria-hidden meanwhile.
 *  - Autocomplete: role="combobox" sits on the root element, not on the box; the list filters while typing; without `free` a text
 *    that was not picked is thrown away when the box loses focus.
 *  - TextField, radio groups, checkboxes. Everything is controlled by React.
 * MUI4 is JSX source for appPage(); put it in front of the page's own code.
 */
export const MUI4 = `
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const cx = (...a) => a.filter(Boolean).join(' ');
const ZW = String.fromCharCode(8203);
const Star = () => <span aria-hidden="true" className="MuiFormLabel-asterisk MuiInputLabel-asterisk"> *</span>;
const Notch = ({ label }) => <fieldset aria-hidden="true" className="MuiOutlinedInput-notchedOutline"><legend><span>{label ?? ZW}</span></legend></fieldset>;
const Ripple = () => <span className="MuiTouchRipple-root"></span>;

function TextField({ id, name = id, label, value, onChange, type = 'text', required, placeholder = '', maxLength, multiline, start, inputProps, inputRef, end, rootClass, labelRequired = required }) {
  const cls = 'MuiInputBase-input MuiOutlinedInput-input';
  return <div className="MuiFormControl-root MuiTextField-root MuiFormControl-fullWidth">
    {label != null && <label className={cx('MuiFormLabel-root MuiInputLabel-root MuiInputLabel-formControl MuiInputLabel-animated MuiInputLabel-shrink MuiInputLabel-outlined', value && 'MuiFormLabel-filled', required && 'Mui-required')} data-shrink="true" htmlFor={id} id={id + '-label'}>{label}{labelRequired && <Star />}</label>}
    <div className={cx('MuiInputBase-root MuiOutlinedInput-root MuiInputBase-fullWidth MuiInputBase-formControl', multiline && 'MuiInputBase-multiline', rootClass)}>
      {start && <div className="MuiInputAdornment-root MuiInputAdornment-positionStart"><p className="MuiTypography-root MuiTypography-body1 MuiTypography-colorTextSecondary">{start}</p></div>}
      {multiline
        ? <><textarea aria-invalid="false" id={id} name={name} placeholder={placeholder} required={required} rows={3} className={cls + ' MuiInputBase-inputMultiline'} value={value} onChange={(e) => onChange(e.target.value, e)} /><textarea aria-hidden="true" className={cls + ' MuiInputBase-inputMultiline'} readOnly tabIndex={-1} value="x" style={{ visibility: 'hidden', position: 'absolute', overflow: 'hidden', height: 0, top: 0, left: 0 }} /></>
        : <input ref={inputRef} aria-invalid="false" id={id} name={name} placeholder={placeholder} required={required} type={type} maxLength={maxLength} className={cls} value={value} onChange={(e) => onChange(e.target.value, e)} {...inputProps} />}
      {end}<Notch label={label} />
    </div></div>;
}

/** options: [[value, text]] */
function Select({ id, name, label, value, onChange, options, required, multiple }) {
  const [open, setOpen] = useState(false), show = useRef(null), menu = useRef(null);
  const has = (v) => (multiple ? value.includes(v) : value === v);
  useEffect(() => { const root = document.getElementById('root'); if (open) root.setAttribute('aria-hidden', 'true'); else root.removeAttribute('aria-hidden'); if (open) (menu.current?.querySelector('[aria-selected=true]') ?? menu.current?.querySelector('li'))?.focus(); }, [open]);
  const shut = () => setTimeout(() => { setOpen(false); show.current?.focus(); }, 30);
  const pick = (v) => { if (multiple) onChange(has(v) ? value.filter((x) => x !== v) : [...value, v]); else { onChange(v); shut(); } };
  const text = options.filter(([v]) => has(v)).map(([, t]) => t).join(', ');
  return <div className="MuiFormControl-root MuiFormControl-marginNormal MuiFormControl-fullWidth">
    {label != null && <label className={cx('MuiFormLabel-root MuiInputLabel-root MuiInputLabel-formControl MuiInputLabel-shrink MuiInputLabel-outlined', text && 'MuiFormLabel-filled')} data-shrink="true" id={id + '-label'}>{label}{required && <Star />}</label>}
    <div className="MuiInputBase-root MuiOutlinedInput-root MuiInputBase-formControl">
      <div ref={show} className="MuiSelect-root MuiSelect-select MuiSelect-selectMenu MuiSelect-outlined MuiInputBase-input MuiOutlinedInput-input" tabIndex={0} role="button" aria-expanded={open ? 'true' : undefined} aria-haspopup="listbox" aria-labelledby={id + '-label ' + id} id={id}
        onMouseDown={(e) => { if (e.button) return; e.preventDefault(); show.current.focus(); setOpen(true); }} onKeyDown={(e) => { if ([' ', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) { e.preventDefault(); setOpen(true); } }}>{text || <span dangerouslySetInnerHTML={{ __html: '&#8203;' }} />}</div>
      <input name={name} aria-hidden="true" tabIndex={-1} className="MuiSelect-nativeInput" required={required} value={multiple ? value.join(',') : value} onChange={(e) => { if (options.some(([v]) => v === e.target.value)) onChange(e.target.value); }} />
      <svg className="MuiSvgIcon-root MuiSelect-icon MuiSelect-iconOutlined" focusable="false" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 10l5 5 5-5z"></path></svg><Notch label={label} /></div>
    {open && createPortal(<div role="presentation" className="MuiPopover-root" id={'menu-' + (name ?? '')} style={{ position: 'fixed', zIndex: 1300, inset: 0 }} onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); shut(); } }}>
      <div aria-hidden="true" style={{ zIndex: -1, position: 'fixed', inset: 0, background: 'transparent' }} onClick={shut}></div><div tabIndex={0} data-test="sentinelStart"></div>
      <div ref={menu} className="MuiPaper-root MuiMenu-paper MuiPopover-paper MuiPaper-elevation8 MuiPaper-rounded" tabIndex={-1} style={{ position: 'absolute', top: 90, left: 220, maxHeight: 420, overflow: 'auto', background: '#fff', border: '1px solid #999' }}><ul className="MuiList-root MuiMenu-list MuiList-padding" role="listbox" tabIndex={-1} aria-labelledby={id + '-label'}>
        {options.map(([v, t]) => <li key={v} className={cx('MuiButtonBase-root MuiListItem-root MuiMenuItem-root MuiListItem-gutters MuiListItem-button', has(v) && 'Mui-selected')} tabIndex={has(v) ? 0 : -1} role="option" aria-selected={has(v)} aria-disabled="false" data-value={v} onClick={() => pick(v)} onKeyDown={(e) => { const next = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (next) { e.preventDefault(); e.currentTarget[next]?.focus(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(v); } }}>{t}<Ripple /></li>)}
      </ul></div><div tabIndex={0} data-test="sentinelEnd"></div></div>, document.body)}</div>;
}

/** options: [{ value, label }], value: one of them or null. free: any text counts (and is reported to onText). load(text) → options that arrive later. */
function Autocomplete({ id, name, label, options = [], value, onChange, text, onText, free, placeholder, required, testid }) {
  const [typed, setTyped] = useState(value?.label ?? ''), [open, setOpen] = useState(false), [at, setAt] = useState(-1), box = useRef(null);
  const shown = free ? text : typed, write = (t) => (free ? onText(t) : setTyped(t));
  useEffect(() => { if (!free) setTyped(value?.label ?? ''); }, [value]);
  const q = value && shown === value.label ? '' : shown.toLowerCase(), list = free ? options : options.filter((o) => o.label.toLowerCase().includes(q));
  const pick = (o) => { onChange(o); if (!free) setTyped(o.label); setOpen(false); };
  const up = open && (list.length > 0 || !free);
  return <><div className={cx('MuiAutocomplete-root MuiAutocomplete-fullWidth', free ? 'MuiAutocomplete-hasClearIcon' : 'MuiAutocomplete-hasPopupIcon')} role="combobox" aria-expanded={up} data-testid={testid}
      onMouseDown={(e) => { if (e.target !== box.current) e.preventDefault(); }} onClick={() => box.current.focus()}
      onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); setAt((i) => Math.min(list.length - 1, i + 1)); } if (e.key === 'Enter' && up && at >= 0) { e.preventDefault(); pick(list[at]); } if (e.key === 'Escape') setOpen(false); }}>
    <TextField id={id} name={name ?? null} label={label} required={required} placeholder={placeholder} value={shown} inputRef={box} rootClass="MuiAutocomplete-inputRoot MuiInputBase-adornedEnd MuiOutlinedInput-adornedEnd"
      onChange={(t) => { write(t); setAt(-1); if (t === '' && value) onChange(null); setOpen(true); }}
      inputProps={{ autoComplete: 'off', 'aria-autocomplete': free ? 'both' : 'list', autoCapitalize: 'none', spellCheck: 'false', 'aria-controls': up ? id + '-popup' : undefined,
        onMouseDown: () => { if (shown === '' || !open) setOpen((o) => !o); }, onBlur: () => { setOpen(false); if (!free) setTyped(value?.label ?? ''); } }}
      end={<div className="MuiAutocomplete-endAdornment">{!free && <button className="MuiButtonBase-root MuiIconButton-root MuiAutocomplete-popupIndicator" tabIndex={-1} type="button" aria-label={up ? 'Close' : 'Open'} title={up ? 'Close' : 'Open'} onClick={() => setOpen(!open)}><span className="MuiIconButton-label">&#9662;</span><Ripple /></button>}</div>} /></div>
    {up && createPortal(<div role="presentation" className="MuiAutocomplete-popper" style={{ position: 'absolute', top: (box.current?.getBoundingClientRect().bottom ?? 0) + scrollY + 4, left: box.current?.getBoundingClientRect().left ?? 0, width: 420, zIndex: 1300 }}><div className="MuiPaper-root MuiAutocomplete-paper MuiPaper-elevation1 MuiPaper-rounded" style={{ background: '#fff', border: '1px solid #999' }}>
      {list.length ? <ul className="MuiAutocomplete-listbox" role="listbox" aria-labelledby={id + '-label'} id={id + '-popup'} style={{ maxHeight: 260, overflow: 'auto', listStyle: 'none', margin: 0, padding: 0 }} onMouseDown={(e) => e.preventDefault()}>
        {list.map((o, i) => <li key={o.value} tabIndex={-1} role="option" id={id + '-option-' + i} data-option-index={i} aria-disabled="false" aria-selected={o === value} data-focus={i === at ? 'true' : undefined} className="MuiAutocomplete-option" onMouseOver={() => setAt(i)} onClick={() => pick(o)} style={{ padding: 6 }}>{o.label}</li>)}</ul> : <div className="MuiAutocomplete-noOptions">No options</div>}</div></div>, document.body)}</>;
}

/** options: [[value, text]] */
function RadioRow({ id, name, value, onChange, options, required, size }) {
  return <div className="MuiFormGroup-root" role="radiogroup" id={id}>{options.map(([v, t]) => <label className="MuiFormControlLabel-root" key={v}>
    <span className={cx('MuiButtonBase-root MuiIconButton-root MuiRadio-root MuiRadio-colorPrimary MuiIconButton-colorPrimary', value === v && 'Mui-checked')} aria-disabled="false"><span className="MuiIconButton-label"><input name={name} type="radio" required={required} value={v} checked={value === v} onChange={() => onChange(v)} /><div className="dot"></div></span><Ripple /></span>
    <span className="MuiTypography-root MuiFormControlLabel-label MuiTypography-body1">{t}</span></label>)}</div>;
}
function Tick({ id, name, value = '', checked, onChange, children, inputProps }) {
  const box = <span className={cx('MuiButtonBase-root MuiIconButton-root MuiCheckbox-root MuiCheckbox-colorPrimary MuiIconButton-colorPrimary', checked && 'Mui-checked')} aria-disabled="false"><span className="MuiIconButton-label"><input id={id} name={name} type="checkbox" value={value} checked={checked} onChange={(e) => onChange(e.target.checked)} {...inputProps} /><div className="dot box"></div></span><Ripple /></span>;
  return children == null ? box : <label className="MuiFormControlLabel-root">{box}<span className="MuiTypography-root MuiFormControlLabel-label MuiTypography-body1">{children}</span></label>;
}
`;

export const MUI4_CSS = `<style>body{font:16px Roboto,sans-serif;margin:0}main{max-width:760px;margin:auto;padding:12px}fieldset{border:0;padding:0;margin:0;min-width:0}.MuiFormControl-root{display:flex;flex-direction:column;position:relative;margin:10px 0}.MuiInputLabel-outlined{position:absolute;top:-8px;left:12px;font-size:12px;background:#fff;z-index:1}
.MuiInputBase-root{position:relative;display:inline-flex;align-items:center;min-height:42px}.MuiInputBase-input{font:inherit;padding:11px 12px;width:100%;border:0;background:none;box-sizing:border-box}.MuiOutlinedInput-notchedOutline{position:absolute;inset:-5px 0 0;border:1px solid #bbb;pointer-events:none;padding:0 8px;margin:0;overflow:hidden}.MuiOutlinedInput-notchedOutline legend{visibility:hidden;font-size:9px;height:11px}
.MuiSelect-nativeInput{position:absolute;bottom:0;left:0;width:100%;opacity:0;pointer-events:none}.MuiSelect-icon{position:absolute;right:7px;pointer-events:none}.MuiSelect-root{cursor:pointer;min-height:20px}.MuiFormControlLabel-root{display:inline-flex;align-items:center;margin:2px 12px 2px -8px;cursor:pointer}.MuiIconButton-root{position:relative;padding:9px;display:inline-flex}
.dot{width:18px;height:18px;border:2px solid #777;border-radius:50%}.box{border-radius:3px}.Mui-checked .dot{background:#3f51b5}.MuiIconButton-label input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:inherit}.MuiMenuItem-root{list-style:none;padding:6px 16px;cursor:pointer}.MuiList-root{margin:0;padding:8px 0}[hidden]{display:none!important}</style>`;

/** By hand, with mouse and keyboard only. */
import { poll, press, sleep } from '../fountain/_tools.mjs';
export async function pickFrom(page, id, text) {
  await page.click(`[id="${id}"]`);
  await press(page, '[role="option"]', text);
  await poll(() => page.evaluate(() => !document.querySelector('[role="listbox"]')), 2000);
  await sleep(40);
}
