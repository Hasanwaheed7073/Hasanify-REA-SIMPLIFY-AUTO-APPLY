import { htmlPage } from '../../harness/pages.mjs';

/**
 * Comeet / Spark Hire Recruit (www.comeet.com/jobs/<company>/<uid>/<slug>/<position>).
 * The posting is on www.comeet.com; the application form is an iframe from
 * www.comeet.co. Markup, names and behaviour follow live pages and the site's
 * public templates (applyform.html, questionnaire.html, careers.js):
 *  - the phone box is intl-tel-input 25 with a separate dial code. The server
 *    guesses the visitor's country; the number that is sent is that country's
 *    dial code followed by what is in the box;
 *  - every employer question sits in its own <fieldset><legend>; there are text
 *    boxes, long text boxes, radio lists, tick lists and drop-downs. A drop-down
 *    is a link ("Choose") with a list of links behind it, no form control.
 * The real page runs AngularJS; this one keeps the same state with plain
 * listeners (text: "input", radio and tick boxes: "change", options: "click").
 * Simplified: 9 countries, no LinkedIn button, no reCAPTCHA, texts shortened.
 */
const star = '<span class="required-asterisk">*</span>';
const group = (cls, id, text, required, control) => `<div class="form-group field-${cls}"><label for="${id}" class="control-label left col-xs-12 col-sm-3"> ${text} ${required ? star : ''} </label><div class="col-xs-12 col-sm-9">${control}</div></div>`;
const input = (id, name, model, label, attrs = '') => `<input type="text" id="${id}" class="form-control focusHighlight" ng-model="${model}" name="${name}" aria-label="${label}" ${attrs}>`;
const file = (id, model, label, required) => `<input id="${id}" type="file" class="inputFiles focusHighlight" ng-model="${model}" name="${id}" ${required ? 'required' : ''} aria-label="Attach ${label}" autocomplete="off"><label class="clickableLink" for="${id}">Attach ${label}</label><div id="field-${id}-aria-desc"></div>`;

const COUNTRIES = [['Canada', 'ca', '1'], ['Germany', 'de', '49'], ['India', 'in', '91'], ['Ireland', 'ie', '353'], ['Israel', 'il', '972'], ['Portugal', 'pt', '351'], ['United Arab Emirates', 'ae', '971'], ['United Kingdom', 'gb', '44'], ['United States', 'us', '1']];
const PHONE = `<div class="iti iti--allow-dropdown iti--show-flags iti--inline-dropdown"><div class="iti__country-container"><button type="button" class="iti__selected-country" aria-expanded="false" aria-label="Selected country" aria-haspopup="true" aria-controls="iti-0__dropdown-content" role="combobox"><div class="iti__selected-country-primary"><div class="iti__flag"><span class="iti__a11y-text"></span></div><div class="iti__arrow" aria-hidden="true"></div></div><div class="iti__selected-dial-code"></div></button>
  <div id="iti-0__dropdown-content" class="iti__dropdown-content iti__hide"><input type="text" class="iti__search-input" placeholder="Search" role="combobox" aria-expanded="true" aria-label="Search" aria-controls="iti-0__country-listbox" aria-autocomplete="list" autocomplete="off"><span class="iti__a11y-text">${COUNTRIES.length} results found</span>
  <ul class="iti__country-list" id="iti-0__country-listbox" role="listbox" aria-label="List of countries">${COUNTRIES.map(([n, iso, dial], i) => `<li id="iti-0__item-${iso}" class="iti__country" tabindex="-1" role="option" data-dial-code="${dial}" data-country-code="${iso}" aria-selected="false"><div class="iti__flag iti__${iso}"></div><span class="iti__country-name">${n}</span><span class="iti__dial-code">+${dial}</span></li>`).join('')}</ul></div></div>
  <input type="tel" id="inputTel" class="form-control focusHighlight iti__tel-input" ng-model="candidate.phone" name="phone" minlength="7" maxlength="20" aria-describedby="field-phone-aria-desc" aria-label="Phone" autocomplete="tel" required></div>`;

