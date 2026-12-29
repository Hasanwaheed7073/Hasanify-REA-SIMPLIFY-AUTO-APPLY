/**
 * Shared parts of a simulated SilkRoad career portal (the maker is now called Rival):
 * jobs.silkroad.com/<Company>/<Site>/Apply/MultiForm/<job>, for an invented company and job.
 * Copied in structure from public portals read in December 2026 (two applications of 4 and 8 steps, one QuickApply):
 *  - rows, ids, names, hidden fields, and the notice with "Accept" / "Decline" in front of the form;
 *  - choosing a country asks /ajax/GetRegions; about a second later "State" is EMPTIED and filled again with the
 *    answer. The pick survives only when it equals the hidden State_hidden, which the page itself never sets;
 *  - fields about the referrer appear when the source has data-system-code="employeeReferral";
 *  - the phone box is intl-tel-input with the page's own settings; date boxes are text with jQuery UI's date
 *    picker behind an icon, and take digits, "/" and "." only;
 *  - every step is a full page: Next checks the form, asks the server about the phone, then posts it to the same address.
 * Simplified: the check of required fields (jQuery Validate there), the CAPTCHA of the last step is left out.
 */
import { libPage } from '../../harness/pages.mjs';

export const HOST = 'https://jobs.silkroad.com', PORTAL = '/HarborlightHealth/Careers', JOB = 40217, PATH = `${PORTAL}/Apply/MultiForm/${JOB}`, url = HOST + PATH;
export const COMPANY = 'Harborlight Health', TITLE = 'Senior Data Analyst', PLACE = 'Phoenix, AZ';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const REGIONS = {
  US: 'AK Alaska,AL Alabama,AR Arkansas,AS American Samoa,AZ Arizona,CA California,CO Colorado,CT Connecticut,DC District of Columbia,DE Delaware,FL Florida,GA Georgia,GU Guam,HI Hawaii,IA Iowa,ID Idaho,IL Illinois,IN Indiana,KS Kansas,KY Kentucky,LA Louisiana,MA Massachusetts,MD Maryland,ME Maine,MI Michigan,MN Minnesota,MO Missouri,MS Mississippi,MT Montana,NC North Carolina,ND North Dakota,NE Nebraska,NH New Hampshire,NJ New Jersey,NM New Mexico,NV Nevada,NY New York,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VA Virginia,VT Vermont,WA Washington,WI Wisconsin,WV West Virginia,WY Wyoming',
  CA: 'AB Alberta,BC British Columbia,MB Manitoba,ON Ontario,QC Quebec',
};
const regions = (country) => (REGIONS[country] ?? '').split(',').filter(Boolean).map((r) => ({ RegionName: r.slice(3), RegionCode: `${country}-${r.slice(0, 2)}` }));
const COUNTRIES = [['', 'Choose One'], ['AF', 'Afghanistan'], ['AU', 'Australia'], ['CA', 'Canada'], ['FR', 'France'], ['DE', 'Germany'], ['IN', 'India'], ['MX', 'Mexico'], ['PH', 'Philippines'], ['GB', 'United Kingdom'], ['US', 'United States'], ['UM', 'United States Minor Outlying Islands'], ['VN', 'Vietnam']];

