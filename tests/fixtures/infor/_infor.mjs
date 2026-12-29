/**
 * Shared parts of a simulated form in Infor CloudSuite's space for applicants, css-<employer>-prd.inforcloudsuite.com/hcm/…, for an
 * invented employer. The posting and its frame were seen live (December 2026); applying needs an account. Taken over from that page
 * and from the scripts it serves in the open:
 *  - markup: <lm-form>, rows <lm-field>, <label soho-label for> + box + <span class="audible" id="…_desc">; ids are <Form>_<Field> with
 *    "_prd_" for a dot; h1#page-title; the form scrolls inside .page-container.scrollable;
 *  - lists: the <select class="dropdown"> is not displayed, a <div class="dropdown" role="combobox"> stands for it. A click or Up/Down/
 *    Enter/Space opens div.dropdown-list at the end of <body>, with its own search box, which takes the focus and holds the present
 *    text. For 200 ms after an opening or closing the next one is ignored; the list can be closed 100 ms after it opened. A click on
 *    a row selects, tells the site through jQuery's "change" (no event of the browser) and closes. A click elsewhere, Escape or
 *    scrolling the form closes. What is typed keeps the rows that contain it and marks the first of them, Enter takes the marked
 *    one. Above the rows stands an invisible hint, "Type to filter". Lists of codes fetch their rows when they open, a page at a
 *    time, and search on the server; there no row is marked after typing;
 *  - dates: a text box that brings what is typed into M/d/yyyy; the site takes the value on "change" or when the box is left;
 *    its calendar opens with the button or the Down key;
 *  - text boxes: Angular, the site listens to "input"; steps have "Previous", "Next" and "Save & Close"; a missing answer: "Required".
 * From memory: names, order and wording of the questions, and that the address of the form looks like the one of the posting.
 */
import { libPage } from '../../harness/pages.mjs';

export const COMPANY = 'Harborview', HOST = 'https://css-harborview-prd.inforcloudsuite.com', FORM = 'JobApplicationForm';
export const url = `${HOST}/hcm/Jobs/form/JobApplication%5BJobApplicationSet%5D(1,34871,20871).${FORM}?navigation=JobApplication%5BJobApplicationSet%5D(1,34871,20871).${FORM}&csk.JobBoard=EXTERNAL&csk.HROrganization=1`;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const idOf = (field) => `${FORM}_${field.replace(/\./g, '_prd_')}`;
const CSS = `<style>html,body{height:100%;margin:0}body{font:14px "Source Sans Pro",Arial,sans-serif}.page-container{height:560px;overflow:auto}.row{padding:4px 20px}.field{margin-bottom:16px}.label{display:block;font-size:12px;margin-bottom:4px}.required::after{content:" *";color:#c00}.audible{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}select.dropdown{display:none}
.dropdown-wrapper{display:inline-block;position:relative}div.dropdown{width:300px;height:24px;border:1px solid #999;padding:6px 30px 4px 10px;cursor:pointer;white-space:nowrap;overflow:hidden}div.dropdown.is-disabled{background:#eee}.icon{width:12px;height:12px;pointer-events:none}.dropdown-wrapper .icon{position:absolute;right:10px;top:12px}.dropdown-list{position:absolute;z-index:4000;background:#fff;border:1px solid #666;width:340px}.dropdown-list ul{list-style:none;margin:0;padding:0;max-height:220px;overflow:auto}.dropdown-list li a{display:block;padding:7px 10px;color:#222;text-decoration:none}.dropdown-list li.is-focused{background:#def}.dropdown-list .hidden{display:none}.dropdown-search{width:300px;height:30px;box-sizing:border-box}
input[type=text],textarea{width:320px;padding:7px 10px;border:1px solid #999;font:inherit}.error-message{color:#a30014;font-size:12px}.toolbar{padding:10px 20px;border-top:1px solid #ccc}</style>`;