/** A question of the employer's questionnaire. type: text, long, radio, tick or menu. */
function question(key, { title, type, options = [], required, explanation = '' }, n) {
  const id = (i) => `6685_17${n}_18${i}`;
  const choice = (kind, name) => `<ul class="options">${options.map((o, i) => `<li class="clear clearAfter styled-form-component"><input class="checkbox focusHighlight" type="${kind}" id="${id(i)}" name="${name(i)}" data-key="${key}" data-option="${o}" ${required ? 'required' : ''}><label class="checkboxLabel ellipsis" for="${id(i)}"><span class="fa-stack checkbox"></span><span class="option-title">${o}</span></label></li>`).join('')}</ul>`;
  const control = {
    text: () => `<input type="text" class="form-control focusHighlight" ng-model="question.freeTextAnswer" name="${title}" id="${title}" data-key="${key}">`,
    long: () => `<textarea class="form-control question-title-input focusHighlight" ng-model="question.freeTextAnswer" name="${title}" id="${title}" data-key="${key}"></textarea>`,
    radio: () => choice('radio', () => `q6685_17${n}`),
    tick: () => choice('checkbox', (i) => `q6685_17${n}_${i}`),
    menu: () => `<div class="dropdown left"><label><a class="dropdown-toggle focusHighlight" href="" name="${title}" id="${title}" aria-label="Choose answer for ${title}" aria-haspopup="true" aria-expanded="false"><span>Choose</span> &nbsp;<i class="fa fa-caret-down lightText"></i></a></label><ul class="dropdown-menu" data-key="${key}">${options.map((o) => `<li><a href="" class="notBranded"><div class="option-title">${o}</div></a></li>`).join('')}</ul></div>`,
  }[type]();
  return `<li class="question"><fieldset class="fieldset"><div class="question-header"><legend class="question-title"> ${title} ${required ? star : ''} </legend>${explanation && `<div class="question-description userDesignedContent mediumText">${explanation}</div>`}</div><div>${control}</div></fieldset></li>`;
}

const SCRIPT = (country, keys) => `
const state = { phone: '' }, $ = (s) => document.querySelector(s);
const track = (sel, key) => { $(sel).addEventListener('input', (e) => { state[key] = e.target.value; }); };
track('#inputFirstName', 'firstName'); track('#inputLastName', 'lastName'); track('#inputEmail', 'email'); track('#inputLink', 'website'); track('#inputNote', 'note');
for (const id of ['cv', 'coverLetter', 'portfolio']) $('#' + id).addEventListener('change', (e) => { state[id] = e.target.files[0]?.name ?? ''; $('#field-' + id + '-aria-desc').textContent = state[id]; });

// intl-tel-input 25, separateDialCode: true
const items = [...document.querySelectorAll('.iti__country')], tel = $('#inputTel'), button = $('.iti__selected-country'), panel = $('.iti__dropdown-content');
let current = null;
const digits = (s) => s.replace(/\\D/g, '');
const setCountry = (li) => { current = li; const n = li.querySelector('.iti__country-name').textContent, d = '+' + li.dataset.dialCode; button.title = n; button.querySelector('.iti__a11y-text').textContent = n + ' ' + d; button.querySelector('.iti__selected-dial-code').textContent = d; for (const i of items) i.setAttribute('aria-selected', String(i === li)); };
const open = (on) => { panel.classList.toggle('iti__hide', !on); button.setAttribute('aria-expanded', String(on)); if (on) $('.iti__search-input').focus(); };
/** A number that starts with "+" decides the country itself. */
const fromNumber = () => { if (!tel.value.trim().startsWith('+')) return; const d = digits(tel.value); const hit = items.filter((i) => d.startsWith(i.dataset.dialCode)).sort((a, b) => b.dataset.dialCode.length - a.dataset.dialCode.length || (b.dataset.countryCode === 'us') - (a.dataset.countryCode === 'us'))[0]; if (hit && !(current && d.startsWith(current.dataset.dialCode))) setCountry(hit); };
const number = () => (tel.value.trim().startsWith('+') ? '+' + digits(tel.value) : digits(tel.value) ? '+' + current.dataset.dialCode + digits(tel.value) : '');
const sync = () => { state.phone = number(); };
tel.addEventListener('input', () => { fromNumber(); sync(); });
tel.addEventListener('blur', () => { if (tel.value.trim().startsWith('+')) tel.value = digits(tel.value).slice(current.dataset.dialCode.length); sync(); });
button.addEventListener('click', () => open(panel.classList.contains('iti__hide')));
$('.iti__search-input').addEventListener('input', (e) => { for (const i of items) i.hidden = !i.textContent.toLowerCase().includes(e.target.value.toLowerCase()); });
for (const li of items) li.addEventListener('click', () => { setCountry(li); open(false); tel.focus(); sync(); });
document.addEventListener('click', (e) => { if (!e.target.closest('.iti__country-container')) open(false); });
setCountry(items.find((i) => i.dataset.countryCode === '${country}'));

for (const el of document.querySelectorAll('[ng-model="question.freeTextAnswer"]')) el.addEventListener('input', () => { state[el.dataset.key] = el.value; });
for (const el of document.querySelectorAll('.options input')) el.addEventListener('change', () => { state[el.dataset.key] = [...document.querySelectorAll('.options input:checked')].filter((x) => x.dataset.key === el.dataset.key).map((x) => x.dataset.option).join('; '); });
for (const menu of document.querySelectorAll('.dropdown')) {
  const link = menu.querySelector('.dropdown-toggle');
  link.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); link.setAttribute('aria-expanded', String(menu.classList.toggle('open'))); });
  document.addEventListener('click', () => { menu.classList.remove('open'); link.setAttribute('aria-expanded', 'false'); });
  for (const a of menu.querySelectorAll('.dropdown-menu a')) a.addEventListener('click', (e) => { e.preventDefault(); const t = a.querySelector('.option-title').textContent; state[menu.querySelector('.dropdown-menu').dataset.key] = t; link.firstChild.textContent = t; });
}
$('#applyForm').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = 1; });
window.__answers = () => ({ ...Object.fromEntries(${JSON.stringify(keys)}.map((k) => [k, ''])), ...state });`;

