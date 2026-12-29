/**
 * Shared parts of a simulated PeopleFluent (Peopleclick) application, careers.peopleclick.com/careerscp/client_<short name>/…,
 * for an invented employer. A real job page and the sign-in page behind "Apply Now" were seen (December 2026); the application
 * itself needs an account. Taken over from those two pages and from the scripts and styles they load:
 *  - every box is a row #pf-rwd-formdata-<CODE>-row with <label for="com.peopleclick.cp.formdata.<CODE>">; a required one is
 *    followed by the words "This field is required." for screen readers, always, not only after a mistake;
 *  - each list outside the questionnaire lies transparent (opacity 0) over a <span class="customSelect"> that shows its text;
 *  - a list that depends on another one is disabled, and gets its rows from the server after the other one was chosen;
 *  - dates are lists <CODE>__MONTH, __DAY and __YEAR; "currently employed" disables and empties those of the end date;
 *  - search boxes (<typeahead-dir>): rows after 150 ms and an answer of the server; text that is not a row is thrown out when the
 *    box is left, and the key the site sends is only written when the box is left after a row was chosen;
 *  - "Add" in work history and education sends the whole page to the server, which answers with one more section;
 *  - Enter anywhere but in a big text box presses the page's main button.
 * From memory: the codes that don't start with CP_WH_END_DATE, the order and wording of the boxes, titles of the later pages.
 */
import { libPage } from '../../harness/pages.mjs';

export const COMPANY = 'Harborview Institute', TITLE = 'Senior Data Analyst', BASE = '/careerscp/client_harborview/external/', url = `https://careers.peopleclick.com${BASE}jobDetails/startJobApp.html`;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const P = 'com.peopleclick.cp.formdata.', esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), JQ = 'jquery/dist/jquery.min.js';
const CSS = `body{margin:0;font:14px/20px "Open Sans",Arial,sans-serif;color:#333}.container-fluid{max-width:900px;margin:0 auto;padding:0 15px}.form-group{margin-bottom:15px;position:relative}.form-control{width:90%;height:34px;box-sizing:border-box;padding:6px 12px;border:1px solid #ccc;font:inherit}textarea.form-control{height:90px}
.customSelect{width:90%;height:30px;overflow:hidden}.customSelectInner{width:100%;white-space:nowrap}.customSelectDisabled{background:#ddd}.pf-accessibility-hidden{position:absolute;left:0;top:-500px;width:1px;height:1px;overflow:hidden}.pf-rwd-required-field-icon::before{content:"*";color:#c00}.pf-rwd-error{color:#a94442}.has-error label{color:#a94442}
.pf-monthselect,.pf-dateselect,.pf-yearselect{display:inline-block;width:110px;position:relative}.dropdown-menu{position:absolute;z-index:1000;margin:0;padding:5px 0;list-style:none;background:#fff;border:1px solid #ccc;max-height:200px;overflow:auto}.dropdown-menu li a{display:block;padding:3px 20px;cursor:pointer}.dropdown-menu li.active{background:#337ab7}.invisible{visibility:hidden}fieldset{border:0;margin:0;padding:0}.pf-rwd-questionnaireQuestion{margin-bottom:10px}.btn{padding:6px 12px}`;

/** One row. `error`: what the server said about it. */
const row = (code, label, control, { required, hidden, error, labelFor = code } = {}) => `<div id="pf-rwd-formdata-${code.replace(/\./g, '-')}-row" class="form-group pf-rwd-commonIndividual-row${error ? ' has-error' : ''}"${hidden ? ' style="display:none"' : ''}><span id="com.peopleclick.cp.fieldlabel.${code}" class="pf-rwd-commonFieldLabel"><label for="${P}${labelFor}"${required ? ' class="pf-rwd-required-field-label"' : ''}> ${label}</label></span>
  <div class="${code.split('.').pop()}">${control}${required ? `<span id="${code}_requiredIcon" class="glyphicon glyphicon-asterisk pf-rwd-required-field-icon" aria-hidden="true"></span><span class="pf-accessibility-hidden"> This field is required. </span>` : ''}${error ? `<div id="dynamicError${code}" class="pf-rwd-error">${error}</div>` : ''}</div></div>`;
