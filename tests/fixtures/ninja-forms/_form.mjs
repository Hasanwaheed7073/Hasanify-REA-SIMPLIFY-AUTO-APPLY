/**
 * Ninja Forms 3, the WordPress plug-in. Markup, autocomplete words, events and the date box follow the plug-in's own public
 * templates and front-end script (plugins.svn.wordpress.org, trunk) and were compared with the vendor's live preview of a job
 * application (templates.ninjaforms.com); the upload (add-on "File Uploads") is copied from there.
 *
 *  • Backbone draws the form a moment after the page has loaded; until then there is only a spinner.
 *  • The model behind a box takes its value on "change" (a text area on "input" too). That, not the box, is what is sent.
 *  • Every box carries the autocomplete word of its KIND: a referee's "Phone 1" also says autocomplete="tel" and name="phone".
 *  • A check box in a list is named by question and choice together (aria-labelledby).
 *  • A date is flatpickr's: the real box is hidden, a second one without id and name is shown. Text that is not exactly in the
 *    employer's date format is wiped when the box is left, and nothing on the page says which format that is.
 *  • The honeypot stands in a block with visibility:hidden and says so.
 *  • An upload is a button "Select Files" in front of a hidden file box; both are named by the question. The file goes to the server at
 *    once, its name then stands below (what stands there is from memory). Only the star says that a file is required.
 *  • A group that repeats is a <fieldset>; its fields are numbered "30.1_0", "30.2_0", … (the numbers are from memory).
 */
import { libPage, styles } from '../../harness/pages.mjs';
import { wordpress } from '../wordpress/_site.mjs';

const AUTO = { firstname: 'given-name', lastname: 'family-name', email: 'email', phone: 'tel', address: 'street-address', address2: 'address-line2', city: 'address-level2', zip: 'postal-code' };
const KIND = { textarea: 'textarea', html: 'html', submit: 'button', checkbox: 'checkbox', repeater: 'repeater' };
const CLS = 'ninja-forms-field  nf-element';