// ---- Rows, as the server writes them ------------------------------------------------------------------------------
const extra = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
const helper = (name) => `<div class="sr-form__helper" style="margin-bottom: 10px"><span class="field-validation-valid" data-valmsg-for="${name}" data-valmsg-replace="true"></span></div>`;
const row = (name, label, control, { required, after = '' } = {}) => `<div class="sr-form__field"><label class="sr-form__label" for="${name}" id="${name}_label">${required ? '* ' : ''}${label}</label>\n${control}\n${after}${helper(name)}\n</div>\n`;
const must = (label, on) => (on ? ` data-val="true" data-val-required="&quot;${esc(label)}&quot; is required."` : '');
export const text = (name, label, { type = 'text', max = 50, required, ph = label, attrs = {} } = {}) => row(name, label, `<input class="sr-form__input"${must(label, required)} data-val-noxss="The field ${esc(label)} is invalid." id="${name}" maxLength="${max}" name="${name}" placeHolder="${esc(ph)}" type="${type}" value=""${extra(attrs)} />`, { required });
export const date = (name, label, o = {}) => text(name, label, { ...o, type: 'date', max: 50, attrs: { 'data-type': 'date' } });
export const area = (name, label, { required } = {}) => row(name, label, `<textarea class="sr-form__input sr-form__textarea-short"${must(label, required)} cols="20" id="${name}" name="${name}" rows="2"></textarea>`, { required });
export const file = (name, label, { required } = {}) => row(name, label, `<input${required ? ' autofocus=""' : ''} data-isFileUpload="true"${must(label, required)} id="${name}" name="${name}" type="file" value="" />`, { required, after: '<div class="sr-after-text">Upload a doc, docx, pdf, rtf, or txt file. Attachment must be less than 10 MB.</div>\n' });
export const select = (name, label, options, { required, selected, multiple, attrs = {}, first = 'Choose One' } = {}) => row(name, label, `<select class="sr-form__input"${must(label, required)} id="${name}" name="${name}" ${multiple ? 'multiple="multiple"' : 'size="1"'}${extra(attrs)}>${[...(first ? [['', first]] : []), ...options].map((o) => { const [value, words, more = ''] = [].concat(o, o).slice(0, Array.isArray(o) ? 3 : 2); return `<option value="${esc(value)}"${value === selected ? ' selected="selected"' : ''}${more}>${words}</option>`; }).join('\n')}</select>`, { required });
/** One question with buttons; `options` = [value, label, text after it]. */
export const radios = (name, legend, options, { required, before = '', type = 'radio', after = '' } = {}) => `${before}<div class="sr-form__field"><fieldSet>${legend ? `<legend>${required ? '* ' : ''}${legend}</legend>` : ''}${options.map(([value, label, more = ''], i) => `<div class="sr-form__field"><input${i ? '' : must(legend, required)} id="${name}_${i}" name="${name}" type="${type}" value="${value}" />\n<label class="sr-form__label" for="${name}_${i}" id="${name}_${i}_label">${label}</label>\n</div>\n${more && `<div class="sr-after-text">${more}</div>`}`).join('')}${helper(name)}\n</fieldSet>\n${after}</div>\n`;
export const country = () => select('CountryCode', 'Country of residence', COUNTRIES, { required: 1, first: '', attrs: { 'data-isCountrySelect': 'true' } });
export const state = (value = '') => select('State', 'State/Location', regions('US').map((r) => [r.RegionCode, r.RegionName]), { required: 1, first: '', attrs: { 'data-isRegionSelect': 'true' } }) + `<input id="State_hidden" name="State_hidden" type="hidden" value="${value}" />`;
export const phone = () => row('PrimaryPhoneNumber', 'Primary Phone', '<input class="sr-form__input" data-val="true" data-val-required="&quot;Primary Phone&quot; is required." id="PrimaryPhoneNumber" maxLength="50" name="PrimaryPhoneNumber" type="text" value="" />', { required: 1, after: "<div class=\"sr-after-text\"><br><span id='PrimaryPhoneNotOptErrMsg' style='display:none;color:#D53F53' class='field-validation-error'>Phone number is Invalid</span></div>" });
export const smsConsent = () => radios('PrimaryPhoneOptIn', '', [['true', `I confirm the phone number above is my mobile number and agree to receive automated text messages from ${COMPANY} about my application. Consent is not required to apply.`]], { type: 'checkbox' })
  + radios('AcceptTermsAndPrivacy', '', [['true', 'By checking this checkbox, I accept the <a href="#terms">Terms of Service</a> & <a href="#privacy">Privacy Policy</a>.']], { type: 'checkbox' });
const REFERRED = { 'data-isConditionallyHidden': 'true', 'data-condition': "$('#OriginalSource').find(':selected').data('system-code') !== 'employeeReferral'" };
export const source = (options) => select('OriginalSource', 'How did you hear about us?', options.map((o) => (/Referral/.test(o) ? [o, o, ' data-system-code="employeeReferral"'] : [o, o])), { required: 1, attrs: { 'data-conditionallyHides': 'true' } })
  + text('referrerFirstName', "Referrer's First Name", { required: 1, attrs: REFERRED }) + text('referrerLastName', "Referrer's Last Name", { required: 1, attrs: REFERRED }) + text('referrerEmailAddress', "Referrer's Email Address", { type: 'email', attrs: REFERRED });