const label = (id, words, r) => `<label soho-label="" lm-label="" for="${id}" class="label${r ? ' required' : ''}">${words}</label>`;
const around = (tag, id, words, r, inner) => `<div class="row form-layout-element"><lm-field class="columns twelve"><${tag} class="field is-compact-form-layout">${label(id, words, r)}<div lm-field-options="" class="lm-field-options" style="position:relative">${inner}</div><span class="audible" id="${id}_desc"></span></${tag}></lm-field></div>`;
/** What a form can ask. `list` with `code`: its rows come from the server, 25 at a time. `after`: the field it depends on. */
export const text = (field, words, r) => { const id = idOf(field); return around('lm-text', id, words, r, `<input type="text" id="${id}" name="${id}" aria-describedby="${id}_desc" bindid="${field}" maxlength="80" autocomplete="off"${r ? ' aria-required="true"' : ''}>`); };
export const area = (field, words, r) => { const id = idOf(field); return around('lm-textarea', id, words, r, `<textarea id="${id}" name="${id}" rows="3" bindid="${field}" class="textarea"></textarea>`); };
export const date = (field, words, r) => { const id = idOf(field); return around('lm-date', id, words, r, `<input type="text" id="${id}" name="${id}" class="datepicker" role="combobox" aria-expanded="false" aria-haspopup="dialog" autocomplete="off" placeholder="M/d/yyyy" bindid="${field}" data-validate="date availableDate"><button class="btn-icon trigger" type="button" aria-haspopup="dialog" aria-expanded="false" tabindex="-1"><span class="audible">Date picker trigger</span><svg class="icon"></svg></button>`); };
export const list = (field, words, options, r, { code, after } = {}) => { const id = idOf(field); return around('lm-dropdown', id, words, r, `<select class="dropdown" id="${id}" name="${id}" bindid="${field}"${code ? ` data-code="${code}"` : ''}${after ? ` data-after="${idOf(after)}"` : ''}><option value=""> </option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select>`); };
export const tick = (field, words) => { const id = idOf(field); return `<div class="row form-layout-element"><lm-field class="columns twelve"><lm-checkbox class="field"><input type="checkbox" class="checkbox" id="${id}" name="${id}" bindid="${field}"><label for="${id}" class="checkbox-label">${words}</label></lm-checkbox></lm-field></div>`; };
export const section = (title, ...items) => `<div class="fieldset"><h2 class="fieldset-title">${title}</h2>${items.join('')}</div>`;

