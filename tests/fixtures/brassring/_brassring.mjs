/**
 * Shared parts of a simulated Infinite BrassRing application (sjobs.brassring.com/TGnewUI/…), for an invented company.
 * The real application starts behind a sign-in, so no real application page was seen. What is known comes from files
 * BrassRing serves to every visitor (December 2026): the templates for contact details, work experience, education and
 * questions, and the scripts that run the form. Taken over from them:
 *  - rows (.fieldcontain), names (profile_9_0_country_slt_0_0), labels that name their box only through aria-labelledby;
 *  - the list widget: a hidden <select> plus an <input type="search" role="combobox"> run by jQuery UI. The list comes from
 *    the server while the box has the focus, 15 rows at a time; the <select> only gets the pick when a row is chosen.
 *    Text that is no pick is wiped about a second after the box loses the focus. Picking a country empties the state;
 *  - "Save and continue" exchanges the content of the page, the address stays.
 *  - the tab says "<step> (<job>) - Apply"; the step stands in #ApplyPageHead, the job in h2.jobTitle, the employer nowhere.
 * From memory: that #ApplyPageHead is an <h1>, and the words on that button. jQuery and jQuery UI are the real libraries.
 */
import { libPage } from '../../harness/pages.mjs';

export const PARTNER = 26990, SITE = 5127, JOB = 340217, COMPANY = 'Northgate Outfitters', TITLE = 'Senior Data Analyst';
export const url = `https://sjobs.brassring.com/TGnewUI/Search/home/HomeWithPreLoad?partnerid=${PARTNER}&siteid=${SITE}&PageType=JobDetails&jobid=${JOB}#jobDetails=${JOB}_${SITE}`;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export const LISTS = {
  country: 'Afghanistan,Argentina,Australia,Austria,Bangladesh,Belgium,Brazil,Canada,Chile,China,Colombia,Costa Rica,Denmark,Egypt,Finland,France,Germany,Ghana,Greece,Hungary,India,Indonesia,Ireland,Israel,Italy,Japan,Kenya,Malaysia,Mexico,Netherlands,New Zealand,Nigeria,Norway,Pakistan,Peru,Philippines,Poland,Portugal,Romania,Singapore,South Africa,Spain,Sweden,Switzerland,Thailand,Turkey,Ukraine,United Arab Emirates,United Kingdom,United States,United States Minor Outlying Islands,Uruguay,Vietnam',
  state: 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming',
  schoolname: 'Arizona State University,Baylor University,Boston University,Cornell University,Louisiana State University,Ohio State University,Purdue University,Rice University,Texas A&M University,Texas State University,Texas Tech University,University of Houston,University of North Texas,University of Texas at Austin,University of Texas at Dallas,University of Texas at San Antonio',
  degree: "High School Diploma,Associate's Degree,Bachelor's Degree,Master's Degree,Doctorate",
};
const rowsOf = (field) => LISTS[field].split(',').map((description, i) => ({ code: `${field}-${i + 1}`, description }));
const US = rowsOf('country').find((r) => r.description === 'United States').code;
/** The list server. Criteria is "what was typed", or "what was typed^the country's code" for the state. */
function autoComplete(req, extra) {
  const { FieldName, Criteria, PageSize, PageIndex } = JSON.parse(req.postData()), [term, parent] = Criteria.split('^');
  const all = (FieldName === 'state' && parent !== US ? [] : extra[FieldName] ?? rowsOf(FieldName)).filter((r) => r.description.toLowerCase().includes(term.toLowerCase()));
  return { delay: 180, type: 'application/json', body: JSON.stringify({ totalcount: all.length, results: all.slice(PageIndex * PageSize, (PageIndex + 1) * PageSize) }) };
}

// ---- Rows ---------------------------------------------------------------------------------------------------------
const star = (on) => (on ? '<span class="requiredFieldIndicator">*</span>' : '');
export const text = (name, label, { required, type = 'text', max = 100, cls = 'ProfileFieldText', extra = '' } = {}) => `<div class="fieldcontain">${star(required)}<label class="ProfileFieldName" for="${name}">${label}</label>
  <input class="${cls}" type="${type}" name="${name}" id="${name}" maxlength="${max}" aria-required="${!!required}"${extra} /></div>`;