const list = (code, options, v, { more = '', first = 'Select' } = {}) => `<select class="form-control" name="${P}${code}" id="${P}${code}"${more}><option value="">${first}</option>${options.map((o) => { const [value, text] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(value)}"${String(v) === String(value) ? ' selected' : ''}>${text}</option>`; }).join('')}</select>`;
/** What a page can ask for. Each takes (values, errors) and gives HTML; `need` lists what the server insists on. */
export const text = (code, label, { required, max = 100, type = 'text', area } = {}) => ({ need: required ? [code] : [], html: (v, e) => row(code, label, area ? `<textarea class="form-control" maxlength="${max}" name="${P}${code}" id="${P}${code}">${esc(v[code])}</textarea>` : `<input type="${type}" class="form-control" maxlength="${max}" name="${P}${code}" id="${P}${code}" value="${esc(v[code])}" autocomplete="off">`, { required, error: e[code] }) });
export const select = (code, label, options, { required, child } = {}) => ({ need: required ? [code] : [], html: (v, e) => row(code, label, list(code, typeof options === 'function' ? options(v) : options, v[code], { more: child ? ` onchange="pfSubList(this, '${child}')" data-child="${child}"` : '' }) + `<i id="${P}${code}fa-spin" class="fa fa-refresh fa-spin pf-rwd-sublist-refresh" style="display:none"></i>`, { required, error: e[code] }) });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], years = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => from - i);
export const date = (code, label, { required, day = true, from = 2030, to = 1960, off } = {}) => ({ need: required ? [`${code}__YEAR`] : [], html: (v, e) => row(code, label, `<div class="pf-monthselect">${list(`${code}__MONTH`, MONTHS.map((m, i) => [i + 1, m]), v[`${code}__MONTH`], { first: 'Month', more: off?.(v) ? ' disabled' : '' })}</div> ${day ? `<div class="pf-dateselect">${list(`${code}__DAY`, years(31, 1).reverse(), v[`${code}__DAY`], { first: 'Day', more: off?.(v) ? ' disabled' : '' })}</div> ` : ''}<div class="pf-yearselect">${list(`${code}__YEAR`, years(from, to), v[`${code}__YEAR`], { first: 'Year', more: off?.(v) ? ' disabled' : '' })}</div>`, { required, error: e[`${code}__YEAR`], labelFor: `${code}__MONTH` }) });
export const phone = (code, label, { required } = {}) => ({ need: required ? [`${code}__PHONE`] : [], html: (v, e) => row(code, label, `<div style="width:220px;position:relative">${list(`${code}__COUNTRYCODE`, [['1', 'United States (+1)'], ['1-CA', 'Canada (+1)'], ['44', 'United Kingdom (+44)'], ['49', 'Germany (+49)'], ['52', 'Mexico (+52)']], v[`${code}__COUNTRYCODE`] ?? '1', { first: 'Country Code' })}</div><input type="tel" class="form-control" maxlength="25" name="${P}${code}__PHONE" id="${P}${code}__PHONE" value="${esc(v[`${code}__PHONE`])}" autocomplete="off">`, { required, error: e[`${code}__PHONE`], labelFor: `${code}__PHONE` }) });
export const tick = (code, label, more = '') => ({ need: [], html: (v) => `<div id="pf-rwd-formdata-${code.replace(/\./g, '-')}-row" class="form-group pf-rwd-commonIndividual-row"><span id="${code}"><input type="hidden" name="${P}${code}" value=""><input type="checkbox" class="" name="${P}${code}" id="${P}${code}"${v[code] ? ' checked' : ''}${more}></span> <label for="${P}${code}" id="${P}${code}_label">${label}</label></div>` });
export const search = (code, label, { required } = {}) => ({ need: required ? [code] : [], html: (v, e) => row(code, label, `<typeahead-dir class="ng-isolate-scope"><input id="${P}${code}_query" type="text" name="${P}${code}_query" class="form-control" autocomplete="off" aria-autocomplete="list" aria-expanded="false" value="${esc(v[`${code}_query`])}"><span class="pf-input-addon-icon"><i class="fa fa-search fa-fw"></i></span><div class="pf-rwd-error" style="display:none">Please choose a value from the list.</div></typeahead-dir><input type="hidden" id="${P}${code}" name="${P}${code}" value="${esc(v[code])}">`, { required, error: e[code], labelFor: `${code}_query` }) });
export const html = (h) => ({ need: [], html: () => h });
/** Work history or education: `fields(prefix, v)` for each section, and an "Add" that goes through the server. */
export const repeater = (area, words, fields) => ({
  area, need: (v) => sections(v, area).flatMap((n) => fields(`repeater.${area}.${n}.`, v).flatMap((f) => f.need)),
  html: (v, e, path) => `${sections(v, area).map((n) => `<div class="pf-rwd-repeater-section clearfix" id="${area}_${n}"><h3 class="pf-rwd-h3">${words} ${n + 1}</h3>${fields(`repeater.${area}.${n}.`, v).map((f) => f.html(v, e)).join('')}<button type="submit" name="input" value="Delete" class="btn" onclick="pfRbDataAreaSubmitFunction('${path}','${area}','-${n}',this);">Delete</button></div>`).join('')}<div class="pf-rwd-repeater-add"><button type="submit" name="input" value="Add" class="btn" onclick="pfRbDataAreaSubmitFunction('${path}','${area}','add',this);">Add ${words}</button></div>`,
});
export const sections = (v, area) => { const n = [...new Set(Object.keys(v).map((k) => new RegExp(`^repeater\\.${area}\\.(\\d+)\\.`).exec(k)?.[1]).filter(Boolean).map(Number))].sort((a, b) => a - b); return n.length ? n : [0]; };

const JS = `
var P = '${P}', esc = function (s) { return s.replace(/\\./g, '\\\\.'); }, areas = function (n, i, url, b) { document.getElementById('dataAreaCode').value = n; document.getElementById('dataIndex').value = i; pfChangeFormAction(url, b); };
function pfChangeFormAction(url, b) { jQuery(b).closest('form').attr('action', url); }
function pfRbDataAreaSubmitFunction(url, area, index, b) { areas(area, index, url, b); }
function body_onKeyPress(e) { var t = e.target.localName, k = (e.target.type || '').toLowerCase(); if (t === 'textarea' || t === 'a' || ((t === 'input' || t === 'button') && k === 'submit')) return true; if (e.which === 13) document.getElementById('continueButton').click(); return e.which !== 13; }
jQuery.fn.customSelect = function () { return this.each(function () {
  var s = jQuery(this), inner = jQuery('<span/>').addClass('customSelectInner'), box = jQuery('<span/>').append(inner).addClass('customSelect ' + (s.attr('class') || '')), show = function () { inner.html(s.find(':selected').html() || '&nbsp;'); };
  s.after(box).addClass('hasCustomSelect').on('render.customSelect', function () { show(); box.css({ display: 'inline-block' }).toggleClass('customSelectDisabled', !!s.attr('disabled')); inner.css({ display: 'inline-block' }); s.css({ '-webkit-appearance': 'menulist-button', position: 'absolute', opacity: 0 }); }).on('change.customSelect', show).trigger('render.customSelect');
}); };
function pfSubList(parent, child) {
  var c = jQuery('#' + esc(P + child)), spin = jQuery('#' + esc(P + child + 'fa-spin'));
  if (!parent.value) { c.val('').attr('disabled', 'disabled').addClass('pf-rwd-disable').trigger('render'); return; }
  spin.css('display', 'inline-block'); c.attr('disabled', 'disabled').addClass('pf-rwd-disable').trigger('render');
  jQuery.ajax({ url: '${BASE}../../api/sublist', data: { fielddef: child, value: parent.value }, dataType: 'json', cache: false }).done(function (r) {
    c.find('option').remove(); c.append('<option value="">Select</option>'); jQuery.each(r[child].list, function (i, o) { c.append(jQuery('<option/>').val(o.key).text(o.display)); });
    if (r[child].list.length) c.removeAttr('disabled').removeClass('pf-rwd-disable'); c.trigger('render'); spin.css('display', 'none'); }); }
