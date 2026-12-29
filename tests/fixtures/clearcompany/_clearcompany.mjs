import { htmlPage } from '../../harness/pages.mjs';

/**
 * ClearCompany: `<company>.clearcompany.com/careers/jobs/<guid>/apply`.
 *
 * Seen live (2026-12-29): the first step ("Enter your information below to begin the application") with its boxes without name, id or <label for>,
 * the job title in a plain paragraph, the two consent questions, the hidden /blank/page frame. The pages behind it need the applicant's data to be
 * sent, so they were NOT seen: they are drawn here like the site's own public form templates and scripts do it (formField/*Tmpl.html, formSection.js,
 * formPage.js, formFieldFile.js, datepicker.js), which were read as text. From there:
 *   - every text box is called "StringKey"; its id is the id of the question, and every further row of a list uses THE SAME ids again (the labels of
 *     row 2 point at row 1). Only data-group="0", "1", … tells the rows apart. Radio buttons: name "<id>-<group>", data-field, no value in words.
 *   - dates are text boxes with a calendar that opens on click or focus and writes the date without telling the page (no "change" event);
 *     "Present" fills the oldest date and hides the box, unticked it empties the box.
 *   - the list of states only holds those of the chosen country and starts empty again when the country changes (elsewhere it is a text box).
 *   - the upload box sits in the closed menu of the "Upload" button and is replaced by an empty one after every choice (jQuery File Upload).
 *   - "explain" questions show their second box only after that option was chosen; an availability grid is a table of unnamed check boxes.
 *   - answers are read from .form-input by id and row, and from input:checked[data-field].
 * Made up: which questions the form holds, and their words.
 */
export const COMPANY = 'Halden Grid', JOB = 'Data Analyst';
export const url = 'https://haldengrid.clearcompany.com/careers/jobs/5b2f3c1a-7d1e-4f60-9b1c-0a1b2c3d4e5f/apply';
/** A made-up id in the usual form, the same for the same words. */
export const guid = (text) => { let h = 7; const hex = [...`${text}:${text}:${text}`.padEnd(32, '#')].map((c, i) => { h = (h * 31 + c.charCodeAt(0) + i) % 1000003; return (h % 16).toString(16); }).join('').slice(0, 32); return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); };

