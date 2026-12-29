/**
 * Workday's form controls for the simulated pages in this folder. Own implementation, no Workday code; the behaviour was
 * checked against the public candidate pages of December 2026 (version 2026.50). What a filler has to cope with:
 *
 *  Text      the site learns the value when the focus leaves the box, and then draws a NEW <input>.
 *  Date      month and year are 1-pixel spin boxes. The site learns the date only when the focus leaves the WHOLE group;
 *            a date that is incomplete at that moment is thrown away and shown back garbled (a lone "03" becomes 2003).
 *  Dropdown  options are requested when the field appears. Until they arrive the list holds only "Select One", and a
 *            saved answer is shown as "Select One" too. Picking is reported by a change event made by the page's script.
 *  Prompt    a search box whose text is never an answer: pick from the list (folders, server search on Enter, only the
 *            rows in view exist in the page). Leaving the box wipes the text.
 *  Upload    up to 5 files, duplicates allowed; the file input is emptied right after every upload.
 */
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** The group of fields a control belongs to: { prefix, values, errors, set(name, value), fail(id, message), delays } */
export const Group = createContext(null);

function useField({ name }) {
  const g = useContext(Group);
  const id = `${g.prefix}--${name}`;
  return { id, value: g.values[name], error: g.errors[id], delays: g.delays, set: (v) => g.set(name, v), fail: (m) => g.fail(id, m) };
}
const aria = (field, f) => ({ id: f.id, 'aria-required': !!field.required, 'aria-invalid': f.error ? true : undefined, 'aria-describedby': f.error ? `error1-${f.id}` : undefined });

/** Label, control and error text. Questions with rich text and grouped controls use fieldset/legend, without a label "for". */
function Row({ field, f, group, children }) {
  const star = field.required ? <abbr title="required" aria-hidden="true">*</abbr> : null;
  const caption = field.rich
    ? <div><div data-automation-id="richText"><p>{field.label}{star}</p></div></div>
    : <label htmlFor={group ? undefined : f.id} id={group ? `label-${f.id}` : undefined}><span>{field.label}{star}</span></label>;
  const body = <div><div>{children}</div><div>{f.error && <p id={`error1-${f.id}`} data-automation-id="inputAlert">Error: {f.error}</p>}</div></div>;
  return (
    <div data-automation-id={`formField-${field.name}`} data-fkit-id={f.id} className="field">
      {group || field.rich ? <fieldset><legend>{caption}</legend>{body}</fieldset> : <>{caption}{body}</>}
    </div>
  );
}

export function Text({ field }) {
  const f = useField(field);
  const save = (el) => { if (el.value !== (f.value ?? '')) f.set(el.value); };
  return (
    <Row field={field} f={f}>
      <input key={f.value ?? ''} type="text" name={field.name} defaultValue={f.value ?? ''} {...aria(field, f)}
        onBlur={(e) => save(e.target)} onInput={(e) => { if (document.activeElement !== e.target) save(e.target); }} />
    </Row>
  );
}

export function Area({ field }) {
  const f = useField(field);
  return <Row field={field} f={f}><textarea defaultValue={f.value ?? ''} {...aria(field, f)} onBlur={(e) => { if (e.target.value !== (f.value ?? '')) f.set(e.target.value); }} /></Row>;
}

/** The email of the account: shown, not editable. */
export function Fixed({ field }) {
  const f = useField(field);
  return <Row field={field} f={f}><span id={f.id}>{f.value}</span></Row>;
}

export function Tick({ field }) {
  const f = useField(field);
  return <Row field={field} f={f}><div className="tick"><input type="checkbox" name={field.name} checked={!!f.value} onChange={(e) => f.set(e.target.checked)} {...aria(field, f)} /><span /></div></Row>;
}

export function YesNo({ field }) {
  const f = useField(field);
  return (
    <Row field={field} f={f} group>
      <div name={field.name} id={f.id} aria-labelledby={`label-${f.id}`} aria-required={!!field.required}>
        {[['Yes', 'true'], ['No', 'false']].map(([text, v]) => (
          <div key={v} className="tick"><input type="radio" id={`${f.id}-${v}`} name={field.name} value={v} checked={f.value === text} aria-checked={f.value === text} onChange={() => f.set(text)} />
            <span /><label htmlFor={`${f.id}-${v}`}>{text}</label></div>
        ))}
      </div>
    </Row>
  );
}

