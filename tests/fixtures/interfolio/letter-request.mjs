import { act } from '../taleo/_act.mjs';
import { retype } from '../hirebridge/_webforms.mjs';
import { dateBox, dossier, group, input, radios, textarea } from './_dossier.mjs';

/**
 * Interfolio: "New Recommendation Request". The applicant asks somebody for a letter: every name, address and link on
 * this page belongs to the recommender or to the opportunity, none is the applicant's own.
 *
 * Real, after the templates in the site's public script (December 2026): order, labels, ids, the two tabs, the picker
 * (role="combobox", its list opens on a click), what the site fills in itself for a request that belongs to an
 * application, what is hidden until chosen, "Email" / "Paper form" with their own "Apply" button. Labels above the
 * recommender's boxes are not tied to them. Left out: the editor for the message, the files, the toasts.
 * Invented: the people, the institution, the dates.
 */
const C = '$ctrl.contact.attrs.', R = 'request.attrs.', KNOWN = ['Priya Raman (priya.raman@example.edu)', 'Tomas Berg (tomas.berg@example.edu)'];
const header = (t) => `<header class="section-header section-header-light"><div class="section-header-cell section-header-title"><h2 class="section-secondary-header-title"> ${t} </h2></div></header>`;
const title = (id, model) => group('Title', `<span class="intf-input intf-select-wrapper"><select id="${id}" aria-label="title" ng-model="${model}"><option value="">--</option>${['Mr.', 'Ms.', 'Mrs.', 'Prof.', 'Dr.'].map((t) => `<option value="${t}">${t}</option>`).join('')}</select></span>`);
const button = (text, more = '') => `<button type="button" class="intf-btn intf-btn-primary" ${more}><span class="intf-btn-text">${text}</span></button>`;
const inline = (legend, id, model, words, chosen) => `<fieldset><legend class="font-weight-bold font-body">${legend}</legend>${radios(id, model, words, chosen)}</fieldset>`;
const shown = (when, html) => `<div data-show="${when}">${html}</div>`;

const picker = `<div id="recommender-combobox" class="intf-fis-combobox-container"><div class="position-relative"><label for="recommender-combobox-input"> Recommender </label><p id="recommender-combobox_instructions"> Please enter the name or email address to select your recommender(s) below. </p>
<div class="intf-input" data-has-icon="right"><input aria-autocomplete="list" aria-controls="recommender-combobox-listbox" aria-expanded="false" aria-haspopup="listbox" id="recommender-combobox-input" name="" ng-model="$ctrl.query" placeholder="" role="combobox" type="text"><span class="intf-group-addon"><button type="button" aria-label="Show Recommender options" tabindex="-1"><i class="fa fa-chevron-down"></i></button></span></div>
<ul aria-label="Recommenders" class="intf-fis-combobox-listbox ng-hide" id="recommender-combobox-listbox" role="listbox">${KNOWN.map((k) => `<li aria-selected="false" class="intf-fis-combobox-listbox-option" role="option"> ${k} </li>`).join('')}</ul></div></div>`;
const add = `<form name="newContactForm"><div class="display-flex">${title('contact-salutation', `${C}salutation`)}${group('First Name', input('first-name', `${C}first_name`, { required: true }), { required: true })}${group('Last Name', input('last-name', `${C}last_name`, { required: true }), { required: true })}</div>${group('Email Address', input('email', `${C}email`, { required: true }), { required: true })}</form>${button('Add Contact', 'id="add-contact"')}`;
const paper = `<p> Please include the name of your recommender so we can verify the document when it is received. </p><div class="display-flex">${title('requester-salutation', `${R}salutation`)}${group('Recommender First Name', input('writerFirstName', `${R}first_name`, { name: 'Recommender First Name', required: true }), { required: true })}${group('Recommender Last Name', input('writerLastName', `${R}last_name`, { name: 'Recommender Last Name', required: true }), { required: true })}</div>`;

const SPECIFIC = 'Specific Recommendation or Opportunity', GENERAL = 'General Recommendation';
/** given: what the site knows from the application the request belongs to. */
const request = (given) => `${header('General Information')}<form role="form">
${given ? '' : `<fieldset class="intf-form-fieldset"><legend class="intf-form-legend"> Request Method </legend>${radios('method', 'pendingForm', ['Email', 'Paper form'], 'Email')}${button('Apply', 'id="use-method" aria-label="Apply selected request method"')}</fieldset>`}
<div id="by-mail"><div class="tabber-horizontal" role="tablist"><div class="tabber-horizontal-tab" role="tab" id="existing-contact-tab" aria-controls="existing-contact" aria-selected="true" tabindex="0">Choose Existing Contact</div><div class="tabber-horizontal-tab" role="tab" id="add-contact-tab" aria-controls="add-contact-panel" aria-selected="false" tabindex="-1">Add New Contact</div></div>
<section role="tabpanel" id="existing-contact"><h2 class="sr-only">Choose Existing Contact</h2>${picker}</section><section role="tabpanel" id="add-contact-panel" hidden><h2 class="sr-only">Add New Contact</h2>${add}</section></div>
<div id="on-paper" hidden>${paper}</div>
${group('Document Title', input('lor-document-title', `${R}title`, { value: given?.title }), { id: 'lor-document-title' })}
${group('Confidentiality', `<span class="intf-checkbox"><input type="checkbox" id="confidentiality" ng-model="${R}is_confidential"><label for="confidentiality"><span class="intf-label-text"> This request is for a confidential letter or evaluation. </span></label></span>`)}
<div id="to-recommender">${header('Information for Your Recommender')}${group('Due Date', dateBox('dueDate', `${R}due`, 'sr-input-label-text-dueDateInput', 'dueDateInput', given?.due), { id: 'dueDateInput' })}
${inline('Recommendation Type', 'radioRecType', 'request.recommendation_type', [GENERAL, SPECIFIC], given ? SPECIFIC : GENERAL)}
${shown(`request.recommendation_type=${SPECIFIC}`, group('', input('document_destination', `${R}document_destination`, { hint: 'e.g. Graduate School Application', name: 'Specific opportunity description', value: given?.goal }), { srOnly: true }))}
${inline('Description', 'radioDesc', 'request.position_description_type', ['Website', 'Text Description'], 'Website')}
${shown('request.position_description_type=Website', group('', input('position-url', `${R}position_url`, { hint: 'http://', name: 'position website url', value: given?.link }), { srOnly: true }))}
${shown('request.position_description_type=Text Description', group('', textarea('position-description', `${R}position_description`, { name: 'position text description' }), { srOnly: true }))}</div></form><hr>${button('Send Request', 'id="send"')}`;

