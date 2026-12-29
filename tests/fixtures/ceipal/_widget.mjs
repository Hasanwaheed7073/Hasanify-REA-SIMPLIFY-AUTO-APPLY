/**
 * Ceipal, job widget: the agency's own website loads jobsapi.ceipal.com/APISource/widget.js, which puts a frame of
 * jobsapi.ceipal.com/APISource/v2/index.html into the page. "Easy Apply" opens a Bootstrap window inside that frame.
 *
 * From the widget's public page and its public script (one visit; without an agency's key it lists no jobs): the frame's
 * titles, the job's name in a <div>, the window with a heading that never gets the job's name, a second window with fields
 * that stays hidden, tags, classes, ids, names, labels whose `for` belongs to nothing, and what every kind of field does:
 *   country      an inline onchange empties the states and asks the server for new ones, a veil over the page meanwhile;
 *                the label of the states is written anew (without its star), the one of the zip code too
 *   skills       jQuery tagsInput: a comma, Enter or leaving the small box makes a tag, Backspace in an empty box removes one
 *   several      multiple-select: the list is hidden, a button without a word stands in for it; "Apply" reads the hidden list,
 *                a tick in the drawn rows writes into it. Escape or a press elsewhere closes the rows
 *   dates        a text box, `data-date-format="yyyy-mm-dd"`, sent as it stands there. (bootstrap-datepicker here, the
 *                closest relative that is installed: same way to open, close and read)
 *   one of two   radio buttons; the first one is always ticked beforehand, all share one id
 * Invented: the agency, the frame's html as the server sends it to the loader, the words and the order of the fields (the words
 * are those of Ceipal's candidate portal), the agency's questions, the numbers of states and options.
 * The picture with six characters and the terms belong to the applicant.
 */
import fs from 'node:fs';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { wordpress } from '../wordpress/_site.mjs';
import { COUNTRIES, STATES, WORK } from './_form.mjs';

export const AT = 'https://www.northbarrow.example/careers/?job_id=SW52ZW50ZWRKb2JGb3JUZXN0cw==';
const API = 'https://jobsapi.ceipal.com/APISource', NUMBER = { 'United States': 840, Canada: 124, India: 356, 'United Kingdom': 826 };
const numbered = (list) => list.map((name, i) => ({ id: NUMBER[name] ?? 1000 + i, name }));
const DATA = { countries: numbered(COUNTRIES), work: numbered(WORK), states: { 840: numbered(STATES), 124: numbered(['Alberta', 'British Columbia', 'Ontario', 'Quebec']) } };

