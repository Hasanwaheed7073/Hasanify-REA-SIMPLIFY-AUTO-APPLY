/**
 * Jobylon's application form, emp.jobylon.com/applications/jobs/<id>/create/, as seen on three Swedish forms in December 2026:
 *   - one page, a Django form with crispy-forms' Bootstrap 2 markup, sent by a normal form post
 *   - the wrapper around everything carries the job's data as class names ("job-id-… department-id-… experience-id-2 function-id-65"; experience-id-2, -2 and -4 on the three forms)
 *   - phone: intl-tel-input; starts 300 ms after the page, with the country of the visitor's IP address and the dial code shown
 *     apart; a hidden input gets the full number on keyup, change and blur (the site loads version 26; here it is 29 with the same settings)
 *   - files are uploaded at once; the hidden text box behind the file input then holds the stored name
 *   - own questions: text, textarea, radio and checkbox groups; a question can depend on another one ([data-parent], opened by height)
 *   - a cookie window (role=dialog, aria-modal) covers the page and makes the form's wrapper inert until it is answered
 *
 *   jobylon({ job, company, questions: [{ key, label, type, options, required, parent: [key, value] }], geo: visitor's country, cookies, lang })
 *
 * Simulated / from memory: what happens after the upload, the English labels.
 */
import { libPage } from '../../harness/pages.mjs';
import { attach, inLanguage, press, write } from './_tools.mjs';

const TEXT = {
  sv: { person: 'Personlig information', first: 'Förnamn', last: 'Efternamn', email: 'Epost', phone: 'Telefonnummer', linkedin: 'LinkedIn-länk', message: 'Meddelande', cover: 'Personligt brev', other: 'Övrigt', send: 'Skicka', terms: 'Jag bekräftar att jag har läst <a href="#modal-applicantterms">följande information</a> om behandling av personuppgifter', title: (job, co) => `Sök jobbet ${job} hos ${co} | Jobylon`, connect: 'Koppla till LinkedIn', cookies: ['Vi använder cookies', 'Acceptera alla', 'Endast nödvändiga', 'Inställningar'] },
  en: { person: 'Personal information', first: 'First name', last: 'Last name', email: 'Email', phone: 'Phone number', linkedin: 'LinkedIn link', message: 'Message', cover: 'Cover letter', other: 'Other', send: 'Send', terms: 'I confirm that I have read <a href="#modal-applicantterms">the following information</a> on the processing of personal data', title: (job, co) => `Apply to ${job} at ${co} | Jobylon`, connect: 'Connect to LinkedIn', cookies: ['We use cookies', 'Accept all', 'Only necessary', 'Settings'] },
};
const star = (on) => (on ? '<span class="asteriskField">*</span>' : '');
const row = (id, label, input, on, target = `id_${id}`) => `<div id="div_id_${id}" class="control-group"> <label for="${target}" class="control-label ${on ? 'requiredField' : ''}"> ${label}${star(on)} </label> <div class="controls"> ${input} </div></div>`;
const file = (id, label, on) => row(id, label, `<span id="js-id_${id}_filename"></span><div id="js-id_${id}_progress" class="progress-bar"><span></span></div><input type="file" name="${id}-fileinput" id="id_${id}_fileinput" onchange="window.JBL.aws.s3_upload(this)" accept=".doc,.docx,.odt,.pages,.pdf,.rtf,.txt" title=""${on ? ' aria-required="true"' : ''}><input type="text" name="${id}" maxlength="100" class="hidden"${on ? ' required' : ''} id="id_${id}">`, on, `id_${id}_fileinput`);

function question({ key, label, type = 'text', options = [], required, parent }, i) {
  const id = `job_question_90${41000 + i * 3}_${i}`, on = required !== false, need = on ? ' required aria-required="true"' : '';
  const group = () => `<fieldset id="div_id_${id}" class="control-group"> <legend class="control-label ${on ? 'requiredField' : ''}"> ${label}${star(on)} </legend> <div class="controls" placeholder="" role="${type === 'radio' ? 'radiogroup' : 'group'}">${options.map((o, n) => `<label for="id_${id}_${n}" class="${type}"> <input type="${type}" name="${id}" id="id_${id}_${n}" value="${o}"${need} placeholder=""> ${o} </label>`).join('')}<div id="parsley-error-${id}"></div></div></fieldset>`;
  const html = options.length ? group() : row(id, label, type === 'textarea' ? `<textarea name="${id}" cols="40" rows="3" placeholder="" class="textarea"${on ? ' required' : ''} id="id_${id}"></textarea>` : `<input type="text" name="${id}" placeholder="" class="textinput textInput"${on ? ' required' : ''} id="id_${id}">`, on);
  return { key, id, html, parent };
}

