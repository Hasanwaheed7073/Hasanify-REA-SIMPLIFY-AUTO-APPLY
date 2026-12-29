/**
 * softgarden's application form (Next.js + styled-components + Formik), as seen
 * on <company>.career.softgarden.de/application/?jobId=<id> in December 2026:
 *   • one page, three steps; the next step is drawn below the last one and the
 *     finished steps stay on the page and can be changed
 *   • labels stand BEHIND their box; own questions are plain text without <label>
 *   • inputs say aria-required="false" although the label ends in " *"
 *   • "ghost" inputs (off screen, aria-hidden) belong to the page
 *   • yes/no questions are radio buttons or a "PickList": three plain buttons
 *     and a read-only input that keeps the choice; nothing marks a chosen button
 *     but its colour
 *   • the thank-you text is in the page from the start, beside the window's edge
 *   • the cookie window makes the whole form inert while it is open
 *
 *   • a second kind has everything on one page, without the steps
 *
 *   softgarden({ company, job, cv: required?, cover: label, source: [options], salutation: [options], questions: [{ name, label, type, options, required }], cookies, onePage, imported: { firstname… } })
 *   types: text (default) | radio | pick
 *
 * From memory / simulated: how the page looks after a file was taken, the error
 * texts, and that a chosen PickList button can't be unchosen.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const APP = String.raw`
import { useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select, { components } from 'react-select';
const { job, cv, cover, source, salutation, questions, cookies, onePage, imported } = CFG;
const store = { cv: '', cv_files: 0, attachments: '', coverLetter: '', source: '', consent: '', resumeUploaded: '', allowApplied: '', cookieSocial: '', captcha: '' };
const A = 'ApplicationFormSection__', FS = 'FormFirstSection__';
const OTHER = { answers: {}, touched: {} };

const Bad = ({ on }) => on ? <div className="FormField__Message-sc-tyz5by-3 dSaQCm">Dieses Feld ist erforderlich</div> : null;
function TextBox({ name, label, type = 'text', auto, f, wrap = 'bQkkca', required }) {
  const id = useId(), err = 'error-' + useId();
  return <div className="FormField__Container-sc-tyz5by-0"><div className={'TextInput__Wrapper-sc-1tp56vg-0 ' + wrap}>
    <input type={type} name={name} placeholder={label ?? ''} aria-label={label} aria-required="false" aria-invalid={f.bad(name, required) ? 'true' : 'false'} aria-errormessage={err} id={id} autoComplete={auto} className="TextInput__Input-sc-1tp56vg-1 cgJkyS" value={f.v[name] ?? ''} onChange={(e) => f.set(name, e.target.value)} onBlur={() => f.touch(name)} />
    {label && <label htmlFor={id} className="TextInput__Label-sc-1tp56vg-3 ehxizh">{label}</label>}<div className="TextInput__Line-sc-1tp56vg-2 dMJIlN" /></div><Bad on={f.bad(name, required)} /></div>;
}
const Row = ({ children }) => <div className={A + 'ApplicationFieldRow-sc-1k5lex4-7 ebyRVQ'}>{[children].flat().map((c, i) => <div key={i} className={A + 'ApplicationFieldCol-sc-1k5lex4-8 bUInyP'}>{c}</div>)}</div>;
const Ghost = ({ name, auto, f }) => <div className="GhostInput__GhostInputContainer-sc-1swf2nm-0 koJwmb"><input tabIndex={-1} aria-hidden="true" autoComplete={auto} name={name} className="GhostInput__GhostInputStyled-sc-1swf2nm-1 fCTjRh" value={f.v[name] ?? ''} onChange={(e) => f.set(name, e.target.value)} /></div>;
const Next = ({ children, onClick, submit }) => <div className={A + 'ApplicationButtonContainer-sc-1k5lex4-4 dhBgvy'}><button tabIndex={0} type={submit ? 'submit' : 'button'} className="Button__Container-sc-v68eoc-1 iwALIf" onClick={onClick}><div className="Button__Content-sc-v68eoc-2 ctJUyW"><span className="Button__Label-sc-v68eoc-3 dnwDwN">{children}</span></div></button></div>;

function Radios({ q, name, f }) {
  return <div className="RadioGroup__Container-sc-14nrfdo-0 cxByjp">{q.options.map((o) => <label key={o} className="Radio__Container-sc-1hnzdxy-4 gyMMSY"><div className="Radio__Box-sc-1hnzdxy-0 GxEUM">
    <input type="radio" name={name} className="Radio__Input-sc-1hnzdxy-3 hjCdOD" value={o} checked={f.v[name] === o} onChange={() => f.set(name, o)} /><div className="Radio__RadioMark-sc-1hnzdxy-1 gfXGkt" /></div><span className="Radio__Label-sc-1hnzdxy-2 lgAcYO">{o}</span></label>)}</div>;
}
function Picks({ q, name, f }) {
  return <div name={name} className="PickList__Container-sc-f6s74w-0 iDwNPt"><input type="text" readOnly name={name} tabIndex={-1} className="PickList__HiddenInput-sc-f6s74w-3 fsFeIa" value={f.v[name] ?? ''} />
    <div className="PickList__Options-sc-f6s74w-1 gxFUck">{q.options.map((o) => <button key={o} type="button" className={'PickList__Option-sc-f6s74w-2 ' + (f.v[name] === o ? 'bYwiOx' : 'gFgXOh')} onClick={() => f.set(name, o)}>{o}</button>)}</div></div>;
}
const Control = ({ children, ...p }) => <components.Control {...p}><span className="CustomControl__Label-sc-hym7a9-0 gVyGhQ">{p.selectProps['aria-label']}</span>{children}</components.Control>;
const Clear = (p) => <div {...p.innerProps} aria-hidden="true" role="button" aria-label="Clear select" className="ClearIndicator__ClearButton-sc-p68xey-1 crqpvv"><span className="Icon__Container-sc-11v6ys9-0 fuoipF">x</span></div>;
const Chevron = () => <div className="DropdownIndicator__Chevron-sc-rpfnox-0 YapwX">v</div>;
/** The list shows its name twice: once above it, inside the control, and once more as the placeholder. */
function List({ f, k, label, name, options: texts }) {
  const options = texts.map((s, i) => ({ value: '34278da9-3a6e-46d8-8e5b-75539480000' + i, label: s }));
  return <div className="FormField__Container-sc-tyz5by-0"><div className="Select__Container-sc-8wet5b-0 jnLJUq"><div className="Select__SelectWrapper-sc-8wet5b-1 cLdjNt">
    <Select className="Select__StyledSelect-sc-8wet5b-2 bNcGpN" classNamePrefix="Select" aria-label={label} placeholder={label} isSearchable={false} isClearable options={options} components={{ Control, ClearIndicator: Clear, DropdownIndicator: Chevron, IndicatorSeparator: null }}
      value={options.find((o) => o.value === f.v[k]) ?? null} onChange={(o) => f.set(k, o?.value ?? '')} /><input name={name} type="hidden" value={f.v[k] ?? ''} /></div></div></div>;
}
const Source = ({ f }) => <List f={f} k="source" label="Wie haben Sie diesen Job gefunden?" name="applicationData.applicationSource.id" options={source} />;

