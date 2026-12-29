import { htmlPage } from '../../harness/pages.mjs';

/**
 * Interfolio Faculty Search: the applicant's side, dossier.interfolio.com/facultysearch/applications/<number>?section=…
 * AngularJS: every step is drawn anew from the site's data, a box is read 300 ms after the last key, a list or a
 * choice when it changes.
 *
 * Real, rewritten after the templates in the site's public script (December 2026): markup, ids, labels and behaviour
 * of the boxes, the calendar (angular-ui: opens when the box is clicked, only "Dec 17, 1903" is understood when
 * typed), the way an institution's own questions are drawn (every question has two labels, one only for screen
 * readers, one hidden from them; answers named by aria-labelledby), the request for a letter, headings and buttons.
 * Invented: institution, position, the questions, the names of the degrees (they come from the server).
 */
export const POSITION = 'Research Data Scientist', SCHOOL = 'Larkmoor University, Office of the Provost, Institute for Data Research';
const EDU = 'application.education.attrs.';
let n = 200;

/** A label above a box. Without `id` the label is not tied to the box, and the name the box points to does not exist. */
export const group = (label, control, { id = '', required = false, srOnly = false, cls = '' } = {}) => `<div class="intf-form-group ${cls}"><label${id && ` id="sr-input-label-${id}" for="${id}"`} class="intf-form-group-label${srOnly ? ' sr-only' : ''}"><span class="intf-form-group-label-text"${id && ` id="sr-input-label-text-${id}"`}> ${label} <span class="intf-form-group-required${required ? ' visible' : ''}" aria-hidden="true">*</span></span></label><div class="intf-form-group-input">${control}</div></div>`;
export const input = (id, model, { hint = '', name = '', required = false, value = '' } = {}) => `<span class="intf-input" tabindex="-1"><input aria-labelledby="sr-input-label-${id}" aria-invalid="false" aria-label="${name || hint}" aria-placeholder="${hint}" aria-required="${required}" autocomplete="" id="${id}" maxlength="100" name="${id}" ng-model="${model}" placeholder="${hint}" type="text" value="${value}"><span class="validation-icon" aria-hidden="true" tabindex="-1"></span></span>`;
export const textarea = (id, model, { name = '', labelledBy = '' } = {}) => `<span class="intf-input"><textarea id="${id}" name="${id}" rows="4" maxlength="6000" aria-label="${name}" placeholder="" ng-model="${model}"${labelledBy && ` aria-labelledby="${labelledBy}"`}></textarea></span>`;
export const dateBox = (id, model, labelledBy, inputId = '', value = '') => { n += 1; return `<div id="${id}" byc-datepicker role="group" aria-labelledby="${labelledBy}"><span class="intf-datepicker-wrap"><span class="intf-input intf-datepicker" data-has-icon="right"><input${inputId && ` id="${inputId}"`} aria-describedby="datepicker-descriptor-${n}" aria-hidden="false" aria-labelledby="${labelledBy}" name="datepicker-input-${n}" ng-model="${model}" placeholder="Mmm d, yyyy" type="text" uib-datepicker-popup="MMM d, yyyy" value="${value}"><button class="intf-btn-outline" type="button" aria-label="Open calendar widget"><i class="fa fa-calendar" aria-hidden="true"></i></button></span><i aria-label="Month, day, year (i.e. Dec 17, 1903)." class="fa fa-question-circle" role="button" tabindex="0"></i><span class="sr-only" id="datepicker-descriptor-${n}">Month, day, year (i.e. Dec 17, 1903).</span></span></div>`; };
export const radios = (id, model, words, chosen = '') => words.map((w, i) => `<span class="intf-radio-button"><input aria-label="${w}" id="${id}-${i}" name="${id}" ng-model="${model}" value="${w}" type="radio"${w === chosen ? ' checked' : ''}><label for="${id}-${i}" aria-hidden="true"><div class="intf-label-text"> ${w} </div></label></span>`).join('');
const button = (text, cls = 'intf-btn-primary') => `<button type="button" class="intf-btn ${cls}"><span class="intf-btn-text">${text}</span></button>`;