/** Several boxes for one question. With `single`, ticking one disables the others until it is unticked. */
export function Checks({ field }) {
  const f = useField(field);
  const on = f.value ?? [];
  return (
    <Row field={field} f={f} group>
      <span data-automation-id={`${field.name}-CheckboxGroup`}><div role="grid" className="ReactVirtualized__Grid">
        {field.options.map((text) => {
          const id = `${code(text)}-${field.name}`;
          return (
            <div role="row" key={text}><div role="cell"><div className="tick">
              <input type="checkbox" id={id} checked={on.includes(text)} disabled={!!field.single && on.length > 0 && !on.includes(text)} aria-required={!!field.required}
                onChange={(e) => f.set(e.target.checked ? [...on, text] : on.filter((x) => x !== text))} /><span /><label htmlFor={id}>{text}</label>
            </div></div></div>);
        })}
      </div></span>
    </Row>
  );
}

/** Stable made-up 32-digit id for an option, like the ones the real lists carry. */
export function code(text) {
  let a = 0x811c9dc5, b = 0x1000193;
  for (const c of text) { a = Math.imul(a ^ c.charCodeAt(0), 0x01000193) >>> 0; b = Math.imul(b + c.charCodeAt(0), 0x85ebca6b) >>> 0; }
  return [a, b, a ^ b, (a + b) >>> 0].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

export function Select({ field }) {
  const f = useField(field);
  const listId = useId();
  const [options, setOptions] = useState([]);
  const [phase, setPhase] = useState('closed'); // closed > opening > opened > closing, 200 ms each way
  const [at, setAt] = useState(0);
  const button = useRef(null), hidden = useRef(null), menu = useRef(null), timer = useRef(0), keys = useRef({ text: '', timer: 0 });
  useEffect(() => {
    let alive = true;
    wait(field.delay ?? f.delays.options).then(() => alive && setOptions(field.options.map((label) => ({ value: code(label), label }))));
    return () => { alive = false; };
  }, [field.options]);
  const all = [{ value: '', label: 'Select One', disabled: !!field.required }, ...options];
  const index = Math.max(0, all.findIndex((o) => o.value === (f.value?.id ?? '')));
  const isOpen = phase !== 'closed';
  const go = (now, then) => { clearTimeout(timer.current); setPhase(now); timer.current = setTimeout(() => setPhase(then), 200); };
  const open = () => { setAt(index); go('opening', 'opened'); };
  const close = () => go('closing', 'closed');
  const report = (value) => { // the pick travels through a hidden text input and an event made by the page itself
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(hidden.current, value);
    hidden.current.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const pick = (o) => { if (o.disabled) return; if (phase !== 'closing') close(); button.current.focus(); report(o.value); }; // works while the list fades out, too
  useEffect(() => {
    if (!isOpen) return undefined;
    const outside = (e) => { if (!menu.current?.contains(e.target) && !button.current?.contains(e.target)) close(); };
    const escape = (e) => { if (e.key === 'Escape') { close(); button.current?.focus(); } };
    document.addEventListener('mousedown', outside); document.addEventListener('keydown', escape);
    menu.current?.focus();
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [isOpen]);
  const onKeyDown = (e) => {
    const closed = phase === 'closed' || phase === 'closing';
    if (e.key.length === 1 && e.key !== ' ') { // typing a name jumps to it; with the list closed it picks at once
      const k = keys.current;
      clearTimeout(k.timer); k.timer = setTimeout(() => { k.text = ''; }, 500); k.text += e.key.toLowerCase();
      const n = all.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(k.text));
      if (n >= 0) { if (closed) report(all[n].value); else setAt(n); }
    } else if (/^Arrow(Up|Down)$/.test(e.key)) { if (closed) open(); else setAt((n) => Math.min(all.length - 1, Math.max(0, n + (e.key === 'ArrowUp' ? -1 : 1)))); }
    else if (e.key === ' ' || e.key === 'Enter') { if (!closed) pick(all[at]); else if (e.key === ' ') open(); else return; }
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  return (
    <Row field={field} f={f}>
      <div className="select">
        <button ref={button} type="button" aria-haspopup="listbox" aria-expanded={isOpen || undefined} aria-controls={isOpen ? listId : undefined} name={field.name} value={all[index].value}
          {...aria(field, f)} aria-label={`${field.rich ? '' : field.label} ${all[index].label}${field.required ? ' Required' : ''}`}
          onClick={() => (phase === 'closed' || phase === 'closing' ? open() : close())} onKeyDown={onKeyDown}>{all[index].label}</button>
        <input ref={hidden} type="text" style={{ display: 'none' }} value={all[index].value}
          onChange={(e) => { const o = all.find((x) => x.value === e.target.value); f.set(o?.value ? { id: o.value, label: o.label } : null); }} />
        <span className="menu-icon" />
      </div>
      {isOpen && createPortal(
        <div data-popper-placement="bottom" className="menu" style={place(button.current)}><div visibility={phase}>
          <ul ref={menu} role="listbox" id={listId} tabIndex={-1} onKeyDown={onKeyDown}>
            {all.map((o, i) => <li key={o.value} id={o.value || 'select-one'} role="option" data-value={o.value} aria-disabled={o.disabled || undefined} aria-selected={i === index || undefined}
              className={i === at ? 'at' : ''} onClick={(e) => { e.preventDefault(); pick(o); }}><div>{o.label}</div></li>)}
          </ul></div></div>, document.body)}
    </Row>
  );
}
const place = (el) => { const r = el.getBoundingClientRect(); return { position: 'absolute', left: r.left + scrollX, top: r.bottom + scrollY, width: r.width, zIndex: 30 }; };

const isFolder = (n) => typeof n !== 'string';
const leaves = (nodes) => nodes.flatMap((n) => (isFolder(n) ? leaves(n.items) : [n]));
const ROW = 40;

export function Prompt({ field }) {
  const f = useField(field);
  const uid = useId();
  const box = useRef(null), popup = useRef(null), root = useRef(null), enter = useRef(false), typing = useRef(0);
  const [text, setText] = useState('');
  const [list, setList] = useState(null); // null: closed. { items, title?, folder? }
  const [top, setTop] = useState(0);
  const picked = f.value ?? [];
  const show = (l) => { setTop(0); setList(l); };
  const close = () => { setList(null); setText(''); };
  const openRoot = async () => {
    if (list && !list.folder) return;
    await wait(f.delays.prompt);
    root.current = { items: field.items.slice(0, field.firstPage ?? 5000) };
    show(root.current);
  };
  const search = async (words, whileTyping) => {
    await wait(f.delays.prompt);
    const found = leaves(field.items).filter((n) => n.toLowerCase().includes(words.toLowerCase())).slice(0, 50);
    if (found.length === 1 && !whileTyping) { // a single hit is taken at once
      f.set(field.many ? [...new Set([...picked, found[0]])] : found);
      if (field.many) { setText(''); show({ items: found }); } else close();
    } else show(found.length ? { items: found, title: `Search Results (${found.length})` } : { items: root.current?.items ?? [], title: 'No matches found' });
  };
  const choose = (n) => {
    if (isFolder(n)) return void wait(f.delays.prompt).then(() => show({ items: n.items, title: n.label, folder: true }));
    if (field.many) f.set(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n]); else { f.set([n]); close(); }
  };
  useEffect(() => {
    if (!list) return undefined;
    const outside = (e) => { if (!popup.current?.contains(e.target) && !box.current?.contains(e.target)) close(); };
    document.addEventListener('mousedown', outside, true);
    return () => document.removeEventListener('mousedown', outside, true);
  }, [list]);
  const from = Math.max(0, Math.floor(top / ROW) - 3), rows = (list?.items ?? []).slice(from, Math.ceil((top + 400) / ROW) + 3);
  return (
    <Row field={field} f={f}>
      <div ref={box} data-automation-id="multiSelectContainer" id={uid} data-uxi-widget-type="multiselect" tabIndex={-1} className="prompt" onClick={openRoot} onBlur={() => { if (!list) setText(''); }}>
        <div data-automation-id="multiselectInputContainer">
          {picked.length > 0 && <div tabIndex={-1}><ul role="listbox" data-automation-id="selectedItemList" aria-label="items selected">
            {picked.map((n) => <li key={n} role="presentation" data-automation-id="menuItem">
              <div role="option" aria-selected="false" data-automation-id="selectedItem" id={`pill-${code(n)}`} tabIndex={-1} title={n} aria-label={`${n}, press delete to clear value.`}>
                <div data-automation-id="DELETE_charm" onClick={(e) => { e.stopPropagation(); f.set(picked.filter((x) => x !== n)); }}>×</div>
                <p data-automation-id="promptOption" data-automation-label={n}>{n}</p></div></li>)}
          </ul></div>}
          <div data-automation-hiddensearch="false">
            <input enterKeyHint="search" placeholder={field.placeholder ?? 'Search'} autoComplete="off" value={text} data-uxi-widget-type="selectinput" data-uxi-element-id={`selectinput-${uid}`} data-uxi-multiselect-id={uid} {...aria(field, f)}
              onChange={(e) => { setText(e.target.value); if (field.typeAhead) { clearTimeout(typing.current); const words = e.target.value.trim(); typing.current = setTimeout(() => (words ? search(words, true) : openRoot()), 300); } }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enter.current = true; } else if (e.key === 'Escape' || e.key === 'Tab') close(); }}
              onKeyUp={(e) => { if (e.key !== 'Enter' || !enter.current) return; enter.current = false; clearTimeout(typing.current); const words = e.target.value.trim(); if (words) search(words); else openRoot(); }} />
          </div>
          <div data-automation-id="promptSelectionLabel" />
          <div data-automation-id="promptAriaInstruction" aria-hidden="true" className="sr">{`${picked.length} item${picked.length === 1 ? '' : 's'} selected${picked.map((n) => `, ${n}`).join('')}`}</div>
          <span data-automation-id="promptIcon" aria-hidden="true" onClick={(e) => { e.stopPropagation(); if (list) close(); else openRoot(); }}>≡</span>
        </div>
      </div>
      {list && createPortal(
        <div ref={popup} data-automation-widget="wd-popup" className="menu" style={place(box.current)}><div data-automation-id="responsiveMonikerPrompt" data-associated-widget={uid}>
          {list.title && <div data-automation-id="promptTitle">{list.folder && <button type="button" aria-label="Back" onClick={() => show(root.current)}>‹</button>}{list.title}</div>}
          <div data-automation-id="activeListContainer" role="listbox" tabIndex={-1} className="ReactVirtualized__Grid ReactVirtualized__List" style={{ height: Math.min(400, Math.max(1, list.items.length) * ROW), overflowY: 'auto', position: 'relative' }} onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
            <div style={{ height: list.items.length * ROW }}>
              {!list.items.length && <div data-automation-id="promptOption" data-automation-label="No Items.">No Items.</div>}
              {rows.map((n, i) => { const label = isFolder(n) ? n.label : n, on = picked.includes(n); return ( // only the inner node reacts to a click
                <div key={label} id={`menuItem-${code(label)}`} data-automation-id="menuItem" role="option" tabIndex={-1} aria-selected="false" aria-label={`${label}${isFolder(n) ? '' : on ? ' checked' : ' not checked'}`} style={{ position: 'absolute', top: (from + i) * ROW, height: ROW, width: '100%' }}>
                  <div data-automation-id="promptLeafNode" tabIndex={-1} data-automation-checked={on ? 'Checked' : 'Not Checked'} onClick={() => choose(n)}>
                    {!isFolder(n) && <input type={field.many ? 'checkbox' : 'radio'} readOnly tabIndex={-1} checked={on} />}
                    <div data-automation-id="promptOption" data-automation-label={label}>{label}</div>{isFolder(n) && <span>›</span>}</div></div>); })}
            </div></div></div></div>, document.body)}
    </Row>
  );
}