function Drop({ name, label, hint, multiple, accept, f, count }) {
  const files = f.v[name + '_list'] ?? [];
  const add = (e) => { const list = [...e.target.files]; if (!list.length) return; f.set(name + '_list', multiple ? [...files, ...list] : list.slice(0, 1)); store[count] = (store[count] ?? 0) + list.length; e.target.value = ''; };
  const pick = (e) => { if (e.target.localName !== 'input') e.currentTarget.querySelector('input').click(); };
  return <>{files.map((x, i) => <div key={i} className="FileItem__Container-sc-1c2-0 kQxTr"><span>{x.name}</span><button type="button" aria-label={x.name + ' entfernen'} onClick={() => f.set(name + '_list', files.filter((_, n) => n !== i))}>x</button></div>)}
    {(multiple || !files.length) && <div className={'UploadGhost__StyledUploadGhost-sc-ae6-0 cNsXzI Dropzone__Zone-sc-1x-0 gvJOxe ' + (multiple ? 'FilesUploadDropzone__StyledDropzone-sc-h1-0' : 'CVUploadButton__ProminentDropzone-sc-h2-0')} role="button" tabIndex={0} aria-label={multiple ? label : undefined} onClick={pick}>
      <input type="file" name={name} hidden aria-invalid="false" accept={accept} aria-label={multiple ? undefined : label} multiple={multiple} onChange={add} /><span className="CVUploadButton__Text jlhfdY">{label}</span>{hint && <span className="CVUploadButton__Hint eBYpKu">{hint}</span>}</div>}</>;
}

