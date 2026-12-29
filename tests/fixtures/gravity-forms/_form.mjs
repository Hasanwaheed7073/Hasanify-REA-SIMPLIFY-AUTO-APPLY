/**
 * Gravity Forms, the WordPress plug-in, on an employer's own domain. Rebuilt from the live DOM of four public
 * application forms (themes "orbital" and "gravity-theme").
 *
 *  • A name or an address is a <fieldset>: the question is the legend, every box has its small label ("First", "City") AFTER it.
 *    Only the FIRST box of such a group, and the first choice of a list, also has aria-labelledby = small label + legend.
 *  • A list field is a table: column names on top, boxes without a label or id, all called "input_5[]", with
 *    aria-label="Dates of employment, Row 1"; the first cell points at its column name plus the legend.
 *  • Traps: a field "Comments" with "This field is for validation purposes and should be left unchanged.", and Akismet's textarea.
 *  • Fields that do not apply stay in the page with display:none and are left out of what is sent.
 *  • From memory of the public source: the phone mask (jquery.maskedinput), the box beside "Other" that is disabled until
 *    that choice is made, the calendar of jQuery UI that opens on focus, the text of the confirmation.
 */
import { wordpress } from '../wordpress/_site.mjs';

const req = (i) => (i.req ? '<span class="gfield_required"><span class="gfield_required gfield_required_text">(Required)</span></span>' : '');
const words = (i) => `<span class="gform-field-label__text">${i.q}</span>${req(i)}`;
const attrs = (i) => `aria-required="${Boolean(i.req)}" aria-invalid="false"`;