const f = (group, key, label, kind, must, more) => ({ group, key, label, kind, must, ...more });
const standard = (...a) => f('standard_fields', ...a);
const CONTACT = [
  standard('firstname', 'First Name', 'text', true), standard('lastname', 'Last Name', 'text', true), standard('email', 'Email', 'text_email', true), standard('mobile_number', 'Contact Number', 'text_mobile', true),
  standard('address', 'Address', 'text'), standard('country', 'Country', 'country', true), standard('state', 'State', 'state', true), standard('city', 'City', 'city', true), standard('zipcode', 'Zip Code', 'text_zipcode'),
  standard('work_authorization', 'Work Authorization', 'work', true), standard('technology', 'Skills', 'tags'),
];
const RESUME = f('document_fields', 'resume', 'Resume', 'file', true);
/** Questions of one agency, one of every kind the widget can draw for them. */
export const QUESTIONS = [
  f('custom_fields', 'field_11', 'Highest Level of Education', 'dropdown', true, { options: ['High School', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'] }),
  f('custom_fields', 'field_12', 'How did you hear about us?', 'several', false, { options: ['Company Website', 'Employee Referral', 'Indeed', 'LinkedIn', 'Monster'] }),
  f('custom_fields', 'field_13', 'Which employment types are you open to?', 'several', true, { options: ['W2', 'C2C', '1099', 'Full Time'] }),
  f('submission_fields', 'field_14', 'Expected Hourly Rate (USD)', 'text_number', true), f('submission_fields', 'field_15', 'Available Start Date', 'date', true),
  f('questions', 'question_71', 'Are you legally authorized to work in the United States?', 'radio', true, { options: ['Yes', 'No'] }),
  f('questions', 'question_72', 'Will you now or in the future require visa sponsorship?', 'radio', true, { options: ['Yes', 'No'] }),
];

function LOADER() {
  const { ceipalApiKey: key, ceipalCareerPortalId: portal } = document.currentScript.dataset, job = new URLSearchParams(location.search).get('job_id') ?? '';
  setTimeout(() => { document.querySelector('#example-widget-container').innerHTML = `<iframe id="careers_api_source" src="https://jobsapi.ceipal.com/APISource/v2/index.html?api_key=${key}&cp_id=${portal}&bgcolor=&job_id=${job}" width="100%" height="200" frameborder="0"></iframe>`; }, 250);
  addEventListener('message', (e) => { if (e.data?.func === 'changeIframeHeight') document.querySelector('#careers_api_source').style.height = `${Math.max(e.data.height_px, 200) + 70}px`; });
}

function SITE({ fields, data }) {
  const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)], el = (html) => Object.assign(document.createElement('template'), { innerHTML: html.trim() }).content.firstElementChild;
  const later = (ms, what) => setTimeout(what, ms), option = (value, text) => `<option value="${value}">${text}</option>`;
  const idOf = (q) => ({ country: 'countryformlist', state: 'stateformlist', city: 'cityformlist', tags: `${q.key}1` })[q.kind] ?? q.key;

  // ── drawing ───────────────────────────────────────────────────────────────
  const box = (q, inner) => `<div class="ph-wrapper has-feedback" id="error_${idOf(q)}"><label for="${q.group}.${q.key}" class="crsPholder">${q.label}${q.must ? '<span style="color:red">*</span>' : ''}</label>${inner}<div class="with-errors error_msg"></div></div>`;
  const input = (q, type, more = '') => `<input name="${q.group}.${q.key}" class="crsField form-control ${type}" type="text" id="${idOf(q)}" data-type="${type}" ${more}/>`;
  const list = (q, options, more = '', cls = '') => `<select name="${q.group}.${q.key}" class="crsField form-control ${cls} dropdown" id="${idOf(q)}" data-type="dropdown" ${more}>${options}</select>`;
  const DRAW = {
    city: (q) => input(q, 'text'), tags: (q) => input(q, 'multi_select_text'), date: (q) => input(q, 'datetimepicker', 'data-date-format="yyyy-mm-dd" autocomplete="off"'),
    text_mobile: (q) => input(q, 'text_mobile', 'onkeypress="return (event.charCode !=8 &amp;&amp; event.charCode ==0 || (event.charCode >= 48 &amp;&amp; event.charCode <= 57) || (event.charCode == 43 || event.charCode == 40 || event.charCode == 41 || event.charCode == 45))"'),
    country: (q) => list(q, '', 'onchange="loadStates(this.value, 1, &quot;stateformlist&quot;,false)"', 'countries_list_class'), state: (q) => list(q, option('', 'Select')), work: (q) => list(q, ''),
    dropdown: (q) => list(q, option('', 'Select Value') + q.options.map((o, i) => `<option data-key="${i + 1}" value="${i + 1}">${o}</option>`).join('')),
    several: (q) => `<select name="${q.group}.${q.key}" class="crsField multi_select" id="${q.key}" data-type="multi_select" multiple="multiple" style="width:268px">${q.options.map((o) => `<option data-key="${o}" value="${o}">${o}</option>`).join('')}</select><input type="hidden" name="${q.group}.${q.key}" id="hidden_${q.key}">`,
    radio: (q) => `<br><div class="radio-horz-p label-mrgn">${q.options.map((o, i) => `<label for="${q.group}.${q.key}"><input type="radio" name="${q.group}.${q.key}" id="${q.key}" value="${o}" ${i ? '' : 'checked="checked"'} data-type="radio_button"> ${o}</label>`).join('')}</div>`,
    file: (q) => `<input type="file" name="${q.group}.${q.key}" class="crsField form-control file_upload" id="${q.key}" data-type="file_upload" accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">`,
  };
  const part = (group) => { const own = fields.filter((q) => q.group === group); return own.length ? `<ul class="crsPop-ul">${own.map((q) => `<li${q.kind === 'several' ? ' class="multiple_select_block"' : ''}>${box(q, (DRAW[q.kind] ?? ((x) => input(x, x.kind)))(q))}</li>`).join('')}</ul><div class="clearfix"></div>` : ''; };

  /** jQuery tagsInput: a new tag goes behind the others; when one goes, all are drawn again from the text that is sent. */
  function tagBox(real) {
    const holder = el(`<div id="${real.id}_tagsinput" class="tagsinput" style="width:auto;height:auto"><div id="${real.id}_addTag"><input id="${real.id}_tag" value="" data-default=""></div><div class="tags_clear"></div></div>`), small = $('input', holder), last = small.parentElement, all = () => real.value.split(',').filter(Boolean);
    const put = (t) => { const tag = el('<span class="tag"><span></span><a href="#" title="Removing tag">x</a></span>'); $('span', tag).textContent = `${t}\u00a0\u00a0`; $('a', tag).onclick = (e) => { e.preventDefault(); without(t); }; last.before(tag); real.value = [...all(), t].join(','); };
    const without = (gone) => { const rest = all().filter((x) => x !== gone); holder.replaceChildren(last, holder.lastElementChild); real.value = ''; rest.forEach((t) => put(t.trim())); };
    const add = () => { const t = small.value.trim(); if (!t || all().includes(t)) return; small.value = ''; put(t); small.focus(); };
    real.style.display = 'none'; real.after(holder);
    holder.addEventListener('click', () => small.focus()); small.addEventListener('blur', add);
    small.addEventListener('keypress', (e) => { if (e.which === 44 || e.which === 13) { e.preventDefault(); add(); } });
    small.addEventListener('keydown', (e) => { const tags = $$('.tag > span', holder); if (e.keyCode === 8 && !small.value && tags.length) { e.preventDefault(); without(tags.at(-1).textContent.trim()); small.focus(); } });
  }

  /** multiple-select: what it does to the hidden list no native listener hears (jQuery's own events). */
  function severalOf(select) {
    const host = el(`<div class="ms-parent ${select.className}" style="width:268px"><button type="button" class="ms-choice"><span class="placeholder"></span><div></div></button><div class="ms-drop bottom"><div class="ms-search"><input type="text" autocomplete="off" autocorrect="off" autocapitilize="off" spellcheck="false"></div><ul style="max-height:150px"><li class="ms-select-all"><label><input type="checkbox" data-name="selectAll${select.name}"> [Select all]</label></li>${[...select.options].map((o) => `<li class="multiple" style="width:80px"><label class=""><input type="checkbox" data-name="selectItem${select.name}" value="${o.value}"><span>${o.text}</span></label></li>`).join('')}<li class="ms-no-results">No matches found</li></ul></div></div>`);
    const [choice, drop] = host.children, rows = $$('.multiple input', drop), every = $('.ms-select-all input', drop), search = $('.ms-search input', drop);
    let open = false;
    const filter = () => { const q = search.value.trim().toLowerCase(); let n = 0; for (const r of rows) { const fits = r.closest('li').textContent.toLowerCase().includes(q); r.closest('li').style.display = fits ? '' : 'none'; n += fits; } $('.ms-no-results', drop).style.display = n ? 'none' : 'block'; every.closest('li').style.display = n ? '' : 'none'; };
    const turn = (on) => { open = on; choice.lastElementChild.classList.toggle('open', on); drop.style.display = on ? 'block' : 'none'; if (on) { search.value = ''; search.focus(); filter(); } };
    const update = () => {
      const on = rows.filter((r) => r.checked), says = choice.firstElementChild;
      for (const o of select.options) o.selected = on.some((r) => r.value === o.value);
      says.classList.toggle('placeholder', !on.length); says.textContent = !on.length ? '' : on.length === rows.length ? 'All selected' : on.length > 3 ? `${on.length} of ${rows.length} selected` : on.map((r) => r.nextElementSibling.textContent).join(', ');
      rows.forEach((r) => r.closest('li').classList.toggle('selected', r.checked)); every.checked = on.length === rows.length;
    };
    select.style.display = 'none'; select.after(host);
    choice.addEventListener('click', (e) => { e.preventDefault(); turn(!open); });
    document.addEventListener('click', (e) => { if (open && !choice.contains(e.target) && !drop.contains(e.target)) turn(false); });
    host.addEventListener('keydown', (e) => { if (e.which === 27) { turn(false); choice.focus(); } });
    search.addEventListener('keyup', filter); rows.forEach((r) => r.addEventListener('click', update)); every.addEventListener('click', () => { rows.forEach((r) => { r.checked = every.checked; }); update(); });
  }

  // ── the window ────────────────────────────────────────────────────────────
  window.loadStates = (country, veil, id) => {
    const states = $(`#${id}`), label = $('label', states.parentElement); states.innerHTML = option('', 'Select');
    if (country === '') return false;
    $('#loading-message').style.display = 'block';
    later(350, () => { // the server's answer
      label.textContent = country === '826' ? 'County' : country === '124' ? 'Province' : 'State'; $('label', $('[data-type=text_zipcode]').parentElement).textContent = country === '124' ? 'Postal Code' : 'Zip Code';
      states.innerHTML = option('', country === '124' ? 'Select Province' : 'Select') + (data.states[country] ?? []).map((s) => option(s.id, s.name)).join(''); $('#loading-message').style.display = 'none';
    });
  };
  const form = $('#apply_with_application_form'), dialog = $('#apply_with_registration');
  $('#dynamic-form-fields').innerHTML = ['standard_fields', 'custom_fields', 'document_fields', 'submission_fields'].map(part).join('');
  if (fields.some((q) => q.group === 'questions')) { $('.jobQuestionsBlock').innerHTML = `<h3 class="form-fields-heading">Screening Questions</h3>${part('questions')}`; $('.jobQuestionsBlock').style.display = 'block'; }
  $$('.multi_select_text', form).forEach(tagBox); $$('select.multi_select', form).forEach(severalOf);
  if ($('.datetimepicker', form)) jQuery('.datetimepicker').datepicker({ weekStart: 1, todayBtn: true, autoclose: true, todayHighlight: true, forceParse: false, format: 'yyyy-mm-dd' });
  later(300, () => { $('#countryformlist').innerHTML = option('', 'Select Country') + data.countries.map((c) => option(c.id, c.name)).join(''); });
  later(400, () => { $('#work_authorization').innerHTML = option('', 'Select') + data.work.map((w) => option(w.id, w.name)).join(''); });
  const picture = () => { const c = el('<canvas width="100" height="40"></canvas>'), p = c.getContext('2d'); p.font = '25px Georgia'; p.strokeText(Math.random().toString(36).slice(2, 8), 4, 28); $('#captcha3').replaceChildren(c); };
  const show = (on) => { if (on) { dialog.style.display = 'block'; document.body.append(el('<div class="modal-backdrop fade in"></div>')); requestAnimationFrame(() => dialog.classList.add('in')); } else { dialog.classList.remove('in'); $('.modal-backdrop')?.remove(); later(300, () => { dialog.style.display = 'none'; }); } };
  $('#apply_with_registration_btn').addEventListener('click', () => { picture(); show(true); });
  $$('[data-dismiss=modal]', dialog).forEach((b) => b.addEventListener('click', () => show(false)));
  $('#btn_apply_job_with_reg1').addEventListener('click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });
  later(200, () => { document.title = 'Job Details'; $('.jobDetailsBlock').style.display = 'block'; parent.postMessage({ func: 'changeIframeHeight', height_px: $('.jobDetailsBlock').offsetHeight }, '*'); });

  /**
   * What "Apply" reads: everything by its id, of radio buttons the ticked one. Of skills the tags as they are drawn: one tag with
   * four skills in it is one skill nobody has. A list whose button says something else than what is sent is no answer.
   */
  window.__answers = () => {
    const out = {};
    for (const q of fields) {
      const it = document.getElementById(idOf(q)), picked = [...(it.selectedOptions ?? [])].filter((o) => o.value).map((o) => o.text);
      if (q.kind === 'radio') out[q.key] = $$('input', form).find((r) => r.name === `${q.group}.${q.key}` && r.checked)?.value ?? '';
      else if (q.kind === 'several') { const says = $('.ms-choice', it.parentElement).textContent.trim(); out[q.key] = picked.length < 4 && says !== picked.join(', ') ? `sent: ${picked.join(', ')}, shown: ${says}` : picked; }
      else if (q.kind === 'tags') out[q.key] = $$('.tag > span', it.parentElement).map((x) => x.textContent.trim());
      else out[q.key] = q.kind === 'file' ? it.files[0]?.name ?? '' : it.tagName === 'SELECT' ? picked[0] ?? '' : it.value;
    }
    return { ...out, captcha: $('#captcha-code-3').value, terms: $('#apply_terms_conditions').checked ? 'accepted' : '', elsewhere: $$('#submitResume input, .opApi-header input').map((x) => x.value).join('') };
  };
}

const CSS = `<style>*{box-sizing:border-box}body{font:14px/1.4 sans-serif;margin:0;background:#fff}.container{padding:15px}.jobDesTitle-1{font-size:26px;font-weight:700}.apply_with_reg_btn{display:inline-block;margin:14px 0;padding:8px 20px;background:#0a6fc2;color:#fff}.modal{display:none;position:fixed;inset:0;overflow:hidden auto;z-index:1050}.modal-backdrop{position:fixed;inset:0;z-index:1040;background:#000;opacity:.5}
.fade{opacity:0;transition:opacity .15s linear}.fade.in{opacity:1}.modal-backdrop.in{opacity:.5}.modal.fade .modal-dialog{transform:translate(0,-25%);transition:transform .3s ease-out}.modal.in .modal-dialog{transform:none}.modal-dialog{margin:50px auto;max-width:900px}.modal-content{background:#fff}.aWR .modal-header{padding:15px 25px;background:#f8f8f8;overflow:hidden}.modal-title{float:left;margin:0}.close{float:right}.aWR .modal-body{padding:25px}
.crsPop-ul{margin:0;padding:0}.crsPop-ul li{float:left;width:46%;min-height:64px;margin-right:4%;position:relative;list-style:none}.clearfix{clear:both}.crsPholder{display:inline-block;font-size:11px;color:#777}.form-control{display:block;width:100%;height:34px;border:0;border-bottom:1px solid #ccc;background:none;font-size:14px}.form-fields-heading{font-size:18px;margin:12px 0}.tagsinput{border:1px solid #ccc;padding:5px}.tag{display:inline-block;margin:0 5px 5px 0;padding:3px 5px;background:#cde69c}.tagsinput div{display:inline-block}
.ms-parent{display:inline-block;position:relative}.ms-choice{display:block;width:100%;height:26px;border:0;border-bottom:1px solid #ccc;background:none;text-align:left;cursor:pointer}.ms-choice>div{position:absolute;top:8px;right:4px;border:5px solid transparent;border-top-color:#555}.ms-choice>span{display:block}.ms-drop{display:none;position:absolute;z-index:1000;width:100%;background:#fff;border:1px solid #aaa}.ms-drop ul{overflow:auto;margin:0;padding:5px 8px}.ms-drop ul>li{min-height:0;float:left;width:100%!important;margin:0}.ms-no-results{display:none}
#loading-message{display:none;position:fixed;inset:0;z-index:99999;background:rgba(255,255,255,.6)}.opApi-header{display:none}</style>`;

const windowOf = `<div id="apply_with_registration" class="modal fade apply_with_registration" role="dialog"><div class="modal-dialog modal-lg"><div class="modal-content aWR"><div class="modal-header"><h4 class="modal-title">Apply for <span style="color:#002c71;font-size:22px;font-weight:700" class="show-job-title"></span> Job</h4><button type="button" class="close" data-dismiss="modal">×</button></div>
<div class="modal-body"><div id="message_block" class="text-center message_block"></div><form id="apply_with_application_form" name="apply_with_application_form" enctype="multipart/form-data" method="post" accept-charset="utf-8"><input type="hidden" name="job_id" id="apply_with_job_id" value="SW52ZW50ZWRKb2JGb3JUZXN0cw=="><input type="hidden" name="applicant_id" value="0" id="_method"><input type="hidden" name="type" value="applyWithoutRegistration" id="_method">
<div class="apply_with_mdl_body"><div id="dynamic-form-fields"></div><div class="clearfix"></div><div class="gdprBlock" style="display:none"></div><div class="jobQuestionsBlock" style="display:none"></div><div class="clearfix"></div>
<ul class="crsPop-ul"><li><div class="ph-wrapper has-feedback"><label for="captcha" class="crsPholder required">Captcha</label><div id="captcha3"></div><input type="text" name="captcha" id="captcha-code-3"><div class="with-errors error_msg"></div></div></li></ul><div class="clearfix"></div>
<ul class="crsPop-ul apply_terms_conditions_div"><li style="min-height:auto"><div class="ph-wrapper"><label for="apply_terms_conditions" class="apply_terms_conditions"><input type="hidden" name="terms_conditions" id="apply_terms_conditions_" value="0"><input type="checkbox" name="terms_conditions" id="apply_terms_conditions" value="1"> Accept terms &amp; conditions </label><div id="apply_terms_conditions_msg" class="error_msg"></div></div></li></ul></div>
<div class="clearfix"></div><div class="crsPop-row"><input class="btn crsAp-btn" id="btn_apply_job_with_reg1" type="button" value="Apply"> <a href="javascript:void(0)" title="Back" data-dismiss="modal">Cancel</a></div></form></div></div></div></div>`;
const hiddenField = (name, label) => `<li><div class="ph-wrapper has-feedback"><label for="${name}" class="crsPholder required">${label}</label><input name="${name}" id="sub-${name}" class="crsField form-control" type="text"><div class="with-errors error_msg"></div></div></li>`;
const lib = (file) => fs.readFileSync(path.join(import.meta.dirname, '../../node_modules', file), 'utf8');

/** more: further questions (QUESTIONS). job: the job's name. */
export function ceipalWidget({ more = [], job = 'Senior Data Analyst' } = {}) {
  const frame = htmlPage(`<div id="loading-message"></div><div class="opApi-header"><form id="search_form"><input type="text" name="keyword" id="search_keyword" placeholder="Search by keyword"><input type="text" name="location" id="search_location" placeholder="Location"></form></div>
<div class="jobDetailsBlock" id="jobDetailsBlock" style="display:none"><div class="container disFlex"><div class="JobDescription"><div class="jobDetRow"><div class="backJobBoard"><a href="#">&lt;&lt; Back to all jobs</a></div></div><div class="jobDetRow mt-30"><div class="jobDesTitle-1 position_title">${job}</div><div class="postDateInfo"><span class="location">Austin, TX</span><span class="posted"> | </span><span class="created">Posted 3 days ago</span></div></div>
<div class="jobDetRow mt-15"><div class="jobApplyBtns"><a href="#" id="apply_with_registration_btn" onclick="event.preventDefault()" class="apply_with_reg_btn isATS shared-job-cta showAtsEasyApply" title="Apply" data-toggle="modal" data-target="#apply_with_registration">Easy Apply <i class="fa fa-caret-right"></i></a></div></div><div id="job_description" style="min-height:420px"><p><b>Job description</b></p><p>Our client looks for somebody who turns raw numbers into reports people read.</p></div></div></div></div>${windowOf}
<div id="submitResume" class="modal fade in" role="dialog"><div class="modal-dialog modal-lg"><div class="modal-content aWR"><div class="modal-header"><h4 class="modal-title">Submit Resume</h4></div><form id="submit_resume_form" method="post"><ul class="crsPop-ul">${hiddenField('firstname', 'First Name')}${hiddenField('lastname', 'Last Name')}${hiddenField('email', 'Email')}</ul></form></div></div></div>
<script src="/lib/jquery.js"></script><script src="/lib/datepicker.js"></script><script>(${SITE})(${JSON.stringify({ fields: [...CONTACT, ...more.filter((q) => q.group === 'custom_fields'), RESUME, ...more.filter((q) => q.group !== 'custom_fields')], data: DATA })})</script>`, { title: '.:: CEIPAL Career Portal ::.', head: `<link rel="stylesheet" href="/lib/datepicker.css">${CSS}` });
  const page = wordpress({ site: 'Northbarrow Technologies', title: 'Careers', intro: '<p>Find your next contract with us.</p>', body: `<div id="example-widget-container"></div><script src="${API}/widget.js" data-ceipal-api-key="aW52ZW50ZWQga2V5" data-ceipal-career-portal-id="aW52ZW50ZWQ="></script>` });
  return { html: page, routes: { [`${API}/widget.js`]: `(${LOADER})()`, [`${API}/v2/index.html`]: { body: frame, type: 'text/html; charset=utf-8' }, 'https://jobsapi.ceipal.com/lib/jquery.js': lib('jquery/dist/jquery.min.js'), 'https://jobsapi.ceipal.com/lib/datepicker.js': lib('bootstrap-datepicker/dist/js/bootstrap-datepicker.min.js'), 'https://jobsapi.ceipal.com/lib/datepicker.css': { body: lib('bootstrap-datepicker/dist/css/bootstrap-datepicker3.standalone.min.css'), type: 'text/css' } } };
}

/** The frame once it shows the job, and a pair of hands in there: what a frame doesn't have (the keyboard) comes from the page. */
export async function inside(page) {
  const frame = await page.waitForFrame((x) => x.url().startsWith(`${API}/v2/`));
  await frame.waitForFunction(() => document.title === 'Job Details' && document.querySelector('#work_authorization').length > 1);
  return { frame, hands: new Proxy(frame, { get: (x, k) => { const from = k in x ? x : page; return typeof from[k] === 'function' ? from[k].bind(from) : from[k]; } }) };
}
/** "Easy Apply" pressed, the window has slid in. */
export async function easyApply(page) {
  const { frame, hands } = await inside(page);
  await frame.click('#apply_with_registration_btn');
  await frame.waitForSelector('#apply_with_registration.in'); await new Promise((r) => setTimeout(r, 400));
  return { frame, hands };
}