/** One field. f: { id, t (type), q (label), name, req, options, cls, fields (of a group), add (words on its button) } */
export function field(f) {
  const id = `nf-field-${f.id}`, head = `nf-label-field-${f.id}`, must = f.req ? ' aria-required="true" required' : '';
  const about = `aria-invalid="false" aria-describedby="nf-error-${f.id}"`, star = f.req ? '<span class="ninja-forms-req-symbol">*</span>' : '';
  const box = (type) => `<input type="${type}" value="" class="${CLS}" id="${id}" name="${f.name || `${id}-${f.t}`}"${AUTO[f.t] ? ` autocomplete="${AUTO[f.t]}"` : ''} ${about} aria-labelledby="${head}"${must}>`;
  const choice = (type) => `<ul aria-describedby="nf-error-${f.id}">${f.options.map((o, k) => `<li><input type="${type}" id="${id}-${k}" name="${id}" class="${CLS} " value="${o.toLowerCase().replace(/ /g, '-')}" aria-labelledby="${type === 'radio' ? `nf-label-class-field-${f.id}-${k}` : `${head} ${head}-${k}`}"${type === 'radio' ? '' : ' role="checkbox"'}${must}><label for="${id}-${k}" id="${type === 'radio' ? `nf-label-class-field-${f.id}-${k}` : `${head}-${k}`}" class="">${o}</label></li>`).join('')}</ul>`;
  const control = {
    html: () => `<h3>${f.q}</h3>`,
    email: () => box('email'), phone: () => box('tel'),
    textarea: () => `<textarea id="${id}" name="${id}" ${about} class="${CLS}" aria-labelledby="${head}"${must}></textarea>`,
    listselect: () => `<select id="${id}" name="${id}" ${about} class="${CLS}" aria-labelledby="${head}"${must}>${f.options.map((o, k) => { const [v, words] = Array.isArray(o) ? o : [o.toLowerCase().replace(/ /g, '-'), o]; return `<option value="${v}"${k ? '' : ' selected="selected"'}>${words}</option>`; }).join('')}</select><div for="${id}"></div>`,
    listradio: () => choice('radio'), listcheckbox: () => choice('checkbox'),
    checkbox: () => `<input id="${id}" name="${id}" aria-describedby="nf-error-${f.id}" class="${CLS}" type="checkbox" value="1" aria-labelledby="${head}"${must}>`,
    date: () => `<div class="pikaday__container"><input id="${id}" name="${id}" ${about} class="${CLS} datepicker pikaday__display pikaday__display--pikaday" aria-labelledby="${head}"${must} type="date" value=""></div>`,
    file_upload: () => `<button class="btn ninja-forms-field nf-element btn-success nf-fu-fileinput-button" type="button" aria-labelledby="${head}"><span>Select Files</span></button><button type="button" class="btn nf-fu-button-cancel">Cancel</button><input id="${id}" class="nf-element" type="file" aria-labelledby="${head}" name="files-${f.id}"><input type="hidden" class="nf-upload-nonce" value="639a3c162d"><div class="nf-fu-progress"><div class="nf-fu-progress-bar nf-fu-progress-bar-success"></div></div><div class="files_uploaded"></div>`,
    submit: () => `<input id="${id}" class="${CLS} " type="submit" value="${f.q}">`,
    repeater: () => `<div id="${id}" class="nf-repeater nf-repeater-fieldsets " data-field-id="${f.id}"><div>${set(f, 0)}</div></div><button type="button" class="nf-add-fieldset">${f.add}</button><div></div>`,
  }[f.t === 'liststate' ? 'listselect' : f.t] ?? (() => box('text'));
  const label = ['html', 'submit', 'repeater'].includes(f.t) ? '<div class="nf-field-label"></div>' : `<div class="nf-field-label">${f.t.startsWith('list') && !/select|state/.test(f.t) ? `<span id="${head}" class="nf-label-span ">${f.q} ${star} </span>` : `<label for="${id}" id="${head}" class="">${f.q} ${star} </label>`}</div>`;
  const kind = KIND[f.t] ?? (f.t.startsWith('list') ? 'list' : 'textbox');
  return `<nf-field><div id="${id}-container" class="nf-field-container ${f.t}-container  label-above ${f.cls ?? ''} ${kind === f.t ? '' : ` ${kind}-container`}" data-testid="nf-field-${f.t}_${f.id}" data-nf-field-type="${f.t}"><div class="nf-before-field"><nf-section></nf-section></div><div class="nf-field"><div id="${id}-wrap" class="field-wrap ${f.t}-wrap${kind === f.t ? '' : ` ${kind}-wrap`}" data-field-id="${f.id}">${label}<div class="nf-field-element">${control()}</div></div></div><div class="nf-after-field"><nf-section><div class="nf-input-limit"></div><div id="nf-error-${f.id}" class="nf-error-wrap nf-error" role="alert" aria-live="assertive"></div></nf-section></div></div></nf-field>`;
}
const set = (f, n) => `<fieldset><legend>${f.q} ${n + 1}</legend>${n ? '<button class="nf-remove-fieldset" type="button" title="Remove Fieldset">×</button>' : ''}<div class="nf-repeater-fieldset"><nf-fields-wrap>${f.fields.map((i) => field({ ...i, id: `${f.id}.${i.id}_${n}` })).join('')}</nf-fields-wrap></div></fieldset>`;