/** One question. i: { n, t, q, req, options, note, hidden, small } inside form number f. */
export function field(f, i) {
  const id = `input_${f}_${i.n}`, name = `input_${i.n}`, head = `gfield_label_${f}_${i.n}`;
  const wrap = (tag, inner, cls = '') => `<${tag} id="field_${f}_${i.n}" class="gfield gfield--type-${i.t} gfield--input-type-${i.t} gfield--width-full ${cls}${i.req ? ' gfield_contains_required' : ''} field_sublabel_below gfield--no-description field_validation_below"${i.hidden ? ' style="display:none"' : ''}>${inner}${i.note ? `<div class="gfield_description" id="gfield_description_${f}_${i.n}">${i.note}</div>` : ''}</${tag}>`;
  const label = `<label id="${head}" class="gfield_label gform-field-label" for="${id}">${words(i)}</label>`;
  const legend = `<legend id="${head}" class="gfield_label gform-field-label gfield_label_before_complex">${words(i)}</legend>`;
  const holder = (inner) => `<div class="ginput_container ginput_container_${i.t}">${inner}</div>`;
  const part = (k, cls, small, first, control) => `<span class="${cls} gform-grid-col" id="${id}_${k}_container">${control ? control(`name="${name}.${k}" id="${id}_${k}" aria-required="${Boolean(i.req)}"`) : `<input type="text" name="${name}.${k}" id="${id}_${k}" value="" aria-required="${Boolean(i.req)}"${first ? ` aria-labelledby="${id}_${k}_label ${head}"` : ''}>`}<label for="${id}_${k}" id="${id}_${k}_label" class="gform-field-label gform-field-label--type-sub ">${small}</label></span>`;
  const choice = (o, k, type) => {
    const at = `${f}_${i.n}_${type === 'radio' ? k : k + 1}`, other = o === 'Other' && i.other;
    return `<div class="gchoice gchoice_${at}"><input class="gfield-choice-input" name="${name}${type === 'radio' ? '' : `.${k + 1}`}" type="${type}" value="${other ? 'gf_other_choice' : o}" id="choice_${at}" onchange="gformToggleRadioOther( this )"${k ? '' : ` aria-labelledby="label_${at} ${head}"`}><label for="choice_${at}" id="label_${at}" class="gform-field-label gform-field-label--type-inline">${o}</label>${other ? `<br><input id="${id}_other" class="gchoice_other_control" name="${name}_other" type="text" value="Other" aria-label="Other Choice, please specify" disabled="disabled">` : ''}</div>`;
  };
  switch (i.t) {
    case 'html': return `<div id="field_${f}_${i.n}" class="gfield gfield--type-html gfield--input-type-html gfield--width-full gfield_html gfield_html_formatted gfield_no_follows_desc"><h2>${i.q}</h2></div>`;
    case 'section': return `<div id="field_${f}_${i.n}" class="gfield gfield--type-section gsection field_sublabel_below"><h3 class="gsection_title">${i.q}</h3></div>`;
    case 'honeypot': return `<div id="field_${f}_${i.n}" class="gfield gfield--type-honeypot gform_validation_container field_sublabel_below gfield--has-description"><label id="${head}" class="gfield_label gform-field-label" for="${id}"><span class="gform-field-label__text">Comments</span></label><div class="ginput_container"><input name="${name}" id="${id}" type="text" value="" autocomplete="new-password"></div><div class="gfield_description" id="gfield_description_${f}_${i.n}">This field is for validation purposes and should be left unchanged.</div></div>`;
    case 'name': return wrap('fieldset', `${legend}<div class="ginput_complex ginput_container ginput_container--name no_prefix has_first_name no_middle_name has_last_name no_suffix gf_name_has_2 gform-grid-row" id="${id}">${part(3, 'name_first', 'First', true)}${part(6, 'name_last', 'Last')}</div>`);
    case 'address': return wrap('fieldset', `${legend}<div class="ginput_complex ginput_container has_street has_street2 has_city has_state has_zip ginput_container_address gform-grid-row" id="${id}">${part(1, 'ginput_full address_line_1 ginput_address_line_1', 'Street Address', true)}${part(2, 'ginput_full address_line_2 ginput_address_line_2', 'Address Line 2')}${part(3, 'ginput_left address_city ginput_address_city', 'City')}${part(4, 'ginput_right address_state ginput_address_state', 'State', false, (a) => `<select ${a}><option value="" selected="selected"></option>${['Alabama', 'Alaska', 'Arizona', 'California', 'Colorado', 'New York', 'Ohio', 'Oklahoma', 'Texas', 'Utah', 'Washington'].map((s) => `<option value="${s}">${s}</option>`).join('')}</select>`)}${part(5, 'ginput_left address_zip ginput_address_zip', 'ZIP Code')}<input type="hidden" class="gform_hidden" name="${name}.6" id="${id}_6" value="United States"></div>`);
    case 'phone': return wrap('div', label + holder(`<input name="${name}" id="${id}" type="tel" value="" class="large" data-mask="(999) 999-9999" placeholder="(999) 999-9999" ${attrs(i)}>`));
    case 'email': return wrap('div', label + holder(`<input name="${name}" id="${id}" type="email" value="" class="large" ${attrs(i)}>`));
    case 'date': return wrap('div', label + holder(`<input placeholder="mm/dd/yyyy" id="${id}" class="datepicker gform-datepicker mdy datepicker_with_icon gdatepicker_with_icon" type="text" name="${name}" value="" ${attrs(i)}><button type="button" id="datepicker_toggle_${id}" class="gform-datepicker-toggle gform-button" aria-expanded="false" aria-controls="${id}" aria-label="${i.q}: Choose date on calendar"><span class="gform-calendar-icon" aria-hidden="true"></span></button>`), 'gfield--input-type-datepicker');
    case 'radio': return wrap('fieldset', legend + holder(`<div class="gfield_radio" id="${id}">${i.options.map((o, k) => choice(o, k, 'radio')).join('')}</div>`), 'gfield--type-choice');
    case 'checkbox': return wrap('fieldset', legend + holder(`<div class="gfield_checkbox " id="${id}">${i.options.map((o, k) => choice(o, k, 'checkbox')).join('')}</div>`), 'gfield--type-choice');
    case 'textarea': return wrap('div', label + holder(`<textarea name="${name}" id="${id}" class="textarea medium" ${attrs(i)} rows="10" cols="50"></textarea>`));
    case 'select': return wrap('div', label + holder(`<select name="${name}" id="${id}" class="large gfield_select" ${attrs(i)}>${i.options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select>`));
    case 'fileupload': return wrap('div', `${label}${holder(`<input type="hidden" name="MAX_FILE_SIZE" value="67108864"><input name="${name}" id="${id}" type="file" class="large" aria-describedby="gfield_upload_rules_${f}_${i.n}" onchange="javascript:gformValidateFileSize( this, 67108864 );"><span class="gfield_description gform_fileupload_rules" id="gfield_upload_rules_${f}_${i.n}">Accepted file types: pdf, doc, docx, Max. file size: 64 MB.</span>`)}`);
    case 'list': {
      const row = (r) => `<div class="gfield_list_row_${r % 2 ? 'odd' : 'even'} gfield_list_group gform-grid-row">${i.options.map((c, k) => `<div class="gfield_list_group_item gfield_list_cell gfield_list_${i.n}_cell${k + 1} gform-grid-col"><input ${attrs(i)}${k ? '' : ` aria-labelledby="gfield_list_${f}_${i.n}_header_1 ${head}"`} aria-label="${c}, Row ${r}" type="text" name="${name}[]" value=""></div>`).join('')}<div class="gfield_list_icons gform-grid-col"><button type="button" class="add_list_item" aria-label="Add another row" onclick="gformAddListItem(this, 3)">Add</button><button type="button" class="delete_list_item" aria-label="Remove row ${r}" onclick="gformDeleteListItem(this, 3)">Remove</button></div></div>`;
      return wrap('fieldset', `${legend}<div class="ginput_container ginput_container_list ginput_list ginput_container_list--columns"><div class="gfield_list gfield_list_container"><div class="gfield_list_header gform-grid-row">${i.options.map((c, k) => `<div class="gform-field-label gfield_header_item gform-grid-col" id="gfield_list_${f}_${i.n}_header_${k + 1}">${c}</div>`).join('')}<div class="gfield_header_item gfield_header_item--icons gform-grid-col"></div></div><div class="gfield_list_groups">${row(1)}${row(2)}</div></div></div>`);
    }
    default: return wrap('div', label + holder(`<input name="${name}" id="${id}" type="${i.type ?? 'text'}" value="" class="large" ${attrs(i)}>`));
  }
}

