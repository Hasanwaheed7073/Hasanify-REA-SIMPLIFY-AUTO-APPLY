/**
 * Workstream (www.workstream.us/j/<code>/<brand>/<place>-<nr>/<job>-<code>/apply): the application page of restaurants and shops.
 * Rebuilt from the live DOM of three applications and from the site's own page-applicant.js (Dec 2026): server-made HTML with jQuery.
 *  - Labels stand beside their boxes without being tied to them; "required" is only a class. Every question carries a hidden
 *    "This is a mandatory field." below it.
 *  - Before the form comes a card that offers the site's app: "Get app download link", with a phone box of its own.
 *  - Phone: the old intl-tel-input; the site strips everything but digits on `input` and reads the number with the chosen country when sending.
 *  - Resume: FilePond 4. It empties its file box a moment after a file was chosen, uploads by itself and keeps the number of the
 *    upload in a hidden field.
 *  - The job's name stands in "Apply for <job> in <place>" and in the last links of the trail; the page title is
 *    "<brand> - <place> - <job> | Apply"; the app card has a heading of its own.
 */
import { libPage } from '../../harness/pages.mjs';
import { retype, write } from '../fountain/_tools.mjs';

const N = (id, multi) => `position_application[candidate_info][${id}][answer]${multi ? '[]' : ''}`;
const group = (label, inner, { id, required = true } = {}) => `<div class="form-group no-flex"><label class="label-ws ${id ? 'question-title ' : ''}pre-line lh-copy${required ? ' label-required' : ''}"${id ? ` for="${id}"` : ''}>${label}</label>${inner}<div class="error-message">This is a mandatory field.</div></div>`;
const choice = (q, type) => q.options.map((o) => `<div class="mb10px"><label for="${q.id} - ${o}"><input class="mr7px" type="${type}" name="${N(q.id, type === 'checkbox')}" id="${q.id} - ${o}" value="${o}"> ${o}</label></div>`).join('');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], PARTS = ['Morning', 'Afternoon', 'Evening'];
const TYPES = {
  radio: (q) => choice(q, 'radio'), checks: (q) => choice(q, 'checkbox'),
  text: (q) => `<input class="form-control" id="${q.id}" type="text" name="${N(q.id)}">`, area: (q) => `<textarea class="form-control" id="${q.id}" rows="5" name="${N(q.id)}"></textarea>`,
  shifts: (q) => `<div class="flex ws-time-slot-picker">${DAYS.map((d) => `<div class="flex ws-time-slot-picker-day"><div class="flex flex-column"><span class="sb mb20px day-title tc">${d.slice(0, 3)}</span>${PARTS.map((p) => { const id = `position_application[candidate_info][${q.id}][answer][][${d}][${p}]`; return `<div class="flex ws-time-slot"><input class="ws-time-slot-${d.toLowerCase()}-${p.toLowerCase()}" type="checkbox" id="${id}" name="${N(q.id, true)}" value="${d.toLowerCase()}.${p.toLowerCase()}"><label for="${id}"><div class="icon"> </div></label></div>`; }).join('')}</div></div>`).join('')}</div>`,
};
/** questions: [{ key, id, type, text, options, required }] or { key, smart: id, text } (the site's own yes/no screening) */
const question = (q) => (q.smart
  ? group(q.text, `<div class="form-control-ws">${['Yes', 'No'].map((o) => `<label class="radio-label"><input class="smartscreen_question" type="radio" name="position_application[smart_screening][${q.smart}]" value="${o.toLowerCase()}"> ${o}</label>`).join('')}</div>`)
  : group(q.text, TYPES[q.type](q), { id: q.id, required: q.required !== false }));

const CARD = `<div class="job-page-app-desktop-card" id="job-page-app-desktop-card" role="complementary" aria-labelledby="job-page-app-desktop-card-title"><button class="job-page-app-desktop-card__chip" type="button" aria-label="Download Workstream app" aria-expanded="true"></button><div class="job-page-app-desktop-card__wrap" aria-hidden="false">
<button class="job-page-app-desktop-card__dismiss" type="button" aria-label="Dismiss">×</button><h2 class="job-page-app-desktop-card__title" id="job-page-app-desktop-card-title">Download Workstream app</h2><p class="job-page-app-desktop-card__subtitle">Get your link via SMS for faster job applications.</p>
<div class="job-page-app-desktop-card__sms"><div class="job-page-app-desktop-card__sms-heading"><span class="job-page-app-desktop-card__sms-icon" aria-hidden="true">📱</span><span class="job-page-app-desktop-card__sms-heading-text">Get app download link</span></div><label class="job-page-app-desktop-card__sr-only" for="job-page-app-desktop-phone">Phone number</label>
<div class="job-page-app-desktop-card__telcombo"><div class="job-page-app-desktop-card__telcc" aria-hidden="true"><span>(+1)</span></div><input class="job-page-app-desktop-card__phone-input js-job-page-app-phone" id="job-page-app-desktop-phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" placeholder="(555) 123-4567"></div></div>
<button class="job-page-app-desktop-card__send-btn js-job-page-app-send-sms" type="button">Get the link</button></div></div>`;