const whole = (n, fields, heading) => `<span id="nf-form-title-${n}" class="nf-form-title">${heading ? `<h3>${heading}</h3>` : ''}</span><div class="nf-form-wrap ninja-forms-form-wrap"><div class="nf-response-msg"></div><div class="nf-debug-msg"></div><div class="nf-before-form"><nf-section></nf-section></div><div class="nf-form-layout"><form><div>
<div class="nf-before-form-content"><nf-section><div class="nf-form-fields-required">${fields.some((f) => f.req) ? 'Fields marked with an <span class="ninja-forms-req-symbol">*</span> are required' : ''}</div></nf-section></div>
<div class="nf-form-content "><nf-fields-wrap>${fields.map(field).join('\n')}</nf-fields-wrap></div>
<div class="nf-after-form-content"><nf-section><div id="nf-form-errors-${n}" class="nf-form-errors" role="alert"><nf-errors></nf-errors></div><div class="nf-form-hp"><nf-section><label id="nf-label-field-hp-${n}" for="nf-field-hp-${n}" aria-hidden="true">If you are a human seeing this field, please leave it empty.<input id="nf-field-hp-${n}" name="nf-field-hp" class="nf-element nf-field-hp" type="text" value="" aria-labelledby="nf-label-field-hp-${n}"/></label></nf-section></div></nf-section></div></div></form></div><div class="nf-after-form"><nf-section></nf-section></div></div>`;

/** What the plug-in's front end does, written anew. Runs in the page. */
function site({ n, html, format, groups, map, thanks }) {
  const $ = window.jQuery, model = {}, $form = $(`#nf-form-${n}-cont`);
  const put = (el) => {
    if (el.type === 'file' || el.type === 'button') return;
    const id = String($(el).closest('.field-wrap').attr('data-field-id') ?? 'hp'), type = el.type === 'checkbox' ? (el.closest('ul') ? 'many' : 'one') : '';
    if (type === 'many') model[id] = el.checked ? [...(model[id] || []), el.value] : (model[id] || []).filter((v) => v !== el.value);
    else model[id] = type === 'one' ? (el.checked ? 1 : 0) : $(el).val();
  };
  const dates = (root) => $(root).find('input.datepicker').each(function () {
    const pick = window.flatpickr(this, { dateFormat: format, altFormat: format, altInput: true, ariaDateFormat: format, mode: 'single', allowInput: true, disableMobile: 'true', onReady: (d, s, me) => { me.altInput.setAttribute('aria-labelledby', this.getAttribute('aria-labelledby')); me.altInput.setAttribute('aria-invalid', false); } });
    let typed = null;
    const exact = (t) => { const d = pick.parseDate(t, format); return d && !isNaN(d) && pick.formatDate(d, format) === t; };
    pick.altInput.addEventListener('input', () => { typed = pick.altInput.value; });
    pick.calendarContainer.addEventListener('mousedown', () => { typed = null; });
    pick.altInput.addEventListener('focusout', () => {
      if (typed === null) return;
      const text = typed.trim(); typed = null;
      if (text && !exact(text)) { pick.clear(); $(this).closest('.nf-field-container').find('.nf-error-wrap').text('Please enter a valid date!'); } else if (text && pick.altInput.value !== text) pick.setDate(text, true);
    });
  });
  const first = (root) => $(root).find('select.nf-element').each((_, el) => put(el));
  setTimeout(() => {
    $form.html(html);
    first($form); dates($form);
    $form.on('change', '.nf-element', (e) => put(e.currentTarget)).on('input', 'textarea.nf-element', (e) => put(e.currentTarget));
    $form.on('click', '.nf-add-fieldset', function () {
      const group = groups[$(this).prev().attr('data-field-id')], $all = $(this).prev().children(), n = $all.children().length;
      const $new = $(group.replaceAll('_0"', `_${n}"`).replaceAll('_0-', `_${n}-`).replace(/ 1<\/legend>/, ` ${n + 1}</legend><button class="nf-remove-fieldset" type="button" title="Remove Fieldset">×</button>`)).appendTo($all);
      first($new); dates($new);
      $new.find('input:not([type=hidden]), select, textarea').first().trigger('focus');
    });
    $form.on('click', '.nf-fu-fileinput-button', function () { $(this).nextAll('input[type=file]')[0].click(); });
    $form.on('change', 'input[type=file]', async function () {
      const file = this.files[0], id = $(this).closest('.field-wrap').attr('data-field-id'), $list = $(this).nextAll('.files_uploaded');
      if (!file) return;
      await fetch('/wp-admin/admin-ajax.php', { method: 'POST', body: new URLSearchParams({ action: 'nf_fu_upload', field_id: id }) });
      model[id] = file.name;
      $list.html($('<p>').text(file.name).append(' <a href="#" class="delete">Delete</a>'));
      this.value = '';
    });
    $form.on('click', '.files_uploaded .delete', function (e) { e.preventDefault(); delete model[$(this).closest('.field-wrap').attr('data-field-id')]; $(this).closest('p').remove(); });
    $form.on('click', '.nf-remove-fieldset', function () { const $set = $(this).closest('fieldset'); $set.find('.field-wrap').each((_, w) => { delete model[w.dataset.fieldId]; }); $set.remove(); });
    $form.on('click', 'input[type=submit].nf-element', function (e) {
      e.preventDefault();
      if ($form.find('.nf-field-hp').val()) { $form.find('nf-errors').text('This form could not be submitted. Please reload the page and try again.'); return; }
      const missing = $form.find('.nf-element').toArray().filter((el) => el.required || (el.type === 'file' && $(el).closest('.field-wrap').find('.ninja-forms-req-symbol').length)).filter((el) => { const v = model[$(el).closest('.field-wrap').attr('data-field-id')]; return !v || v.length === 0; });
      if (missing.length) { missing.forEach((el) => $(el).closest('.nf-field-container').find('.nf-error-wrap').text('This is a required field.')); return; }
      window.__sent = window.__answers();
      $(this).val('Processing').prop('disabled', true);
      setTimeout(() => { $form.find('.nf-form-layout').hide(); $form.find('.nf-response-msg').attr({ tabindex: 0, 'aria-live': 'assertive' }).html(`<p>${thanks}</p>`).trigger('focus'); }, 600);
    });
  }, 400);
  window.__answers = () => window.__sent ?? Object.fromEntries([...Object.entries(map).map(([k, id]) => [k, model[id] ?? '']), ['trap', document.querySelector('.nf-field-hp')?.value ?? '']]);
}