function Form() {
  const [v, setV] = useState({ allowApplied: '', ...Object.fromEntries(Object.entries(imported ?? {}).map(([k, x]) => ['applicationData.' + k, x])) }), [touched, setT] = useState({}), [step, setStep] = useState(onePage ? 3 : 1), [tried, setTried] = useState(0);
  const nameOf = (i) => 'applicationData.answers.' + i + '.answer';
  const f = { v, set: (k, x) => setV((o) => ({ ...o, [k]: x })), touch: (k) => setT((o) => ({ ...o, [k]: 1 })), bad: (k, need) => !!need && !(v[k] ?? '').length && !!touched[k] };
  const text = { firstname: v['applicationData.firstname'], lastname: v['applicationData.lastname'], email: v['applicationData.email'], phone: v['applicationData.phone'] };
  Object.assign(store, Object.fromEntries(Object.entries(text).map(([k, x]) => [k, x ?? ''])), { source: source?.find((_, i) => v.source?.endsWith('0000' + i)) ?? '', salutation: salutation?.find((_, i) => v.sex?.endsWith('0000' + i)) ?? '', consent: v.consent ? 'yes' : '', coverLetter: v.cover ?? '', resumeUploaded: v.resumeUploaded ?? '', allowApplied: v.allowApplied ?? '',
    cv: (v['cv-file_list'] ?? []).map((x) => x.name).join(), attachments: (v.attachments_list ?? []).map((x) => x.name).join() }, Object.fromEntries(questions.map((q, i) => [q.name, v[nameOf(i)] ?? ''])));
  const go = (n, need) => () => { const open = need.filter((k) => !(v[k] ?? '').length); setT((o) => ({ ...o, ...Object.fromEntries(open.map((k) => [k, 1])) })); setTried(n); if (!open.length) setStep((s) => Math.max(s, n)); };
  const send = (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; };
  const K = 'ApplicationStepContainer__';
  const more = <div className="FormField__Container-sc-tyz5by-0 AttachmentsField__StyledFormField-sc-1be1hwz-0 eqkqTv"><Drop name="attachments" count="attachment_files" label="Weitere Anhänge hochladen" multiple accept="application/pdf,.pdf,image/jpeg,.jpg" f={f} /></div>;
  return <div className="Section__Container">{!onePage && <div className={K + 'Container-sc-mgbzit-0 eplDIG'}><h2 className={K + 'Title-sc-mgbzit-1 gTjrMx'}>In drei einfachen Schritten zum Traumjob</h2><ol className={K + 'Steps-sc-mgbzit-2 hgpFIE'}>{['Lebenslauf', 'Persönliche Angaben', 'Zusätzliche Fragen'].map((s, i) => <li key={s} className={K + 'StepItem-sc-mgbzit-3 hoopjq'}>
      <button type="button" disabled={i + 1 > step} className={K + 'StepButton-sc-mgbzit-4 efxMcH'}><span className={K + 'StepsButtonValue-sc-mgbzit-5 eFXiiu'}>{i + 1}</span><div className={K + 'StepsButtonTitle-sc-mgbzit-6 kTxJLi'}>{s}</div></button></li>)}</ol></div>}
  <main id="main-content" className="Form__Main dLnEjG"><form onSubmit={send} noValidate><div className={FS + 'Box eMsCKt'}><div className={A + 'ApplicationFormLayout-sc-1k5lex4-1 bZfwd'}><h2 className={A + 'ApplicationStepTitle-sc-1k5lex4-2 kWaBHi'}>Lebenslauf und Anhänge</h2><p className={A + 'ApplicationStepSubtitle-sc-1k5lex4-3 bpgDhj'}>Lebenslauf hinzufügen{cv ? ' *' : ''}</p><Ghost name="resumeUploaded" auto="resume-uploaded" f={f} /></div>
      <div className="CVConnectors__Box hoSAZz"><div className="Tile__Box gMBwdC"><Drop name="cv-file" count="cv_files" label="Lebenslauf hochladen" hint="max. 10 MB" accept="application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" f={f} /><Bad on={f.bad('cv-file_list', cv)} /></div>
        <div className="CVConnectors__Or crBwCW">oder Profil importieren</div><button type="button" className="ProviderButton__Button gdTSXM" onClick={() => { store.xing = 'opened'; }}>Mit XING bewerben</button></div>
      {!onePage && more}
      {cover && <div className={FS + 'CoverletterContainer-sc-10nwr0p-8 cKn'}><div className="FormField__Container-sc-tyz5by-0"><textarea name="applicationData.coverLetterText" placeholder={cover} aria-label={cover} value={v.cover ?? ''} onChange={(e) => f.set('cover', e.target.value)} /></div></div>}
      {!onePage && <Next onClick={go(2, cv ? ['cv-file_list'] : [])}>zum nächsten Schritt</Next>}</div>
    {step > 1 && <div className={A + 'ApplicationFormMainContainer-sc-1k5lex4-0 kPoiwl'}><h2 className={A + 'ApplicationStepTitle-sc-1k5lex4-2 kWaBHi'}>Persönliche Angaben</h2>
      {salutation && <Row><List f={f} k="sex" label="Anrede" name="applicationData.sex" options={salutation} /></Row>}<Row><TextBox name="applicationData.firstname" label="Vorname *" auto="given-name" f={f} required /><TextBox name="applicationData.lastname" label="Nachname *" auto="family-name" f={f} required /></Row><Ghost name="allowApplied" auto="allow-applied" f={f} />
      <Row><TextBox name="applicationData.email" label="E-Mail *" auto="email" f={f} required /></Row><Row><TextBox name="applicationData.phone" label="Telefon *" type="tel" auto="tel" f={f} required /></Row>{source && <Row><Source f={f} /></Row>}
      {onePage ? more : <Next onClick={go(3, ['firstname', 'lastname', 'email', 'phone'].map((k) => 'applicationData.' + k))}>zum letzten Schritt</Next>}</div>}
    {step > 2 && <div className={A + 'ApplicationFormMainContainer-sc-1k5lex4-0 kPoiwl'}><div className={A + 'ApplicationFormLayout-sc-1k5lex4-1 bZfwd'}>{questions.length > 0 && <h2 className={A + 'ApplicationStepTitle-sc-1k5lex4-2 kWaBHi'}>Zusätzliche Fragen</h2>}
      {questions.map((q, i) => <div key={q.name} className={A + 'ApplicationFormItem-sc-1k5lex4-9 gqxmVU'}><div className="ApplicationQuestion__Text-sc-8u7pcn-0 ksTRjp">{q.label}{q.required === false ? '' : ' *'}</div><input type="hidden" name={'applicationData.answers.' + i + '.questionId'} value={5019579 + i * 8} />
        {q.type === 'radio' || q.type === 'pick' ? <div className="FormField__Container-sc-tyz5by-0">{q.type === 'pick' ? <Picks q={q} name={nameOf(i)} f={f} /> : <Radios q={q} name={nameOf(i)} f={f} />}</div> : <TextBox name={nameOf(i)} f={f} wrap="ihYgyO" required={q.required !== false} />}</div>)}
      <div className="FormFooter__Container-sc-1t9wyip-0 knKoHg"><span className="FormFooter__Label-sc-1t9wyip-2 bXibWE">Informationen zum Datenschutz finden Sie <a href="/datenschutz" target="_blank">hier</a>.</span>
        <div className="FormField__Container-sc-tyz5by-0"><label className="Checkbox__Label-sc-1xj0bqs-0 eGktGY"><div className="Checkbox__Box-sc-1xj0bqs-2 ksSoOP"><input type="checkbox" name="applicationData.applicationFeedbackConsent" className="Checkbox__Input-sc-1xj0bqs-4 gWzdoZ" checked={!!v.consent} onChange={(e) => f.set('consent', e.target.checked)} /><div className="Checkbox__Mark-sc-1xj0bqs-3 jirZvQ"><span className="Icon__Container-sc-11v6ys9-0 fuoipF Checkbox__CheckIcon-sc-1xj0bqs-1 jNncbS" style={{ opacity: v.consent ? 1 : 0 }} /></div></div><span className="Checkbox__Text-sc-1xj0bqs-5 wQxMZ">Hiermit willige ich ein, dass mir softgarden eine Anfrage zur Bewertung des Bewerbungsprozesses senden darf.</span></label></div>
        <span className="FormFooter__Label-sc-1t9wyip-2 bXibWE">*Diese Felder sind obligatorisch.</span><div className="FrcCaptcha__Container-sc-l45vxf-0 kLfSee"><div className="frc-container"><span className="frc-text">Anti-Roboter-Verifizierung</span><button type="button" className="frc-button" onClick={() => { store.captcha = 'touched'; }}>Hier klicken</button></div><input name="frc-captcha-solution" type="hidden" defaultValue=".UNSTARTED" /></div></div>
      <Next submit>Bewerbung abschicken</Next></div></div>}</form></main></div>;
}

