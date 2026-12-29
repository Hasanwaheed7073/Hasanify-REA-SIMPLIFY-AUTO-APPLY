import { libPage } from '../../harness/pages.mjs';
import { STATES } from '../hirebridge/_webforms.mjs';

/**
 * NEOGOV: www.governmentjobs.com/careers/<agency>/jobs/<id>/<name>/apply (schools: www.schooljobs.com). The
 * application opens in a layer over the job page once the applicant is signed in, one step ("tab") at a time.
 *
 * Real, read from the public job page, its script and its stylesheet (December 2026): the layer and its header; the
 * steps; the fields of every step and which of them are required (OnlineApp.FieldSettings); all fixed choices (months
 * with "Present", relocation, shifts, …); classes and nesting (.select-container, .radio-set > .labelled-input,
 * .questions-tab .question-item > .span2 + .container-fluid, .ssn-container, .edit-dialog); that .application-container
 * scrolls and not the window; how Knockout hears of a change (text boxes: "change", or a key going down; lists and
 * radio buttons: jQuery's change handler); the lists.
 * From memory: ids, names and the exact words of some labels. The form itself is only sent after signing in.
 * Invented: agency, job, questions (worded like the ones agencies print next to their jobs).
 */

/**
 * The lists: an early "Chosen" (0.9: classes chzn-…, events liszt:…) as changed by NEOGOV. The <select> is
 * display:none; what the applicant sees is a link that opens on MOUSEDOWN and takes a row on MOUSEUP. The box for
 * searching stands inside the link and is display:none until the list is open. The site puts the HTML of the options
 * into its aria-label. Written anew here: same tags, classes, ids, events, not the plugin's own code.
 */