const JS = `
var model = window.__model = {}, need = [].map.call(document.querySelectorAll('label.required'), function (l) { return l.htmlFor; });
var say = function (id, words) { var d = document.getElementById(id + '_desc'); if (!d) return; var m = d.nextElementSibling; if (m) m.remove(); if (words) d.insertAdjacentHTML('afterend', '<div class="error-message">' + words + '</div>'); };
var take = function (id, v) { model[id] = v; if (need.includes(id)) say(id, v ? '' : 'Required'); };
$('lm-text input, textarea').on('input', function () { take(this.id, this.value); }); $('.checkbox').on('change', function () { take(this.id, this.checked); });
$('.datepicker').each(function () { var box = this, sent = '';
  $(box).on('input', function () { var d = box.value.replace(/[^\\d/]/g, ''); if (d !== box.value) box.value = d; });
  $(box).on('change', function () { var m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(box.value), ok = m && +m[1] < 13 && +m[2] < 32; if (ok) box.value = +m[1] + '/' + +m[2] + '/' + m[3]; sent = box.value; take(box.id, ok ? box.value : ''); if (box.value && !ok) say(box.id, 'Invalid date'); });
  $(box).on('blur', function () { if (box.value !== sent) $(box).trigger('change'); });
  $(box).on('keydown', function (e) { if (e.which === 40) show(); }); $(box).next('.trigger').on('click', show);
  function show() { if ($('#monthview-popup').length) return; box.setAttribute('aria-expanded', 'true'); var p = $('<div id="monthview-popup" class="calendar-popup" role="dialog" aria-label="Calendar" style="position:absolute;z-index:4100;background:#fff;border:1px solid #666;padding:8px"><button type="button" class="is-clear">Clear</button> <button type="button" class="is-close">Close</button></div>').appendTo('body').offset({ left: $(box).offset().left, top: $(box).offset().top + 36 });
    p.on('click', '.is-clear', function () { box.value = ''; $(box).trigger('change'); hide(); }).on('click', '.is-close', hide); function hide() { p.remove(); box.setAttribute('aria-expanded', 'false'); } } });

function List(el) {
  var me = this, sel = $(el), id = el.id, code = el.dataset.code, label = $('label[for="' + id + '"]').attr('id', id + '-label'), lock = null, timer, term = '', panel = null, ul, search, busy = false;
  var wrap = $('<div class="dropdown-wrapper"></div>').insertAfter(sel), box = $('<div class="dropdown" role="combobox" aria-haspopup="listbox" aria-autocomplete="list" aria-expanded="false" tabindex="0"><span></span></div>').attr({ id: id + '-dropdown', 'aria-labelledby': id + '-label', 'aria-describedby': id + '_desc', 'aria-controls': id + '-listbox' }).appendTo(wrap); wrap.append('<svg class="icon" focusable="false" aria-hidden="true"></svg>');
  var free = function () { if (lock) return false; lock = setTimeout(function () { lock = null; }, 200); return true; };
  var shown = function () { box.children('span').text(sel.find('option:selected').text().trim()); };
  var rows = function () { return ul.children('.dropdown-option:not(.hidden,.is-disabled)'); }, focusRow = function (li, still) { ul.find('.is-focused').removeClass('is-focused'); li.addClass('is-focused'); if (li[0]) { if (!still) ul[0].scrollTop = li[0].offsetTop - ul[0].offsetTop; search.attr('aria-activedescendant', li.children('a').attr('id')); } };
  var draw = function () { ul.empty(); sel.find('option').each(function (n) { ul.append($('<li class="dropdown-option" role="none"></li>').attr('data-val', this.value).toggleClass('is-selected', this.selected).toggleClass('is-disabled', this.disabled).append($('<a href="#" role="option"></a>').attr({ id: id + '-option-' + n, tabindex: -1, 'aria-selected': String(this.selected) }).text(this.text))); }); if (!ul.children().length) ul.append('<li class="dropdown-option is-disabled is-placeholder no-results" role="presentation"><span>No results</span></li>'); };
  /** Lists of codes: what the server has for the text, the chosen row always among it. */
  var fetchRows = function (then) { var parent = el.dataset.after; busy = true; $.getJSON('/hcm/Jobs/states', { fieldId: code, contains: term, parent: parent ? (model[parent] || '') : '' }).done(function (r) { busy = false; var was = sel.find('option:selected')[0], keep = was && was.value ? [was.value, was.text] : null;
      sel.empty().append('<option value=""> </option>'); r.states.concat(keep && !r.states.some(function (s) { return s[0] === keep[0]; }) ? [keep] : []).forEach(function (s) { sel.append($('<option></option>').val(s[0]).text(s[1])); }); if (r.hasMore) sel.append('<option value="NANSearch" disabled>Refine search</option>'); el.value = keep ? keep[0] : ''; then(); }); };
  this.close = function (how) { if (!panel || !panel.hasClass('is-closable') || !free()) return; term = ''; clearTimeout(timer); shown(); panel.remove(); panel = null; box.removeClass('is-open').attr('aria-expanded', 'false'); $(document).off('click.' + id); $('.scrollable').off('scroll.' + id); if (how !== 'click') box.trigger('focus'); };
  var openList = function () { all.forEach(function (l) { if (l !== me) l.close('cancel'); }); panel = $('<div class="dropdown-list"><label class="audible">Type to filter</label><input type="text" class="dropdown-search" autocomplete="off"><span class="trigger"><svg class="icon"></svg></span><ul role="listbox" aria-label="Dropdown"></ul></div>').attr({ id: id + '-list', 'data-element-id': id }); ul = panel.children('ul').attr('id', id + '-listbox'); search = panel.children('input').attr('id', id + '-search'); panel.children('label').attr('for', id + '-search');
    draw(); panel.appendTo('body').css({ left: box.offset().left, top: box.offset().top }); box.addClass('is-open').attr('aria-expanded', 'true'); search.val(term || sel.find('option:selected').text().trim()); focusRow(ul.find('.is-selected').first()); search.trigger('focus'); if (!term) search[0].select(); else filter();
    search.on('input', function () { term = search.val(); clearTimeout(timer); timer = setTimeout(filter, 300); }).on('keydown', key);
    ul.on('click', 'li', function (e) { e.preventDefault(); e.stopPropagation(); if (!$(this).is('.is-disabled')) pick($(this)); }).on('mouseenter', 'li', function () { focusRow($(this), true); });
    setTimeout(function () { if (panel) panel.addClass('is-closable'); }, 100); $(document).on('click.' + id, function (e) { if (!$(e.target).closest('.dropdown-list').length) me.close('cancel'); }); setTimeout(function () { if (panel) $('.scrollable').on('scroll.' + id, function () { me.close('cancel'); }); }, 400); };
  var filter = function () { if (!panel) return; if (code) return fetchRows(function () { if (panel) draw(); }); ul.find('.no-results').remove(); var q = term.toLowerCase(); ul.children().each(function () { $(this).toggleClass('hidden', !!q && $(this).text().toLowerCase().indexOf(q) < 0); }); if (!rows().length) ul.append('<li class="dropdown-option is-disabled is-placeholder no-results" role="presentation"><span>No results</span></li>'); focusRow(rows().first()); };
  var set = function (li) { var o = sel.find('option').filter(function () { return this.value === li.attr('data-val'); })[0]; if (o && !o.selected) { o.selected = true; shown(); sel.trigger('change').triggerHandler('selected'); } }, pick = function (li) { set(li); me.close('select'); };
  var key = function (e) { var r = rows(), n = r.index(ul.find('.is-focused')); if (e.which === 40 || e.which === 38) { e.preventDefault(); focusRow(r.eq(Math.max(0, Math.min(r.length - 1, n + (e.which === 40 ? 1 : -1))))); } else if (e.which === 13) { e.preventDefault(); e.stopPropagation(); if (n >= 0) pick(r.eq(n)); } else if (e.which === 9) { if (n >= 0) set(r.eq(n)); me.close('tab'); } else if (e.which === 27) { e.stopPropagation(); me.close('cancel'); } };
  this.open = function () { if (!free() || el.disabled) return; if (code) fetchRows(openList); else openList(); };
  box.on('click', function (e) { e.stopPropagation(); if (panel || busy) me.close('cancel'); else me.open(); }).on('keydown', function (e) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) >= 0) { e.preventDefault(); if (!panel) me.open(); } else if (e.key.length === 1 && !code && !panel && !e.ctrlKey && !e.metaKey) { term = e.key; me.open(); } else if (e.key === 'Escape' && panel) me.close('cancel'); });
  label.on('click', function () { box.trigger('focus'); });
  sel.on('change', function () { take(id, el.value ? el.selectedOptions[0].text : ''); }).on('updated', function (e) { e.stopPropagation(); me.close('cancel'); shown(); });
  this.empty = function () { if (!el.value) return; sel.empty().append('<option value=""> </option>'); shown(); take(id, ''); };
  shown();
}
var all = $('select.dropdown').get().map(function (el) { return el.list = new List(el); });
$('[data-after]').each(function () { var el = this; $(document.getElementById(el.dataset.after)).on('change', function () { el.list.empty(); }); });
$('.btn-next').on('click', function () { var gaps = need.filter(function (id) { return !model[id]; }); gaps.forEach(function (id) { say(id, 'Required'); }); window.__refused = gaps; if (!gaps.length) { window.__done = true; $('#page-title').text('Review'); } });
window.__answers = function () { var out = {}; document.querySelectorAll('[bindid]').forEach(function (e) { out[e.getAttribute('bindid')] = e.type === 'checkbox' ? !!model[e.id] : model[e.id] || ''; }); return out; };
/** What stands in the drawn lists: must be what the site knows. */
window.__shown = function () { var out = {}; $('select.dropdown').each(function () { out[this.getAttribute('bindid')] = $(this).next().find('div.dropdown > span').text(); }); return out; };`;