// ---- Dates ------------------------------------------------------------------------------------------------------------

const LIMIT = { mm: [1, 12, 2, 'Month', 'MM'], dd: [1, 31, 2, 'Day', 'DD'], yyyy: [1900, 9999, 4, 'Year', 'YYYY'] };
/** Every time a part is left, short years are completed (3 > 2003, 40 > 1940) and numbers are kept in range. */
function tidy(d) {
  const num = (p) => { const n = parseInt(d[p], 10); return Number.isNaN(n) ? '' : String(n === 0 && p !== 'yyyy' ? 0 : Math.min(LIMIT[p][1], Math.max(LIMIT[p][0], n))); };
  const y = parseInt(d.yyyy, 10), now = new Date().getFullYear();
  return { mm: num('mm'), dd: num('dd'), yyyy: y >= 0 && y < 100 ? String(y + now - (now % 100) - (y <= (now % 100) + 10 ? 0 : 100)) : num('yyyy') };
}

export function DateBox({ field }) {
  const f = useField(field);
  const parts = field.parts ?? ['mm', 'yyyy'];
  const last = useRef(f.value ?? ''); // what the group reported when it was last left, read back as year-month-day
  const shown = useMemo(() => { const [yyyy = '', mm = '', dd = ''] = last.current.split('-'); return { mm: parts.includes('mm') ? mm : '', dd: parts.includes('dd') ? dd : '', yyyy }; }, [last.current]);
  const [date, setDate] = useState(() => tidy(shown));
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const group = useRef(null), inputs = useRef({});
  useEffect(() => { setDate(tidy(shown)); }, [shown]);
  const go = (i) => { setActive(i); inputs.current[parts[i]]?.focus(); };
  const typed = (p, i, raw) => {
    const [, max, size] = LIMIT[p];
    const n = parseInt(raw.slice(0, size), 10), value = Number.isNaN(n) ? null : Math.min(max, n);
    // On to the next part once this one is complete — provided the box already knew it had the focus when it was last drawn.
    if (focused && i < parts.length - 1 && value != null && (value !== 0 || raw.length === 2) && (10 * value > max || raw.length === 2)) go(i + 1);
    setDate({ ...date, [p]: value == null ? '' : String(value) });
  };
  const leave = () => {
    const d = tidy(date), pad = (p) => (d[p] ? d[p].padStart(2, '0') : '');
    const iso = ['yyyy', 'mm', 'dd'].filter((p) => parts.includes(p)).map(pad).filter(Boolean).join('-');
    const before = last.current;
    last.current = iso;
    if (iso === before) return;
    if (iso && !parts.every((p) => +d[p])) { f.set(''); f.fail(`Invalid Date: ${parts.map(pad).join('/')}`); } else f.set(iso);
  };
  const onKey = (e, p, i) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (step) {
      e.preventDefault();
      const [, max] = LIMIT[p], n = parseInt(date[p], 10), next = Number.isNaN(n) ? (p === 'yyyy' ? new Date().getFullYear() : step > 0 ? 1 : max) : n + step;
      setDate({ ...date, [p]: String(next > max ? 1 : next < 1 ? max : next) });
    } else if (e.key === 'ArrowRight') go((i + 1) % parts.length); else if (e.key === 'ArrowLeft') go((i + parts.length - 1) % parts.length);
    else if (/^(Backspace|Delete)$/.test(e.key)) { if (i > 0 && e.target.value === '') { go(i - 1); e.preventDefault(); } }
    else if (!/^\d+$|Tab|Unidentified/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault();
  };
  return (
    <Row field={field} f={f} group>
      <div aria-hidden="true" id={`hiddenDateValueId-${f.id}`} className="sr">{`current value is ${parts.map((p) => (date[p] ? date[p].padStart(LIMIT[p][2], '0') : LIMIT[p][4])).join('/')}`}</div>
      <div ref={group} id={f.id} role="group" aria-labelledby={`hiddenDateValueId-${f.id}`} data-automation-id="dateInputWrapper" className="date" onFocus={() => setFocused(true)}
        onBlur={(e) => { if (group.current.contains(e.relatedTarget)) return; setFocused(false); setActive(0); leave(); }}>
        <div tabIndex={-1} className="parts" onClick={() => go(0)} onBlur={(e) => { if (!Object.values(inputs.current).includes(e.relatedTarget)) setActive(0); setDate((d) => tidy(d)); }}>
          {parts.map((p, i) => { const [min, max, size, name, hint] = LIMIT[p], aid = `dateSection${name}`; return [
            <div key={p} id={`${f.id}-${aid}`} className={`part ${p}`} onClick={(e) => { e.stopPropagation(); go(i); }}>
              <div aria-hidden="true" id={`${f.id}-${aid}-display`} data-automation-id={`${aid}-display`}>{date[p] ? date[p].padStart(size, '0') : hint}</div>
              <input ref={(el) => { inputs.current[p] = el; }} role="spinbutton" aria-describedby={i === 0 ? `helpText-${f.id}` : undefined} id={`${f.id}-${aid}-input`} data-automation-id={`${aid}-input`} aria-label={name} aria-valuemin={p === 'yyyy' ? 1 : min} aria-valuemax={max}
                aria-valuenow={date[p] || undefined} aria-valuetext={date[p] || hint} aria-required={!!field.required} tabIndex={i === active ? 0 : -1} value={date[p]} onFocus={(e) => e.target.select()} onChange={(e) => typed(p, i, e.target.value)} onKeyDown={(e) => onKey(e, p, i)} />
            </div>, i < parts.length - 1 && <div key={`${p}/`}>/</div>]; })}
        </div>
        {parts.length > 1 && <div role="button" aria-label="Calendar" aria-describedby="" data-automation-id="dateIcon" tabIndex={0} className="calendar"><span /></div>}
      </div>
      <div hidden id={`helpText-${f.id}`}>use right and left arrows to navigate spin buttons</div>
    </Row>
  );
}