/** An institution's question. kind: text | area | one | some | grid (rows, columns) */
export function question(id, words, kind = 'text', of = [], columns = []) {
  const name = `sr-input-label-question-${id}`, must = kind !== 'some';
  const legend = `<div class="push-bottom-xs"><div class="custom-form-table"><div class="custom-form-cell" tabindex="-1" aria-describedby="${name}"><label class="sr-only" id="${name}"> ${words}${must ? ' required' : ''} </label><label class="intf-form-group-label push-bottom-none" aria-hidden="true"><span class="intf-form-group-label-text"> ${words} <span class="intf-form-group-required${must ? ' visible' : ''}" aria-hidden="true">*</span></span></label></div></div></div>`;
  const answers = of.map((w, i) => { const a = `${id}${i}`, some = kind === 'some', el = some ? 'chk' : 'mc'; return `<div data-answer-id="${a}" class="push-bottom-xs"${some ? '' : ` aria-labelledby="${name}"`}><div class="custom-form-layout" role="presentation"><div class="custom-form-item custom-form-item-shrink"><div class="intf-${some ? 'checkbox' : 'radio-button'}"><input id="${el}-${id}-${i}"${some ? '' : ` name="mc-${id}"`} aria-labelledby="${el}-${a}-label" tabindex="0" type="${some ? 'checkbox' : 'radio'}" ng-model="q.${id}${some ? `.${w}` : ''}" value="${w}"><label id="${el}-${a}-label" for="${el}-${id}-${i}" class="push-bottom-none"><span class="intf-label-text"> ${w} </span></label></div></div></div></div>`; }).join('');
  const control = kind === 'text' ? input(`question-${id}`, `q.${id}`, { required: false }) : kind === 'area' ? textarea(`question-${id}`, `q.${id}`, { labelledBy: name })
    : kind === 'grid' ? `<table class="custom-form-grid"><thead><tr><th></th>${columns.map((c) => `<th scope="col"><span><label class="push-bottom-none"> ${c} </label></span></th>`).join('')}</tr></thead><tbody>${of.map((r, y) => `<tr role="row"><th scope="row"><span><label class="push-bottom-none">${r}</label></span></th>${columns.map((c, x) => `<td class="text-center"><div class="intf-radio-button"><input name="grid-field-${id}${y}" id="grid-field-${id}${y}-${x}" type="radio" value="${c}" ng-model="q.${id}.${r}" aria-label="${r}, ${c}" tabindex="0"><label for="grid-field-${id}${y}-${x}" class="push-bottom-none"></label></div></td>`).join('')}</tr>`).join('')}</tbody></table>`
      : `<div data-question-id="${id}" aria-labelledby="${name}" role="${kind === 'some' ? 'group' : 'radiogroup'}">${answers}</div>`;
  return `<div class="intf-well push-bottom-sm intf-form-group"><div question-legend>${legend}</div>${control}<div class="error-text"></div></div>`;
}

const DEGREES = ['BA', 'BFA', 'BS', 'EdD', 'JD', 'MA', 'MBA', 'MD', 'MEd', 'MFA', 'MPH', 'MS', 'Other', 'PhD', 'PsyD'];
/** Step 2: name and address as text, then the highest degree. The site shows at once what is missing. */
export const personal = `<div id="byc-address-section"><h2 class="application-section-header-title"> Name &amp; Address <button type="button" class="intf-btn intf-btn-link pull-right" aria-label="Edit Name and Address"><span class="intf-btn-text">Edit</span></button></h2><div class="row"><div class="col-xs-12"> Jordan Testwell <br> 1200 Barton Springs Rd<br> Austin, TX 78704 <br> US </div></div></div>
<div id="byc-education-section"><h2 class="application-section-header-title">Education</h2><span class="intf-checkbox"><input type="checkbox" id="edu-opt-out-checkbox" ng-model="${EDU}opt_out"><label for="edu-opt-out-checkbox"><span class="intf-label-text"> I prefer not to disclose my educational information. </span></label></span>
<form><div class="intf-form-group has-error"><label id="degree-select-label" class="intf-form-group-label required" for="degree-select"> Highest Degree Earned </label><span class="intf-input intf-select-wrapper"><select id="degree-select" name="degreeSelect" ng-model="${EDU}highest_degree_id" aria-labelledby="degree-select-label" aria-describedby="degree-select-error" aria-invalid="true"><option value="">Select a Degree</option>${DEGREES.map((d, i) => `<option label="${d}" value="number:${50 + i}">${d}</option>`).join('')}</select></span><span id="degree-select-error" class="error-text" role="alert"> Please select a degree. </span></div>
<div class="ng-hide" id="other-degree">${group('Other Degree', input('degree-select-other', `${EDU}highest_degree_other_degree`, { name: 'Other Degree' }), { srOnly: true })}</div>
${group('Receiving Institution', input('receiving-institution', `${EDU}highest_degree_school`, { hint: 'Ex. Interfolio University', required: true }), { cls: 'has-error' })}
<div class="row"><div class="col-xs-5 intf-form-group has-error"><label id="date-earned-label" class="intf-form-group-label required" for="date_earned"> Date Earned </label>${dateBox('date_earned', `${EDU}highest_degree_date`, 'date-earned-label')}<span id="date-earned-error" class="error-text" role="alert"> Please select a date. </span></div></div></form><hr></div>`;
export const form = (name, questions) => `<h2 class="application-section-header-title"> ${name} </h2><div class="generic-form-container">${questions.join('')}</div><hr>`;

