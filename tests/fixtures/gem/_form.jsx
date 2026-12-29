/**
 * Gem's application form (jobs.gem.com/<company>/<id>/application).
 *
 * Tags, classes and attributes are those of live forms, the behaviour is that
 * of the site's public script. Nothing on this page has a name, a placeholder,
 * an aria-label or a <label> for the question itself: a question belongs to
 * its control only because both sit in the same div. All answers live in React.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

let answers = {};
window.__answers = () => answers;

const Column = ({ gap, center, children }) => <div className="flex-9" style={{ gap, flexDirection: 'column', justifyContent: center && 'center', flexGrow: 0 }}>{children}</div>;
const Icon = ({ size = 76 }) => <i className={`container-${size} small-78`}><svg width="16" height="16"><path d="M7 10l5 5 5-5z" /></svg></i>;
const Title = ({ q, star = 84 }) => <span className="bodyImportant-13 primary-17">{q.title}{q.required !== false && <span className={`requiredAsterisk-${star}`}> *</span>}</span>;

/** The standard fields: title and control side by side in one column. The employer's questions have a column of their own for title and description. */
const Block = ({ q, children }) => (q.system
  ? <Column gap="6px" center><Title q={q} star={42} />{children}</Column>
  : <Column gap="6px" center><Column gap="4px"><Title q={q} />{q.description && <div className="body-14 secondary-18"><div className="container-83"><p>{q.description}</p></div></div>}</Column>{children}</Column>);

const Text = ({ value, set }) => <div className="textField-43"><div className="inputWrapper-46"><div className="inputElementAndIconWrapper-47">
  <input data-1p-ignore="true" className="input-50 input-d0-56 inputGroupEligible-58" type="text" value={value ?? ''} onChange={(e) => set(e.target.value)} /></div></div></div>;
const LongText = ({ value, set }) => <div className="textareaField-96"><div className="growWrap-97" data-value={value ?? ''}><textarea className="textarea-98" value={value ?? ''} onChange={(e) => set(e.target.value)} /></div></div>;

/** The real input is transparent and ignores the mouse; the label with the drawn circle is what people press. No name, no fieldset, no role. */
const Radios = ({ q, value, set }) => <div><Column gap="5px" center><Column gap="5px"><Column gap="5px">
  {q.options.map((o) => <div key={o}>
    <input className="radioInput-87" id={optionId(q, o)} type="radio" checked={value === o} onChange={() => set(o)} />
    <label htmlFor={optionId(q, o)} className="label-88"><span className={`outerCircle-90 ${value === o ? 'selected-94' : 'unselected-93'}`}><div className={`innerCircle-91 ${value === o ? '' : 'innerCircleHidden-92'}`} /></span><div className="body-14 primary-17">{o}</div></label>
    <div className="helpTextContainer-97" /></div>)}
</Column></Column></Column></div>;

const Checkboxes = ({ q, value = [], set }) => <div><Column gap="5px" center><Column gap="5px">
  {q.options.map((o) => <div key={o} className="checkboxContainer-85">
    <input className="checkboxInput-86" id={optionId(q, o)} type="checkbox" checked={value.includes(o)} onChange={(e) => set(e.target.checked ? [...value, o] : value.filter((v) => v !== o))} />
    <label htmlFor={optionId(q, o)} className="label-87"><span className={`box-89 ${value.includes(o) ? 'checkedBox-91' : 'uncheckedBox-90'}`} /><div className="body-14 primary-17">{o}</div></label>
    <div className="helpTextContainer-94" /></div>)}
</Column></Column></div>;
const optionId = (q, o) => `cXVlc29wdD${btoa(unescape(encodeURIComponent(`${q.key}/${o}`))).replace(/\W/g, '').slice(0, 40)}`;

/** floating-ui: while a menu is open, the rest of the page is aria-hidden. */
function hideOthers(keep) {
  const hidden = [...document.body.children].filter((n) => !n.contains(keep) && n.tagName !== 'SCRIPT' && !n.hasAttribute('aria-hidden'));
  hidden.forEach((n) => n.setAttribute('aria-hidden', 'true'));
  return () => hidden.forEach((n) => n.removeAttribute('aria-hidden'));
}

/**
 * A plain button, with nothing that tells it opens a menu: no aria-haspopup, no
 * aria-expanded, no id. It opens on click; a click or Enter on an item chooses it.
 * The menu is drawn at the end of <body>.
 */