/** `codes`: { name: rows, or (parent) => rows }, the lists the server keeps. */
export function site({ title = 'Job Application', heading = 'Job Application', body, codes = {} }) {
  const p = libPage({ title, head: CSS, scripts: ['jquery/dist/jquery.min.js'], js: JS, body: `<lm-app><header class="header is-personalizable"><div class="title"><h1 id="page-title">${heading}</h1></div></header><div class="page-container scrollable" role="main"><lm-form id="${FORM}"><lm-form-content><lm-form-content-form><div attr-data-test="lm-form-standard"><lm-form-layout class="form-layout-compact">${body}</lm-form-layout></div></lm-form-content-form></lm-form-content></lm-form></div>
    <div class="toolbar"><button type="button" class="btn-secondary btn-previous" aria-label="Go to previous step">Previous</button> <button type="button" class="btn-primary btn-next" aria-label="Go to next step">Next</button> <button type="button" class="btn-secondary btn-save-close">Save &amp; Close</button></div></lm-app>` });
  return { ...p, routes: { ...p.routes, '/hcm/Jobs/states': (req, u) => { const all = codes[u.searchParams.get('fieldId')], rows = (typeof all === 'function' ? all(u.searchParams.get('parent')) : all).map((t, i) => [`${i + 1}`, t]).filter(([, t]) => t.toLowerCase().includes(u.searchParams.get('contains').toLowerCase())); return { type: 'application/json', delay: 250, body: JSON.stringify({ states: rows.slice(0, 25), hasMore: rows.length > 25 }) }; } } };
}