const SCRIPT = String.raw`
window.JBL = { aws: { s3_upload(input) {
  const id = input.id.replace('_fileinput', ''), file = input.files[0];
  if (!file) return;
  document.getElementById('js-' + id + '_progress').className = 'progress-bar active';
  setTimeout(() => { document.getElementById(id).value = 'applications/7f3a/' + file.name; document.getElementById('js-' + id + '_filename').textContent = file.name; }, 500);
} } };
$(document).ready(() => {
  const input = document.querySelector('.js-phone_number'), target = document.getElementById(input.dataset.targetId);
  let plugin;
  setTimeout(() => { plugin = window.intlTelInput(input, { initialCountryLookup: () => Promise.resolve(GEO), countryNameLocale: document.documentElement.lang, numberDisplayFormat: 'INTERNATIONAL', separateDialCode: true, strictMode: false, formatAsYouType: true }); if (target.value) plugin.setNumber(target.value); }, 300);
  const update = () => { target.value = plugin.getNumber() || input.value; };
  $(input).on('blur', update).on('change', update).on('keyup', update);
});
// questions that depend on another one (the site's own script, shortened)
const inputs = 'input, select, textarea';
const hide = (node) => { node.style.height = node.scrollHeight + 'px'; requestAnimationFrame(() => { node.style.height = '0px'; }); node.querySelectorAll(inputs).forEach((el) => { if (/checkbox|radio/.test(el.type)) el.checked = false; else el.value = ''; }); const first = node.querySelector('[name]'); document.querySelectorAll('[data-parent="' + first.name + '"]').forEach(hide); };
const show = (node) => { node.style.height = '0px'; requestAnimationFrame(() => { node.style.height = node.scrollHeight + 'px'; }); node.addEventListener('transitionend', () => { if (node.style.height !== '0px') node.style.height = 'auto'; }, { once: true }); };
document.addEventListener('change', (e) => {
  if (!e.target.closest('.js-parent-question') || !e.target.name) return;
  const chosen = [...document.getElementsByName(e.target.name)].filter((x) => !/checkbox|radio/.test(x.type) || x.checked).map((x) => x.value);
  document.querySelectorAll('[data-parent="' + e.target.name + '"]').forEach((n) => (chosen.includes(n.dataset.triggerValue) ? show(n) : hide(n)));
});
document.querySelectorAll('#jbl_cookie_consent .cc_btn').forEach((b) => b.addEventListener('click', () => { document.querySelector('.jbl-wrapper').removeAttribute('inert'); document.getElementById('jbl_cookie_consent').innerHTML = '<button title="Manage cookie preferences" class="cc_pointer-events-auto cc_fixed cc_h-6 cc_w-6"></button>'; }));
window.__answers = () => {
  const out = {};
  for (const [k, v] of new FormData(document.querySelector('.jbl-form form'))) if (typeof v === 'string' && !/^(csrf|job$)/.test(k)) { const key = KEYS[k] ?? k; out[key] = key in out ? [].concat(out[key], v) : v; }
  return out;
};`;
const CSS = `.hidden{display:none!important}.control-group{margin:12px 0;border:0;padding:0}.jbl-form-box{max-width:640px;margin:auto}.controls label{display:block}.controls>input[type=text],.controls>input[type=email],.controls>input[type=url],textarea,.iti{width:360px}
  .js-child-question{overflow:hidden;height:0;transition:height .2s}.cc_shade{position:fixed;inset:0;z-index:1100;background:#040608d9;opacity:.7}.cc_box{position:fixed;bottom:4rem;left:50%;transform:translateX(-50%);z-index:1200;background:#fff;padding:2rem;width:70%}.cc_fixed.cc_h-6{position:fixed;bottom:30px;right:30px;width:24px;height:24px}`;