const LISTS = String.raw`
function drawList(select) {
  const $select = $(select), id = select.id.replace(/\W/g, '_') + '_chzn', none = 'Select an Option';
  const $box = $('<div>', { id, class: 'chzn-container chzn-container-single', title: select.title }).html('<a href="javascript:void(0)" class="chzn-single chzn-default" aria-label="' + none + '"><span>' + none + '</span><div class="chzn-search"><input type="text" autocomplete="off"></div><div><b></b></div></a><div class="chzn-drop"><ul class="chzn-results"></ul></div>');
  $select.hide().after($box).addClass('chzn-done');
  const $search = $box.find('input'), $list = $box.find('ul'), $link = $box.find('a');
  $search.attr({ role: 'textbox', 'aria-label': select.innerHTML }); $list.attr({ role: 'listbox', 'aria-label': select.innerHTML }); $link.attr('role', 'option');
  let active = false, open = false, over = false, at = null, last = select.selectedIndex;
  const light = (li) => { $list.find('.highlighted').removeClass('highlighted'); at = li && li.length ? li.addClass('highlighted') : null; };
  const draw = () => {
    last = select.selectedIndex; light(null);
    $list.html([...select.options].map((o, i) => o.text ? '<li id="' + id + '_o_' + i + '" class="active-result' + (o.selected ? ' result-selected' : '') + '">' + o.innerHTML + '</li>' : '').join(''));
    $link.toggleClass('chzn-default', select.selectedIndex < 0).find('span').text(select.selectedOptions[0]?.text || none);
  };
  const narrow = () => {
    const words = $search.val().trim().toLowerCase();
    $list.find('li').each(function () { const t = $(this).text().toLowerCase(); $(this).toggleClass('active-result', [t, ...t.split(' ')].some((x) => x.startsWith(words))); });
    if (!at || !at.hasClass('active-result')) { const chosen = $list.find('.result-selected.active-result'); light(chosen.length ? chosen.first() : $list.find('.active-result').first()); }
  };
  const show = () => { if (!select.disabled) { $box.addClass('chzn-with-drop'); open = true; $search.trigger('focus'); narrow(); } };
  const hide = () => { light(null); $box.removeClass('chzn-with-drop'); open = false; };
  const activate = () => { $box.addClass('chzn-container-active'); active = true; $search.trigger('focus'); };
  const outside = (e) => { if ($(e.target).parents('#' + id).length) active = true; else close(); };
  const close = () => { $(document).off('click', outside); active = false; hide(); $box.removeClass('chzn-container-active'); $search.val(''); $list.find('li').addClass('active-result'); };
  const choose = () => {
    if (!at) return;
    const i = +at.attr('id').split('_').pop();
    select.options[i].selected = true;
    $list.find('.result-selected').removeClass('result-selected'); at.addClass('result-selected');
    $link.removeClass('chzn-default').find('span').first().text(select.options[i].text);
    hide(); $search.val('');
    if (select.selectedIndex !== last) $select.trigger('change', { selected: select.options[i].value }); // only jQuery's handlers hear this
    last = select.selectedIndex;
  };
  $box.on('mousedown', (e) => {
    if (select.disabled) return;
    if (!open) e.preventDefault();
    if (!active) { $(document).on('click', outside); show(); } else if ($(e.target).closest('a.chzn-single').length) { e.preventDefault(); if (open) hide(); else show(); }
    activate();
  }).on('mouseenter', () => { over = true; }).on('mouseleave', () => { over = false; }).on('click', (e) => e.preventDefault());
  $list.on('mouseup', (e) => { const li = $(e.target).closest('.active-result'); if (li.length) { light(li); choose(); $search.trigger('focus'); } }).on('mouseover', (e) => light($(e.target).closest('.active-result')));
  $search.on('focus', () => { if (!active) activate(); }).on('blur', () => { if (!over) { active = false; setTimeout(() => { if (!active && $box.hasClass('chzn-container-active')) close(); }, 100); } });
  $search.on('keydown', (e) => { if (e.key === 'Tab') { if (open) choose(); over = false; } else if (e.key === 'Enter') e.preventDefault(); else if (e.key === 'ArrowDown') { if (!open) show(); else { const next = at?.nextAll('.active-result').first(); if (next?.length) light(next); } } });
  $search.on('keyup', (e) => { if (e.key === 'Enter') { if (open) choose(); } else if (e.key === 'Escape') hide(); else if (!/^(Tab|Shift|Control|Alt|Meta|Arrow.*)$/.test(e.key)) { if (open) narrow(); else show(); } });
  $select.on('liszt:updated', draw);
  draw();
}`;

/** Knockout's part: what the site knows. A text box is read on "change" and a moment after a key went down, never on "input". */
const MODEL = String.raw`
const vm = window.vm = {};
const keyOf = (el) => /(?:value|selectedOption|checkedOption|checked): ([\w.]+)/.exec(el.dataset.bind || '')?.[1];
function bind(root) {
  $(root).find('[data-bind]').each(function () {
    const el = this, key = keyOf(el);
    if (!key) return;
    if (el.localName === 'select') {
      vm[key] = el.value ? el.selectedOptions[0].text : '';
      drawList(el);
      const update = () => { if (vm[key]) $(el).val([...el.options].find((o) => o.text === vm[key])?.value ?? '').trigger('liszt:updated'); $(el).next().toggleClass('chzn-options-caption-set', !vm[key]); };
      $(el).on('change', () => { vm[key] = $(el).val() ? el.selectedOptions[0].text : ''; update(); });
      update();
    } else if (el.type === 'radio') {
      vm[key] ??= '';
      $(el).on('change', () => { vm[key] = $(':radio[name="' + el.name + '"]:checked').val(); });
    } else if (el.type === 'checkbox') {
      vm[key] ??= [];
      $(el).on('click', () => { vm[key] = el.checked ? [...vm[key], el.value] : vm[key].filter((v) => v !== el.value); });
    } else {
      vm[key] = el.value;
      const read = () => { vm[key] = el.value; };
      el.addEventListener('change', read);
      el.addEventListener('keydown', () => setTimeout(read));
    }
  });
}
bind(document.querySelector('.onlineapp'));
window.__answers = () => structuredClone(vm);`;