// ---- For steps() and human() --------------------------------------------------------------------------------------
export async function type(page, field, value) { await page.click(`[id="${idOf(field)}"]`, { count: 3 }); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
/** Click the drawn list as soon as nothing lies over it, again if it stays closed. false: no chance for ten seconds. */
export async function openList(page, field) {
  const id = idOf(field);
  for (let i = 0; i < 40; i++) { await wait(220); if (await page.click(`[id="${id}-dropdown"]`).then(() => page.waitForSelector(`[id="${id}-search"]`, { timeout: 700 })).catch(() => null)) return true; }
  return false;
}
/** Open the list, look for the words, click the row. A person starts again when the list closes under their hands: returns how often it did. */
export async function choose(page, field, words, typed = words) {
  const id = idOf(field), ok = (p) => p.then((r) => r ?? true, () => null);
  const row = (i, t) => { const list = document.getElementById(`${i}-list`); if (!list) return 'closed'; return [...list.querySelectorAll('li:not(.hidden) a')].find((a) => a.textContent.trim() === t && a.closest('ul').querySelectorAll('li:not(.hidden)').length < 8); };
  const taken = (i, t) => !document.getElementById(`${i}-list`) && document.getElementById(`${i}-dropdown`).textContent.trim() === t;
  for (let again = 0, closed = 0; again < 6; again++) {
    if (!await openList(page, field)) continue;
    await page.keyboard.type(typed); await wait(650); // the look at the rows before the click
    const found = (await ok(page.waitForFunction(row, { timeout: 4000 }, id, words)))?.asElement();
    if (found && await ok(found.click()) && await ok(page.waitForFunction(taken, { timeout: 2000 }, id, words))) return closed;
    if (!found) closed++;
  }
  throw new Error(`${field}: "${words}" could not be chosen in six tries`);
}