/** A list the widget runs. `name` is the full field name, `field` its part the server knows, `depends` the list it follows. */
export const list = (name, label, { required, field = name.split('_')[3], depends = '', placeholder = '' } = {}) => `<div class="fieldcontain autocomplete${depends ? ' profile' : ''}">${star(required)}<label class="ProfileFieldName" id="${name}-label">${label}</label>
  <select name="${name}" id="${name}" aria-labelledby="${name}-label" class="ui-select ProfileInputHide" tabindex="-1"><option selected value="" aria-label=""></option></select>
  <div class="ui-filterable"><div class="ui-input-search ui-complete"><input role="combobox" name="${field}" aria-autocomplete="list" aria-labelledby="${name}-label" aria-expanded="false" id="${name}-input" class="ui-search-widget" ${depends ? `dependantfield="${depends}" ` : ''}type="search" maxlength="500" value="" aria-required="${!!required}"${placeholder ? ` placeholder="${placeholder}"` : ''} /><span class="ui-icon ui-icon-triangle-1-s linkColor"></span></div></div></div>`;

/** Rows of the question pages. The question stands in <label fieldfor="…">, an attribute only this site knows. */
const field = (id, label, required, body, hidden) => `<div class="fieldcontain${hidden ? ' hiddenQB' : ''}">${star(required)}<label class="FieldName" fieldfor="${id}">${label}</label>${body}</div>`;
/** Verified: custom_<id>_…_<kind>_…; what stands in between is not known, so it says nothing here. */
const nameOf = (id, kind) => `custom_${id}_0_q_${kind}_0_0`;
/** `kids`: { answer: 'id of the question it brings up' } */
export const radios = (id, label, options, { required, hidden, kids = {}, type = 'radio' } = {}) => field(id, label, required, `<fieldset class="inputWrapper ui-controlgroup ui-controlgroup-vertical ui-corner-all cr"><legend class="ListView"><span class="screenReaderText">${label}</span></legend><div class="ui-controlgroup-controls">
  ${options.map((o, i) => `<div class="ui-${type}"><input type="${type}" name="${nameOf(id, type === 'radio' ? 'rad' : 'chk')}" id="${id}_${type === 'radio' ? 'rbt' : 'chk'}${i}" value="${id}${i}" qbparent="${Object.keys(kids).length ? 1 : 0}" qbchildren="${kids[o] ?? ''}"${required ? ' aria-required="true"' : ''}><label for="${id}_${type === 'radio' ? 'rbt' : 'chk'}${i}" class="ui-btn">${o}</label></div>`).join('')}</div></fieldset>`, hidden);
export const menu = (id, label, options, { required, kids = {} } = {}) => field(id, label, required, `<div class="inputWrapper"><select class="ui-select button FieldName${required ? ' required' : ''}" name="${nameOf(id, 'slt')}" id="${nameOf(id, 'slt')}" placeholder="Choose..." qbparent="${Object.keys(kids).length ? 1 : 0}"${required ? ' aria-required="true"' : ''}>
  <option value="" disabled selected>Choose...</option>${options.map((o, i) => `<option value="${id}${i}" qbchildren="${kids[o] ?? ''}">${o}</option>`).join('')}</select></div>`);
/** The label that belongs to a date box only says how to write the date. */
export const date = (id, label, { required } = {}) => field(id, label, required, `<fieldset class="inputWrapper"><legend class="noMargin"><span class="screenReaderText">${label}</span></legend><span class="controlWrapper dateWrapper"><span class="controlLiner"><label class="screenReaderText" for="${nameOf(id, 'txt')}" id="${nameOf(id, 'txt')}_placeholder-text">M/D/YYYY</label>
  <input name="${nameOf(id, 'txt')}" id="${nameOf(id, 'txt')}" class="control datestring${required ? ' required' : ''}" type="text" placeholder="m/d/yyyy" aria-describedby="${nameOf(id, 'txt')}_placeholder-text"${required ? ' aria-required="true"' : ''}></span></span></fieldset>`);
export const open = (id, label, { required, hidden, area, max = 100 } = {}) => { const n = nameOf(id, area ? 'txa' : 'txt'); return field(id, label, required, `<div class="inputWrapper">${area ? `<textarea class="ProfileFieldText" name="${n}" id="${n}" maxlength="${max}" cols="60" rows="4"></textarea>` : `<input type="text" class="ProfileFieldText" name="${n}" id="${n}" maxlength="${max}">`}</div>`, hidden).replace(`fieldfor="${id}"`, `$& for="${n}"`); };
export const nameFor = nameOf;

