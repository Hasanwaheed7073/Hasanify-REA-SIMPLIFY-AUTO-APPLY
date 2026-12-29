/**
 * WPForms (Pro) on an employer's own domain, with the real libraries the plug-in brings along: flatpickr, intl-tel-input
 * and Dropzone. Markup read on two live pages (render engine "modern").
 *
 *  • The box of a date is readonly: only the calendar can set it.
 *  • The phone box is renamed to "wpf-temp-…"; what is sent stands in a hidden field that follows "input" and "blur".
 *  • The upload ("modern" style) is Dropzone: its file box is appended to <body>, without a label. The field itself is a
 *    readonly text box, one pixel big, that receives the list of uploaded files.
 *  • The trap is one more text field between the others: same classes, an empty label, moved out of sight by a style sheet.
 *  • From memory of the public scripts: the upload's answers, rating and Likert fields (add-on), the thank-you text.
 */
import { libPage, styles } from '../../harness/pages.mjs';
import { byHand, cv, DROPZONE_5, mustKnow, retype, sends, wordpress } from '../wordpress/_site.mjs';

const f = 1846, star = '<span class="wpforms-required-label" aria-hidden="true">*</span>', id = (n, part) => `wpforms-${f}-field_${n}${part ? `-${part}` : ''}`, name = (n, part) => `wpforms[fields][${n}]${part ? `[${part}]` : ''}`;
const field = (n, type, inner) => `<div id="${id(n)}-container" class="wpforms-field wpforms-field-${type}" data-field-type="${type}" data-field-id="${n}">${inner}</div>`;
const label = (n, q, req) => `<label class="wpforms-field-label" for="${id(n)}">${q}${req ? ` ${star}` : ''}</label>`;
const legend = (q, req) => `<legend class="wpforms-field-label">${q}${req ? ` ${star}` : ''}</legend>`;
const text = (n, q, req, { type = 'text', kind = type } = {}) => field(n, kind, `${label(n, q, req)}<input type="${type}" id="${id(n)}" class="wpforms-field-medium${req ? ' wpforms-field-required' : ''}" name="${name(n)}" aria-errormessage="${id(n)}-error"${req ? ' required' : ''}>`);
const sub = (n, part, words, cls, control) => `<div class="wpforms-field-row-block ${cls}">${control ?? `<input type="text" id="${id(n, part === 'first' || part === 'address1' ? '' : part)}" class="wpforms-field-${part}" name="${name(n, part)}">`}<label for="${id(n, part === 'first' || part === 'address1' ? '' : part)}" class="wpforms-field-sublabel after">${words}</label></div>`;
const date = (n, q, req) => field(n, 'date-time', `${label(n, q, req)}<div class="wpforms-datepicker-wrap"><input type="text" id="${id(n)}" class="wpforms-field-date-time-date wpforms-datepicker wpforms-field-medium" data-date-format="m/d/Y" data-disable-past-dates="0" data-input="true" name="${name(n, 'date')}" aria-errormessage="${id(n)}-error"${req ? ' required' : ''}><a title="Clear Date" data-clear role="button" tabindex="0" class="wpforms-datepicker-clear" aria-label="Clear Date" style="display:none;"></a></div>`);
const choices = (n, q, options, { type = 'radio', req } = {}) => field(n, type, `<fieldset>${legend(q, req)}<ul id="${id(n)}">${options.map((o, k) => `<li class="choice-${k + 1} depth-1"><input type="${type}" id="${id(n)}_${k + 1}" name="${name(n)}${type === 'radio' ? '' : '[]'}" value="${o}"${req ? ' required' : ''}><label class="wpforms-field-label-inline" for="${id(n)}_${k + 1}">${o}</label></li>`).join('')}</ul></fieldset>`);
const rating = (n, q) => field(n, 'rating', `<fieldset>${legend(q)}<div class="wpforms-field-rating-items">${[1, 2, 3, 4, 5].map((k) => `<label class="wpforms-field-rating-item choice-${k}" for="${id(n)}_${k}"><span class="wpforms-screen-reader-element">Rate ${k} out of 5</span><input type="radio" id="${id(n)}_${k}" class="wpforms-screen-reader-element" name="${name(n)}" value="${k}"><svg width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="#ccc"/></svg></label>`).join('')}</div></fieldset>`);
const likert = (n, q, rows, cols) => field(n, 'likert_scale', `${label(n, q)}<table class="wpforms-field-medium modern" id="${id(n)}"><thead><tr><th style="width:20%;"></th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><th>${r}</th>${cols.map((c, k) => `<td data-label="${c}"><input type="radio" name="${name(n, i + 1)}" id="${id(n)}_${i + 1}_${k + 1}" value="${k + 1}"><label for="${id(n)}_${i + 1}_${k + 1}"><span class="wpforms-screen-reader-element">${c}</span></label></td>`).join('')}</tr>`).join('')}</tbody></table>`);
const YN = ['Yes', 'No'];
const form = `<div class="wpforms-container wpforms-container-full wpforms-render-modern" id="wpforms-${f}"><form id="wpforms-form-${f}" class="wpforms-validate wpforms-form wpforms-ajax-form" data-formid="${f}" method="post" enctype="multipart/form-data" action="/careers/apply/" novalidate="novalidate"><noscript class="wpforms-error-noscript">Please enable JavaScript in your browser to complete this form.</noscript><div class="wpforms-field-container">
${field(6, 'divider', `<h3 id="${id(6)}">Your Details</h3>`)}
${field(0, 'name', `<fieldset>${legend('Name', true)}<div class="wpforms-field-row wpforms-field-medium">${sub(0, 'first', 'First', 'wpforms-first wpforms-two-fifths')}${sub(0, 'middle', 'Middle', 'wpforms-one-fifth')}${sub(0, 'last', 'Last', 'wpforms-two-fifths')}</div></fieldset>`)}
${text(1, 'Email', true, { type: 'email' })}
<div id="${id(2)}-container" class="wpforms-field wpforms-field-text" data-field-type="text" data-field-id="2"><label class="wpforms-field-label" for="${id(2)}" aria-hidden="true"></label><input type="text" id="${id(2)}" class="wpforms-field-medium" name="${name(2)}" aria-hidden="true" tabindex="-1"></div>
${field(3, 'phone', `${label(3, 'Phone')}<input type="tel" id="${id(3)}" class="wpforms-field-medium wpforms-smart-phone-field" data-rule-smart-phone-field="true" name="${name(3)}" aria-label="Phone">`)}
${field(4, 'address', `<fieldset>${legend('Address')}<div class="wpforms-field-row wpforms-field-medium"><div>${sub(4, 'address1', 'Address Line 1', '')}</div></div><div class="wpforms-field-row"><div>${sub(4, 'address2', 'Address Line 2', '')}</div></div><div class="wpforms-field-row">${sub(4, 'city', 'City', 'wpforms-first wpforms-one-half')}${sub(4, 'state', 'State', 'wpforms-one-half', `<select id="${id(4, 'state')}" class="wpforms-field-address-state" name="${name(4, 'state')}"><option class="placeholder" value="" selected disabled>--- Select state ---</option>${[['AL', 'Alabama'], ['AK', 'Alaska'], ['CA', 'California'], ['NY', 'New York'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`)}</div><div class="wpforms-field-row">${sub(4, 'postal', 'Zip Code', 'wpforms-first wpforms-one-half')}</div></fieldset>`)}
${date(12, 'Date of Birth', true)}${date(11, 'Available to Start', true)}${text(5, 'LinkedIn', false, { type: 'url' })}
${choices(13, 'Are you legally eligible to work in the United States?', YN, { req: true })}${choices(14, 'How did you find out about this job?', ['Our website', 'LinkedIn', 'A friend', 'Other'])}
${rating(15, 'How would you rate your people skills?')}${likert(16, 'How do you feel about the following?', ['Early mornings', 'Working weekends'], ['Not at all', 'Somewhat', 'Very much'])}
${field(7, 'divider', `<h3 id="${id(7)}">Position Details</h3>`)}
${text(9, 'Position Applying For', true, { kind: 'name' })}
${field(10, 'textarea', `${label(10, 'Cover Letter', true)}<textarea id="${id(10)}" class="wpforms-field-large wpforms-field-required" name="${name(10)}" required></textarea>`)}
${field(8, 'file-upload', `${label(8, 'Resume', true)}<div class="wpforms-uploader" data-field-id="8" data-form-id="${f}" data-input-name="wpforms_${f}_8" data-extensions="pdf,doc,docx" data-max-size="10485760" data-max-file-number="1"><div class="dz-message"><svg viewBox="0 0 1024 1024" focusable="false" width="50px" height="50px" aria-hidden="true"><path d="M352 640h320z"/></svg><span class="modern-title"> Drag &amp; Drop Files, <span>Choose Files to Upload</span></span></div></div><input type="text" autocomplete="off" readonly class="dropzone-input" style="position:absolute!important;clip:rect(0,0,0,0)!important;height:1px!important;width:1px!important;border:0!important;overflow:hidden!important;padding:0!important;margin:0!important;" id="${id(8)}" name="wpforms_${f}_8" required value="">`)}
${choices(17, 'SMS consent', ['By submitting this form you agree to receive text messages about your application. Reply STOP to unsubscribe.'], { type: 'checkbox', req: true })}
</div><div class="wpforms-submit-container"><input type="hidden" name="wpforms[id]" value="${f}"><button type="submit" name="wpforms[submit]" id="wpforms-submit-${f}" class="wpforms-submit" data-alt-text="Sending..." data-submit-text="Submit" aria-live="assertive" value="wpforms-submit">Submit</button></div></form></div>`;
const site = `<script>jQuery(($) => {
  $('.wpforms-datepicker-wrap').each(function () { const $input = $(this).find('input'); this._flatpickr ?? flatpickr(this, { disableMobile: true, wrap: true, dateFormat: $input.data('date-format'), onChange: () => $(this).find('.wpforms-datepicker-clear').show() }); });
  $('.wpforms-smart-phone-field').each(function () { const iti = intlTelInput(this, { initialCountry: 'us', countrySearch: false, countryOrder: ['us', 'gb'] }), $hidden = $('<input type="hidden">').attr('name', this.name).insertAfter(this); this.name = 'wpf-temp-' + this.name; $(this).addClass('wpforms-input-temp-name').on('blur input', () => $hidden.val(iti.getNumber())); });
  $('.wpforms-uploader').each(function () { const $list = $(this).parent().find('.dropzone-input'), put = (all) => $list.val(all.length ? JSON.stringify(all) : '').trigger('input'), done = [];
    new Dropzone(this, { url: '/wp-admin/admin-ajax.php', clickable: true, addRemoveLinks: true, maxFiles: 1, paramName: 'file', acceptedFiles: '.pdf,.doc,.docx' }).on('success', (file, answer) => { done.push({ name: file.name, file: answer.data.file }); put(done); }).on('removedfile', (file) => { const at = done.findIndex((d) => d.name === file.name); if (at >= 0) done.splice(at, 1); put(done); }); });
});</script>`;
const SCRIPTS = ['jquery/dist/jquery.min.js', 'flatpickr/dist/flatpickr.min.js', 'intl-tel-input/dist/js/intlTelInputWithUtils.min.js', 'dropzone/dist/dropzone-min.js'], CSS = ['flatpickr/dist/flatpickr.min.css', 'intl-tel-input/dist/css/intlTelInput.min.css', 'dropzone/dist/dropzone.css'];
const map = { first: name(0, 'first'), middle: name(0, 'middle'), last: name(0, 'last'), email: name(1), phone: name(3), street: name(4, 'address1'), apt: name(4, 'address2'), city: name(4, 'city'), state: name(4, 'state'), zip: name(4, 'postal'), birth: name(12, 'date'), start: name(11, 'date'), linkedin: name(5), eligible: name(13), source: name(14), rating: name(15), mornings: name(16, 1), weekends: name(16, 2), position: name(9), letter: name(10), resume: `wpforms_${f}_8`, sms: `${name(17)}[]`, trap: name(2) };

export default {
  name: 'WPForms — careers page of a dental practice',
  url: 'https://www.pinecrestdental.com/careers/apply/',
  page: () => ({
    html: wordpress({ site: 'Pinecrest Dental', title: 'Join Our Team', body: form, head: `${styles(...CSS)}<style>#${id(2)}-container { position: absolute !important; overflow: hidden !important; display: inline !important; height: 1px !important; width: 1px !important; z-index: -1000 !important; padding: 0 !important; }.wpforms-screen-reader-element{position:absolute!important;clip:rect(0,0,0,0)!important;height:1px!important;width:1px!important;overflow:hidden!important}.wpforms-field{margin:0 0 14px}.wpforms-field-label{display:block;font-weight:700}fieldset{border:0;padding:0}.wpforms-field-row-block{display:inline-block}.wpforms-field-sublabel{display:block;font-size:12px}ul{list-style:none;padding:0}</style>`, foot: DROPZONE_5 + SCRIPTS.map((s) => `<script src="/lib/${s}"></script>`).join('') + site + sends(map, `#wpforms-form-${f}`) }),
    routes: { ...libPage({ scripts: SCRIPTS, body: '' }).routes, '/wp-admin/admin-ajax.php': () => ({ body: JSON.stringify({ success: true, data: { file: 'k2j3h4.pdf' } }), type: 'application/json', delay: 300 }) },
  }),
  expect: {
    first: 'Jordan', middle: /^(Lee|L\.?)$/, last: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: 'TX', zip: '78704', start: '03/15/2027',
    linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', eligible: 'Yes', source: 'LinkedIn', letter: /analytics team grow/, resume: /Jordan_Testwell_Resume\.pdf/,
  },
  blank: ['birth', 'rating', 'mornings', 'weekends', 'position', 'sms', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Pinecrest Dental', title: '' });
    await retype(tab.page, `#${id(3)}`, '5125550188');
    await retype(tab.page, `#${id(5)}`, '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { phone: '+15125550188', linkedin: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, `#${id(3)}`, '5125550143');
    await retype(tab.page, `#${id(5)}`, 'https://www.linkedin.com/in/jordan-testwell-example');
  },
  async human(page) {
    await byHand(page, { [`#${id(0)}`]: 'Jordan', [`#${id(0, 'middle')}`]: 'Lee', [`#${id(0, 'last')}`]: 'Testwell', [`#${id(1)}`]: 'jordan.testwell@example.com', [`#${id(3)}`]: '5125550143', [`#${id(4)}`]: '1200 Barton Springs Rd', [`#${id(4, 'address2')}`]: 'Apt 4B', [`#${id(4, 'city')}`]: 'Austin', [`#${id(4, 'state')}`]: 'Texas', [`#${id(4, 'postal')}`]: '78704', [`#${id(5)}`]: 'https://www.linkedin.com/in/jordan-testwell-example', [`#${id(13)}_1`]: true, [`#${id(14)}_2`]: true, [`#${id(10)}`]: 'I would love to help your analytics team grow.' });
    await page.click(`#${id(11)}`);
    const cal = '.flatpickr-calendar.open';
    await page.waitForSelector(cal);
    await byHand(page, { [`${cal} .cur-year`]: '2027', [`${cal} .flatpickr-monthDropdown-months`]: 'March' });
    await page.evaluate((c) => [...document.querySelectorAll(`${c} .flatpickr-day:not(.prevMonthDay)`)].find((d) => d.textContent === '15').setAttribute('data-pick', ''), cal);
    await page.click(`${cal} [data-pick]`);
    const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('.wpforms-uploader')]);
    await chooser.accept([cv()]);
    await page.waitForFunction(() => document.querySelector('.dropzone-input').value, { timeout: 4000 });
  },
};