const CSS = '.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);border:0}.ng-hide{display:none!important}.intf-form-group-required{visibility:hidden}.intf-form-group-required.visible{visibility:visible}.intf-form-group-label{display:block;font-weight:700}.intf-form-group{margin:14px 0}.has-error .error-text{color:#b00}.intf-well{background:#f6f6f6;padding:12px}body{font:14px Arial;margin:20px 60px}.uib-datepicker-popup{position:absolute;z-index:5;background:#fff;border:1px solid #999;padding:6px;list-style:none}.intf-datepicker{position:relative}.intf-application-steps-sidebar{float:right;width:220px}.application-content{margin-right:260px}';
const SCRIPT = `
const M = {}, MONTHS = 'January February March April May June July August September October November December'.split(' ');
const wordsOf = (d) => MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear();
const TYPED = new RegExp('^(' + MONTHS.map((x) => x.slice(0, 3)).join('|') + ') ([1-2]?[0-9]|3[0-1]), (\\\\d{4})$');
const dateIn = (t) => { const m = TYPED.exec(t); return m ? new Date(Number(m[3]), MONTHS.findIndex((x) => x.startsWith(m[1])), Number(m[2])) : undefined; };
let open = null;
function shut(back) { if (!open) return; open.wrap.remove(); if (back) open.box.focus(); open = null; }
document.addEventListener('click', (e) => { if (open && !open.wrap.contains(e.target)) shut(false); });
function calendar(box) {
  if (open) return;
  const wrap = document.createElement('div'); wrap.setAttribute('uib-datepicker-popup-wrap', ''); box.after(wrap); open = { wrap, box };
  let mode = 'day', at = new Date(M[box.getAttribute('ng-model')] ?? Date.now());
  const cell = (cls, text, date, dull, on) => '<td class="uib-' + cls + ' text-center" role="gridcell" aria-selected="' + !!on + '" aria-disabled="false"><button type="button" class="btn btn-default' + (on ? ' btn-info' : '') + '" tabindex="-1" aria-hidden="true" data-date="' + date.getTime() + '"><span class="' + (dull ? 'text-muted' : '') + '">' + text + '</span></button></td>';
  const rowsOf = (cells, wide, cls) => { let out = ''; for (let i = 0; i < cells.length; i += wide) out += '<tr class="' + cls + '" role="presentation">' + cells.slice(i, i + wide).join('') + '</tr>'; return out; };
  function draw() {
    const y = at.getFullYear(), m = at.getMonth(), chosen = M[box.getAttribute('ng-model')], cells = [];
    let title, days = '';
    if (mode === 'day') {
      title = MONTHS[m] + ' ' + y; const lead = (new Date(y, m, 1).getDay() + 6) % 7;
      for (let i = 0; i < 42; i++) { const d = new Date(y, m, 1 - lead + i); cells.push(cell('day', String(d.getDate()).padStart(2, '0'), d, d.getMonth() !== m, chosen && +chosen === +d)); }
      days = '<tr>' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => '<th class="text-center"><small aria-label="' + d + '">' + d + '</small></th>').join('') + '</tr>';
    } else if (mode === 'month') { title = String(y); MONTHS.forEach((name, i) => cells.push(cell('month', name, new Date(y, i, 1)))); }
    else { const first = Math.floor((y - 1) / 20) * 20 + 1; title = first + ' - ' + (first + 19); for (let i = 0; i < 20; i++) cells.push(cell('year', first + i, new Date(first + i, m, 1))); }
    const wide = { day: 7, month: 3, year: 5 }[mode], arrow = (side, word) => '<th><button type="button" class="btn btn-default btn-sm uib-' + side + '" tabindex="-1"><i aria-hidden="true" class="glyphicon"></i><span class="sr-only">' + word + '</span></button></th>';
    wrap.innerHTML = '<ul role="presentation" class="uib-datepicker-popup dropdown-menu uib-position-measure"><li><div uib-datepicker class="uib-datepicker" role="application"><div uib-' + mode + 'picker class="uib-' + mode + 'picker" tabindex="-1"><table role="grid" tabindex="0" aria-labelledby="datepicker-title"><thead><tr>' + arrow('left', 'previous') + '<th colspan="' + (wide - 2) + '"><button id="datepicker-title" role="heading" aria-live="assertive" type="button" class="btn btn-default btn-sm uib-title" tabindex="-1"' + (mode === 'year' ? ' disabled' : '') + '><strong>' + title + '</strong></button></th>' + arrow('right', 'next') + '</tr>' + days + '</thead><tbody>' + rowsOf(cells, wide, 'uib-' + (mode === 'day' ? 'weeks' : mode + 's')) + '</tbody></table></div></div></li><li class="uib-button-bar"><span class="btn-group"><button type="button" class="btn btn-sm btn-info uib-datepicker-current">Today</button><button type="button" class="btn btn-sm uib-clear">Clear</button></span><button type="button" class="btn btn-sm uib-close">Done</button></li></ul>';
    wrap.querySelector('table').focus();
  }
  const take = (date) => { M[box.getAttribute('ng-model')] = date; box.value = date ? wordsOf(date) : ''; look(); shut(true); };
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(true); } });
  wrap.addEventListener('click', (e) => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.matches('.uib-title')) { mode = mode === 'day' ? 'month' : 'year'; draw(); }
    else if (b.matches('.uib-left, .uib-right')) { const step = b.matches('.uib-left') ? -1 : 1; at = mode === 'day' ? new Date(at.getFullYear(), at.getMonth() + step, 1) : new Date(at.getFullYear() + step * (mode === 'month' ? 1 : 20), at.getMonth(), 1); draw(); }
    else if (b.matches('.uib-datepicker-current')) take(new Date(new Date().setHours(0, 0, 0, 0))); else if (b.matches('.uib-clear')) take(undefined); else if (b.matches('.uib-close')) shut(true);
    else { const d = new Date(Number(b.dataset.date)); if (mode === 'day') take(d); else { at = d; mode = mode === 'year' ? 'month' : 'day'; draw(); } }
  });
  setTimeout(draw, 0);
}
/** What the site shows for its data: missing answers, the box for another degree, everything locked when he keeps it to himself. */
function look() {
  for (const el of document.querySelectorAll('[data-show]')) { const [k, v] = el.dataset.show.split('='); el.classList.toggle('ng-hide', M[k] !== v); }
  const edu = document.getElementById('byc-education-section'); if (!edu) return;
  const of = (k) => M['${EDU}' + k], out = !!of('opt_out');
  document.getElementById('other-degree').classList.toggle('ng-hide', of('highest_degree_id') !== 'Other');
  for (const [k, sel] of [['highest_degree_id', '#degree-select'], ['highest_degree_school', '#receiving-institution'], ['highest_degree_date', '[uib-datepicker-popup]']]) {
    const el = edu.querySelector(sel), wrong = !out && !of(k); el.disabled = out;
    const box = el.closest('.intf-form-group'); box.classList.toggle('has-error', wrong); box.querySelector(':scope > .error-text')?.classList.toggle('ng-hide', !wrong);
  }
}
function bind(root) {
  for (const el of root.querySelectorAll('[ng-model]')) {
    const path = el.getAttribute('ng-model'), date = el.hasAttribute('uib-datepicker-popup'), list = el.localName === 'select', kept = M[path];
    if (el.type === 'checkbox') el.checked = !!kept; else if (el.type === 'radio') { if (kept === undefined && el.checked) M[path] = el.value; el.checked = M[path] === el.value; }
    else if (list) { if (kept) el.value = [...el.options].find((o) => o.text === kept)?.value ?? ''; } else if (kept) el.value = date ? wordsOf(kept) : kept; else if (el.value) M[path] = date ? dateIn(el.value) : el.value;
    let timer; const take = () => { M[path] = el.type === 'checkbox' ? el.checked : list ? (el.value && el.selectedOptions[0].text) : date ? dateIn(el.value.trim()) : el.value.trim(); if (path.endsWith('opt_out') && el.checked) for (const k of ['highest_degree_id', 'highest_degree_school', 'highest_degree_date']) { M['${EDU}' + k] = ''; } look(); };
    if (list || el.type === 'checkbox' || el.type === 'radio') el.addEventListener('change', take);
    else for (const e of ['input', 'change']) el.addEventListener(e, () => { clearTimeout(timer); timer = setTimeout(take, date ? 0 : 300); });
    if (date) for (const c of [el, el.nextElementSibling]) c.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); calendar(el); });
  }
  look();
}
let step = 0;
function show(i) {
  step = i; document.title = STEPS[i].title; document.getElementById('step').innerHTML = STEPS[i].html;
  document.querySelectorAll('.sidebar-item').forEach((a, k) => a.classList.toggle('active', k === i));
  bind(document.getElementById('step'));
}
/** Leaving a step: the site saves (everything is locked meanwhile) and draws the next one. */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  document.querySelectorAll('#step :is(input, select, textarea)').forEach((el) => { el.disabled = true; });
  setTimeout(() => show(Math.max(0, Math.min(STEPS.length - 1, step + Number(b.dataset.go)))), 320);
});
window.__answers = () => Object.fromEntries(Object.entries(M).filter(([, v]) => v !== undefined && v !== '' && v !== false).map(([k, v]) => [k.replace(/^.*\\.contact\\.attrs\\./, 'contact.').replace(/^.*\\.attrs\\.|^q\\./, ''), v instanceof Date ? [v.getFullYear(), String(v.getMonth() + 1).padStart(2, '0'), String(v.getDate()).padStart(2, '0')].join('-') : v === true ? 'yes' : v]));
show(0);`;