// ---- What runs in the page ----------------------------------------------------------------------------------------
function portalScript(PORTAL) {
  const $ = window.jQuery, form = document.getElementById('MultiForm_Apply_ApplyForm') ?? document.getElementById('Apply_ApplyToJob_ApplyForm');
  const words = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const current = () => {
    const out = {};
    for (const el of form?.elements ?? []) {
      if (!el.name || el.disabled || /hidden|submit|button/.test(el.type) || (/radio|checkbox/.test(el.type) && !el.checked)) continue;
      out[el.name] = el.type === 'radio' ? words(document.getElementById(el.id + '_label')) : el.tagName === 'SELECT' ? (el.multiple ? [...el.selectedOptions].map(words) : el.value && words(el.selectedOptions[0])) : el.type === 'file' ? el.files[0]?.name ?? '' : el.value;
    }
    return out;
  };
  const kept = () => JSON.parse(sessionStorage.getItem('sent') ?? '{}');
  window.__answers = () => ({ ...kept(), ...current() });
  $(document).ready(() => {
    $('input[type="date"]').attr('type', 'text');
    $('input[data-type=date]').attr('placeholder', 'M/d/yyyy').datepicker({ dateFormat: 'm/d/yy', showOn: 'button', buttonText: 'Select a date', constrainInput: false, changeMonth: true, changeYear: true, yearRange: '-100:+100' })
      .on('keypress', (e) => { const i = e.which || e.keyCode; return i === 8 || i === 9 || i === 27 || i === 13 || i === 46 || i === 47 || (i >= 48 && i <= 57); });
    $('input[autofocus]:first').focus();
    const box = document.querySelector('#PrimaryPhoneNumber');
    const iti = box && window.intlTelInput(box, { initialCountry: 'us', separateDialCode: false, strictMode: false, numberDisplayFormat: 'NATIONAL' });
    const terms = $('#AcceptTermsAndPrivacy_0');
    $('#PrimaryPhoneOptIn_0').on('change', function () { terms.closest('.sr-form__field').toggle(this.checked); if (!this.checked) terms.prop('checked', false); });
    terms.closest('.sr-form__field').hide();
    const countryChanged = (code) => {
      if (code && iti && box.value.trim() === '') try { iti.setSelectedCountry(code.toLowerCase()); } catch { /* a code the widget doesn't know */ }
      $.getJSON(`${PORTAL}/ajax/GetRegions?country=${$('[data-isCountrySelect=true]').val()}`, (data) => {
        const list = $('[data-isRegionSelect=true]'), wanted = $('#' + list.attr('id') + '_hidden').val();
        list.empty();
        if (!data.length) list.append($('<option selected/>').val('NoRegionForCountry').text($('[data-isCountrySelect=true]').find(':selected').text()));
        for (const r of data) list.append($(wanted === r.RegionCode ? '<option selected/>' : '<option />').val(r.RegionCode).text(r.RegionName));
      });
    };
    const conditions = () => $('[data-isConditionallyHidden=true]').each(function () { const off = eval($(this).attr('data-condition')); $(`label[for='${this.id}']`).toggleClass('hiddenElement', off); $(this).toggleClass('hiddenElement', off); });
    conditions();
    if ($('[data-isCountrySelect=true]').val()) countryChanged($('[data-isCountrySelect=true]').val());
    $('[data-isCountrySelect=true]').on('change', function () { countryChanged($(this).val()); });
    $('[data-conditionallyHides=true]').on('change', conditions);
    $('button').on('click', function () {
      if (/Accept/.test(this.id)) { $('#MultiForm_Apply_PresubmissionSection').addClass('hiddenElement'); $('#MultiForm_Apply_FormSection').removeClass('hiddenElement'); $('#AcceptedPreSubmission').val(true); } else if (/Decline/.test(this.id)) location.href = PORTAL;
    });
    const complain = (el, t) => { const at = $(`[data-valmsg-for='${el.name}']`); at.toggleClass('field-validation-error', !!t).toggleClass('field-validation-valid', !t).text(t); $(el).closest('.sr-form__field').toggleClass('sr-form__field--error', !!t); };
    const valid = () => { let ok = true; for (const el of form.elements) if (el.dataset?.valRequired && $(el).is(':visible')) { const empty = el.type === 'radio' ? !form.elements[el.name].value : !el.value; complain(el, empty ? el.dataset.valRequired : ''); ok &&= !empty; } return ok; };
    $(form).on('submit', (e) => {
      e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1;
      if (!valid()) return;
      if (iti && !iti.isValidNumber()) return $('#PrimaryPhoneNotOptErrMsg').show();
      sessionStorage.setItem('sent', JSON.stringify(window.__answers()));
      if (iti) $.getJSON(`${PORTAL}/ajax/ValidatePhoneOptIn?phoneNumber=${encodeURIComponent(iti.getNumber())}&optIn=false`).done((ok) => ok === true && form.submit()); else form.submit();
    });
  });
}