// ---- What runs in the page ----------------------------------------------------------------------------------------
function portalScript({ PARTNER, SITE, pages, lists, jobFirst }) {
  const $ = window.jQuery, words = (s) => s.replace(/\s+/g, ' ').trim(), sent = {};
  const own = {}; // answers a page keeps by itself (work experience and education)
  window.BR = { own, wire: [] };
  // ---- the list widget
  $.widget('ui.autocomplete', $.ui.autocomplete, {
    _renderItem(ul, item) { return $('<li>').attr({ role: 'option', 'aria-label': item.label }).append($('<div>').text(item.label)).appendTo(ul); },
  });
  function start(box) {
    const input = $(box).find("input[id$='-input']"), id = input.attr('id').replace('-input', ''), select = $(document.getElementById(id)), field = id.split('_')[3] || input.attr('name');
    const free = /^education.*_(schoolname|degree)_/.test(id), depends = input.attr('dependantfield');
    let picked = select.find('option:selected').text(), closed = 0;
    $(box).removeClass('ui-complete');
    const clear = () => { if (input.val() && input.val() !== picked) { input.val(''); select.empty(); } };
    input.autocomplete({
      minLength: 1, appendTo: '#menuContainer', position: { my: 'left top', at: 'left bottom', collision: 'fit flip' }, focus: () => false,
      source(req, answer) {
        const term = req.term === '-1' ? '' : req.term, embedded = lists[id];
        const got = (rows) => {
          const kept = select.find('option:selected').filter((_, o) => o.value).clone().prop('selected', true);
          select.empty().append(kept, rows.filter((r) => r.code !== kept.val()).map((r) => $('<option>').val(r.code).text(r.description)));
          if (!kept.length) select.prop('selectedIndex', -1);
          if (!input.is(':focus')) { answer([]); if (!free) setTimeout(clear, 750); return; }
          answer(rows.length ? rows.map((r) => ({ label: r.description, value: r.code })) : [{ label: 'No matches', value: 'no-data-message' }]);
        };
        if (embedded) return got(embedded.filter((r) => r.description.toLowerCase().includes(term.toLowerCase())).slice(0, 15));
        const parent = depends ? '^' + ($(`select[name*='_${depends}_']`).val() ?? '') : '';
        $.ajax({ url: `/GQWeb/GetAutoCompleteResults?partnerid=${PARTNER}&siteid=${SITE}`, type: 'post', contentType: 'application/json', dataType: 'json', data: JSON.stringify({ FieldName: field, Criteria: term + parent, PageSize: 15, PageIndex: 0 }) }).done((u) => got(u.results));
      },
      select(e, { item }) {
        if (item.value === 'no-data-message') return false;
        input.val(item.label); picked = item.label;
        select.find('option').prop('selected', false).filter((_, o) => o.value === item.value).prop('selected', true);
        select.trigger('change');
        if (/^profile.*_country_/.test(id)) { const state = $("select[name*='_state_']"); state.empty().val(''); $(document.getElementById(state.attr('id') + '-input')).val(''); }
        if (free) input.triggerHandler('change');
        return false;
      },
      open: () => input.attr('aria-expanded', 'true'), close: () => { closed = Date.now(); input.attr('aria-expanded', 'false'); },
    });
    const menu = input.autocomplete('widget').attr({ role: 'listbox', id: `${input.attr('id')}_listbox`, 'aria-label': 'Option List' });
    input.attr('aria-owns', menu.attr('id'));
    const showAll = () => { input.trigger('focus'); setTimeout(() => { if (Date.now() - closed > 200) { input.autocomplete('option', 'minLength', 0).autocomplete('search', '-1').autocomplete('option', 'minLength', 1); } }); };
    input.on('keydown', (e) => { if (!menu.is(':visible') && (e.key === 'Enter' || e.key === 'ArrowDown' || (e.key === ' ' && !input.val()))) { showAll(); e.preventDefault(); } });
    input.on('blur', () => { if (input.val() === '') { select.empty(); picked = ''; } else if (!menu.is(':visible') && !free) setTimeout(() => input.autocomplete('search'), 0); });
    return { showAll };
  }
  const made = new Map(), ensure = (box) => made.get(box) ?? (made.set(box, start(box)), made.get(box));
  $(document).on('focusin', '.ui-input-search', function () { ensure(this); });
  $(document).on('click', '.ui-input-search > .ui-icon', function () { ensure(this.parentNode).showAll(); });
  // ---- plain lists: jQuery UI's selectmenu with the site's own attributes; the menu slides open
  const menus = (root) => $(root).find('select.ui-select.button').each(function () {
    const it = $(this).selectmenu({ appendTo: '#menuContainer', position: { my: 'left top', at: 'left bottom', collision: 'fit flip' }, change: () => $(this).trigger('change'), open: () => { it.menuItems.attr('role', 'option'); it.menu.hide().slideToggle(); }, close: () => it.button.attr('aria-expanded', 'false').focus() }).selectmenu('instance');
    it.button.attr({ role: 'button', 'aria-haspopup': 'listbox', 'aria-required': $(this).attr('aria-required'), 'aria-labelledby': ` ${it.button.attr('id')}_text` }).removeAttr('aria-autocomplete').children('.ui-selectmenu-text').attr({ id: `${it.button.attr('id')}_text`, tabindex: -1 });
  });
  const dates = (root) => $(root).find('input.datestring').datepicker({ dateFormat: 'm/d/yy', showOn: 'button', buttonText: 'Choose [date] from calendar', changeMonth: true, changeYear: true, onClose(v) { if (v) $(this).trigger('change'); } });
  // ---- questions that belong to an answer of another one
  $(document).on('change click', '[qbparent="1"]', function () {
    const on = this.tagName === 'SELECT' ? [this.selectedOptions[0]] : [...document.getElementsByName(this.name)].filter((r) => r.checked);
    const all = this.tagName === 'SELECT' ? [...this.options] : [...document.getElementsByName(this.name)], kids = (list) => list.flatMap((o) => (o?.getAttribute('qbchildren') ?? '').split(',').filter(Boolean));
    for (const kid of kids(all)) $(`[name*='custom_${kid}_']`).closest('.fieldcontain').toggleClass('hiddenQB', !kids(on).includes(kid));
  });
  // ---- one page after the other
  const form = document.getElementById('applyForm'), content = document.getElementById('pagecontent');
  const label = (r) => words($(`label[for="${r.id}"]`).text());
  const current = () => {
    const out = {};
    for (const el of form.elements) {
      if (!el.name || /button|submit|hidden/.test(el.type) || (/radio|checkbox/.test(el.type) && !el.checked) || el.getAttribute('role') === 'combobox' || el.closest('[data-own]')) continue;
      if (el.closest('.hiddenQB')) continue; // a question that isn't asked isn't answered
      if (el.type === 'checkbox') { out[el.name] = [...(out[el.name] ?? []), label(el)]; continue; }
      out[el.name] = el.type === 'radio' ? label(el) : el.tagName === 'SELECT' ? (el.value ? words(el.selectedOptions[0].text) : '') : el.value;
    }
    return { ...out, ...own };
  };
  window.__answers = () => ({ ...sent, ...current() });
  const complain = (row, t) => { row.children('span.error').remove(); row.toggleClass('invalid', !!t); if (t) row.append($('<span class="error" role="alert">').text(t)); };
  function show(i) {
    content.innerHTML = pages[i].html; document.getElementById('ApplyPageHead').textContent = pages[i].title;
    document.title = `${pages[i].title} (${document.querySelector('h2.jobTitle').textContent}) - Apply`;
    menus(content); dates(content); window.BR.wire.forEach((f) => f());
    $(content).find('[qbparent="1"]').trigger('change'); window.scrollTo(0, 0); window.__page = i;
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; });
  $(document).on('click', '#shownext', () => {
    let ok = true;
    $(content).find('.fieldcontain:not(.hiddenQB) .ui-search-widget').each(function () { const s = document.getElementById(this.id.replace('-input', '')); if (s && !/^education/.test(s.id) && words(s.selectedOptions[0]?.text ?? '') !== words(this.value)) { this.value = ''; s.selectedIndex = -1; } });
    $(content).find('.fieldcontain:not(.hiddenQB)').each(function () { const el = $(this).find('[aria-required="true"], .required').not('span')[0]; if (!el) return; const v = el.type === 'radio' ? [...document.getElementsByName(el.name)].some((r) => r.checked) : el.value; const bad = !v ? 'This field is required.' : el.matches('.datestring') && !/^(1[0-2]|0?[1-9])\/(3[01]|[12]\d|0?[1-9])\/20\d\d$/.test(v) ? 'Please enter a valid date.' : ''; complain($(this), bad); ok &&= !bad; });
    if (!ok) return;
    Object.assign(sent, current());
    $.ajax({ url: `/GQWeb/SaveAndNextPage?partnerid=${PARTNER}&siteid=${SITE}`, type: 'post', contentType: 'application/json', data: '{}' }).done(() => show(window.__page + 1));
  });
  if (!jobFirst) { setTimeout(() => show(0), 250); return; }
  // The job page is part of the same document; the application takes its place.
  document.getElementById('applyFlow').hidden = true;
  $('#applyFromDetailBtn').on('click', () => setTimeout(() => { $('#jobDetails').remove(); document.getElementById('applyFlow').hidden = false; show(0); }, 400));
}