const FORM = 'https://www.comeet.co/jobs/A1.00B/C2.33D/apply';
/** country: the visitor's country as guessed by the server. questions: { key: {title, type, options, required} }. */
export function comeetPage({ country = 'us', questions = {} } = {}) {
  const css = 'body{font:15px sans-serif;margin:16px}.form-group{margin:14px 0}.control-label{display:block}.form-control{width:100%;box-sizing:border-box;padding:6px}.inputFiles{position:absolute;opacity:0;width:.1px;height:.1px;z-index:-1}.clickableLink{color:#23c;cursor:pointer}ul{list-style:none;padding:0}fieldset{border:0;padding:0;margin:0 0 18px}.required-asterisk{color:red}.dropdown{position:relative}.dropdown-menu{display:none;border:1px solid #ccc;background:#fff;padding:6px}.open .dropdown-menu{display:block}.dropdown-menu a{display:block;padding:4px}.iti{position:relative;display:flex}.iti__country-container{position:relative}.iti__selected-country{height:100%;display:flex}.iti__dropdown-content{position:absolute;top:100%;left:0;background:#fff;border:1px solid #ccc;z-index:9;width:280px}.iti__hide,[hidden]{display:none}.iti__a11y-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}';
  const list = Object.entries(questions);
  const form = `<div class="form-container"><form id="applyForm" name="applyForm" class="form-horizontal" novalidate role="form" autocomplete="on"><div class="mediumText">Fields marked with ${star} are mandatory.</div>
    ${group('first-name', 'inputFirstName', 'First name', true, input('inputFirstName', 'firstName', 'candidate.firstName', 'First name', 'required autocomplete="given-name"'))}
    ${group('last-name', 'inputLastName', 'Last name', true, input('inputLastName', 'lastName', 'candidate.lastName', 'Last name', 'required autocomplete="family-name"'))}
    ${group('email', 'inputEmail', 'Email', true, input('inputEmail', 'email', 'candidate.email', 'Email', 'required autocomplete="email"').replace('type="text"', 'type="email"'))}
    ${group('phone', 'inputTel', 'Phone', true, PHONE)}
    ${group('resume', 'cv', 'Resume', true, file('cv', 'candidate.cv', 'Resume', true))}
    ${group('website-url', 'inputLink', 'Personal website', false, input('inputLink', 'websiteUrl', 'candidate.links', 'Personal website', 'autocomplete="url"'))}
    ${group('cover-letter', 'coverLetter', 'Cover Letter', false, file('coverLetter', 'attachments.coverLetter', 'Cover Letter'))}
    ${group('portfolio', 'portfolio', 'Portfolio', false, file('portfolio', 'attachments.portfolio', 'Portfolio'))}
    ${group('personal-note', 'inputNote', 'Personal note', false, '<textarea class="form-control focusHighlight" id="inputNote" name="comment" ng-model="candidate.comment" autocomplete="off"></textarea>')}
    ${list.length ? `<div class="form-group form-group-questionnaires"><div class="questionnaire"><ul class="questions">${list.map(([k, q], i) => question(k, q, i + 10)).join('')}</ul></div></div>` : ''}
    <button type="submit" class="btn">Submit application</button></form></div><script>${SCRIPT(country, list.map(([k]) => k))}</script>`;
  return {
    html: htmlPage(`<h1>Acme Analytics</h1><h2>Senior Data Analyst</h2><p>We are looking for an analyst to build our reporting.</p><iframe title="Apply" src="${FORM}?company-name=acme&embedded=true" style="width:640px;height:${900 + list.length * 130}px;border:0"></iframe>`, { title: 'Senior Data Analyst at Acme Analytics' }),
    routes: { [FORM]: { body: htmlPage(form, { title: 'Apply', head: `<style>${css}</style>` }), type: 'text/html; charset=utf-8' } },
  };
}

export const formFrame = (page) => page.waitForFrame((f) => f.url().startsWith(FORM));
/** The contact boxes, filled the way a person does it. */
export async function contact(frame, page, { pickCountry } = {}) {
  await frame.waitForSelector('#inputTel');
  for (const [sel, text] of [['#inputFirstName', 'Jordan'], ['#inputLastName', 'Testwell'], ['#inputEmail', 'jordan.testwell@example.com']]) { await frame.click(sel); await frame.type(sel, text); }
  if (pickCountry) { await frame.click('.iti__selected-country'); await page.keyboard.type('United S'); await frame.click('#iti-0__item-us'); }
  await frame.click('#inputTel');
  await frame.type('#inputTel', '512 555 0143');
}