function Menu({ button, item, role, options, value, set }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null), menu = useRef(null), portal = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const restore = hideOthers(portal.current);
    menu.current.querySelector('li').focus({ preventScroll: true });
    const outside = (e) => { if (!menu.current.contains(e.target) && !trigger.current.contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { restore(); document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const choose = (o) => { set(o); setOpen(false); };
  const move = (e) => {
    const list = [...menu.current.children], i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus(); }
  };
  const at = open && trigger.current.getBoundingClientRect();
  const guard = <span data-type="inside" tabIndex={0} aria-hidden="true" data-floating-ui-focus-guard="" style={{ position: 'fixed', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0px, 0px, 0px, 0px)' }} />;
  return <>
    {button({ ref: trigger, type: 'button', onClick: () => setOpen(!open) })}
    {open && createPortal(<div id="floating-ui-portal" ref={portal}><div data-floating-ui-portal="">{guard}
      <menu ref={menu} role={role} className="menu-146" tabIndex={-1} data-floating-ui-focusable="" aria-orientation="vertical" onKeyDown={move} style={{ position: 'absolute', margin: 0, padding: '8px 0', background: '#fff', border: '1px solid #e2e6ec', listStyle: 'none', left: at.left + scrollX, top: at.bottom + scrollY + 2, minWidth: at.width, zIndex: 1051 }}>
        {options.map((o) => item(o, { key: o, tabIndex: 0, onClick: (e) => { e.stopPropagation(); e.preventDefault(); choose(o); }, onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); choose(o); } } }, o === value))}
      </menu>{guard}</div></div>, document.body)}</>;
}

/** An employer's question shown as a dropdown. */
const Dropdown = ({ q, value, set }) => <div><Column gap="5px" center><Menu options={q.options} value={value} set={set} role="listbox"
  button={(props) => <button {...props} className="button-88 button-d0-102 inputGroupEligible-58 normal-98 secondary-91"><div className="buttonContentContainer-84">{value ?? 'Select an option'}</div><Icon /></button>}
  item={(o, { key, ...props }, on) => <li key={key} {...props} className="selectOption-150" role="option" aria-selected={on} aria-disabled={false}><div className="mainContent-151"><div><div className="text-152">{o}</div></div></div></li>} /></Column></div>;

/** One of the four self-identification questions of the government survey. */
const Survey = ({ q, value, set }) => <div className="input-119"><div className="bodyImportant-13 primary-17">{q.title}</div><Menu options={q.options} value={value} set={set}
  button={(props) => <button {...props} className="button-88 button-d2-123 inputGroupEligible-58 normal-98 secondary-91"><div className="buttonContentContainer-84">{value ?? 'Please select'}<Icon /></div></button>}
  item={(o, { key, ...props }) => <li key={key} {...props} className="dropdownItem-150" role="menuitem" aria-disabled={false}><div className="mainContent-151"><div className="text-152">{o}</div></div></li>} /></div>;

/** A drop zone (react-dropzone): the file input is display:none, the zone is a focusable div. */
function File({ value, set }) {
  const input = useRef(null);
  const take = async ([file]) => { await null; if (file) set(file); };
  return <>
    {value && <div className="fileContainer-72"><div className="body-14 primary-17">{value.name}</div><button type="button" className="iconButton-77" onClick={() => set(undefined)}><svg width="12" height="12" /></button></div>}
    <div><div><div className="container-71 container-d0-76" role="presentation" tabIndex={0} classes="[object Object]" onClick={() => input.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files); }}>
      <input ref={input} accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" tabIndex={-1} type="file" style={{ display: 'none' }} onClick={(e) => e.stopPropagation()} onChange={(e) => take(e.target.files)} />
      <div className="promptContainer-73"><Icon size={78} /><span className="promptText-74">Click to {value ? 'replace' : 'upload'} or drag and drop here</span></div><em /></div></div></div></>;
}

const CONTROLS = { text: Text, long: LongText, radio: Radios, checks: Checkboxes, dropdown: Dropdown, file: File };

