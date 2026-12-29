/**
 * An Airtable form (airtable.com/app…/pag…/form, a React app), rebuilt from the live DOM.
 *
 *  • Single-line text is a <textarea>; long text is a contenteditable <div role=textbox> that only a
 *    real edit (typing, paste, execCommand) changes.
 *  • A select is <div role=combobox> whose list is portalled to <body> and has its own search box.
 *    After a pick the trigger is a NEW node, labelled "question + chosen value".
 *  • A date is a text box with role=combobox + aria-haspopup=dialog (a calendar opens on click);
 *    it takes typed dates and reads them on blur.
 *  • Number and currency boxes are text inputs that format themselves on blur.
 *  • Attachments are only a role=button until it is pressed; the file input lives in an Uppy dialog.
 */
import { appPage } from '../../harness/pages.mjs';

/** fields: { key, col: text|multilineText|phone|select|multiSelect|date|number|attachment, q, req, options, prefix } */
export const airtable = (fields, { title, about = '' }) => () => appPage(`const FORM = ${JSON.stringify({ title, about, fields })};\n${APP}`, { title: `Airtable - ${title}`, head: CSS, body: '<div id="root"></div><div id="modalContainer"></div>' });

const CSS = `<style>body{font-family:sans-serif;margin:0}main{max-width:640px;margin:auto}textarea,input:not([type=file]){font:inherit;width:100%;box-sizing:border-box}
.editableFix{display:none}.baymax>*{flex:auto}.flex{display:flex}.contentEditableTextbox{min-height:64px;border:1px solid #ccc;padding:6px;white-space:pre-wrap}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
[data-testid=autocomplete-button]{border:1px solid #ccc;min-height:30px;cursor:pointer}.pop{position:absolute;background:#fff;border:1px solid #888;z-index:20;min-width:300px}.pop li{list-style:none;padding:6px;cursor:pointer}
[role=button]{cursor:pointer;border:1px dashed #999;padding:14px}.uppy{position:fixed;inset:80px;background:#fff;border:2px solid #333;z-index:30;padding:20px}.day{display:inline-block;width:32px;border:0}</style>`;