function Cookies() {
  const [open, setOpen] = useState(cookies), [social, setSocial] = useState(false);
  store.cookieSocial = social ? 'yes' : '';
  const close = () => { setOpen(false); document.getElementById('__next').inert = false; };
  return <div className="ccm-root"><div id="ccm-widget" className="ccm-modal ccm-widget ccm--is-blocking" role="dialog" aria-modal="true" aria-labelledby="ccm-t" hidden={!open}><h2 id="ccm-t">Cookie-Einstellungen</h2><p>Wir verwenden Cookies auf dieser Seite.</p>
    <label><input type="checkbox" checked disabled readOnly /> Technisch notwendig</label><label><input type="checkbox" checked={social} onChange={(e) => setSocial(e.target.checked)} /> Social Media</label>
    <button type="button" onClick={close}>Speichern</button><button type="button" id="ccm-no" onClick={close}>Alles ablehnen</button><button type="button" onClick={close}>Alles akzeptieren</button></div></div>;
}
window.__answers = () => ({ ...store });
document.getElementById('__next').inert = cookies;
createRoot(document.getElementById('form')).render(<Form />);
createRoot(document.getElementById('cookies')).render(<Cookies />);
`;

const CSS = `body{margin:0;font:15px Arial}#ccm-widget:not([hidden]){position:fixed;inset:20% 25%;background:#fff;border:1px solid #333;padding:20px;z-index:99}.GhostInput__GhostInputContainer-sc-1swf2nm-0{position:absolute;left:-9999px;opacity:0;height:0}
  main{max-width:820px;margin:auto}.TextInput__Wrapper-sc-1tp56vg-0{position:relative;width:380px;padding-top:14px}.TextInput__Input-sc-1tp56vg-1{width:100%;height:32px;border:0;border-bottom:1px solid #888}.TextInput__Input-sc-1tp56vg-1::placeholder{color:transparent}.TextInput__Label-sc-1tp56vg-3{position:absolute;left:0;top:0;font-size:12px}
  .ebyRVQ{display:flex;gap:20px}.UploadGhost__StyledUploadGhost-sc-ae6-0{border:1px dashed #888;padding:18px;width:360px;cursor:pointer}.PickList__HiddenInput-sc-f6s74w-3{position:absolute;width:1px;height:1px;opacity:0;border:0;padding:0}.PickList__Option-sc-f6s74w-2{display:block;width:300px;height:36px;margin:4px 0;background:#fff;border:1px solid #999}.PickList__Option-sc-f6s74w-2.bYwiOx{background:#cfe8ff}
  .Radio__Container-sc-1hnzdxy-4{display:flex;gap:8px;height:26px}.Select__Container-sc-8wet5b-0{width:380px}.ApplicationFeedbackModal__ModalContainer-sc-4wl80a-0{position:fixed;left:100vw;width:100vw;top:0;height:1000px;display:flex;background:#fff}
  .Checkbox__Label-sc-1xj0bqs-0{display:flex;gap:10px}.Checkbox__Box-sc-1xj0bqs-2{position:relative;flex:0 0 24px;height:24px;border:1px solid #666}.Checkbox__Input-sc-1xj0bqs-4{position:absolute;inset:0;width:24px;height:24px;margin:0;opacity:0}.Checkbox__CheckIcon-sc-1xj0bqs-1{display:block;width:14px;height:10px;background:#06c}textarea{width:380px;height:80px}`;

const THANKS = `<div class="ApplicationFeedbackModal__ModalContainer-sc-4wl80a-0 jtXQtk"><div class="ApplicationFeedbackModal__Container-sc-4wl80a-1 fQIbOA"><div role="status" class="ApplicationFeedbackModal__Content-sc-4wl80a-4 qjOxI"><div class="ApplicationFeedbackModal__Title-sc-4wl80a-2 fLqxlp">Vielen Dank, die Bewerbung ist bei uns erfolgreich eingegangen!</div><p class="ApplicationFeedbackModal__Text-sc-4wl80a-3 gZXmHa">Eine Bestätigungs-E-Mail wird in Kürze versendet.</p></div></div></div>`;

export function softgarden({ company = 'Nordlicht Medien GmbH', job = 'Datenanalyst (m/w/d)', cv = true, cover = '', source = null, salutation = null, questions = [], cookies = false, onePage = false, imported = null, assets = '' }) {
  return async () => {
    const page = await appPage(`const CFG = ${JSON.stringify({ job, cv, cover, source, salutation, questions, cookies, onePage, imported })};\n${APP}`, {
      title: `Bewerbungsformular – ${job}`,
      head: `<meta property="og:site_name" content="Karriereseite und Stellenangebote – ${company}"><meta property="og:title" content="Bewerbungsformular – ${job}"><meta name="robots" content="noindex">${assets}<style>${CSS}</style>`,
      body: `<div id="__next"><header><a href="/">Zur Karriereseite</a></header><section class="Hero__Section"><h1 class="Hero__Title gQxYz">${job}</h1></section><section id="form"></section>${THANKS}<footer><a href="https://softgarden.com/">powered by softgarden</a></footer></div><div id="cookies"></div>`,
      src: '/_next/static/chunks/pages/application-7ea2c.js',
    });
    return { ...page, html: page.html.replace('<html lang="en">', '<html lang="de">') };
  };
}

export const NEXT = 'zum nächsten Schritt', LAST = 'zum letzten Schritt';
/** A real mouse click on a button with these words. */
export async function click(page, words) {
  const found = (await page.evaluateHandle((t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t && b.checkVisibility()), words)).asElement();
  if (!found) throw new Error(`no button "${words}"`);
  await found.click();
  await new Promise((r) => setTimeout(r, 150));
}
export const answer = (i) => `[name="applicationData.answers.${i}.answer"]`;
/** Replace what is in a box, by mouse and keyboard. */
export async function retype(page, sel, text) { await page.click(sel, { count: 3 }); await page.keyboard.press('Backspace'); if (text) await page.keyboard.type(text); await page.keyboard.press('Tab'); }
export async function choose(page, i, words) { // radio button or PickList button of question i
  const found = (await page.evaluateHandle((s, t) => { const box = document.querySelector(s).closest('.FormField__Container-sc-tyz5by-0'); return [...box.querySelectorAll('label, button')].find((b) => b.textContent.trim() === t); }, answer(i), words)).asElement();
  await found.click();
}
export async function attach(page, sel = '.CVUploadButton__ProminentDropzone-sc-h2-0') {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(sel)]);
  await dialog.accept([file]);
  await new Promise((r) => setTimeout(r, 150));
}
/** Choose from one of the two lists. */
export async function list(page, label, text) {
  const box = await page.waitForSelector(`xpath///div[contains(@class,"Select__control")][span[text()="${label}"]]`);
  if (!(await box.evaluate((b) => b.matches('.Select__control--menu-is-open')))) await box.click();
  await (await page.waitForSelector(`xpath///div[contains(@class,"Select__option") and text()="${text}"]`)).click();
}
/** Steps 1 and 2 as a person does them. */
export async function person(page, { source, onePage } = {}) {
  await attach(page);
  if (!onePage) await click(page, NEXT);
  for (const [k, v] of Object.entries({ firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: '+1 512 555 0143' })) { await page.click(`[name="applicationData.${k}"]`); await page.keyboard.type(v); }
  if (source) await list(page, 'Wie haben Sie diesen Job gefunden?', source);
  if (!onePage) await click(page, LAST);
}
export const callable = (v) => /^(00)?15125550143$/.test(String(v).replace(/\D/g, ''));
export const ME = { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', cv: 'Jordan_Testwell_Resume.pdf' };