function toggleEndDate(name, n) { var box = [].filter.call(document.getElementsByName(name), function (e) { return e.type !== 'hidden'; })[0]; ['DAY', 'MONTH', 'YEAR'].forEach(function (k) { var e = document.getElementById(P + 'repeater.CP_WH.' + n + '.CP_WH_END_DATE__' + k); if (!e) return; e.disabled = box.checked; if (box.checked) e.value = ''; jQuery(e).trigger('render'); }); }
/** ui-bootstrap's typeahead with the site's own checks around it. */
jQuery('typeahead-dir').each(function (nr) {
  var root = this, input = root.querySelector('input'), key = document.getElementById(input.id.replace(/_query$/, '')), err = root.querySelector('.pf-rwd-error'), code = input.id.replace(P, '').replace('_query', ''), list = [], model, timer, inside = false, ul = document.createElement('ul');
  ul.className = 'dropdown-menu ng-isolate-scope'; ul.id = 'typeahead-' + nr + '-1177'; ul.setAttribute('role', 'listbox'); ul.style.display = 'none'; input.after(ul); input.setAttribute('aria-owns', ul.id);
  var close = function () { ul.style.display = 'none'; input.setAttribute('aria-expanded', 'false'); ul.textContent = ''; }, active = 0;
  var choose = function (i) { model = list[i]; input.value = model.display; close(); setTimeout(function () { input.focus(); }, 0); };
  var mark = function (i) { active = i; [].forEach.call(ul.children, function (li, j) { li.classList.toggle('active', i === j); }); };
  input.addEventListener('input', function () { var q = input.value; inside = true; model = undefined; clearTimeout(timer); if (!q) { model = ''; close(); return; } timer = setTimeout(function () {
    jQuery.getJSON('${BASE}../../api/typeahead', { query: q, fielddef: code }, function (r) { if (!inside || q !== input.value) return; list = r.list; ul.textContent = ''; if (!list.length) return close();
      list.forEach(function (o, i) { var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = ul.id + '-option-' + i; li.innerHTML = '<a tabindex="-1"></a>'; li.firstChild.textContent = o.display; li.addEventListener('mouseenter', function () { mark(i); }); li.addEventListener('click', function () { choose(i); }); ul.appendChild(li); });
      ul.style.display = 'block'; ul.style.left = input.offsetLeft + 'px'; ul.style.top = input.offsetTop + input.offsetHeight + 'px'; input.setAttribute('aria-expanded', 'true'); mark(0); }); }, 150); });
  input.addEventListener('keydown', function (e) { if (!ul.children.length) return; if (e.which === 40) { e.preventDefault(); mark((active + 1) % list.length); } else if (e.which === 38) { e.preventDefault(); mark((active || list.length) - 1); } else if (e.which === 13 || e.which === 9) { e.preventDefault(); choose(active); } else if (e.which === 27) { e.stopPropagation(); close(); } });
  document.addEventListener('click', function (e) { if (e.target !== input && ul.children.length && !ul.contains(e.target)) close(); });
  input.addEventListener('blur', function () { inside = false; setTimeout(function () {
    if (model === undefined) { var t = input.value.trim().toLowerCase(), hit = list.filter(function (o) { return o.display.toLowerCase() === t; })[0]; if (!input.value) return; if (hit) { key.value = hit.key; input.value = hit.display; err.style.display = 'none'; } else { model = ''; input.value = ''; key.value = ''; err.style.display = ''; } }
    else { if (model.key) key.value = model.key; else if (model === '') key.value = ''; err.style.display = 'none'; } }, 0); });
  if (input.value) model = { display: input.value, key: key.value };
});
jQuery('select').not('select[multiple],.pf-rwd-questionnaireQuestion select').customSelect();
jQuery('[data-child]').each(function () { var c = jQuery('#' + esc(P + this.dataset.child)); if (!this.value) c.attr('disabled', 'disabled').addClass('pf-rwd-disable').trigger('render'); });
document.body.onkeypress = body_onKeyPress;`;

/**
 * `pages`: [{ path, heading, title, items, check(v) }]. Every page sends itself to its own address, and the server answers with
 * the next page there, or with the same one and what is wrong. `sublist(field, value)` and `lookup(field, query)`: the server's lists.
 * `decoys`: the two hidden boxes against the browser's own autofill. They stand in the real sign-in form; whether also here is not known.
 */
export function site(pages, { sublist = () => [], lookup = () => [], decoys = false } = {}) {
  const saved = {}, body = (i, v, e) => { const p = pages[i];
    if (!p) return '<h1 class="pf-rwd-h1-title">Thank You</h1><p>Your application has been submitted.</p>';
    return `<div id="pf-rwd-mainBodyId" class="container-fluid"><header class="pf-themeHeader-Section"><a href="../search/search.html">Careers</a></header><div class="col-xs-12 pf-rwd-h1 pf-rwd-page-title"><h1 class="pf-rwd-h1-title">${p.heading}</h1></div>
      <form name="jobApplicationForm" method="post" id="jobApplicationForm" autocomplete="off" action="#">${decoys ? '<label for="autocompleteoffusername" style="display:none;">autocompleteoffusername</label><input type="text" id="autocompleteoffusername" name="autocompleteoffusername" style="display:none;"><label for="autocompleteoffpassword" style="display:none;">autocompleteoffpassword</label><input type="password" id="autocompleteoffpassword" name="autocompleteoffpassword" style="display:none;">' : ''}
      <input type="hidden" name="jobApplicationId" value="77120"><input type="hidden" id="dataAreaCode" name="dataAreaCode" value=""><input type="hidden" id="dataIndex" name="dataIndex" value="">${p.items.map((f) => f.html(v, e, BASE + p.path)).join('\n')}
      <hr class="pf-rwd-horiline"><div class="pf-rwd-signinbuttoncon"><button type="submit" name="input" value="Continue" onclick="pfChangeFormAction('${BASE}${p.path}',this);" id="continueButton" class="btn pf-rwd-primarybutton">Continue</button> <button type="button" class="btn" id="previousButton">Previous</button></div></form></div><div id="cpPageName" style="display:none;">${p.path}</div>`; };
  const doc = (i, v = saved, e = {}) => libPage({ title: pages[i] ? pages[i].title ?? pages[i].heading : 'Thank You', head: `<style>${CSS}</style><script>window.__page = ${i}; window.__refused = ${JSON.stringify(e)}; window.__saved = ${JSON.stringify(saved)};
    window.__answers = function () { var out = Object.assign({}, window.__saved), f = document.getElementById('jobApplicationForm'), cut = function (k) { return k.replace('${P}', ''); }; if (!f) return out; [].forEach.call(f.elements, function (e) { if (e.name.indexOf('${P}') === 0) out[cut(e.name)] = ''; }); new FormData(f).forEach(function (v, k) { if (k.indexOf('${P}') === 0 && v) out[cut(k)] = v; }); return out; };</script>`, scripts: [JQ], body: body(i, v, e), js: pages[i] ? JS : '' });
  const routes = { ...doc(0).routes, [`${BASE}jobDetails/startJobApp.html`]: () => doc(0).html,
    '/careerscp/api/sublist': (req, u) => ({ type: 'application/json', delay: 250, body: JSON.stringify({ [u.searchParams.get('fielddef')]: { list: sublist(u.searchParams.get('fielddef'), u.searchParams.get('value')).map(([key, display]) => ({ key, display })) } }) }),
    '/careerscp/api/typeahead': (req, u) => ({ type: 'application/json', delay: 200, body: JSON.stringify({ info: [], list: lookup(u.searchParams.get('fielddef'), u.searchParams.get('query')).map(([key, display]) => ({ key, display })) }) }) };
  pages.forEach((p, i) => { routes[BASE + p.path] = (req) => {
    if (req.method() !== 'POST') return doc(i).html;
    const sent = new URLSearchParams(req.postData() ?? ''), v = {};
    for (const [k, x] of sent) if (k.startsWith(P)) v[k.slice(P.length)] = x || v[k.slice(P.length)] || '';
    const own = /^(?:Add|Delete)$/.test(sent.get('input')), area = own && sent.get('dataAreaCode'), what = own && sent.get('dataIndex'); // the pressed button sends its own name and value
    if (area && what === 'add') { v[`repeater.${area}.${Math.max(...sections(v, area)) + 1}.NEW`] = ''; return doc(i, v).html; }
    if (area && what?.startsWith('-')) { for (const k of Object.keys(v)) if (k.startsWith(`repeater.${area}.${what.slice(1)}.`)) delete v[k]; return doc(i, v).html; }
    const need = p.items.flatMap((f) => (typeof f.need === 'function' ? f.need(v) : f.need)), e = Object.fromEntries(need.filter((k) => !v[k]).map((k) => [k, 'This field is required.']));
    Object.assign(e, p.check?.(v));
    if (Object.keys(e).length) return doc(i, v, e).html;
    Object.assign(saved, v); return doc(i + 1).html;
  }; });
  return { routes };
}

// ---- For steps() and human() --------------------------------------------------------------------------------------
export const box = (code) => `[id="${P}${code}"]`;
export async function type(page, code, value) { await page.click(box(code), { count: 3 }); await page.keyboard.press('Backspace'); if (value) await page.keyboard.type(value); await page.keyboard.press('Tab'); }
/** Choose from a plain list with the keyboard. */
export async function choose(page, code, words) { await page.waitForFunction((s) => { const e = document.querySelector(s); return e && !e.disabled; }, { timeout: 4000 }, box(code)); await page.focus(box(code)); await page.keyboard.type(words); await page.keyboard.press('Tab'); }
export async function find(page, code, typed, words) {
  await page.click(box(`${code}_query`), { count: 3 }); await page.keyboard.type(typed);
  const row = await page.waitForFunction((t) => [...document.querySelectorAll('.dropdown-menu li a')].find((a) => a.offsetParent && a.textContent === t), { timeout: 4000 }, words);
  await row.click(); await wait(60); await page.keyboard.press('Tab'); await wait(30);
}
/** Press the main button. True when the next page came, else what the site complains about. */
export async function next(page) { const at = await page.evaluate(() => window.__page); await Promise.all([page.waitForNavigation(), page.click('#continueButton')]); const now = await page.evaluate(() => [window.__page, window.__refused]); return now[0] > at ? true : JSON.stringify(now[1]); }