export const at = (brand, place, job) => `https://www.workstream.us/j/ef9df85e/${brand}/${place}/${job}/apply?locale=en`;

export function apply({ brand, place, job, questions = [], resume = 'Upload resume (Optional)', card = true, url }) {
  const home = url.split('/').slice(0, 6).join('/'), crumb = (name, href) => `<li class="breadcrumb-item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">${href ? `<a class="no-underline" href="${href}" itemprop="item"><span itemprop="name">${name}</span></a>` : `<span itemprop="name">${name}</span>`}</li>`;
  const keys = Object.fromEntries([['position_application[first_name]', 'first_name'], ['position_application[last_name]', 'last_name'], ['position_application[email]', 'email'], ['position_application[application_attachment_asset_ids][Upload Resume]', 'resume'],
    ...questions.map((q) => [q.smart ? `position_application[smart_screening][${q.smart}]` : N(q.id, ['checks', 'shifts'].includes(q.type)), q.key])]);
  return libPage({
    title: `${brand} - #1731 ${place} - ${job} | Apply`, scripts: ['jquery/dist/jquery.min.js'], head: `<meta name="robots" content="noindex">${CSS}`,
    body: `<div class="header h57px"><div class="corporate-header"><a class="no-underline" href="${home}?locale=en"><span>${brand}</span></a></div></div>${card ? CARD : ''}
<div class="body-wrapper no-banner-sm"><div class="organization-images without-images mobile-mini masked"><div class="h1 px10px organization-title">${brand} Careers and Jobs</div></div><div class="body-card corporate-body-card organization-position-apply"><div class="content-wrapper"><div class="company-details">
<ol class="breadcrumbs" itemscope itemtype="https://schema.org/BreadcrumbList">${crumb(`${brand} Careers`, home)}${crumb(place, '#')}${crumb(job, '#')}${crumb('Apply')}</ol><h1 class="company-name fz22px b black inline">Apply for ${job} in ${place}</h1></div></div>
<div class="js-result-success dn"><div class="verify-result"><p class="verify-title">Your application has been submitted.</p><p class="verify-text">Thank you</p></div></div>
<div class="js-application-content"><p class="submit-title">Submit your application</p><form class="application-form" enctype="multipart/form-data">
${group('First name', '<div class="form-control-ws"><input type="text" name="position_application[first_name]"></div>')}${group('Last name', '<div class="form-control-ws"><input type="text" name="position_application[last_name]"></div>')}${group('Email', '<div class="form-control-ws"><input type="email" name="position_application[email]"></div>')}
${group('Phone number (Mobile preferred)', `<div class="form-control-ws"><div class="intl-tel-input allow-dropdown"><div class="flag-container"><div class="selected-flag" tabindex="0" title="United States: +1"><div class="iti-flag us"></div><div class="iti-arrow"></div></div><ul class="country-list hide">${[['us', 'United States', 1], ['sg', 'Singapore', 65], ['ca', 'Canada', 1], ['mx', 'Mexico', 52]].map(([c, n, d]) => `<li class="country" data-dial-code="${d}" data-country-code="${c}"><div class="flag-box"><div class="iti-flag ${c}"></div></div><span class="country-name">${n}</span><span class="dial-code">+${d}</span></li>`).join('')}</ul></div><input class="js-phone" type="tel" name="position_application[phone]" autocomplete="off"></div></div>`)}
<input type="hidden" name="position_application[region_number]">${questions.filter((q) => !q.smart).map(question).join('')}
<div class="form-group no-flex attachment-form-group"><label class="label-ws question-title lh-copy pre-line" for="2417765">${resume}</label><div class="filepond--root filepond--hopper"><input class="filepond--browser" type="file" id="filepond--browser-ll" name="position_application[application_attachment_asset_ids][Upload Resume]" aria-controls="filepond--assistant-ll" aria-labelledby="filepond--drop-label-ll"><div class="filepond--drop-label"><label for="filepond--browser-ll" id="filepond--drop-label-ll" aria-hidden="true">Choose file</label></div><div class="filepond--list-scroller"><ul class="filepond--list" role="list"></ul></div><span class="filepond--assistant" id="filepond--assistant-ll" role="status" aria-live="polite"></span><fieldset class="filepond--data"></fieldset></div></div>
${questions.filter((q) => q.smart).map(question).join('')}
<div class="mb20px mt50px tc"><button class="btn organization-apply-btn js-submit" type="submit">Submit application</button></div><p class="fz12px">By submitting your application you authorize us to share your information with the Company posting the position. You will receive a SMS confirmation message and one message per change in application status.</p></form></div></div></div>`,
    js: `${JS}\nconst KEYS = ${JSON.stringify(keys)}, ALL = ${JSON.stringify(questions.map((q) => q.key))};`,
  });
}