const CSS = `body{margin:0;font:15px sans-serif}.new-job-flyout{position:fixed;top:0;bottom:0;right:0;width:800px;background:#fff;z-index:1000}.job-flyout-header{height:60px;box-sizing:border-box;padding:4px 30px;background:#eee}.entity-title{font-size:18px;margin:0}.close-button{position:absolute;top:8px;right:8px}.application-container{position:absolute;top:60px;left:0;right:0;bottom:0;overflow-y:auto}.onlineapp{padding:20px 30px}.nav li{display:inline;margin-right:14px}
.field-container{display:inline-block;width:46%;margin:6px 8px 6px 0;vertical-align:top}.field-container label,.question-text-container{display:block}.input-block-level{width:95%;box-sizing:border-box;padding:7px}fieldset{border:0;margin:12px 0;padding:0}legend{font-weight:bold;margin:8px 0}
.chzn-container{position:relative;display:inline-block;width:95%;vertical-align:middle}.chzn-single{display:block;height:34px;line-height:34px;border:1px solid #aaa;padding:0 8px;position:relative;color:#444;text-decoration:none}.chzn-single span{display:block;overflow:hidden;white-space:nowrap}.chzn-single>div:last-child{position:absolute;right:0;top:0;width:18px;height:100%}
.chzn-search{display:none}.chzn-with-drop .chzn-search{display:block}.chzn-with-drop .chzn-single span{display:none}.chzn-search input{width:90%;box-sizing:border-box;border:0;padding:4px}.chzn-drop{position:absolute;top:100%;left:-9999px;width:100%;background:#fff;border:1px solid #aaa;z-index:1010}.chzn-with-drop .chzn-drop{left:0}
.chzn-results{margin:0;padding:0 0 0 4px;max-height:240px;overflow:auto}.chzn-results li{display:none;list-style:none;padding:5px 6px}.chzn-results .active-result{display:list-item}.highlighted{background:#3875d7;color:#fff}
.css3-checkbox input{position:absolute;overflow:hidden;clip:rect(0 0 0 0);height:1px;width:1px;margin:-1px;padding:0;border:0}.css3-checkbox label::before{content:"";display:inline-block;width:20px;height:20px;border:1px solid #686868;margin-right:15px;vertical-align:bottom}.css3-checkbox input:checked+label::before{background:#00663f}
.ssn-screenreader-label{position:absolute;overflow:hidden;clip:rect(0 0 0 0);height:1px;width:1px;margin:-1px}.ssn-input1{width:50px}.ssn-input2{width:40px}.ssn-input3{width:60px}.question-item{display:flex;margin-top:20px}.question-item .span2{width:25px;font-size:25px}.question-item .span2.required::before{content:"*"}.question-item .container-fluid{margin-left:45px;width:560px}.question-text{position:relative;margin:12px 0 10px}
.screenreader-question-text-placeholder{position:absolute;height:100%;opacity:0;pointer-events:none}.form-actions{text-align:center;margin:14px}.hide,.hidden{display:none}.screenreader-notification{position:absolute;clip:rect(0 0 0 0);height:1px;width:1px;overflow:hidden}`;

const STEPS = [['general-info', 'Info'], ['work', 'Work'], ['education', 'Education'], ['additional-info', 'Additional'], ['references', 'References'], ['attachments', 'Attachments'], ['questions', 'Questions'], ['review', 'Review'], ['submit', 'Certify']];
export const JOB = 'Budget Analyst II', AGENCY = 'Pinecrest County', URL = 'https://www.governmentjobs.com/careers/pinecrest/jobs/5562310/budget-analyst-ii/apply';