const CSS = '<style>body{margin:0;font:14px Arial}.hiddenElement,.hide-full-size{display:none}.sr-wrapper{max-width:900px;margin:0 auto;padding:12px}.sr-wrapper--small{max-width:560px}.sr-form__field{margin-bottom:20px}.sr-form__field input+label{margin:0 0 0 10px}.sr-form__field .sr-form__helper{display:none}.sr-form__field--error>.sr-form__helper{display:block;color:#d53f53}.sr-form__input{border:1px solid #e2e2e2;height:45px;padding:0 10px;width:100%;box-sizing:border-box}.sr-form__label{display:inline-block;margin:0 0 10px}fieldset{border:0;padding:0;margin:0}.iti{display:block}select[multiple]{height:100px}</style>';
const hidden = (o) => Object.entries(o).map(([k, v]) => `<input id="${k}" name="${k}" type="hidden" value="${v}" />`).join('');
/** One document of the portal around `body`. */
export const documentOf = (body, title) => libPage({
  css: ['jquery-ui-dist/jquery-ui.css', 'intl-tel-input/dist/css/intlTelInput.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js', 'intl-tel-input/dist/js/intlTelInputWithUtils.min.js'], title, head: `<meta property="og:title" content="${esc(title)}" /><meta property="og:type" content="website" /><meta property="og:description" content="Find a career with ${COMPANY}" />${CSS}`,
  js: `(${portalScript})(${JSON.stringify(PORTAL)})`,
  body: `<div id="skipNavigation"><a href="#mainContent" title="Skip Navigation">Skip Navigation</a></div><header class="sr-nav"><div class="sr-logo"><a href="${PORTAL}"><img id="Base_Layout_Logo" src="data:," alt="Logo" /></a></div><nav class="sr-desktop-nav"><a id="Base_Layout_JobsHeaderLink" href="${PORTAL}" class="sr-nav__item">Jobs</a> <a id="Base_Layout_MyAccountHeaderLink" href="${PORTAL}/Profile" class="sr-nav__item">My Account</a></nav></header>
<div id="mainContent">${body}</div><footer id="Layout_Shared_Footer"><p id="Layout_Footer_Copyright">© 2026 - Rival | <a href="${PORTAL}/Sitemap">Sitemap</a></p></footer>`,
});
/**
 * The multi-step application. steps: [{ title, body }]; the first page shows the notice first.
 * The server walks through the steps; after the last one it answers with `thanks`.
 */
