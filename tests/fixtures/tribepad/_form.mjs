/**
 * Tribepad, used by many British councils, charities and retailers. A job https://<company>.tribepad.com/v2/job/... leads to
 * https://<company>.tribepad.com/members/?j=<job>, the first of about seven steps ("Register / Login"). Seen in December 2026 on one
 * employer: that first step, and the site's public scripts and language file. Nothing behind it can be reached without an account.
 *   - the names and the e-mail address are asked at once, no password; the button sends a sign-in link and goes on with the application
 *   - leaving the e-mail box asks the server whether the address is known; if it isn't, a CV box appears that was hidden so far
 *   - the job stands in the <h1> ("You are applying for" + job), the employer only in the title "Welcome to the <company> Careers Hub"
 *
 *   start({ job, employer })                  the first step
 *   step({ employer, heading, form, js })     a later step
 *
 * From the real site: markup, captions and behaviour of the first step; for later steps the names and choices of the fields (language
 * file), the date lists of the questionnaire (fill-in_questionnaire.js + combodate.js: they start on TODAY'S month and year with no day
 * chosen), the date box that keeps an ISO date in a hidden box (app.js), and the state list that arrives after the country.
 * From memory: how the questions of the later steps are arranged on the page, and the wording of the employer's own questions.
 */
import { libPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const CSS = `body{margin:0;background:#f4f4f6}.hide{display:none!important}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.acc-hide{position:absolute!important;left:-9999px;top:auto}
#header{display:flex;justify-content:space-between;padding:12px 40px;background:#fff}.container{max-width:760px;margin:0 auto}.stand-out-box{background:#fff;border:1px solid #ddd;padding:0 24px 20px;margin:16px 0}.form-group{margin:0 0 16px}
.form-group>label{display:block;font-weight:bold;margin-bottom:4px}.form-control,.form-select{width:100%;height:38px;box-sizing:border-box;border:1px solid #bbb;padding:4px 10px;font:inherit}textarea.form-control{height:90px}.btn{display:inline-block;padding:9px 18px;border:1px solid #888;background:#fff;cursor:pointer}.btn-primary{background:#1b6ec2;color:#fff}
.progress-indicator-v2 ul{display:flex;gap:18px;list-style:none;padding:0;color:#555}label.checkbox{display:block;margin:8px 0}fieldset{border:0;padding:0;margin:0 0 20px}legend{font-weight:bold;padding:0;margin-bottom:6px}.question_options label{display:block;margin:6px 0}.combodate select{width:auto;display:inline-block}`;
const shell = ({ employer, main, title }) => `<div id="page"><div id="headerRow"><header id="header"><a href="/members/" id="logo"></a><div id="header-links"><a href="/v2/jobs" class="btn btn-outline-secondary btn-sm">Back to Careers Centre</a></div></header><div id="menuRow"><nav id="mainNav" class="collapse navbar-collapse" role="navigation" aria-label="Main navigation"></nav></div></div>
<div id="contentRow"><div id="root"></div><div id="mainContent" role="main" class="container registration">${main}</div></div>
<div id="footerRow"><footer class="container"><ul class="list-unstyled"><li><a href="/members/modules/hf/terms.php">Terms &amp; Conditions</a></li><li><a href="/members/modules/hf/privacy.php">Privacy Policy</a></li></ul><p class="copyright">${employer} copyright © 2026</p><span class="powered-by">Powered by <a href="https://www.tribepad.com/looking-for-a-job/" target="_blank">Tribepad Talent Acquisition Software</a></span></footer></div></div>${title ?? ''}`;
const intro = (job, now) => `<div class="introRow" id="login-application-detail"><div id="image-heading"><div class="aligned"><h1><span class="line">You are applying for</span><br><span class="line line-primary">${job}</span></h1></div><div class="progress-indicator-v2 progress-extended"><ul>${['Register / Login', 'Profile Builder', 'Application Questionnaire', 'CV Upload', 'Application Summary'].map((s, i) => `<li class="${i + 1 === now ? 'current' : ''}"><span class="step-num">${i + 1}</span> <span class="step-label">${s}</span></li>`).join('')}</ul></div></div></div>`;
const NO_SUBMIT = "addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });";
const page = ({ employer, body, js, scripts = [] }) => inLanguage(libPage({ title: `Welcome to the ${employer} Careers Hub`, head: `<meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:type" content="website"><meta property="og:title" content="${employer} - Welcome to the ${employer} Careers Hub"><style>${CSS}</style>`, scripts: ['jquery/dist/jquery.js', ...scripts], body, js: `${NO_SUBMIT}\n${js}` }), 'en-GB');

// ── The first step ──────────────────────────────────────────────────────────

const box = (id, name, label, placeholder, type = 'text') => `<div class="form-group"><label for="login-${id}">${label}</label><input type="${type}" id="login-${id}" name="${name}" class="form-control input_email input-lg input_user required${type === 'email' ? ' email' : ''} acc-placeholder" placeholder="${placeholder}"></div>`;
const optIn = (key, text, link) => `<div class="controls checkbox"><label class="checkbox" for="opt_in_${key}"><input type="checkbox" id="opt_in_${key}" class="required" name="opt_ins[${key}]" value="${key}"> I have read and agree to the <a target="_blank" href="/members/modules/hf/${link}">${text}</a></label></div>`;
const LOGIN = `<div class="row"><div id="login-reg-content"><div class="text-center" id="social-login"><a href="/members/social/auth/?provider=linkedin" class="btn btn-social btn-linkedin"><span>Connect with LinkedIn</span></a></div><div id="login-reg-forms" class="tab-content"><div role="tabpanel" id="homeTabLogin" aria-labelledby="login-form-heading" class="tab-pane active"><div class="stand-out-box"><div class="stand-out-box-header"><h2 id="login-form-heading">Login</h2></div><div class="stand-out-box-content">
<form id="login-form" aria-labelledby="login-form-heading" class="validate-form" action="/v2/user/auth/magic" method="post" enctype="multipart/form-data" autocomplete="off"><input type="hidden" name="_token" value="t0k3n"><div class="nerror clear text-danger hide" role="alert" id="register_error"></div>
${box('firstname', 'name_first', 'First name', 'First name')}${box('lastname', 'name_last', 'Last name', 'Last name')}${box('email', 'username', 'Email', 'jane@example.com', 'email')}
<div class="card card-body p-2 text-center hide" id="noEmailExists"><div id="registration-cv-uploader" class="file_upload_holder styled_upload"><label for="cv_file_upload" class="btn btn-outline-secondary btn-block bg-white file_upload_label btn-default"><i class="fa fa-upload icon-upload" role="presentation"></i> Upload a CV to create your profile automatically</label><input id="cv_file_upload" class="form-control input-lg file_upload acc-hide" type="file" name="cv_file_upload" aria-describedby="cv_filename"></div><h3 class="h5">or upload your cv using</h3><div class="btn-group w-100"><button id="dropbox" type="button" class="btn btn-outline-secondary btn-social">Dropbox</button></div><span id="cv_filename" class="upload_filename"></span></div>
<div class="registration-terms"><div class="alert"><div role="group" aria-labelledby="options-label" class="opt_in_checkboxes"><span id="options-label" class="sr-only">Check all &amp; Check all recommended</span>${optIn('terms_and_conditions', 'Terms and Conditions', 'terms.php')}${optIn('cookie_policy', 'Cookie Policy', 'page.php?page=cookies')}${optIn('privacy_policy', 'Privacy Policy', 'privacy.php')}</div></div><button type="submit" class="btn btn-lg btn-block btn-primary" id="login-btn">Continue the application</button></div>
<a title="Forgot Password?" href="/members/?view=fp&amp;nojs=Y">Forgot Password?</a></form></div></div><div id="magic-links-actions"><a id="magic-links-btn" href="/members/?m=1" class="btn btn-block btn-lg btn-link-outline">Login with a Magic Link</a></div></div></div></div></div>`;
const LOGIN_JS = `
jQuery('#login-email').on('change', function () { // no-email-exist-check.js: "false" = there is an account
  jQuery.ajax({ url: '/members/register/username_check.php', type: 'GET', data: { username: jQuery(this).val() }, dataType: 'text', success: (r) => {
    if (r === 'false') { jQuery('#noEmailExists').addClass('hide').removeClass('show'); jQuery('#cv_filename').html(''); } else jQuery('#noEmailExists').addClass('show').removeClass('hide');
  } });
});
jQuery('#cv_file_upload').on('change', function () { const name = this.value.replace('fakepath', '...'); jQuery('#cv_filename').html(name ? jQuery('<div>').text(name).html() + '<button type="button" class="btn-close" aria-label="Reset selected upload file"></button>' : '').toggleClass('alert alert-success', !!name); });
jQuery('#cv_filename').on('click', '.btn-close', () => { jQuery('#cv_file_upload').val(''); jQuery('#cv_filename').html('').removeClass('alert alert-success'); });
window.__answers = () => { const f = new FormData(document.getElementById('login-form')), out = {}; for (const [k, v] of f) if (k !== '_token') out[k] = v instanceof File ? v.name : v; return out; };`;
/** @param known addresses that have an account already */
export const start = ({ job = 'Data Analyst', employer = 'Kestrel Housing', known = [] } = {}) => () => {
  const made = page({ employer, body: shell({ employer, main: intro(job, 1) + LOGIN }), js: LOGIN_JS });
  return { ...made, routes: { ...made.routes, '/members/register/username_check.php': (_, url) => ({ body: String(!known.includes(url.searchParams.get('username'))), type: 'text/html' }) } };
};

// ── Later steps ─────────────────────────────────────────────────────────────

export const input = (name, label, { type = 'text', cls = '', more = '' } = {}) => `<div class="form-group"><label for="${name}">${label}</label><input type="${type}" name="${name}" id="${name}" class="form-control ${cls}"${more}></div>`;
export const list = (name, label, options, { first = 'Please select', cls = '' } = {}) => `<div class="form-group"><label for="${name}">${label}</label><select name="${name}" id="${name}" class="form-control form-select ${cls}"><option value="">${first}</option>${options.map((o, i) => (Array.isArray(o) ? o : [i + 1, o])).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`;
const row = (n, text, inside) => `<fieldset class="question_row" data-q="${n}"><legend class="question_text">${text}</legend><div class="question_options">${inside}</div></fieldset>`;
export const radios = (n, text, options = ['Yes', 'No']) => row(n, text, options.map((o, i) => `<label class="radio" for="q_${n}_${i}"><input type="radio" name="q_${n}" id="q_${n}_${i}" value="${i + 1}"> ${o}</label>`).join(''));
export const choice = (n, text, options) => row(n, text, `<select name="q_${n}" id="q_${n}" aria-label="${text}" class="form-control form-select"><option value="">Please select an answer</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select>`);
export const words = (n, text, long) => row(n, text, long ? `<textarea name="q_${n}" id="q_${n}" aria-label="${text}" class="form-control"></textarea>` : `<input type="text" name="q_${n}" id="q_${n}" aria-label="${text}" class="form-control input_text">`);
export const day = (n, text) => row(n, text, `<input type="text" class="combo-date" name="q_${n}" id="q_${n}" value="" data-select-classes="tbp_combodate form-select">`);

/** combodate.js as fill-in_questionnaire.js starts it. `today` is fixed so that the page is the same every day. */
const COMBO = `
const today = new Date(2026, 11, 8), MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
jQuery('.combo-date').each(function () {
  const $el = jQuery(this), $w = jQuery('<span class="combodate"></span>').html(['day', 'month', 'year'].map((k) => '<select class="' + k + ' ' + $el.data('select-classes') + '" aria-label="' + k[0].toUpperCase() + k.slice(1) + '"></select>').join('&nbsp;'));
  const $d = $w.find('.day'), $m = $w.find('.month'), $y = $w.find('.year');
  const refill = ($c, items) => { const v = $c.val(); $c.empty(); for (const [a, b] of items) $c.append('<option value="' + a + '">' + b + '</option>'); $c.val(v); };
  const days = () => { const m = parseInt($m.val(), 10), y = parseInt($y.val(), 10), n = isNaN(m) || isNaN(y) ? 31 : new Date(y, m + 1, 0).getDate(); return Array.from({ length: n }, (_, i) => [i + 1, i + 1]); };
  refill($d, days()); refill($m, MONTHS.map((t, i) => [i, t])); refill($y, Array.from({ length: 151 }, (_, i) => [today.getFullYear() + 50 - i, today.getFullYear() + 50 - i]));
  const value = () => { const [d, m, y] = [$d, $m, $y].map((c) => parseInt(c.val(), 10)); return [d, m, y].some(isNaN) ? '' : y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  $w.on('change', 'select', (e) => { $el.val(value()).change(); if (jQuery(e.target).is('.month, .year')) refill($d, days()); });
  $el.hide().after($w);
  if ($el.val() === '') { $y.val(today.getFullYear()); $m.val(today.getMonth()); } // "Pre-select this year and month"
  $w.append('<div class="clearfix"></div>');
});`;
/** createIsoDatepicker() of app.js: the box shows "15 Mar 2027", a hidden box with the real name keeps 2027-03-15. */
const ISO = `
const DF = 'dd M yy', read = ($i, t) => { for (const f of [DF, 'dd/mm/yy', 'dd/mm/y']) try { return jQuery.datepicker.parseDate(f, t.trim()); } catch {} return null; };
jQuery('.iso-date').each(function () {
  const el = jQuery(this), iso = jQuery("<input type='hidden' name='" + el.attr('name') + "' value='' />");
  el.attr('name', 'display' + el.attr('name')).after(iso);
  el.datepicker({ altField: iso, altFormat: 'yy-mm-dd', changeMonth: true, changeYear: true, dateFormat: DF, yearRange: '-100:+10' });
  el.on('input', () => { const d = read(el, el.val()); iso.val(d ? jQuery.datepicker.formatDate('yy-mm-dd', d) : ''); });
  el.on('change', () => { const d = read(el, el.val()); if (d) el.val(jQuery.datepicker.formatDate(DF, d)); iso.val(d ? jQuery.datepicker.formatDate('yy-mm-dd', d) : ''); el.toggleClass('error', !d && !!el.val()); });
});`;
/** ofccp_us_fields.js: the list of states comes from the server after the country was chosen. */
const STATES = `
jQuery('select[name="address_country"]').on('change', function () {
  jQuery.ajax({ url: '/v2/sys/regions?country=' + this.value, dataType: 'json', success: ({ Result }) => {
    const $r = jQuery('#region').empty();
    if (Result.length) $r.append('<select name="address_region" id="state" class="bord required form-select"><option value="">Please select</option>' + Result.map((s) => '<option value="' + s.id + '">' + s.region + '</option>').join('') + '</select>');
    jQuery('.state-wrapper').toggle(!!Result.length);
  } });
});`;
const REGIONS = { 234: ['Alabama', 'Alaska', 'Arizona', 'California', 'Colorado', 'Florida', 'New York', 'Tennessee', 'Texas', 'Utah', 'Washington'] };

/** Answers: what the form would send; lists and radio buttons as the words the applicant sees. */
const SAYS = `
window.__answers = () => {
  const form = document.getElementById('FillQuestionnaireForm'), out = {};
  for (const e of form.elements) {
    if (!e.name || /^(?:display|formChanged)/.test(e.name)) continue;
    if (e.type === 'radio') { out[e.name] ??= ''; if (e.checked) out[e.name] = e.labels[0].textContent.trim(); }
    else if (e.type === 'checkbox') out[e.name] = e.checked ? 'ticked' : '';
    else if (e.localName === 'select') out[e.name] = e.value ? e.selectedOptions[0].text : '';
    else out[e.name] = e.value;
  }
  return out;
};`;
export const step = ({ employer = 'Kestrel Housing', job = 'Data Analyst', now = 3, heading = 'Application Questionnaire', form }) => () => {
  const has = (cls) => form.includes(cls);
  const main = `${intro(job, now)}<div class="stand-out-box v2"><h2>${heading}</h2><form id="FillQuestionnaireForm" class="validate-form" method="post" action="/members/modules/job/questionnaire.php"><input type="hidden" name="formChanged" id="formChanged" value="">${form}<div class="form-actions"><button type="button" class="btn" id="back-btn">Back</button> <button type="button" class="btn" id="save-questionnaire">Save and continue later</button> <button type="submit" class="btn btn-primary">Continue</button></div></form></div>`;
  const made = page({ employer, scripts: has('iso-date') ? ['jquery-ui-dist/jquery-ui.js'] : [], body: shell({ employer, main }), js: `${has('combo-date') ? COMBO : ''}${has('iso-date') ? ISO : ''}${has('address_country') ? STATES : ''}\njQuery('#FillQuestionnaireForm').change(() => jQuery('#formChanged').val('Y'));${SAYS}` });
  return { ...made, routes: { ...made.routes, '/v2/sys/regions': (_, url) => ({ body: JSON.stringify({ Result: (REGIONS[url.searchParams.get('country')] ?? []).map((region, i) => ({ id: i + 500, region })) }), type: 'application/json' }) } };
};
