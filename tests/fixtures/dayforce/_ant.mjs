/**
 * Ant Design 5 controls the way Dayforce's candidate site renders them. Structure
 * copied from a live guest application form; behaviour from the site's own public
 * script (rc-select, rc-upload): a list opens on MOUSE DOWN, options are chosen on
 * click, lists without a search box contain a read-only transparent input, and an
 * uploader replaces its <input type=file> after every single change.
 */
export const ANT = `
import React, { useState, useRef, useEffect, useId } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
const PRE = 'jobPostingApplication_';
const cx = (...a) => a.filter(Boolean).join(' ');

/** The site's form state: what it would send. */
const form = { data: {}, listeners: new Set() };
const setField = (k, v) => { form.data = { ...form.data, [k]: v }; form.listeners.forEach((f) => f()); };
const useForm = () => { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); form.listeners.add(f); return () => form.listeners.delete(f); }, []); return form.data; };
window.__answers = () => Object.fromEntries(Object.entries(form.data).filter(([, v]) => v != null && v !== ''));

function Item({ id, label, required, testId, children }) {
  return (
    <div className="ant-form-item css-8opsn3"><div test-id={testId + '-form-item'} className="ant-row ant-form-item-row css-8opsn3">
      {label ? <div className="ant-col ant-form-item-label css-8opsn3"><label htmlFor={id} className={required ? 'ant-form-item-required' : ''} title={typeof label === 'string' ? label : ''}>{label}</label></div> : null}
      <div className="ant-col ant-form-item-control css-8opsn3"><div className="ant-form-item-control-input"><div className="ant-form-item-control-input-content">{children}</div></div></div>
    </div></div>
  );
}
const Col = ({ wide, children }) => <div className={'ant-col ant-col-xs-24 css-8opsn3 ant-col-md-' + (wide ? 24 : 12)} style={{ padding: '0 8px' }}>{children}</div>;
const Row = ({ children }) => <div className="ant-row css-8opsn3" style={{ margin: '0 -8px' }}>{children}</div>;

/** Text box, native date box or text area bound to one form field. */
function Text({ name, label, required, testId, type = 'text', area, wide, noPaste, max, ...rest }) {
  const data = useForm(), id = PRE + name.replaceAll('.', '_');
  const p = { id, 'aria-required': required || undefined, value: data[name] ?? '', maxLength: max, onChange: (e) => setField(name, e.target.value), onPaste: noPaste ? (e) => e.preventDefault() : undefined, ...rest };
  return <Col wide={wide ?? area}><Item id={id} label={label} required={required} testId={testId}>
    {area ? <textarea rows="4" test-id={testId + '-textarea-input'} className="ant-input css-8opsn3 ant-input-outlined" {...p} />
      : <input type={type} test-id={testId + (type === 'date' ? '-datepicker' : '-text-input')} className="ant-input css-8opsn3 ant-input-outlined" {...p} />}
  </Item></Col>;
}

let selects = 4;
const NO_OPEN = new Set([8, 9, 16, 17, 18, 20, 27, 91, 92, 93, 186, 187]);
function Select({ id: given, options, value, onChange, showSearch, filter, disabled, testId, ariaLabel, required, className, short }) {
  const [auto] = useState(() => 'rc_select_' + selects++);
  const id = given ?? auto;
  const [open, setOpen] = useState(false), [mounted, setMounted] = useState(false), [search, setSearch] = useState(''), [active, setActive] = useState(0);
  const root = useRef(), popup = useRef(), input = useRef(), later = useRef();
  const shown = options.filter((o) => !search || filter(search, o));
  const chosen = options.find((o) => o.value === value);
  const toggle = (v) => { if (disabled) return; clearTimeout(later.current); setMounted(true); setOpen(v); if (!v) setSearch(''); };
  const pick = (o) => { if (!o) return; onChange(o.value); setSearch(''); setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!root.current?.contains(e.target) && !popup.current?.contains(e.target)) toggle(false); };
    window.addEventListener('mousedown', out);
    return () => window.removeEventListener('mousedown', out);
  }, [open]);
  const box = root.current?.getBoundingClientRect();
  return (
    <div ref={root} className={cx('ant-select ant-select-outlined ant-select-in-form-item css-8opsn3 ant-select-single ant-select-show-arrow', showSearch && 'ant-select-show-search', open && 'ant-select-open', disabled && 'ant-select-disabled', className)} test-id={testId} aria-label={ariaLabel}
      onBlur={() => { later.current = setTimeout(() => toggle(false), 10); }}>
      <div className="ant-select-selector"
        onMouseDown={(e) => { if (disabled) return; const onInput = e.target === input.current; if (!onInput) e.preventDefault(); if (!showSearch || !onInput || !open) toggle(!open); }}
        onClick={(e) => { if (e.target !== input.current) input.current.focus(); }}>
        <span className="ant-select-selection-wrap">
          <span className="ant-select-selection-search"><input ref={input} id={id} autoComplete="off" className="ant-select-selection-search-input" role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-owns={id + '_list'} aria-autocomplete="list" aria-controls={id + '_list'}
            aria-label={ariaLabel} aria-required={required || undefined} readOnly={!showSearch} unselectable={showSearch ? undefined : 'on'} type="search" disabled={disabled} value={showSearch ? search : ''} style={showSearch ? undefined : { opacity: 0 }}
            onChange={(e) => { setSearch(e.target.value); setActive(0); setMounted(true); setOpen(true); }}
            onKeyDown={(e) => {
              if (open && e.key === 'Enter') { pick(shown[active]); return; }
              if (open && e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, shown.length - 1));
              if (open && e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
              if (e.key === 'Escape') toggle(false);
              if (!NO_OPEN.has(e.which)) toggle(true);
            }} /></span>
          {chosen ? <span className="ant-select-selection-item" title={typeof chosen.label === 'string' ? chosen.label : undefined} style={search ? { visibility: 'hidden' } : undefined}>{short ? chosen.short : chosen.label}</span> : !search && <span className="ant-select-selection-placeholder"></span>}
        </span>
      </div>
      <span className="ant-select-arrow" unselectable="on" aria-hidden="true" style={{ userSelect: 'none' }}><span role="img" aria-label="down" className="anticon anticon-down ant-select-suffix">v</span></span>
      {mounted && createPortal(
        <div ref={popup} className={cx('ant-select-dropdown css-8opsn3 ant-select-dropdown-placement-bottomLeft', !open && 'ant-select-dropdown-hidden')} style={{ position: 'absolute', zIndex: 1050, background: '#fff', border: '1px solid #ccc', minWidth: 160, left: (box?.left ?? 0) + scrollX, top: (box?.bottom ?? 0) + scrollY, display: open ? undefined : 'none' }}>
          <div><div className="rc-virtual-list" style={{ position: 'relative' }}><div className="rc-virtual-list-holder" style={{ maxHeight: 256, overflowY: 'auto' }} onMouseDown={(e) => e.preventDefault()}><div>
            <div className="rc-virtual-list-holder-inner" role="listbox" id={id + '_list'} style={{ display: 'flex', flexDirection: 'column' }}>
              {shown.length ? shown.map((o, i) => <div key={o.value} role="option" id={id + '_list_' + i} aria-selected={o.value === value} title={typeof o.label === 'string' ? o.label : undefined}
                className={cx('ant-select-item ant-select-item-option', i === active && 'ant-select-item-option-active', o.value === value && 'ant-select-item-option-selected')} onMouseMove={() => setActive(i)} onClick={() => pick(o)}><div className="ant-select-item-option-content">{o.label}</div></div>) : <div className="ant-select-item-empty">No data</div>}
            </div></div></div></div></div>
        </div>, document.body)}
    </div>
  );
}

/** A list bound to one form field. Dayforce's own lists have no search box; country and state do. */
function Dropdown({ name, label, required, options, testId, showSearch, disabled, wide, onPick }) {
  const data = useForm(), id = PRE + name.replaceAll('.', '_');
  return <Col wide={wide}><Item id={id} label={label} required={required} testId={testId}>
    <Select id={id} testId={testId + '-dropdown'} options={options} value={data[name]} required={required} showSearch={showSearch} disabled={disabled}
      filter={(q, o) => o.label.toLowerCase().includes(q.toLowerCase())} onChange={(v) => { setField(name, v); onPick?.(v); }} />
  </Item></Col>;
}

/**
 * Yes/no, single choice and "tick all" questions. The visible question is the
 * form item's label; the fieldset's own <legend> is EMPTY and only points to it.
 */
function Choice({ name, label, required, options, testId, multi, ariaLabel, wide }) {
  const data = useForm(), key = useId(), id = PRE + name.replaceAll('.', '_'), value = data[name];
  return (
    <fieldset aria-label={ariaLabel}><legend className="sr-only" aria-labelledby={key}></legend><Col wide={wide}>
      <Item id={id} testId={testId} required={required} label={label ? <span id={key}>{label}</span> : null}>
        {multi
          ? <div className="ant-checkbox-group block css-8opsn3" id={id} test-id={testId + '-multiCheckbox'}>{options.map((o) => <div key={o.value}><label className="ant-checkbox-wrapper ant-checkbox-group-item css-8opsn3"><span className="ant-checkbox ant-wave-target css-8opsn3"><input className="ant-checkbox-input" type="checkbox" value={o.value} checked={!!value?.includes(o.value)} onChange={(e) => setField(name, e.target.checked ? [...(value ?? []), o.value] : value.filter((v) => v !== o.value))} /><span className="ant-checkbox-inner"></span></span><span className="ant-checkbox-label">{o.label}</span></label></div>)}</div>
          : <div className="ant-radio-group ant-radio-group-outline css-8opsn3" id={id} aria-required={required || undefined}><div className="ant-space css-8opsn3 ant-space-vertical">{options.map((o) => <div className="ant-space-item" key={o.value}><label className="ant-radio-wrapper css-8opsn3"><span className="ant-radio ant-wave-target css-8opsn3"><input aria-required={required || undefined} className="ant-radio-input" type="radio" name={name.replaceAll('.', ',')} value={o.value} checked={value === o.value} onChange={() => setField(name, o.value)} /><span className="ant-radio-inner"></span></span><span className="ant-radio-label">{o.label}</span></label></div>)}</div></div>}
      </Item></Col></fieldset>
  );
}

/** rc-upload: after every change the input gets a new React key, so the browser sees a brand-new, empty file box. */
function Upload({ id, required, accept, button, testId, files, disabled, onFile, onRemove }) {
  const [uid, setUid] = useState(0);
  return (
    <span className="ant-upload-wrapper css-8opsn3">
      <div className="ant-upload ant-upload-select"><span className="ant-upload">
        <input key={uid} aria-required={required || undefined} id={id} accept={accept} type="file" name="file" style={{ display: 'none' }} onClick={(e) => e.stopPropagation()}
          onChange={(e) => { const f = e.target.files[0]; if (f) onFile(f); setUid((n) => n + 1); }} />
        <button tabIndex="0" role="presentation" test-id={testId} type="button" className="ant-btn css-8opsn3 ant-btn-round ant-btn-primary" disabled={disabled} onClick={(e) => e.currentTarget.previousSibling.click()}><span>{button}</span></button>
      </span></div>
      <div className="ant-upload-list ant-upload-list-text">{files.map((f) => <div className="ant-upload-list-item-container" key={f.uid}><div className={'ant-upload-list-item ant-upload-list-item-' + f.status}><span className="ant-upload-list-item-name" title={f.name}>{f.name}</span><button title="Remove file" type="button" className="ant-btn ant-upload-list-item-action" onClick={onRemove}><span role="img" aria-label="Delete">x</span></button></div></div>)}</div>
    </span>
  );
}

const Page = ({ step, children }) => (
  <div id="__next"><header className="ant-layout-header css-8opsn3"><div test-id="header-language-select" className="ant-col css-8opsn3"><Language /></div></header>
    <main className="ant-layout-content css-8opsn3" id="main-content"><h1 className="ant-typography css-8opsn3" test-id="job-detail-title">Senior Data Analyst</h1>
      <div className="ant-steps ant-steps-horizontal" role="list" aria-label="Application steps">{['Candidate Info', 'Questionnaire', 'Submit'].map((t) => <div role="listitem" key={t} aria-current={t === step ? 'step' : 'false'} className="ant-steps-item"><button type="button" aria-disabled="true"><span>{t}</span></button></div>)}</div>
      {children}
      <div className="ant-row ant-row-space-between"><button test-id="application-cancel" type="button" className="ant-btn"><span>Cancel</span></button><button test-id="application-next-step" type="button" className="ant-btn ant-btn-primary" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}><span>Next</span></button></div>
    </main></div>
);
/** The header's language list: the same control, already holding a value. It must never change. */
form.data.siteLanguage = 'en-US';
const Language = () => { const data = useForm(); return <Select id="lang-select" ariaLabel="Language" options={[{ value: 'en-US', label: 'English (United States)' }, { value: 'es-US', label: 'Español' }, { value: 'fr-CA', label: 'Français' }]} value={data.siteLanguage} onChange={(v) => setField('siteLanguage', v)} />; };
const mount = (el) => createRoot(document.getElementById('root')).render(el);
`;