export function jobylon({ job = 'Dataanalytiker till Göteborg', company = 'Fjällvind Energi AB', questions = [], geo = 'se', cookies = false, lang = 'sv', id = 900417 } = {}) {
  const t = TEXT[lang], own = questions.map(question), name = (key) => own.find((q) => q.key === key)?.id;
  const parents = new Set(questions.flatMap((q) => (q.parent ? [q.parent[0]] : [])));
  const [head, all, needed, more] = t.cookies;
  return () => inLanguage(libPage({
    title: t.title(job, company), css: ['intl-tel-input/dist/css/intlTelInput-no-assets.css'], head: `<style>${CSS}</style><script>addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });</script>`,
    scripts: ['jquery/dist/jquery.js', 'intl-tel-input/dist/js/intlTelInputWithUtils.js'],
    body: `<div class="jbl-wrapper job-id-${id} job-lang-${lang} department-id-4796 experience-id-2 function-id-65"${cookies ? ' inert="true"' : ''}> <div class="jbl-main-top application-page rmv-margin"> <div class="company-logo mbl"></div> <p class="lead"> <a href="/jobs/${id}-arbete/">${job}</a> <span class="placeholder">, ${company}</span> </p> </div>
<div class="jbl-form application-form-external"> <div class="container-fluid"> <div class="row-fluid"> <div class="span8 offset2"> <div class="alert jbl-alert"> <a href="/applications/jobs/${id}/linkedin/" class="btn btn-social-linkedin js-linkedin-apply">${t.connect}</a> </div> </div> </div> <div class="row-fluid"> <div class="span8 offset2"> <div class="jbl-form-box jbl-form-horizontal form-horizontal">
<form action="." method="post" novalidate class="ng-pristine ng-valid"> <input type="hidden" name="csrfmiddlewaretoken" value="x1"> <fieldset> <legend>${t.person}</legend>
${row('first_name', t.first, '<input type="text" name="first_name" maxlength="50" required autocomplete="given-name" class="textinput textInput" id="id_first_name">', true)}
${row('last_name', t.last, '<input type="text" name="last_name" maxlength="50" required autocomplete="family-name" class="textinput textInput" id="id_last_name">', true)}
${row('email', t.email, '<input type="email" name="email" maxlength="254" required autocomplete="email" class="emailinput" id="id_email">', true)}
${row('phone_number', t.phone, '<input class="js-phone_number" id="id_phone_number" maxlength="128" type="tel" autocomplete="tel-national" data-target-id="id_phone_number_hidden"><input type="hidden" name="phone_number" maxlength="128" class="phonenumberwidget" required id="id_phone_number_hidden">', true)}
${row('ln_url', t.linkedin, '<input type="url" name="ln_url" maxlength="200" placeholder="https://www.linkedin.com/in/XXX" class="urlinput" id="id_ln_url">')}
${row('message', t.message, '<textarea name="message" cols="40" rows="5" class="textarea" id="id_message"></textarea>')}
${file('cv', 'CV', true)}${file('cover_letter', t.cover)}${file('other_1', t.other)}<input type="hidden" name="job" value="${id}"> </fieldset>
<fieldset class="questionnaire questionnaire-application "> ${own.map((q) => (q.parent ? `<div class="js-child-question" data-parent="${name(q.parent[0])}" data-trigger-value="${q.parent[1]}" data-trigger-operator="exact"> ${q.html} </div>` : `<div${parents.has(q.key) ? ' class="js-parent-question"' : ''}> ${q.html} </div>`)).join('')} </fieldset>
<fieldset> <div id="div_id_terms" class="control-group"> <div class="controls"> <label for="id_terms" class="checkbox requiredField"> <input type="checkbox" name="terms" class="checkboxinput" required id="id_terms"> ${t.terms}${star(true)} </label> </div> </div> </fieldset>
<input type="submit" name="submit" value="${t.send}" class="btn btn-primary cbtn-block btn-success" id="submit-id-submit"> </form></div></div></div></div></div></div><div class="external-footer"><p class="mbm">Powered by</p><a href="https://www.jobylon.com/" target="_blank" rel="noopener">Jobylon</a></div>
<div id="jbl_cookie_consent" class="cc_preflight">${cookies ? `<div class="cc_pointer-events-auto cc_h-screen cc_w-screen"><div class="cc_shade"></div><div role="dialog" aria-modal="true" class="cc_box"><h1 class="cc_text-2xl cc_font-bold">${head}</h1><p class="cc_mt-2 cc_text-lg">…</p><button class="cc_btn cc_btn-primary">${all}</button><button class="cc_btn cc_btn-primary">${needed}</button><button class="cc_btn cc_btn-secondary">${more}</button></div></div>` : ''}</div>`,
    js: `const GEO = '${geo}', KEYS = ${JSON.stringify(Object.fromEntries(own.map((q) => [q.id, q.key])))};${SCRIPT}`,
  }), lang);
}

export const ME = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_number: '+15125550143', ln_url: 'https://www.linkedin.com/in/jordan-testwell-example', cv: /Jordan_Testwell_Resume\.pdf$/ };
const box = (page, key) => page.evaluate((k) => { for (const [name, v] of Object.entries(KEYS)) if (v === k) return `[name="${name}"]`; }, key);
export const answer = async (page, key, text) => write(page, await box(page, key), text);
export const pick = async (page, key, option) => { const css = await box(page, key); await press(page, `label:has(${css})`, option); };
/** Another country for the number: the flag opens a list with a search box (typing "+" in the number box does the same). */
export async function dial(page, name) {
  await page.click('.iti__selected-country');
  await page.waitForSelector('.iti__country', { visible: true });
  await page.keyboard.type(name);
  await page.waitForFunction((n) => document.querySelector('.iti__country.iti__highlight')?.textContent.trim().startsWith(n), { timeout: 3000 }, name);
  await page.keyboard.press('Enter');
}
export async function person(page) {
  await page.waitForSelector('.iti__selected-dial-code');
  await write(page, '#id_first_name', 'Jordan');
  await write(page, '#id_last_name', 'Testwell');
  await write(page, '#id_email', 'jordan.testwell@example.com');
  if (!/^\+1$/.test(await page.$eval('.iti__selected-dial-code', (e) => e.textContent))) await dial(page, 'USA');
  await write(page, '#id_phone_number', '5125550143');
  await write(page, '#id_ln_url', 'https://www.linkedin.com/in/jordan-testwell-example');
  await attach(page, '#id_cv_fileinput');
  await page.waitForFunction(() => document.getElementById('id_cv').value, { timeout: 4000 });
}