const APP = `
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const answers = {};
window.__answers = () => ({ ...answers });
const hash = (s) => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return (h.toString(16).repeat(4)).slice(0, 32); };

function Select({ f, id, multi }) {
  const [value, setValue] = useState(multi ? [] : '');
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState('');
  const pop = useRef(null), uid = 'id_' + hash(f.key + 'v');
  useEffect(() => {
    if (!open) return;
    pop.current.querySelector('input').focus();
    const away = (e) => { if (!pop.current?.contains(e.target)) setOpen(null); };
    const t = setTimeout(() => document.addEventListener('mousedown', away), 0);
    return () => { clearTimeout(t); document.removeEventListener('mousedown', away); };
  }, [open]);
  const pick = (o) => { const v = multi ? [...new Set([...value, o])] : o; setValue(v); answers[f.key] = v; setOpen(null); setQuery(''); };
  const trigger = (inner, extra) => <div key={multi ? 'add' : 'v' + value} data-testid="autocomplete-button" role="combobox" aria-expanded={!!open} tabIndex={0} aria-required={f.req} aria-labelledby={'label-' + id + (extra ? ' ' + uid : '')}
    onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOpen(open ? null : { left: r.left + scrollX, top: r.bottom + scrollY }); }}>{inner}</div>;
  const shown = !multi && value;
  return <>{multi ? <div data-testid="multiple-item-type-cell-editor-wrapper"><ul aria-label="Selected options">{value.map((v) => <li key={v}><div>{v}</div></li>)}<li>{trigger(<div><svg width="12" height="12" /></div>)}</li></ul></div>
    : trigger(<><div className="truncate flex-auto flex items-center"><span aria-hidden="true">{shown ? <div className="cellToken"><div>{value}</div></div> : null}</span>{shown ? <span id={uid} className="visually-hidden">{value}</span> : null}</div><div><svg width="12" height="12" /></div></>, shown)}
    {open && createPortal(<div className="pop" ref={pop} style={open} onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}>
      <input type="search" role="combobox" aria-expanded="true" aria-controls={id + '-listbox'} aria-label="Find an option" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul id={id + '-listbox'} role="listbox">{!multi && <li role="option" aria-label="None" aria-selected={!value} onClick={() => pick('')}>&nbsp;</li>}
        {f.options.filter((o) => o.toLowerCase().includes(query.toLowerCase())).map((o) => <li key={o} role="option" aria-selected={value === o} onClick={() => pick(o)}><div className="cellToken"><div>{o}</div></div></li>)}</ul></div>, document.body)}</>;
}

function LongText({ f, id }) {
  const [empty, setEmpty] = useState(true);
  return <div className="flex flex-auto flex-column readFirstMultilineTextCellEditor"><div className="col-12 contentEditableTextboxContainer"><div className={'contentEditableTextbox' + (empty ? ' showPlaceholder' : '')} contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={f.q} aria-invalid="false"
    aria-labelledby={'label-' + id} aria-required={f.req} onInput={(e) => { const t = e.currentTarget.innerText.trim(); answers[f.key] = t; setEmpty(!t); }} /><input className="editableFix" tabIndex={-1} /></div></div>;
}

function DateBox({ f, id }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const read = (t) => { const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(t.trim()); return m && +m[1] <= 12 && +m[2] <= 31 ? m[3] + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0') : null; };
  const commit = (t) => { const iso = read(t); answers[f.key] = iso ?? ''; setText(iso ? +iso.slice(5, 7) + '/' + +iso.slice(8) + '/' + iso.slice(0, 4) : ''); };
  return <div className="flex fit"><input type="text" className="date" placeholder="mm/dd/yyyy" aria-describedby={'date-format-' + id} role="combobox" aria-haspopup="dialog" aria-expanded={open} aria-keyshortcuts="ArrowDown" id={id} aria-required={f.req} value={text}
      onClick={() => setOpen(true)} onChange={(e) => setText(e.target.value)} onBlur={(e) => { if (!e.relatedTarget?.closest?.('[role=dialog]')) { setOpen(false); commit(e.target.value); } }} onKeyDown={(e) => { if (e.key === 'Enter') { commit(e.target.value); setOpen(false); } if (e.key === 'Escape') setOpen(false); }} />
    <span id={'date-format-' + id} className="visually-hidden">Date format: mm/dd/yyyy</span>
    {open && createPortal(<div role="dialog" aria-label="Choose date" className="pop" style={{ left: 40, top: 900 }}><div role="grid">{Array.from({ length: 31 }, (_, i) => <button key={i} className="day" name="day" role="gridcell" type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { commit('3/' + (i + 1) + '/2027'); setOpen(false); }}>{i + 1}</button>)}</div></div>, document.body)}</div>;
}

function Typed({ f, id }) {
  const [text, setText] = useState('');
  const save = (v) => { setText(v); answers[f.key] = v; };
  const attrs = { id, 'aria-required': f.req, 'aria-invalid': false, value: text, onChange: (e) => save(e.target.value) };
  if (f.col === 'text') return <textarea rows={1} {...attrs} />;
  if (f.col === 'phone') return <input type="tel" placeholder="" {...attrs} onBlur={() => { const d = text.replace(/\\D/g, '').replace(/^1(?=\\d{10}$)/, ''); if (d.length === 10) save('(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6)); }} />;
  return <><input type="text" placeholder="" aria-describedby={'number-format-' + id} {...attrs} onBlur={() => { const n = parseFloat(text.replace(/[^\\d.-]/g, '')); save(Number.isFinite(n) ? (f.prefix ?? '') + n.toLocaleString('en-US') : ''); }} /><span id={'number-format-' + id} className="visually-hidden">Format: {f.prefix ?? 'whole number'}</span></>;
}

function Attachment({ f }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState([]);
  const [files, setFiles] = useState([]);
  const take = (e) => setPicked([...e.target.files]);
  const send = () => { setFiles(picked.map((x) => x.name)); answers[f.key] = picked.map((x) => x.name).join(', '); setOpen(false); };
  return <div className="col-12 relative baymax"><div className="col-12">{files.map((n) => <div key={n} className="attachmentCard">{n}</div>)}<div tabIndex={0} role="button" className="pointer flex items-center justify-center" onClick={() => setOpen(true)}><div><svg width="12" height="12" /><div><span>Drop files here or click to browse</span></div></div></div></div>
    {open && createPortal(<div className="uppy uppy-Dashboard uppy-Dashboard--modal" role="dialog" aria-label="Uppy Dashboard Modal"><button type="button" className="uppy-Dashboard-close" aria-label="Close Modal" onClick={() => setOpen(false)}>x</button>
      {picked.length ? <div className="uppy-Dashboard-files">{picked.map((x) => <div key={x.name} className="uppy-Dashboard-Item-name">{x.name}</div>)}<button type="button" className="uppy-StatusBar-actionBtn--upload" onClick={send}>Upload {picked.length} file</button></div>
        : <div className="uppy-Dashboard-AddFiles"><input className="uppy-Dashboard-input" hidden aria-hidden="true" tabIndex={-1} type="file" name="files[]" multiple onChange={take} /><input className="uppy-Dashboard-input" hidden aria-hidden="true" tabIndex={-1} webkitdirectory="" type="file" name="files[]" multiple onChange={take} />
          <div className="uppy-Dashboard-AddFiles-title">Drop files here, paste, <button type="button" className="uppy-Dashboard-browse" onClick={(e) => e.currentTarget.closest('.uppy').querySelector('input').click()}>browse files</button> or import from:</div></div>}</div>, document.body)}</div>;
}

const CONTROL = { text: Typed, phone: Typed, number: Typed, multilineText: LongText, select: Select, multiSelect: (p) => <Select {...p} multi />, date: DateBox, attachment: Attachment };
function Field({ f }) {
  const id = hash(f.key + f.q), C = CONTROL[f.col], native = ['text', 'phone', 'number', 'date'].includes(f.col);
  return <div data-testid="page-element:cellEditor" data-elementtype="cellEditor"><div><div aria-busy="false" data-tutorial-selector-id={'pageCellLabelPair' + f.q.replace(/[^A-Za-z]+(\\w?)/g, (_, c) => c.toUpperCase())} data-testid="stackedLabel">
    <div className="flex items-center justify-between"><div className="flex items-center flex-auto mb-three-quarters"><div className="flex"><span data-testid="page-element-label">{native ? <label htmlFor={id}>{f.q} </label> : f.col === 'attachment' ? <span>{f.q} </span> : <span className="cursor-default" id={'label-' + id}>{f.q} </span>}</span></div>
      {f.req && <div aria-description="Tooltip: Required"><div aria-hidden="true">*</div></div>}</div></div>
    <div>{f.col === 'attachment' ? <C f={f} id={id} /> : <div data-testid="cell-editor" data-readonly="false" data-columntype={f.col}><div className="flex-auto flex baymax"><C f={f} id={id} /></div></div>}</div></div></div></div>;
}
createRoot(document.getElementById('root')).render(<main><form onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}><div data-testid="form-container-page-element-canvas"><h1 tabIndex={-1}>{FORM.title}</h1><p>{FORM.about}</p>
  <div data-testid="section-element"><div data-testid="gridRowSection">{FORM.fields.map((f) => <Field key={f.key} f={f} />)}</div></div>
  <div><div tabIndex={0} role="button">Clear form</div><button type="submit" aria-label="Submit"><span>Submit</span></button></div><div>Do not submit passwords through this form.</div></div></form></main>);
`;

/** Real mouse and keyboard. values: { key: text } */
export async function byHand(page, fields, values, files = {}) {
  const boxes = await page.$$('[data-testid="page-element:cellEditor"]');
  for (const [i, f] of fields.entries()) {
    const want = values[f.key], box = boxes[i];
    if (f.col === 'attachment' && files[f.key]) {
      await (await box.$('[role=button]')).click();
      await (await page.waitForSelector('.uppy input[type=file]')).uploadFile(files[f.key]);
      await (await page.waitForSelector('.uppy-StatusBar-actionBtn--upload')).click();
    }
    if (want == null) continue;
    if (f.col === 'select' || f.col === 'multiSelect') {
      await (await box.$('[role=combobox]')).click();
      await page.waitForSelector('.pop [role=option]');
      await page.keyboard.type(want.slice(0, 6));
      await (await page.waitForSelector('.pop [role=option]:not([aria-label=None])')).click();
    } else { await (await box.$('textarea, [role=textbox], input')).click(); await page.keyboard.type(want); await page.keyboard.press('Tab'); }
  }
}