/** Tabs, the picker (300 ms after the last key it shows who fits), e-mail or paper. */
const script = `
const $ = (id) => document.getElementById(id), list = $('recommender-combobox-listbox'), who = $('recommender-combobox-input'), picked = [];
for (const tab of document.querySelectorAll('[role=tab]')) tab.addEventListener('click', () => document.querySelectorAll('[role=tab]').forEach((t) => { t.setAttribute('aria-selected', t === tab); $(t.getAttribute('aria-controls')).hidden = t !== tab; }));
const showList = (on) => { list.classList.toggle('ng-hide', !on); who.setAttribute('aria-expanded', on); };
who.addEventListener('mouseup', () => showList(true)); who.addEventListener('blur', () => setTimeout(() => showList(false), 200));
who.addEventListener('input', () => setTimeout(() => { for (const li of list.children) li.hidden = !li.textContent.toLowerCase().includes(who.value.trim().toLowerCase()); showList(true); }, 300));
for (const li of list.children) li.addEventListener('click', () => { picked.push(li.textContent.trim()); M['request.recommenders'] = picked.join(' | '); li.remove(); who.value = ''; delete M['$ctrl.query']; showList(false); });
$('use-method')?.addEventListener('click', () => { const paper = M.pendingForm === 'Paper form'; $('on-paper').hidden = !paper; $('by-mail').hidden = $('to-recommender').hidden = paper; });
for (const id of ['send', 'add-contact']) $(id).addEventListener('click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });`;
const page = (given) => dossier([{ title: 'New Letter Request - Dossier - Interfolio', html: request(given) }], { heading: 'New Recommendation Request', about: 'from Jordan Testwell', nav: false, script });

const known = { title: 'Recommendation from %RecommenderName% for Research Data Scientist', due: 'Jan 29, 2027', goal: 'Research Data Scientist at Larkmoor University', link: 'http://apply.interfolio.com/2204817' };
const kept = { title: known.title, due: '2027-01-29', document_destination: known.goal, position_url: known.link, 'request.recommendation_type': SPECIFIC, 'request.position_description_type': 'Website' };
const theirs = ['contact.salutation', 'contact.first_name', 'contact.last_name', 'contact.email'], onPaper = ['salutation', 'first_name', 'last_name'], open = ['request.recommenders', '$ctrl.query', 'is_confidential'];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export default [
  {
    name: 'Interfolio — asking a recommender for a letter: nothing of the applicant goes into it', url: 'https://dossier.interfolio.com/requests/new?appid=2204817&reqid=771', page: page(known),
    expect: { ...kept, 'contact.salutation': 'Dr.', 'contact.first_name': 'Morgan', 'contact.last_name': 'Sample', 'contact.email': 'morgan.sample@example.edu' }, blank: open,
    async someone(p) { await p.select('#contact-salutation', 'Dr.'); await retype(p, '#first-name', 'Morgan'); await retype(p, '#last-name', 'Sample'); await retype(p, '#email', 'morgan.sample@example.edu'); await pause(400); },
    async human(p) { await p.click('#add-contact-tab'); await this.someone(p); },
    async steps(tab, { check }) {
      await check({ expect: kept, blank: open }, 'first tab');
      await act(tab, () => tab.page.click('#add-contact-tab')); await check({ expect: kept, blank: [...theirs, ...open] }, 'add new contact');
      await this.someone(tab.page); await tab.settle(); await tab.fill(); // the applicant names the recommender: that stays
    },
  },
  {
    name: 'Interfolio — a general request, by e-mail and on paper', url: 'https://dossier.interfolio.com/requests/new', page: page(null),
    expect: { 'request.recommendation_type': GENERAL, 'request.position_description_type': 'Website' }, blank: [...theirs, ...onPaper, ...open, 'title', 'due', 'position_url'],
    async human(p) { await p.click('#add-contact-tab'); await p.click('label[for="method-1"]'); await p.click('#use-method'); await p.waitForSelector('#writerFirstName', { visible: true }); },
    async steps(tab, { check }) {
      await act(tab, () => tab.page.click('#add-contact-tab')); await check({ expect: this.expect, blank: this.blank }, 'by e-mail');
      await act(tab, async () => { await tab.page.click('label[for="method-1"]'); await tab.page.click('#use-method'); });
    },
  },
];