/** steps: [{ title (of the browser tab), html }] */
export const dossier = (steps, { heading = POSITION, about = SCHOOL, nav = true, script = '' } = {}) => htmlPage(`<fis-navigation><header role="banner"><a class="skip-to-main" href="#">Skip to Main Content</a><div id="fis-header"><a class="fis-header-logo" href="/" title="Go to Dossier home" aria-label="Go to Dossier home"></a><button type="button" aria-label="User menu">Jordan Testwell</button></div></header></fis-navigation>
<div id="fis-body-content" class="pad-bottom"><main><div ui-view><section class="container-fluid"><section id="fis-page-header"><header><div class="left-header"><h1>${heading}</h1><span class="page-header-info">${about}</span></div></header></section>
${nav ? `<nav intf-sidebar aria-labelledby="application-steps-sidebar-label"><div class="intf-application-steps-sidebar"><div class="sidebar-header" id="application-steps-sidebar-label">Application Steps</div><ul role="list">${['Documents', 'Personal Information', 'Forms', 'Review &amp; Submit'].map((t, i) => `<li class="sidebar-item-wrap"><a class="sidebar-item" href="#"><span class="sidebar-item-index"> ${i + 1} </span><span class="sidebar-item-title"> ${t} </span></a></li>`).join('')}</ul></div></nav>` : ''}
<div class="application-content"><div id="step"></div>${nav ? `<nav class="application-steps-nav">${button('Prev', 'intf-btn-secondary').replace('<button', '<button data-go="-1"')} ${button('Next').replace('<button', '<button data-go="1"')}</nav>` : ''}</div></section></div></main></div>
<script>const STEPS = ${JSON.stringify(steps).replace(/</g, '\\u003c')};${SCRIPT}${script}</script>`, { title: 'Dossier - Interfolio', head: `<base href="/"><style>${CSS}</style>` });