const CSS = '<style>body{font:14px Arial;margin:0}.ProfileInputHide,.ui-select{display:none}.fieldcontain{margin:14px 0}.hiddenQB,.ng-hide{display:none!important}.fieldcontain>label{display:block;margin-bottom:4px}.requiredFieldIndicator{color:#b00;float:left;margin-right:4px}input[type=text],input[type=search],textarea{width:340px;padding:7px;border:1px solid #888}.ui-input-search{position:relative;display:inline-block}.ui-input-search .ui-icon{position:absolute;right:6px;top:9px;cursor:pointer}.screenReaderText{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.ui-autocomplete{max-height:220px;overflow:auto}.error{color:#b00}#applyFlow{max-width:820px;margin:0 auto}.primaryButton{padding:10px 20px}</style>';
/** pages: [{ title, html }]. `more` = script of a page (runs after the shared one), `lists` = lists that come with the page, `jobFirst` = start on the job page. */
export function apply(pages, { more = '', lists = {}, extra = {}, jobFirst = false } = {}) {
  const page = libPage({
    css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'], title: `${TITLE} | ${COMPANY}`, head: CSS,
    js: `(${portalScript})(${JSON.stringify({ PARTNER, SITE, pages: [...pages, { title: 'Thank You', html: '<p>You have completed the application and may now close this browser window.</p>' }], lists, jobFirst })});${more}`,
    body: `<div id="menuContainer"></div><div class="headerContainer" role="banner"><a id="home" href="#home"><img alt="${COMPANY}" src="data:,"></a> <a href="#signout">Sign out</a></div>
    <div class="searchMain ng-hide"><input type="search" id="keyWordSearch" name="keyWordSearch" class="ui-search-widget" placeholder="Title, Category, Vacancy #, Keyword"><input type="search" id="locationSearch" name="locationSearch" placeholder="Location"></div>
    ${jobFirst ? `<div id="jobDetails"><h1 class="jobtitleInJobDetails">${esc(TITLE)}</h1><p class="section2RightfieldsInJobDetails">Phoenix, Arizona</p><p>You turn sales figures into decisions.</p><button type="button" class="primaryButton" id="applyFromDetailBtn">Apply to job</button></div>` : ''}
    <div class="applyFlow" id="applyFlow" role="region" aria-label="Apply"><form name="applyForm" id="applyForm" novalidate><h1 id="ApplyPageHead" aria-live="polite"></h1><h2 class="jobTitle">${esc(TITLE)}</h2>
      <p class="requiredFieldsDescription">Fields marked with an asterisk (<span class="requiredFieldIndicator">*</span>) are required.</p><div id="pagecontent" class="baseColorPalette"></div>
      <div class="buttonContainer"><button type="button" class="primaryButton" id="shownext"><span class="button-label">Save and continue</span></button> <a href="#draft" id="saveasdraft">Save as draft</a></div></form></div>`,
  });
  return { ...page, routes: { ...page.routes, '/GQWeb/GetAutoCompleteResults': (req) => autoComplete(req, extra), '/GQWeb/SaveAndNextPage': { delay: 150, type: 'application/json', body: '{}' } } };
}

// ---- For steps() and human() --------------------------------------------------------------------------------------
export const type = async (page, name, value) => { await page.click(`[id="${name}"]`, { count: 3 }); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value, { delay: 5 }); };
/** Type into a list and choose the row with exactly these words. */
export async function pick(page, name, words, typed = words) {
  await type(page, `${name}-input`, typed);
  const row = await page.waitForFunction((id, t) => [...(document.getElementById(id)?.children ?? [])].find((li) => li.offsetParent && li.getAttribute('aria-label') === t), { timeout: 5000 }, `${name}-input_listbox`, words);
  await row.click();
}
export const next = async (page, i) => { await page.click('#shownext'); await page.waitForFunction((n) => window.__page === n, { timeout: 6000 }, i); await wait(150); };