/** One step of the application. `body`: what stands in its pane; `js`: more code, after everything is bound. */
export const application = (step, body, { js = '' } = {}) => libPage({
  title: 'Job Opportunities | Career Pages', scripts: ['jquery/dist/jquery.js'],
  head: `<meta property="og:title" content="${JOB}"><script type="application/ld+json">${JSON.stringify({ '@context': 'http://schema.org', '@type': 'JobPosting', title: JOB, datePosted: '2026-12-13', employmentType: 'FULL_TIME', directApply: true, hiringOrganization: { '@type': 'Organization', name: AGENCY, sameAs: 'https://pinecrest.example.gov/jobs', logo: '' }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: '12 Mill Road Pinecrest, MN', addressRegion: 'MN', postalCode: '56500', addressCountry: 'US' } } })}</script><style>${CSS}</style>`,
  body: `<div class="uses-gjobs-styles page-discriminator-agency"><div id="content-container"><div id="job-details-content" class="job-details-content"><p>The Finance Department is looking for an analyst.</p></div></div>
<div class="flyout new-job-flyout flyout-window standalone fixed"><div id="job-flyout-content"><div class="flyout-tab job-apply-tab" data-selected-notification="Apply tab is opened full screen. Use close button to go to the previous page."><div class="job-flyout-header"><div class="support-link-container"><a class="help-and-support-page-link popover-trigger" href="/careers/pinecrest/helpandsupport/applicationguide" target="_blank"><i class="icon-question-sign"></i><span> Support</span></a></div>
<div class="apply-tab-header-content"><a class="agency-logo-small missing-image-link"><img alt="Career Pages" title="Career Pages" class="missing-image"></a><div class="entity-title-container"><span class="screenreader-notification signin-form-notification" tabindex="-1" aria-hidden="true"></span><h1 class="entity-title">${JOB}</h1><div class="job-details-link-container"><a class="job-details-link desktop" href="javascript:void(0)" aria-label="Job Details Link will be opened in a flyout."><span>Job Details</span></a></div><div>Applying as: <span class="username">jtestwell</span></div></div></div><button class="close-button ss-delete" aria-label="Click to go back to previous page"><span class="hide symbol-label">Close</span></button><div class="autosave">Saved</div></div>
<div class="application-container flyout-scroll-view"><div class="onlineapp uses-gjobs-styles"><div class="onlineapp-wrapper"><div class="onlineapp-app-container online-app-container"><ul class="nav nav-tabs">${STEPS.map(([id, t]) => `<li class="${id === step ? 'active' : ''}"><a href="#${id}-tab" data-toggle="tab"><span>${t}</span></a></li>`).join('')}</ul>
<div class="tab-content onlineapp-tabs"><div id="${step}-tab" class="tab-pane active ${step}-tab">${body}</div></div></div></div></div></div></div></div></div></div>`,
  js: `${LISTS}\n${MODEL}\n${js}`,
});