const SCRIPTS = ['jquery/dist/jquery.min.js', 'flatpickr/dist/flatpickr.min.js'];
/** o: { n, site, title, intro, heading (of the form), fields, format, map: { short: field id }, thanks } */
export const ninja = ({ n, site: name, title, intro = '', heading = '', fields, format = 'm/d/Y', map, thanks = 'Your form has been successfully submitted.' }) => () => {
  const groups = Object.fromEntries(fields.filter((f) => f.t === 'repeater').map((f) => [f.id, set(f, 0)]));
  const given = JSON.stringify({ n, html: whole(n, fields, heading), format, groups, map, thanks }).replace(/</g, '\\u003c');
  return {
    html: wordpress({ site: name, title, intro, body: `<noscript class="ninja-forms-noscript-message">Notice: JavaScript is required for this content.</noscript><div id="nf-form-${n}-cont" class="nf-form-cont" aria-live="polite" aria-labelledby="nf-form-title-${n}" aria-describedby="nf-form-errors-${n}" role="form"><div class="nf-loading-spinner"></div></div>`,
      head: `${styles('flatpickr/dist/flatpickr.min.css')}<style>.nf-form-hp{position:absolute;visibility:hidden}.nf-field-container{margin:0 0 16px}.nf-field-label label,.nf-label-span{font-weight:700}ul{list-style:none;padding:0}.nf-error-wrap{color:#e80000}.nf-fu-button-cancel,.file_upload-wrap input[type=file]{display:none}</style>`,
      foot: `${SCRIPTS.map((s) => `<script src="/lib/${s}"></script>`).join('')}<script>(${site})(${given});</script>` }),
    routes: { ...libPage({ scripts: SCRIPTS, body: '' }).routes, '/wp-admin/admin-ajax.php': () => ({ body: '{"data":{"files":[{"tmp_name":"nftmp-Jx2.pdf"}]},"errors":[]}', type: 'application/json', delay: 300 }) },
  };
};