// ---- Files ------------------------------------------------------------------------------------------------------------

export function Upload({ field }) {
  const f = useField(field);
  const input = useRef(null);
  const files = f.value ?? [];
  const latest = useRef(files); latest.current = files;
  const [busy, setBusy] = useState([]);
  const add = (picked) => {
    const names = [...picked].map((x) => x.name);
    if (!names.length || latest.current.length + names.length > 5) return;
    setBusy((b) => [...b, ...names]);
    wait(f.delays.upload).then(() => { setBusy((b) => b.slice(names.length)); f.set([...latest.current, ...names]); });
  };
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  const label = `label-${f.id}`;
  return (
    <div data-automation-id="formField-" data-fkit-id={f.id} className="field">
      <label id={label}><span>{field.label}{field.required && <abbr aria-hidden="true">*</abbr>}</span></label>
      <div><div><div data-automation-id={`${field.name}-FileUpload`} aria-labelledby={label}>
        {files.length < 5 && <div>
          <div data-automation-id="file-upload-drop-zone" onDragEnter={stop} onDragOver={stop} onDrop={(e) => { stop(e); add(e.dataTransfer.files); }} onClick={() => input.current.click()}>
            <div><span /><div>Drop files here</div><div><div>or</div><button type="button" data-automation-id="select-files" id={f.id} onClick={(e) => { e.stopPropagation(); input.current.click(); }}><span>Select files</span></button></div></div></div>
          <input ref={input} type="file" multiple data-automation-id="file-upload-input-ref" style={{ display: 'none' }} onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </div>}
        <div>{[...files, ...busy].map((name, i) => <div key={`${name}${i}`} data-automation-id="file-upload-item">
          <div data-automation-id="file-upload-item-name">{name}</div>
          {i < files.length ? <><div data-automation-id="file-upload-successful">Successfully Uploaded!</div><button type="button" data-automation-id="delete-file" aria-label={`Delete ${name}`} onClick={() => f.set(files.filter((_, n) => n !== i))}>x</button></> : <div data-automation-id="file-loading-dots" />}
        </div>)}</div>
      </div></div></div>
    </div>
  );
}