/** What the plug-in's scripts do, written anew: other-choice, conditional fields, phone mask, calendar, rows. rules: { shown field: [asked field, answer] } */
export const script = (f, rules) => `<script>
function gformToggleRadioOther(radio) { const other = radio.closest('.ginput_container_radio')?.querySelector('.gchoice_other_control'); if (other) other.disabled = radio.value !== 'gf_other_choice'; }
function gformValidateFileSize() {}
function gformAddListItem(button) { const row = button.closest('.gfield_list_group'), copy = row.cloneNode(true); copy.querySelectorAll('input').forEach((i) => { i.value = ''; }); row.after(copy); number(row.parentNode); }
function gformDeleteListItem(button) { const row = button.closest('.gfield_list_group'), all = row.parentNode; if (all.children.length > 1) row.remove(); number(all); }
function number(all) { [...all.children].forEach((row, n) => row.querySelectorAll('[aria-label*="Row"]').forEach((i) => i.setAttribute('aria-label', i.getAttribute('aria-label').replace(/Row \\d+/, 'Row ' + (n + 1))))); }
(() => {
  const form = document.getElementById('gform_${f}'), rules = ${JSON.stringify(rules)};
  const apply = () => { for (const [n, [asked, answer]] of Object.entries(rules)) { const at = document.getElementById('field_${f}_' + n), show = form.querySelector('[name="input_' + asked + '"]:checked')?.value === answer; at.style.display = show ? '' : 'none'; at.querySelectorAll('input,textarea,select').forEach((e) => { e.disabled = !show; }); } };
  form.addEventListener('change', apply); apply();
  form.querySelectorAll('[data-mask]').forEach((el) => {
    const mask = el.dataset.mask, shape = () => { const d = el.value.replace(/\\D/g, ''); let k = 0; return [...mask].map((c) => (c === '9' ? d[k++] ?? '_' : c)).join(''); };
    el.addEventListener('focus', () => { el.value = shape(); setTimeout(() => { const at = el.value.indexOf('_'); if (document.activeElement === el) el.setSelectionRange(at < 0 ? el.value.length : at, at < 0 ? el.value.length : at); }, 10); });
    el.addEventListener('input', () => setTimeout(() => { el.value = shape(); const at = el.value.indexOf('_'); if (document.activeElement === el) el.setSelectionRange(at < 0 ? el.value.length : at, at < 0 ? el.value.length : at); }, 0));
    el.addEventListener('blur', () => { el.value = shape().includes('_') ? '' : shape(); });
  });
  const cal = document.createElement('div'); cal.id = 'ui-datepicker-div'; cal.className = 'ui-datepicker ui-widget gform-legacy-datepicker'; cal.style.display = 'none'; cal.innerHTML = '<div class="ui-datepicker-header"><select class="ui-datepicker-month" data-handler="selectMonth"><option value="11">Dec</option></select><select class="ui-datepicker-year" data-handler="selectYear"><option value="2026">2026</option></select></div><table class="ui-datepicker-calendar"><tbody><tr><td><a class="ui-state-default" href="#">1</a></td></tr></tbody></table>'; document.body.append(cal);
  form.addEventListener('focusin', (e) => { cal.style.display = e.target.matches('.datepicker') ? 'block' : 'none'; });
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('#ui-datepicker-div, .datepicker')) cal.style.display = 'none'; });
})();</script>`;