const YES_NO = ['Yes', 'No'];
const f = (type, key, label, required = false, more = {}) => ({ type, key, label, required, ...more });
const heading = (text) => ({ type: 'label', label: text, w: 12 });
export const DEGREES = ['High School Diploma or GED', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'];
/** Pages → rows → questions. A row can be a list of its own (`repeat`): up to five rows with "Add Additional Row". Lists only exist inside a section, never as one. */
const list = (...rows) => ({ repeat: true, rows });
const PLAN = [
  [
    [heading('Contact Information')], [f('text', 'street', 'Address', true, { w: 8 }), f('text', 'unit', 'Apartment/Unit', false, { w: 4 })], [f('text', 'city', 'City', true), f('state', 'state', 'State/Province', true), f('text', 'zip', 'Zip/Postal Code', true)], [f('country', 'country', 'Country', true), f('text', 'phone', 'Home Phone')],
    [f('file', 'resume', 'Resume', true, { w: 6 }), f('file', 'cover', 'Cover Letter', false, { w: 6 })],
    [heading('Employment History')],
    list([f('text', 'employer', 'Employer', true, { w: 6 }), f('text', 'position', 'Job Title', true, { w: 6 })], [f('date', 'from', 'Start Date', true, { w: 6 }), f('date', 'to', 'End Date', true, { w: 6, present: true })], [f('area', 'duties', 'Duties and Responsibilities', false, { w: 12 })], [f('text', 'why', 'Reason for Leaving', false, { w: 6 }), f('radio', 'contact', 'May we contact this employer?', false, { w: 6, options: YES_NO })]),
    [heading('Education')],
    list([f('text', 'school', 'School Name', true, { w: 6 }), f('text', 'major', 'Major or Field of Study', false, { w: 6 })], [f('list', 'degree', 'Degree', true, { w: 6, options: DEGREES }), f('radio', 'graduated', 'Did you graduate?', true, { w: 6, options: YES_NO })]),
  ],
  [
    [f('radio', 'adult', 'Are you at least 18 years of age?', true, { w: 12, options: YES_NO })], [f('radio', 'authorized', 'Are you legally authorized to work in the United States?', true, { w: 12, options: YES_NO })], [f('radio', 'sponsorship', 'Will you now or in the future require sponsorship for employment visa status?', true, { w: 12, options: YES_NO })],
    [f('explain', 'before', 'Have you ever been employed by Halden Grid?', false, { w: 12, options: YES_NO, child: { Yes: f('text', 'beforeWhen', 'Please give the dates') } })], [f('explain', 'crime', 'Have you ever been convicted of a felony?', false, { w: 12, options: YES_NO, child: { Yes: f('text', 'crimeWhat', 'Please explain') } })],
    [f('list', 'source', 'How did you hear about this position?', true, { w: 6, options: ['Company Website', 'Employee Referral', 'Indeed', 'LinkedIn', 'Other'] })], [f('text', 'pay', 'Desired Pay', true, { w: 6 }), f('list', 'payPer', 'Pay Type', true, { w: 6, options: ['Hourly', 'Salary'] })], [f('date', 'start', 'Date Available to Start', true, { w: 6 })],
    [f('grid', 'hours', 'Please check the times you are available to work', false, { w: 12, columns: ['', 'Morning', 'Afternoon', 'Evening'], lines: ['Monday', 'Tuesday', 'Wednesday', 'Saturday', 'Sunday'] })], [f('checks', 'tools', 'Which of these tools have you worked with?', false, { w: 12, options: ['Tableau', 'Looker', 'SAS'] })],
    [heading('References')],
    list([f('text', 'refName', 'Name', false, { w: 6 }), f('text', 'refHow', 'Relationship', false, { w: 6 })], [f('text', 'refPhone', 'Phone', false, { w: 6 }), f('text', 'refMail', 'Email', false, { w: 6 })]),
    [{ type: 'paragraph', label: 'I certify that my answers are true and complete. I understand that false information may lead to my release.', w: 12 }], [f('text', 'signature', 'Type your full name as your signature', true, { w: 6 })],
  ],
  [
    [heading('Voluntary Self-Identification')], [f('list', 'gender', 'Gender', false, { w: 6, options: ['Male', 'Female', 'I do not wish to answer'] }), f('list', 'race', 'Race/Ethnicity', false, { w: 6, options: ['Hispanic or Latino', 'White', 'Black or African American', 'Asian', 'Two or More Races', 'I do not wish to answer'] })],
    [f('list', 'veteran', 'Protected Veteran Status', false, { w: 12, options: ['I identify as one or more of the classifications of protected veteran', 'I am not a protected veteran', 'I do not wish to answer'] })],
  ],
];
const withIds = (rows) => rows.map((row) => (row.repeat ? { ...row, rows: withIds(row.rows) } : row.map((x) => ({ ...x, id: guid(x.key ?? x.label), child: x.child && Object.fromEntries(Object.entries(x.child).map(([o, c]) => [o, { ...c, id: guid(c.key) }])) }))));
export const PAGES = PLAN.map(withIds);
/** Another employer: a part about earlier work for this company stands before the list of jobs. */
export const PRIOR = [withIds([
  [heading(`Prior Employment at ${COMPANY}`)], [f('radio', 'here', `Have you ever worked for ${COMPANY}?`, true, { w: 12, options: YES_NO })], [f('text', 'hereWhen', 'If you selected "Yes", please give your position and the dates', false, { w: 12 })],
  ...PLAN[0].slice(5, 7),
])];
const QUESTIONS = [...PAGES.flat(), ...PRIOR.flat()].flatMap((row) => (row.repeat ? row.rows.flat() : row));
export const REGIONS = { US: ['Arizona', 'California', 'Nevada', 'New York', 'Oklahoma', 'Texas', 'Utah'], CA: ['Alberta', 'British Columbia', 'Ontario', 'Quebec'] };

const line = (cls, label, kind = 'text', more = '') => `<div class="form-group"><label class="col-sm-3 control-label l10n l10n-done">${label}</label><div class="col-sm-9 form-field"><input type="${kind}" class="form-control ${cls} l10n l10n-done" ${more} autocomplete="no"></div></div>`;
const choice = (name, text, more = '') => `<div class="form-group radio-group ${name}"><label class="l10n radio-label js-contact-preference-type l10n-done">${text}</label><div class="radio-input"><div class="btn-group btn-block-xs" data-toggle="buttons">${[['true', 'Yes'], ['false', 'No']].map(([v, t]) => `<label class="btn btn-default btn-block-xs "><input type="radio" name="${name}" autocomplete="off" value="${v}" class="sr-only"${more}><span class="l10n l10n-done">${t}</span></label>`).join('')}</div></div></div>`;
const START = `<div class="row view"><div class="login-holder"><strong class="l10n l10n-done">Enter your information below to begin the application</strong>
<form id="personal-info-form" class="form-horizontal" role="form" method="post" action="/blank/page" target="blank-target">${line('first-name', 'First Name', 'text', 'required="required" data-max="50" placeholder="First Name"')}${line('last-name', 'Last Name', 'text', 'required="required" data-max="50" placeholder="Last Name"')}${line('email', 'Email', 'email', 'required="required" data-max="80"')}${line('email-confirm', 'Re-enter Email', 'email', 'required="required" data-max="80" placeholder="Re-enter Email"')}
<div class="form-group"><label class="col-sm-3 control-label l10n l10n-done">Mobile Phone</label><div class="col-sm-9 form-field"><input type="text" class="form-control mobile-number l10n l10n-done" data-max="80" autocomplete="no" placeholder="Mobile Phone"><div class="l10n common-option-label l10n-done">Optional</div></div></div>
<div class="js-contact-preferences"><div class="contact-preferences clearfix view">${choice('sms-opt-in', `May we use this number to send you text messages from ${COMPANY} that pertain to your job application?`)}${choice('future-consideration', 'Would you like to be considered for other positions now or in the future?', ' required="required"')}</div></div>
<div class="form-group actions"><div class="col-sm-12 text-align-right"><button type="button" class="btn btn-block-xs btn-default have-account-button">I Already Have An Account</button> <button type="submit" class="btn btn-block-xs btn-primary submit-button">Continue</button></div></div></form></div></div>`;

/** @param {{page?: number, pages?: object[]}} [o] `page`: open the application at this page (the first step is done); `pages`: another employer's form */
export const apply = ({ page = -1, pages = PAGES } = {}) => htmlPage(`
<div class="careers-portal apply-portal"><div class="apply-header"><div class="gutter"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" class="org-logo"><a href="#" class="authenticate-button btn btn-link" style="display: none;">login</a></div>
<div class="js-apply-header-message apply-header-message"><p>${JOB} </p></div></div><div class="css-browser-message-holder alert alert-danger display-none"></div>
<div class="apply-form-holder apply-form-loaded"></div><iframe src="/blank/page" id="blank-target" name="blank-target" style="display:none"></iframe>
<div class="apply-privacy-policy-container"><a class="apply-privacy-policy" target="_blank" href="https://www.clearcompany.com/privacy-policy">Privacy Policy</a></div></div>
<script>
(() => {
  const PAGES = ${JSON.stringify(pages)}, REGIONS = ${JSON.stringify(REGIONS)}, START = ${JSON.stringify(START)};
  const $ = (at, root = document) => root.querySelector(at), all = (at, root = document) => [...root.querySelectorAll(at)];
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const holder = $('.apply-form-holder'), kept = {}, files = {}; let at = ${page};
  const star = ' <span class="required-indicator">*</span>', OLDEST = '1/1/0001';
  const title = (x) => x.label + (x.required ? star : ' ');
  const optionId = (x, o) => x.id.slice(0, 24) + String(x.options.indexOf(o) + 1).padStart(12, '0');
  const choices = (x, group, kind) => x.options.map((o, i) => '<div class="' + kind + '  option-item"> <label> <input type="' + kind + '" class="form-' + kind + '" data-field="' + x.id + '" data-group="' + group + '" name="' + x.id + '-' + group + '" value="' + optionId(x, o) + '"' + (x.required ? ' required="required"' : '') + '> <span>' + o + '</span> </label></div>' + (x.child?.[o] ? '<div class="child-field-holder child-field-holder-' + (i + 1) + '" style="display:none"></div>' : '')).join('');
  function calendar(input) { // the site's own widget: it writes the date by script and says nothing to the page
    const pop = make('<div class="datepicker dropdown-menu  datepicker-caret" style="display:none"><div class="datepicker-days"><table class=" table-condensed"><thead><tr><th class="prev"><i class="glyphicon glyphicon-arrow-left"></i></th><th colspan="5" class="switch"></th><th class="next"><i class="glyphicon glyphicon-arrow-right"></i></th></tr></thead><tbody></tbody></table></div></div>');
    let view = new Date(2026, 11, 1), chosen = null; input.classList.add('datepicker-target'); input.after(pop);
    const draw = () => { $('.switch', pop).textContent = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); const n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(); let html = '<tr>'; for (let d = 1; d <= n; d++) html += '<td class="day' + (chosen && +chosen === +new Date(view.getFullYear(), view.getMonth(), d) ? ' active' : '') + '">' + d + '</td>' + (d % 7 ? '' : '</tr><tr>'); $('tbody', pop).innerHTML = html + '</tr>'; };
    const open = () => { if (chosen) view = new Date(chosen.getFullYear(), chosen.getMonth(), 1); draw(); pop.style.display = 'block'; };
    input.addEventListener('click', open); input.addEventListener('focus', open);
    input.addEventListener('keyup', () => { const d = new Date(input.value); if (!isNaN(d)) { chosen = new Date(d.getFullYear(), d.getMonth(), d.getDate()); view = new Date(chosen.getFullYear(), chosen.getMonth(), 1); draw(); } });
    pop.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); const c = e.target.closest('th,td'); if (!c) return; if (c.matches('.prev,.next')) { view = new Date(view.getFullYear(), view.getMonth() + (c.matches('.prev') ? -1 : 1), 1); draw(); } if (c.matches('.day')) { chosen = new Date(view.getFullYear(), view.getMonth(), +c.textContent); input.value = [chosen.getMonth() + 1, chosen.getDate(), chosen.getFullYear()].map((n) => String(n).padStart(2, '0')).join('/'); pop.style.display = 'none'; } });
    document.addEventListener('mousedown', (e) => { if (!pop.contains(e.target) && !e.target.closest('.datepicker-target')) pop.style.display = 'none'; });
  }
  function regions(item, x, group, country) {
    const box = $('.sensitive-data', item); box.textContent = '';
    if (!REGIONS[country]) { box.append(make('<input id="' + x.id + '" type="text" class="form-control form-input" name="StringKey" autocomplete="no" data-group="' + group + '">')); return; }
    const list = item.list; list.replaceChildren(make('<option value=""></option>'), ...item.options.filter((o) => o.dataset.group === country)); list.value = ''; box.append(list);
  }
  function upload(item, x) {
    const watch = (input) => input.addEventListener('change', async () => {
      const file = input.files[0]; if (!file) return;
      const again = input.cloneNode(true); again.value = ''; input.after(again); input.remove(); watch(again); // replaceFileInput
      const row = make('<table><tbody><tr class="file-row" data-id=""><td class="col-sm-8 file-name">Uploading ' + file.name + ' (1%)</td><td class="col-sm-2 file-created-date">12/29/2026</td><td class="col-sm-2"><a class="btn btn-default remove-button js-remove-button" disabled="disabled">Remove</a></td></tr></tbody></table>').querySelector('tr'); $('.file-list', item).append(row);
      const body = new FormData(); body.append('files[]', file); await fetch('/api/careers/apply/files/' + x.key, { method: 'POST', body });
      row.dataset.id = 'f1'; $('.file-name', row).textContent = file.name; $('.form-file', item).dataset.filled = 'true'; (files[x.key] ??= []).push(file.name);
    });
    watch($('input[type=file]', item));
    $('button.file-upload', item).addEventListener('click', (e) => { e.stopPropagation(); $('.btn-group', item).classList.toggle('open'); });
    item.addEventListener('click', (e) => { if (e.target.closest('.js-remove-button')) { e.target.closest('tr').remove(); files[x.key] = []; $('.form-file', item).dataset.filled = 'false'; } });
  }
  function field(x, group) { // formFieldView
    const item = make('<div class="fieldItem view"></div>'), need = x.required ? ' required="required"' : '', own = 'id="' + x.id + '" class="form-control form-input' + (x.required ? ' required' : '') + '" data-group="' + group + '"' + need, label = '<label for="' + x.id + '" class="control-label field-title">' + title(x) + '</label>', asks = '<span class="control-label field-title">' + title(x) + '</span>';
    item.x = x; item.group = group;
    if (x.type === 'label') item.innerHTML = '<h3 class="control-label">' + x.label + '</h3>';
    if (x.type === 'paragraph') item.innerHTML = '<div class="control-label">' + x.label + '</div>';
    if (x.type === 'text') item.innerHTML = '<div class="form-field qa-text-field">' + label + '<div class="sensitive-data"><input ' + own + ' type="text" name="StringKey" autocomplete="no"></div></div>';
    if (x.type === 'area') item.innerHTML = '<div class="form-field qa-textarea-field">' + label + '<div class="sensitive-data"><textarea ' + own + ' name="StringKey" rows="4"></textarea></div></div>';
    if (x.type === 'date') { item.innerHTML = '<div class="form-field">' + label + '<div class="sensitive-data"><input ' + own.replace('form-input', 'form-input date-input') + ' type="text" placeholder="MM/DD/YYYY" title="MM/DD/YYYY"></div>' + (x.present ? '<div class="checkbox"><label > <input type="checkbox" class="present-date-option"> <span>Present</span></label></div>' : '') + '</div>'; calendar($('.date-input', item)); }
    if (['list', 'country', 'state'].includes(x.type)) {
      const options = x.type === 'list' ? x.options.map((o) => '<option value="' + optionId(x, o) + '">' + o + '</option>') : x.type === 'country' ? [['US', 'United States'], ['CA', 'Canada'], ['MX', 'Mexico'], ['GB', 'United Kingdom']].map(([v, t]) => '<option value="' + v + '">' + t + '</option>') : Object.entries(REGIONS).flatMap(([c, list]) => list.map((t) => '<option value="' + c + '-' + t.slice(0, 2).toUpperCase() + '" data-group="' + c + '">' + t + '</option>'));
      item.innerHTML = '<div class="form-field qa-dropdown-field">' + label + '<div class="sensitive-data"><select ' + own.replace('form-input', 'form-input field-dropdown') + (x.type === 'list' ? '' : ' data-dynamic="true"') + '><option value=""></option>' + options.join('') + '</select></div></div>';
      if (x.type === 'state') { item.list = $('select', item); item.options = all('option[data-group]', item); regions(item, x, group, 'US'); }
    }
    if (x.type === 'radio' || x.type === 'explain') item.innerHTML = '<div class="form-field qa-radio-field">' + asks + '<div class="field-holder sensitive-data"><div class="option-holder"' + need + '>' + choices(x, group, 'radio') + '</div></div></div>';
    if (x.type === 'checks') item.innerHTML = '<div class="form-field qa-checkbox-field">' + asks + '<div class="option-holder sensitive-data">' + choices(x, group, 'checkbox') + '</div></div>';
    if (x.type === 'grid') item.innerHTML = '<div class="form-field">' + asks + '<div class="option-holder sensitive-data"><table><tbody><tr>' + x.columns.map((c) => '<td class="gridCell"><div>' + c + '</div></td>').join('') + '</tr>' + x.lines.map((l) => '<tr><td class="gridCell"><div>' + l + '</div></td>' + x.columns.slice(1).map((c) => '<td class="gridCell"><div class="checkbox"><label><input type="checkbox" class="form-checkbox" data-field="' + x.id + '" data-group="' + group + '" name="' + x.id + '-' + group + '" value="' + l + ' ' + c + '"><span></span></label></div></td>').join('') + '</tr>').join('') + '</tbody></table></div></div>';
    if (x.type === 'file') { item.innerHTML = '<div class="form-field qa-resume-upload"><div class="control-label field-title">' + title(x) + '</div><div><input type="hidden" id="' + x.id + '" class="form-file" data-filled="false"' + (x.required ? ' data-required="true"' : '') + '><table class="table table-condensed table-hover"><thead><tr class="header"><th class="col-sm-8">File Name</th><th class="col-sm-2">Date Submitted</th><th class="col-sm-2"></th></tr></thead><tbody class="file-list  single-file-list "></tbody></table><div class="btn-group sans-serif clearfix fileupload-buttonbar"><button type="button" class="btn-sm btn btn-primary dropdown-toggle file-upload" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false"><span class="glyphicon glyphicon-plus"></span> <span>Upload</span> <span class="caret"></span></button><ul class="dropdown-menu"><li class="fileinput-button"><a href="#"><span class="glyphicon glyphicon-file" aria-hidden="true"></span> <span><span class="add-button-text">Upload File</span><input type="file" name="files[]" class="file-upload"></span></a></li><li class="js-dropbox dropbox"><a href="#"><span>Dropbox</span></a></li></ul></div><div class="file-description">Please upload a .doc, .docx, .pdf, .rtf or .txt file</div></div></div>'; upload(item, x); }
    for (const [o, c] of Object.entries(x.child ?? {})) $('.child-field-holder-' + (x.options.indexOf(o) + 1), item).append(field(c, group));
    item.addEventListener('click', (e) => { if (!e.target.matches('.form-radio') || !x.child) return; all('.child-field-holder', item).forEach((h) => { h.style.display = 'none'; }); const next = e.target.closest('.option-item').nextElementSibling; if (next?.matches('.child-field-holder')) next.style.display = ''; });
    item.addEventListener('change', (e) => {
      if (e.target.matches('.present-date-option')) { const d = $('.date-input', item); d.value = e.target.checked ? OLDEST : ''; d.style.display = e.target.checked ? 'none' : ''; }
      if (x.type === 'country') for (const other of all('.fieldItem', holder)) if (other.x.type === 'state') regions(other, other.x, other.group, e.target.value);
    });
    return item;
  }
  function section(s) { // formSectionView; a list is a section inside a row of another one, and its title stays empty
    const view = make('<div class="view"><h3 class="page-title"' + (s.repeat ? '' : ' style="display:none"') + '></h3><div class="section-container"></div><div class="repeat-row form-row row hidden-print"' + (s.repeat ? '' : ' style="display:none"') + '><div class="col-sm-12 text-right"><a class="btn btn-block-xs btn-default add-row-button">Add Additional Row</a></div></div></div>'), rows = $('.section-container', view); let group = 0;
    const add = () => {
      const block = make(s.repeat ? '<div class="section-repeatable"></div>' : '<div class=""></div>');
      for (const r of s.rows) { const line = make('<div class="row form-row"></div>'); for (const x of r.repeat ? [r] : r) { const col = make('<div class="col-sm-' + (x.repeat ? 12 : x.w ?? 4) + '"></div>'); col.append(x.repeat ? section(x) : field(x, group)); line.append(col); } block.append(line); }
      if (s.repeat) block.append(make('<div class="text-right form-row"><a class="btn btn-xs btn-default hidden-print remove-row-button">Remove Row</a></div>')); rows.append(block); group++;
    };
    add();
    if (s.repeat) view.addEventListener('click', (e) => {
      if (e.target.closest('.add-row-button') && rows.childElementCount < 5) add();
      if (e.target.closest('.remove-row-button') && rows.childElementCount > 1) { // "Are you sure you want to remove this row?"
        const row = e.target.closest('.section-repeatable'), ask = make('<div class="bootbox modal in" role="dialog"><div class="modal-body">Are you sure you want to remove this row?</div><button type="button" class="btn btn-default" data-ask="cancel">Cancel</button><button type="button" class="btn btn-primary" data-ask="confirm">Remove</button></div>');
        ask.addEventListener('click', (c) => { const said = c.target.dataset.ask; if (!said) return; if (said === 'confirm') row.remove(); ask.remove(); }); document.body.append(ask);
      }
    });
    return view;
  }
  function keep() {
    for (const n of all('.form-input', holder)) { const item = n.closest('.fieldItem'), now = $('.present-date-option', item)?.checked; kept[item.x.key + (item.group || '')] = now ? 'Present' : n.tagName === 'SELECT' ? n.selectedOptions[0]?.textContent ?? '' : n.value; }
    for (const item of all('.fieldItem', holder)) if (['radio', 'explain', 'checks', 'grid'].includes(item.x.type)) { const on = all(':scope input:checked[data-field="' + item.x.id + '"]', item).map((n) => (item.x.type === 'grid' ? n.value : n.nextElementSibling.textContent)); kept[item.x.key + (item.group || '')] = /checks|grid/.test(item.x.type) ? on : on[0] ?? ''; }
  }
  const faults = () => [...all('.form-control', holder).filter((n) => n.required && !n.value && n.offsetParent), ...all('.form-file[data-required]', holder).filter((n) => n.dataset.filled !== 'true'), ...all('.option-holder[required]', holder).filter((n) => !$('input:checked', n))];
  function draw() { // formPageView
    if (at < 0) { holder.innerHTML = START; $('#personal-info-form').addEventListener('submit', (e) => { e.preventDefault(); if ($('.email').value !== $('.email-confirm').value) return; keepStart(); at = 0; setTimeout(draw, 300); }); return; }
    const last = at === PAGES.length - 1, page = make('<div class="form-view"><ol class="breadcrumb form-progress-holder">' + PAGES.map((p, i) => '<li class="page-' + i + (i === at ? ' active' : '') + '">Page ' + (i + 1) + '</li>').join('') + '</ol><div class="required-explanation">* Indicates a required field</div><form class="section-form" role="form" action="/blank/page" target="blank-target" method="POST" autocomplete="no"><div class="page-container"></div><div class="row form-row submit-row"><div class="col-md-12 custom-btn-row"><button type="button" class="btn btn-secondary cancel-button">Finish Later</button> ' + (at ? '<button type="button" class="btn btn-secondary back-button">Back</button> ' : '') + '<button type="submit" class="btn btn-primary submit-button">' + (last ? 'Submit' : 'Continue') + '</button></div></div><div class="row js-form-error-row"></div></form></div>');
    $('.page-container', page).append(section({ rows: PAGES[at] }));
    $('form', page).addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); all('.has-error', page).forEach((n) => n.classList.remove('has-error')); const wrong = faults(); if (wrong.length) { wrong.forEach((n) => n.closest('.form-field').classList.add('has-error')); $('.js-form-error-row', page).textContent = 'Please correct the marked fields.'; return; } keep(); if (last) { window.__submitted = (window.__submitted || 0) + 1; return; } at++; holder.replaceChildren(); setTimeout(draw, 300); });
    page.querySelector('.back-button')?.addEventListener('click', () => { keep(); at--; draw(); });
    holder.replaceChildren(page);
  }
  const keepStart = () => { if (!$('#personal-info-form')) return; for (const [k, c] of [['first', 'first-name'], ['last', 'last-name'], ['email', 'email'], ['again', 'email-confirm'], ['mobile', 'mobile-number']]) kept[k] = $('.' + c).value; for (const [k, n] of [['texts', 'sms-opt-in'], ['future', 'future-consideration']]) kept[k] = $('input[name=' + n + ']:checked')?.value ?? ''; };
  draw();
  window.__answers = () => { if (at < 0) keepStart(); else keep(); return { ...kept, resume: files.resume?.at(-1) ?? '', cover: files.cover?.at(-1) ?? '', step: at < 0 ? 'start' : 'page ' + (at + 1) }; };
})();
</script>`, { title: `Apply for a job at ${COMPANY}`, head: `<style>.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0) } .btn { display: inline-block; border: 1px solid #aaa; padding: 3px 9px; cursor: pointer; position: relative }
.dropdown-menu { display: none; position: absolute; z-index: 1000; background: #fff; border: 1px solid #ccc; padding: 5px; list-style: none } .btn-group { position: relative; display: inline-block } .open > .dropdown-menu { display: block } .fileinput-button { position: relative; overflow: hidden; display: inline-block } .fileinput-button input { position: absolute; top: 0; right: 0; margin: 0; opacity: 0; font-size: 200px; direction: ltr; cursor: pointer }
.row.form-row { display: flex; gap: 12px; margin: 6px 0 } .col-sm-4 { width: 33% } .col-sm-6 { width: 50% } .col-sm-8 { width: 66% } .col-sm-12 { width: 100% } .form-control { width: 90% } .display-none { display: none } td.day { cursor: pointer; padding: 2px 6px } .section-repeatable { border-bottom: 1px solid #ddd } .bootbox { position: fixed; top: 80px; left: 200px; background: #fff; border: 1px solid #333; padding: 20px; z-index: 2000 } .has-error { outline: 1px solid red }</style>` });
export const routes = { '/blank/page': '<!doctype html><html><head><title>Blank</title></head><body></body></html>', '/api/careers/apply/files/resume': { body: '{"EntityFileId":"f1"}', type: 'application/json', delay: 700 }, '/api/careers/apply/files/cover': { body: '{"EntityFileId":"f2"}', type: 'application/json', delay: 700 } };
/** Where a question of a page is: `nth` is the row of a list. */
export const at = (key, nth = 1) => `[id="${guid(key)}"][data-group="${nth - 1}"]`;
export const option = (key, text, nth = 1) => { const x = QUESTIONS.find((q) => q.key === key); return `input[data-field="${x.id}"][data-group="${nth - 1}"][value="${x.id.slice(0, 24)}${String(x.options.indexOf(text) + 1).padStart(12, '0')}"]`; };