const Explained = ({ title, children }) => {
  const [open, setOpen] = useState(false);
  return <div className="container-125"><Column gap="8px"><div className="title-126">{title}<button type="button" className="button-88 button-d4-127 inputGroupEligible-58 normal-98 text-93" onClick={() => setOpen(!open)}>{open ? 'Collapse' : 'Expand'}<i className="container-76 iconRight-101 small-78"><svg width="16" height="16" /></i></button></div>{open && <div><div className="description-118">{children}</div></div>}</Column></div>;
};

function Application({ questions, survey }) {
  const [state, setState] = useState({}), [submitted, setSubmitted] = useState(false);
  answers = Object.fromEntries(Object.entries(state).map(([k, v]) => [k, v?.name && typeof v !== 'string' ? v.name : v]));
  // For the employer's questions the site copies the answers it saw when it was last drawn, so two of them given at the same moment overwrite each other.
  const props = (q) => ({ q, value: state[q.key], set: (v) => (q.system ? setState((s) => ({ ...s, [q.key]: v })) : setState({ ...state, [q.key]: v })) });
  const eeoc = (key) => { const q = survey.find((s) => s.key === key); return q && <Survey {...props(q)} />; };
  const submit = () => { window.__submitted = (window.__submitted ?? 0) + 1; setSubmitted(true); };
  if (submitted) return <p>Thank you for applying!</p>;
  return <div className="container-1 maxWidthOverride"><div className="container-2 container-d0-7">
    <div className="formLayout-8">
      <div className="flex-9" style={{ justifyContent: 'space-between', flexGrow: 0 }}><div className="h2-11 primary-17">Ready to apply?</div><div className="body-26">Powered by Gem</div></div>
      <div className="form-3">{questions.map((q) => { const Control = CONTROLS[q.type]; return <Block key={q.key} q={q}><Control {...props(q)} /></Block>; })}</div>
    </div>
    <div className="divider-4" />
    {survey && <div><div className="formLayout-8">
      <div className="h3-12 primary-17">Voluntary Self-Identification</div>
      <div className="body-14 primary-17">Completing this form is voluntary and does not affect your application.</div>
      {eeoc('gender')}{eeoc('race')}
      <Explained title="Race and ethnicity descriptions"><p>Definitions of the categories.</p></Explained>
      <div className="divider-122" />
      <div className="h3-12 primary-17">Voluntary Self-Identification of Veteran Status</div>
      <Explained title="Veteran status descriptions"><p>Definitions of the categories.</p></Explained>
      {eeoc('veteran')}
      <div className="divider-122" />
      <div className="h3-12 primary-17">Voluntary Self-Identification of Disability Status</div>
      <div className="body-14 primary-17"><div className="formSpec-120"><div>Form CC-305</div><div>OMB Control Number 1250-0005</div></div></div>
      <Explained title="Disability descriptions"><ul><li>Cancer (past or present)</li><li>Diabetes</li></ul></Explained>
      {eeoc('disability')}
    </div></div>}
    <div className="primaryApplicationContainer-132"><div className="privacyPolicyDisclaimer-133">By applying you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</div>
      <div className="saveDescription-134">Save your answers for the next application?</div>
      <button type="submit" className="button-88 primary-90" onClick={submit}>Apply and save</button><button type="submit" className="button-88 secondary-91" onClick={submit}>Apply without saving</button></div>
  </div></div>;
}

const style = document.createElement('style');
style.textContent = `body { font: 14px/20px Arial; margin: 0 } .container-1 { max-width: 760px; margin: auto; padding: 32px } .flex-9 { display: flex } .form-3 { display: flex; flex-direction: column; gap: 24px }
.radioInput-87, .checkboxInput-86 { position: absolute; opacity: 0; pointer-events: none } .label-88, .label-87 { display: flex; gap: 8px; cursor: pointer } .outerCircle-90 { width: 16px; height: 16px; border: 1px solid #888; border-radius: 50% } .box-89 { width: 16px; height: 16px; border: 1px solid #888 } .selected-94, .checkedBox-91 { background: #1457d9 }
.input-50, .textarea-98 { width: 100%; box-sizing: border-box; padding: 6px } .button-88 { display: flex; align-items: center; padding: 6px 12px } .buttonContentContainer-84 { display: flex; justify-content: space-between; width: 100% } .container-71 { border: 1px dashed #888; padding: 16px; cursor: pointer } li[tabindex] { padding: 4px 16px; cursor: pointer }`;
document.head.append(style);