export const HIDE = '<style>.gform_validation_container{display:none!important;position:absolute!important;left:-9000px}.gf_invisible{visibility:hidden;position:absolute;left:-9999px}fieldset{border:0;padding:0;margin:0 0 12px}.gfield{margin:0 0 12px}.gfield_label{font-weight:700;display:block}.ginput_complex>span{display:inline-block;margin-right:8px}.ginput_complex>span label{display:block;font-size:12px}.gfield_list_group,.gfield_list_header{display:flex}.gfield_list_group>*,.gfield_list_header>*{width:150px}.gfield_list input{width:140px}#ui-datepicker-div{position:absolute;top:0;right:0;width:200px;background:#fff;border:1px solid}</style>';

/** A page with one form. items as in field(); map for window.__answers(); heading = the form's own title. */
export const gravity = ({ f = 7, items, rules = {}, heading = '', button = 'Submit', ...page }) => wordpress({
  ...page,
  head: HIDE,
  body: `<div class="gf_browser_chrome gform_wrapper gform-theme gform-theme--foundation gform-theme--framework gform-theme--orbital" data-form-theme="orbital" data-form-index="0" id="gform_wrapper_${f}">${heading ? `<div class="gform_heading"><h2 class="gform_title">${heading}</h2><p class="gform_required_legend">"<span class="gfield_required gfield_required_asterisk">*</span>" indicates required fields</p></div>` : ''}
<form method="post" enctype="multipart/form-data" id="gform_${f}" action="/employment-application/" novalidate="">
<div class="akismet-fields-container gf_invisible"><label>&#916;<textarea name="ak_hp_textarea" cols="45" rows="8" maxlength="100"></textarea></label><input type="hidden" id="ak_js_1" name="ak_js" value="1798544920694"></div>
<div class="gform-body gform_body"><div id="gform_fields_${f}" class="gform_fields top_label form_sublabel_below description_below validation_below">${items.map((i) => field(f, i)).join('\n')}</div></div>
<div class="gform-footer gform_footer top_label"><button type="submit" id="gform_submit_button_${f}" class="gform_button button">${button}</button><input type="hidden" class="gform_hidden" name="is_submit_${f}" value="1"></div></form></div>`,
  foot: `${page.foot ?? ''}${script(f, rules)}`,
});