export const url = 'https://jobs.dayforcehcm.com/en-US/acmelogistics/CANDIDATEPORTAL/jobs/4711/apply/manualApplication?applicationSource=Manual';
const css = (name) => `#jobPostingApplication_${name.replaceAll('.', '_')}`;

/** What a person does: click into the box and type. */
export const type = async (page, name, text) => { await page.click(css(name)); await page.keyboard.type(text); await page.keyboard.press('Tab'); };
/** Click a list, optionally search, click the option with exactly this text. */
export async function choose(page, selector, text, search) {
  await page.click(selector.startsWith('[') ? selector : `.ant-select:has(${css(selector)}) .ant-select-selector`);
  if (search) await page.keyboard.type(search);
  const option = await page.waitForSelector(`::-p-xpath(//div[contains(@class,"ant-select-dropdown") and not(contains(@class,"hidden"))]//div[@role="option"][normalize-space(.)=${JSON.stringify(text)}])`, { visible: true });
  await option.click();
}
/** Click the option with this text of a radio or tick-box question. */
export const tick = async (page, name, text) => { const label = await page.waitForSelector(`::-p-xpath(//*[@id="jobPostingApplication_${name.replaceAll('.', '_')}"]//label[normalize-space(.)=${JSON.stringify(text)}])`); await label.click(); };