export function portal(steps, { first = 0 } = {}) {
  let at = first;
  const show = (i) => (steps[i] ? documentOf(`${i === 0 ? `<section class="sr-banner"><div class="sr-banner__info, hide-full-size" id="Jobs_JobsList_CompanyData"><div class="sr-wrapper sr-wrapper--large"><h1 id="Jobs_JobsList_CompanyName">${COMPANY}</h1><p id="Jobs_JobsList_CustomerTag">Care close to home</p></div></div></section>` : ''}<section class="sr-breadcrumb"><div class="sr-wrapper sr-wrapper--large"><a href="${PORTAL}/jobs/${JOB}" class="sr-button sr-button--with-icon"><span class="sr-breadcrumb__text">${TITLE}</span></a></div></section>
    ${i === 0 ? `<section id="MultiForm_Apply_PresubmissionSection"><div class="sr-wrapper"><div class="sr-form"><div id="MultiForm_Apply_PresubmissionText_Body"><p><strong>Privacy notice</strong></p><p>${COMPANY} uses what you send to consider you for this job.</p></div><div class="sr-form__field--with-button"><button id="MultiForm_Apply_PresubmissionText_Decline" class="sr-button" type="button">Decline</button> <button id="MultiForm_Apply_PresubmissionText_Accept" class="sr-button" type="button">Accept</button></div></div></div></section>` : ''}
    <section id="MultiForm_Apply_FormSection" class="${i === 0 ? 'hiddenElement' : ''}" data-step-loaded=""><div class="sr-wrapper sr-wrapper--large"><form action="${PATH}" class="sr-form" enctype="multipart/form-data" id="MultiForm_Apply_ApplyForm" method="post"><h1 id="MultiForm_Apply_TitleText" class="sr-job-detail__job-title">${TITLE}</h1><div><div id="MultiForm_Apply_LocationText" class="sr-job-detail__location">${PLACE}</div><span>&nbsp;&bull;&nbsp;</span><div class="sr-job-detail__tracking">ID: <span id="MultiForm_Apply_JobIdText">${JOB}-17</span></div></div><br />
      ${hidden({ JobId: JOB, Index: i, JobTitle: TITLE, DisplayLocation: PLACE, AcceptedPreSubmission: i ? 'True' : 'False', IsFirstPage: i ? 'False' : 'True', Source: '', SerializedModels: 'W3siSm9i', Back: 'False', PageTitle: steps[i].title ?? '' })}
      <div class="sr-wrapper sr-wrapper--small">${steps[i].title ? `<h2 class="sr-form__title">${steps[i].title}</h2>` : ''}${steps[i].body}</div>
      <div class="sr-align--text-center" id="MultiForm_Apply_ButtonContainer">${i ? '<input id="MultiForm_Apply_BackButton" class="sr-button sr-button--large" type="submit" value="Back" formnovalidate /> ' : ''}<input id="MultiForm_Apply_NextButton" class="sr-button sr-button--large sr-button--primary" type="submit" value="${i === steps.length - 1 ? 'Submit' : 'Next'}" /></div></form></div></section>`,
    `Apply to ${TITLE} - ${PLACE} - ${COMPANY} - page ${i + 1}`) : documentOf(`<section><div class="sr-wrapper"><h1>Thank you for applying</h1></div></section>`, `${COMPANY} - Application`));
  const pages = steps.map((_, i) => show(i));
  return { routes: {
    ...Object.assign({}, ...pages.map((p) => p.routes)),
    [PATH]: (req) => { if (req.method() === 'POST') at++; return (pages[at] ?? show(at)).html; },
    [`${PORTAL}/ajax/GetRegions`]: (_, u) => { const rows = regions(u.searchParams.get('country')); return { delay: 800, type: 'application/json', body: JSON.stringify(rows.length ? [{ RegionName: 'Select One', RegionCode: null }, ...rows] : []) }; },
    [`${PORTAL}/ajax/ValidatePhoneOptIn`]: { type: 'application/json', body: 'true' },
  } };
}

// ---- For before(), steps() and human() ----------------------------------------------------------------------------
/** The person reads the notice and accepts it. */
export const accept = async (page) => { await page.waitForSelector('#MultiForm_Apply_PresubmissionText_Accept', { visible: true }); await page.click('#MultiForm_Apply_PresubmissionText_Accept'); await page.waitForSelector('#MultiForm_Apply_NextButton', { visible: true }); };
/** Fill one control the way a person does. */
export async function put(page, name, value) {
  const el = await page.waitForSelector(`[name="${name}"]`);
  const kind = await el.evaluate((e) => e.type);
  if (/select/.test(kind)) return el.select(await el.evaluate((e, t) => [...e.options].find((o) => o.text.trim() === t).value, value));
  if (kind === 'radio') return (await page.evaluateHandle((n, t) => [...document.getElementsByName(n)].map((r) => document.getElementById(r.id + '_label')).find((l) => l.textContent.trim().startsWith(t)), name, value)).click();
  await el.click({ count: 3 }); await page.keyboard.type(value);
}
/** Press Next and wait for the next step. */
export async function next(page, step) {
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#MultiForm_Apply_NextButton')]);
  await page.waitForFunction((n) => document.title.endsWith(`page ${n}`), { timeout: 8000 }, step);
}
/** The person changes a list with the keyboard: unlike page.select(), this gives the real (trusted) events. */
export async function choose(page, name, words) {
  await page.focus(`[name="${name}"]`);
  await page.keyboard.type(words, { delay: 15 });
  await page.keyboard.press('Tab');
  const got = await page.$eval(`[name="${name}"]`, (e) => e.selectedOptions[0]?.text.trim());
  if (got !== words) throw new Error(`the list "${name}" shows "${got}" after typing "${words}"`);
}
/** The person writes over what stands in a box ('' = empties it). */
export async function rewrite(page, name, value) {
  await page.click(`[name="${name}"]`, { count: 3 });
  await page.keyboard.press('Backspace');
  if (value) await page.keyboard.type(value, { delay: 10 });
  await page.keyboard.press('Tab');
}