const must = (yes) => (yes ? ' <span class="required">*</span>' : '');
/** key = the site's own name for the field; it is the id too. */
export const text = (key, label, { required = false, value = '', type = 'text', max = 100 } = {}) => `<div class="field-container"><label for="${key}">${label}${must(required)}</label><input type="${type}" class="input-block-level" id="${key}" name="${key}" maxlength="${max}" aria-required="${required}" aria-label="${label}" data-bind="value: ${key}, valueUpdate: 'afterkeydown'" value="${value}"></div>`;
export const area = (key, label, { required = false } = {}) => `<div><label for="${key}">${label}${must(required)}</label><textarea class="input-block-level" id="${key}" name="${key}" rows="5" aria-required="${required}" aria-label="${label}" data-bind="value: ${key}, valueUpdate: 'afterkeydown'"></textarea></div>`;
const options = (list, caption, on) => `<option value="">${caption}</option>${list.map((o, i) => `<option value="${i + 1}"${o === on ? ' selected' : ''}>${o}</option>`).join('')}`;
export const select = (key, list, { caption = 'Select', required = false, on = '', named = '' } = {}) => `<div class="row-fluid select-container"><select id="${key}" name="${key}" class="input-block-level" aria-required="${required}"${named} data-bind="options: lists.${key}, optionsText: 'text', optionsValue: 'id', optionsCaption: '${caption}', selectedOption: ${key}, chosen: {}">${options(list, caption, on)}</select></div>`;
export const list = (key, label, choices, o = {}) => `<div class="field-container"><label for="${key}">${label}${must(o.required)}</label>${select(key, choices, o)}</div>`;
const choice = (type, key, o, i, bound) => `<span class="labelled-input"><input type="${type}" id="${key}-${i}" name="${type === 'radio' ? key : `${key}-${i}`}" value="${o}" data-bind="${bound}: ${key}"><label for="${key}-${i}">${o}</label></span>`;
export const radios = (key, label, choices, { required = false } = {}) => `<fieldset><legend>${label}${must(required)}</legend><div class="radio-set${choices.length === 2 ? ' radio-yes-no' : ''}">${choices.map((o, i) => `<div class="span3">${choice('radio', key, o, i, 'checkedOption')}</div>`).join('')}</div></fieldset>`;
export const checks = (key, label, choices) => `<fieldset><legend>${label}</legend><div class="checkbox-set css3-checkbox">${choices.map((o, i) => `<div class="span3">${choice('checkbox', key, o, i, 'checked')}</div>`).join('')}</div></fieldset>`;

let nr = 0;
/** A question of the agency: the number in one column, the words and the answer in the other. */
export function question(key, words, { kind = 'radio', of = ['Yes', 'No'], required = true, first = false } = {}) {
  if (first) nr = 0;
  const id = `question-text-${++nr}`;
  const answer = { radio: () => `<div class="radio-set">${of.map((o, i) => `<div class="row">${choice('radio', key, o, i, 'checkedOption')}</div>`).join('')}</div><a class="clear-radio hide">Clear selection</a>`,
    checkbox: () => `<div class="checkbox-set css3-checkbox">${of.map((o, i) => `<div class="row">${choice('checkbox', key, o, i, 'checked')}</div>`).join('')}</div>`,
    list: () => select(key, of, { required, named: ` aria-labelledby="${id}"` }),
    text: () => `<input type="text" class="input-block-level" id="${key}" name="${key}" aria-required="${required}" aria-labelledby="${id}" data-bind="value: ${key}, valueUpdate: 'afterkeydown'">`,
    area: () => `<textarea class="input-block-level" id="${key}" name="${key}" rows="4" aria-required="${required}" aria-labelledby="${id}" data-bind="value: ${key}, valueUpdate: 'afterkeydown'"></textarea>` }[kind]();
  return `<div class="row question-item"><div class="span2${required ? ' required' : ''}">${nr}</div><div class="container-fluid"><div class="question-text"><span class="screenreader-question-text-placeholder" tabindex="-1"></span><div class="question-description"><div class="question-text-container" id="${id}">${words}</div></div></div>${answer}</div></div>`;
}

/** A person opens a list and clicks a row. */
export async function choose(page, key, words) {
  await page.click(`#${key.replace(/\W/g, '_')}_chzn .chzn-single`);
  const row = await page.waitForFunction((k, t) => [...document.querySelectorAll(`#${k}_chzn .active-result`)].find((li) => li.textContent === t), {}, key.replace(/\W/g, '_'), words);
  await row.asElement().click();
}
/** … clicks the words beside a radio button or a box to tick. */
export const tick = async (page, key, words) => (await page.evaluateHandle((k, t) => [...document.querySelectorAll('label')].find((l) => l.textContent === t && l.htmlFor.startsWith(`${k}-`)), key, words)).asElement().click();

/** The application has a scroll bar of its own; the window never moves. */
export const scrollTo = (page, y) => page.evaluate((to) => document.querySelector('.application-container').scrollTo(0, to), y);

export const MONTHS = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(',');
export const US = STATES.map((s) => s.name);
export const yearsBack = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => String(from - i));