const CSS = `<style>.dn,.hide,.error-message{display:none}.form-group{margin:14px 0;max-width:640px}.label-required::after{content:" *";color:#c00}.label-ws{display:block}.ws-time-slot-picker{display:flex;gap:14px}.ws-time-slot{position:relative;height:30px}.ws-time-slot input{position:absolute;opacity:0;width:1px;height:1px}.ws-time-slot label{display:block;width:24px;height:24px;border:1px solid #999}.ws-time-slot input:checked+label{background:#36c}
.job-page-app-desktop-card{position:fixed;right:10px;bottom:10px;width:250px;background:#fff;border:1px solid #bbb;padding:10px;z-index:5}.job-page-app-desktop-card__sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.job-page-app-desktop-card__telcombo{display:flex}.filepond--root{position:relative;height:60px;background:#eee;max-width:420px;overflow:hidden}.filepond--browser{position:absolute;left:1em;top:1.75em;width:calc(100% - 2em);opacity:0;font-size:0;margin:0;padding:0}.filepond--drop-label{text-align:center}.filepond--data{position:absolute;width:0;height:0;border:0;padding:0;margin:0;visibility:hidden}.organization-title{font-size:2em}</style>`;

const JS = `
const form = document.querySelector('.application-form'), phone = form.querySelector('.js-phone');
let land = { iso: 'us', dial: '1' };
$(document).on('input', '.js-phone', function () { this.value = this.value.replace(/[^0-9]/g, ''); }); // the site's own line
$('.selected-flag').on('click', () => $('.country-list').toggleClass('hide'));
$('.country-list .country').on('click', function () { land = { iso: $(this).data('country-code'), dial: String($(this).data('dial-code')) }; $('.selected-flag').attr('title', $(this).text()); $('.country-list').addClass('hide'); });
/** What is sent: the national number, or '' when it is no number of that country. */
const number = () => { let d = phone.value.replace(/[^0-9]/g, ''); if (land.dial === '1' && d.length === 11 && d[0] === '1') d = d.slice(1); return land.dial === '1' ? (/^[2-9][0-9]{9}$/.test(d) ? d : '') : d; };
$('.js-job-page-app-phone').on('input blur', function () { const d = this.value.replace(/[^0-9]/g, '').slice(0, 10); this.value = d.length < 4 ? d : d.length < 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); });
$('.js-job-page-app-send-sms').on('click', () => { window.__appLinkSent = true; });
const pond = form.querySelector('.filepond--root'), browse = pond.querySelector('.filepond--browser'); let uploads = 0;
browse.addEventListener('change', (e) => { if (!e.target.value) return; const file = e.target.files[0]; setTimeout(() => { // FilePond 4: takes the file, then empties its box
  browse.value = ''; const id = 'a' + ++uploads; pond.querySelector('.filepond--data').innerHTML = ''; pond.querySelector('.filepond--drop-label').style.opacity = 0;
  pond.querySelector('.filepond--list').innerHTML = '<li class="filepond--item" id="filepond--item-' + id + '" data-filepond-item-state="processing"><fieldset class="filepond--file-wrapper"><legend></legend><div class="filepond--file"><button class="filepond--file-action-button filepond--action-remove-item" type="button" data-align="left"><span>Remove</span></button><div class="filepond--file-info"><span class="filepond--file-info-main" aria-hidden="true"></span><span class="filepond--file-info-sub">1 KB</span></div><div class="filepond--file-status"><span class="filepond--file-status-main">Uploading</span></div></div></fieldset></li>';
  const li = pond.querySelector('.filepond--item'); li.querySelector('legend').textContent = file.name; li.querySelector('.filepond--file-info-main').textContent = file.name;
  li.querySelector('button').onclick = () => { li.remove(); pond.querySelector('.filepond--data').innerHTML = ''; pond.querySelector('.filepond--drop-label').style.opacity = 1; };
  setTimeout(() => { if (!li.isConnected) return; li.dataset.filepondItemState = 'processing-complete'; li.querySelector('.filepond--file-status-main').textContent = 'Upload complete'; const h = document.createElement('input'); h.type = 'hidden'; h.name = browse.name; h.value = file.name; pond.querySelector('.filepond--data').append(h); }, 500);
}, 250); });
window.__uploads = () => uploads;
form.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
window.__answers = () => {
  const out = Object.fromEntries(ALL.map((k) => [k, ''])), many = {};
  for (const [k, v] of new FormData(form)) { const key = KEYS[k]; if (!key || (v instanceof File && !v.name)) continue; const text = v instanceof File ? '' : v; if (k.endsWith('[]')) (many[key] ||= []).push(text); else if (text) out[key] = text; }
  return { ...out, ...many, phone: number(), app_phone: $('.js-job-page-app-phone').val() ?? '' };
};`;

export const BASIC_ANSWERS = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143' };
/** By hand. choose: { question id or smart id: option } */
export async function byHand(page, choose = {}, file) {
  for (const [k, v] of Object.entries({ first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143' })) await write(page, `[name="position_application[${k}]"]`, v);
  for (const [id, v] of Object.entries(choose)) await page.click(`[id="${id} - ${v}"], [name="position_application[smart_screening][${id}]"][value="${v}"]`);
  if (file) await (await page.$('.filepond--browser')).uploadFile(file);
}
export { retype };
