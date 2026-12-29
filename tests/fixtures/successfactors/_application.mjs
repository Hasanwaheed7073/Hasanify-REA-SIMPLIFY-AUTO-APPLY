/**
 * The signed-in application of SuccessFactors: one page of collapsible
 * sections. Behind a sign-in, so not from our own visit: classes, ids and field
 * names follow public notes and a saved sample by open-source tools; how
 * sections, rows, radio buttons and dates react is from SAP's public scripts
 * (the date picker is UI5 Web Components: its box sits two shadow roots deep).
 */
import { htmlPage, JUIC, CSS } from './_sf.mjs';

const FORM = String.raw`
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstChild; };
const read = {}; // key → what the site would send

// ---- UI5 date picker ------------------------------------------------------
customElements.define('ui5-input-xweb-calendar-widget', class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' }).innerHTML = '<div class="ui5-input-root ui5-input-focusable-element"><div class="ui5-input-content"><input id="' + this.id + '-inner" class="ui5-input-inner" type="text" inner-input inner-input-with-icon placeholder="' + this.getAttribute('placeholder') + '" aria-haspopup="grid" aria-roledescription="Date Input" aria-label="' + esc(this.info) + '" aria-required="' + this.hasAttribute('required') + '" data-sap-focus-ref><div class="ui5-input-icon-root"><slot name="icon"></slot></div></div></div>';
    const box = this.inner = this.shadowRoot.querySelector('input'); let last = '';
    box.addEventListener('input', (e) => { e.stopImmediatePropagation(); this.dispatchEvent(new CustomEvent('ui5-input')); });
    box.addEventListener('change', () => { if (last !== box.value) { last = box.value; this.dispatchEvent(new CustomEvent('ui5-change')); } });
  }
});
customElements.define('ui5-date-picker-xweb-calendar-widget', class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' }).innerHTML = '<div class="ui5-date-picker-root"></div>'; this.value = '';
    const input = document.createElement('ui5-input-xweb-calendar-widget'); input.id = 'ui5wc_' + (made++) + '-inner'; input.className = 'ui5-date-picker-input'; input.info = this.getAttribute('accessible-name'); input.setAttribute('placeholder', this.getAttribute('placeholder')); if (this.hasAttribute('required')) input.setAttribute('required', '');
    input.innerHTML = '<span slot="icon" role="button" aria-hidden="true">&#x1F4C5;</span>'; this.shadowRoot.firstChild.append(input);
    input.addEventListener('ui5-change', () => { const t = input.inner.value.trim(), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t), ok = !t || (m && +m[1] <= 12 && +m[2] <= 31); this.value = ok ? t : ''; this.setAttribute('value-state', ok ? 'None' : 'Error'); });
  }
});

// ---- one field ------------------------------------------------------------
function field(f, key) {
  const label = uid(), ask = f.type === 'radio', star = f.required ? '<span class="requiredField" aria-hidden="true" role="presentation">*</span>' : '', must = ' aria-required="' + !!f.required + '"';
  const cell = html('<div class="' + (ask ? 'col-xs-12 ' : 'col-md-4 col-xs-12 col-sm-4') + '"><div class="RCMFormField ' + (ask ? 'rcmFormQuestionElement ' : 'rcmFormElement ') + '"><label id="' + label + '" class="' + (ask ? 'rcmFormQuestionLabel' : 'rcmFormFieldLabel') + '">' + star + esc(f.label) + '</label><div class="fieldComponentInput" id="' + uid() + '_fieldComponentInput"></div></div></div>');
  const host = cell.querySelector('.fieldComponentInput'), name = cell.querySelector('label');
  setTimeout(() => { // the component fills its place once the page holds it
    if (f.type === 'picklist') { const p = new Picklist(host, { ...f, field: key, owns: true }); name.htmlFor = p.id + '_input'; read[key] = () => picked(key); return; }
    const id = uid();
    if (f.type === 'date') { name.htmlFor = id + '_datepicker'; host.innerHTML = '<div id="' + id + '_datepicker" class="datePicker" style="min-width:12.5625rem;"><div><ui5-date-picker-xweb-calendar-widget data-testid="datePicker" title="' + f.label + '" accessible-name="' + f.label + '" value="" format-pattern="MM/dd/yyyy" placeholder="MM/DD/YYYY"' + (f.required ? ' required=""' : '') + ' value-state="None" ui5-date-picker=""></ui5-date-picker-xweb-calendar-widget></div></div>'; read[key] = () => host.querySelector('[data-testid]').value; return; }
    if (ask) return radios(host, id, label, f.options, key);
    name.htmlFor = id + '_txtFld'; let value = '';
    host.innerHTML = '<div id="' + id + '" class="sfTextFieldCss fd-form-item">' + (f.type === 'area' ? '<textarea id="' + id + '_txtFld" name="' + f.name + '" rows="4" cols="60"' + must + '></textarea>' : '<input data-testid="sfTextField" name="' + f.name + '" id="' + id + '_txtFld" class="fd-input " type="text" maxlength="1024"' + must + '>') + '</div><div tabindex="-1" role="alert" id="' + uid() + '" class="rcmValidationMsgArea displayNone"></div>';
    for (const e of ['change', 'blur']) $(id + '_txtFld').addEventListener(e, (x) => { value = x.target.value; }); read[key] = () => value;
  }, 0);
  return cell;
}
/** The site's radio buttons: spans with role=radio, no inputs; a click, or Enter/Space while focused, chooses. */
function radios(host, id, label, options, key) {
  let chosen = '';
  host.innerHTML = '<div id="' + id + '" class="radioGroup" role="radiogroup" aria-labelledby="' + label + '">' + options.map((t, i) => { const r = uid(); return '<div class="globalRadio sfRadioInputField fd-form-item" id="' + r + '_anchorButton"><span id="' + r + '_radio" class="radioCheck radioOff"><span class="radioContainer radioAnchorTag" id="' + r + '_anchor" role="radio" aria-checked="false" aria-labelledby="' + r + '_radiolabel" tabindex="' + (i ? -1 : 0) + '"><span class="radioIcon"><span class="dot"></span></span></span><label id="' + r + '_radiolabel" class="radioLabel">' + t + '</label></span></div>'; }).join('') + '</div>';
  host.previousElementSibling.htmlFor = id;
  const all = [...host.querySelectorAll('.globalRadio')];
  const choose = (g) => { chosen = g.textContent.trim(); all.forEach((x) => { x.firstChild.className = 'radioCheck ' + (x === g ? 'radioOn' : 'radioOff'); x.querySelector('[role=radio]').setAttribute('aria-checked', x === g); }); };
  all.forEach((g) => { g.firstChild.addEventListener('click', () => choose(g)); g.addEventListener('keyup', (e) => { if (e.keyCode === 13 || e.keyCode === 32) choose(g); }); });
  read[key] = () => chosen;
}

// ---- sections and rows ----------------------------------------------------
function section(s) {
  const id = uid(), open = s.open !== false, body = '<div id="' + id + 'sectionContent" role="group" aria-labelledby="' + id + 'headerLabel" class="' + (open ? 'sectionContentOpen' : 'sectionContentClosed') + ' sectionContent rcmFormSectionContent col-xs-12"></div>';
  const box = html('<div id="' + id + 'section" class="rcmFormSection row"><h2 id="' + id + 'headerLabel" class="sectionTitle rcmFormSectionTitle"><button type="button" id="' + id + 'topBar" class="topBar rcmFormSectionTopBar col-xs-12" aria-expanded="' + open + '"><span aria-hidden="true" class="glyphicon glyphicon-chevron-' + (open ? 'down' : 'right') + ' sectionExpandCollapse"></span><span>' + s.title + '</span></button></h2>' + body + '</div>');
  const content = box.lastChild, bar = box.querySelector('.topBar');
  bar.addEventListener('click', () => { const now = content.classList.toggle('sectionContentOpen'); content.classList.toggle('sectionContentClosed', !now); bar.setAttribute('aria-expanded', now); });
  const layout = (fields, prefix, rid) => { const l = html('<div id="' + rid + '_sectionComponent" class="layoutWrapper row rcmSectionComponent rowBreak"><div class="leftColumn col-xs-12"><div class="row"></div></div></div>'); for (const f of fields) l.querySelector('.row').append(field(f, prefix + f.key)); return l; };
  if (!s.rows) { content.append(layout(s.fields, '', uid())); return box; }
  const rows = html('<div id="' + uid() + '_bgElementContainer"></div>'), none = html('<div tabindex="-1" class="sectionInstructionTxt">There are no items in this section.</div>'); let n = 0;
  const add = () => { none.remove(); const rid = uid(), row = html('<div><span id="' + rid + '_rowNum" tabindex="-1" class="hiddenAriaContent rowNumTextAcc">Row number ' + (++n) + '</span></div>'); row.append(layout(s.rows, s.prefix + n, rid), html('<div id="' + rid + '_deleteIcon" class="col-xs-12"><div role="button" title="Delete Row" tabindex="0" class="iconHolder"><span role="presentation" class="delete_icon sapIcon"></span>Remove</div></div>')); rows.append(row); };
  content.append(none, rows, html('<div class="btnRowWrapper"><div tabindex="0" role="button" title="Add new row" id="' + id + '_addRowBtn" class="addRowButton"><span class="addRowIcon sapIcon" role="presentation"></span> Add <span class="hiddenAriaContent" aria-label="' + s.title + '"></span></div></div>'));
  box.querySelector('.addRowButton').addEventListener('click', add);
  for (let i = 0; i < (s.start ?? 0); i++) add();
  return box;
}
for (const s of SECTIONS) $('rcmJobApplicationCtr').append(section(s));
window.__answers = () => Object.fromEntries(Object.entries(read).map(([k, f]) => [k, f()]));
`;

/** sections: [{ title, open, fields: [{ key, type, name, label, required, list, parent, options }] } | { title, rows: [fields], prefix, start }] */
export const application = (sections, job = 'Data Analyst') => htmlPage(`<div id="innershell"><div id="rmkContent" tabindex="-1" class="content" role="main"><h1>Career Opportunities: ${job} (16025)</h1><div class="instructions">Fields marked with * are required.</div><div id="rcmJobApplicationCtr"></div>
<div class="rcmButtons"><span role="button" tabindex="0" id="290:_saveBtn" class="rcmSaveButton">Save</span> <span role="button" tabindex="0" id="290:_submitBtn">Apply</span></div></div></div>${CSS}<script>${JUIC}const SECTIONS = ${JSON.stringify(sections)};${FORM}</script>`, { title: `Career Opportunities: ${job}` });

// ---- a person -------------------------------------------------------------
export const press = async (p, title, what = '.topBar') => (await p.evaluateHandle((t, w) => [...document.querySelectorAll('.rcmFormSection')].find((s) => s.querySelector('h2').textContent.trim() === t).querySelector(w), title, what)).click();
export const addRow = (p, title) => press(p, title, '.addRowButton');
/** Type into the labelled boxes of a section (of its row n, counted from 1). Works for text boxes and dates. */
export async function write(p, title, values, n = 0) {
  for (const [label, text] of Object.entries(values)) {
    const box = await p.waitForFunction((t, l, i) => { const s = [...document.querySelectorAll('.rcmFormSection')].find((x) => x.querySelector('h2').textContent.trim() === t), r = i ? s.querySelectorAll('.rcmSectionComponent')[i - 1] : s; const c = [...(r?.querySelectorAll('.RCMFormField') ?? [])].find((x) => x.querySelector('label').textContent.replace('*', '').trim() === l); return c?.querySelector('input, textarea') ?? c?.querySelector('[ui5-date-picker]')?.shadowRoot.querySelector('ui5-input-xweb-calendar-widget').inner; }, {}, title, label, n);
    await box.click(); await p.keyboard.type(text); await p.keyboard.press('Tab');
  }
}
/** Click an answer of a radio question. */
export const answer = async (p, question, text) => (await p.evaluateHandle((q, t) => [...[...document.querySelectorAll('.rcmFormQuestionElement')].find((x) => x.textContent.includes(q)).querySelectorAll('.radioLabel')].find((l) => l.textContent === t), question, text)).click();
