/**
 * Taleo Business Edition ("cws-v2" pages, chp.tbe.taleo.net): builders for the
 * real markup and the behaviour of its public script. Tags, classes, names, ids
 * and attributes come from a real public application page; the entry forms
 * (work, education, references) follow the page's own main.js:
 *  - each list has ONE entry form, hidden and disabled until "Add …" is pressed;
 *  - Save copies it into a closed summary (names and ids get "_1", "_2" …),
 *    empties the entry form and disables it: the next entry uses the same boxes;
 *  - month and year are two lists next to each other that fill a hidden box.
 */
import { htmlPage } from '../../harness/pages.mjs';

const req = (o) => (o?.required ? ' required="required"' : '');
const cls = (o) => `${o?.required ? 'oracletaleocwsv2-required ' : ''}form-label`;
const wrap = (inner, o, wide) => `<div class="${wide ? 'col-xs-12' : 'col-xs-12 col-sm-6'}"> <div class="form-group oracletaleocwsv2-form-group-full">${o?.above ? ` <div><span class="oracletaleocwsv2-text-above-field-label"><p>${o.above}</p></span></div>` : ''} ${inner} <div class="oracletaleocwsv2-error-text"></div>${o?.below ? ` <div><span class="oracletaleocwsv2-text-below-field"><p>${o.below}</p></span></div>` : ''} </div> </div>`;

export const text = (id, label, o) => wrap(`<label aria-label="${label}" class="${cls(o)}" id="${id}" for="${id}">${label}</label> <input aria-label="${label}" class="form-control" type="text" name="${id}" id="${id}" value="" maxlength="${o?.max ?? 100}" tabindex="0"${req(o)}>`, o);
/** options: ['829=Yes, I am over 18', …]; the marked one (with a leading "*") is chosen by the site itself. */
export const select = (id, label, options, o) => wrap(`<label for="${id}" class="${cls(o)}">${label} </label> <select aria-label="${label}" class="form-select" name="${id}" id="${id}"${req(o)} tabindex="0"> <option value="${o?.none ?? '-1'}"> Please select </option>${options.map((x) => { const [v, t] = x.replace('*', '').split('='); return ` <option value="${v}"${x[0] === '*' ? ' selected="true"' : ''}> ${t} </option>`; }).join('')} </select>`, o);
export const area = (id, label, o) => wrap(`<label for="__id_txt_${id}" class="${cls(o)}">${label}</label> <textarea id="${id}__id_txt_" name="${id}" aria-label="${label}" class="form-control" rows="5"${req(o)} tabindex="0"></textarea>`, o, true);

let serial = 1;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Month list + year list + the hidden box they fill ("3/2021"; "To Present" is year 9000 and switches the month off). */
export const dates = (id, short, label, { present, from = 2031 } = {}) => {
  const y = `hio94mrr${serial++}`, m = `hio94mrr${serial++}`, change = `onchange="dateModifiedV2('${y}','${m}', '${id}', this);"`;
  return wrap(`<input class="cwsv2_validate_rlent_date cwsv2_validate_rlent_date_from_to" type="hidden" id="${id}" name="${id}" value="" aria-hidden="true"> <label for="${id}" aria-label="${label}" class="oracletaleocwsv2-required form-label">${label}</label>
<div class="d-inline-flex d-inline-flex--width100"> <select aria-label="${label}" id="${m}" tabindex="0" name="${short}_month" class="form-select" ${change} required="required" title="Application Workflow ${label} Month"> <option value="">Please select</option>${MONTHS.map((n, i) => `<option value="${i + 1}">${n} </option>`).join('')}</select>
<select id="${y}" tabindex="1" name="${short}_year" class="form-select" ${change} aria-label="${short}_year" required="required"> <option value="">Please select</option>${present ? '<option value="9000">To Present</option>' : ''}${Array.from({ length: 70 }, (_, i) => `<option value="${from - i}">${from - i}</option>`).join('')}</select> </div>`);
};

/** A day written as M/D/YY, with the calendar that belongs to the box (its month and year are lists too). */
export const day = (id, label) => `<div class="col-xs-12 col-sm-6"> <div class="form-group oracletaleocwsv2-form-group-full oracletaleocwsv2-custom-input oracletaleocwsv2-datepicker-group"> <label for="${id}" id="${id}" class="form-label">${label}</label> <div class="input-group d-flex"> <input type="text" placeholder="M/D/YY" tabindex="0" name="${id}" class="form-control oracletaleocwsv2-datepicker-trigger" id="${id}"> <span class="input-group-btn"> <button tabindex="-1" type="button" class="oracletaleocwsv2-datepicker-trigger btn btn-default" aria-label="${label}"><i class="fa fa-calendar" aria-hidden="true"></i></button> </span> </div>
<div class="oracletaleocwsv2-datepicker oracletaleocwsv2-datepicker-single hasDatepicker"><div class="ui-datepicker-inline ui-datepicker ui-widget"><div class="ui-datepicker-title"><select class="ui-datepicker-month" aria-label="Select month"><option value="0">Jan</option><option value="2">Mar</option><option value="11" selected>Dec</option></select><select class="ui-datepicker-year" aria-label="Select year"><option value="2026" selected>2026</option><option value="2027">2027</option></select></div><table class="ui-datepicker-calendar"><tbody><tr><td><a class="ui-state-default" href="#">1</a></td><td><a class="ui-state-default" href="#">2</a></td></tr></tbody></table></div></div> <div class="oracletaleocwsv2-error-text"></div> </div> </div>`;

/** A list of entries: heading, the entry form and its Add button. */
export const entries = (type, prefix, { heading, intro, group, add, fields }) => `<h2 aria-level="2" role="heading" tabindex="0"> ${heading} </h2> <p tabindex="0">${intro}</p>
<div class="oracletaleocwsv2-dynamic-content oracletaleocwsv2-dynamic-content-${type}" role="group" aria-label="${group}"> <input type="hidden" name="${prefix}_rollingEntityCount" value="0">
<div class="oracletaleocwsv2-${type === 'work' ? 'employment' : type}-template" data-type="${type}"> <div class="oracletaleocwsv2-accordion-group"> <div class="oracletaleocwsv2-accordion"> <div class="oracletaleocwsv2-accordion-head" tabindex="0"> <h4 class="oracletaleocwsv2-head-title"></h4> <div class="oracletaleocwsv2-head-secondaryinfo"></div> </div> </div> </div>
<div class="well oracletaleocwsv2-snapshot-display-none"> <div class="row"> ${fields.join('\n')} </div>
<div class="oracletaleocwsv2-btn-grouped oracletaleocwsv2-units-2"> <div class="oracletaleocwsv2-btn-grouped-unit"> <a aria-label="Save" class="btn btn-primary oracletaleocwsv2-save-edit-trigger" href="#">Save</a> </div> <div class="oracletaleocwsv2-btn-grouped-unit"> <a aria-label="Cancel" class="btn btn-default oracletaleocwsv2-close-edit-trigger" href="#">Cancel</a> </div> </div> </div> </div>
<a aria-label="${add}" class="btn btn-default btn-lg oracletaleocwsv2-add-${type}-trigger" href="">${add}</a> </div> <div class="oracletaleocwsv2-error-text"></div>`;

const SCRIPT = `
const $$ = (s, r = document) => [...r.querySelectorAll(s)], boxes = (r) => $$('input, select, textarea', r);
const textOf = (el) => (el.tagName === 'SELECT' ? (el.selectedIndex > 0 ? el.options[el.selectedIndex].text.trim() : '') : el.type === 'file' ? el.files[0]?.name ?? '' : el.value);
function dateModifiedV2(yearId, monthId, name, el) { // from Taleo's rollingEntity.js
  const box = el.parentElement, year = box.querySelector('[id*=' + yearId + ']'), month = box.querySelector('[id*=' + monthId + ']'), hidden = box.parentElement.querySelector('input[name*=' + name + ']');
  hidden.value = month.value && year.value ? month.value + '/' + year.value : '';
  month.disabled = year.value === '9000'; if (month.disabled) hidden.value = '1/9000';
}
for (const pop of $$('.oracletaleocwsv2-datepicker')) { // main.js: focus and click each toggle the calendar, a press elsewhere closes it
  for (const trigger of $$('.oracletaleocwsv2-datepicker-trigger', pop.parentElement)) for (const t of ['click', 'focus']) trigger.addEventListener(t, () => { pop.style.display = pop.style.display === 'block' ? 'none' : 'block'; });
  document.body.addEventListener('mouseup', (e) => { if (!pop.contains(e.target) && !e.target.classList.contains('oracletaleocwsv2-datepicker-trigger')) pop.style.display = 'none'; });
}
window.saved = { work: [], education: [], reference: [], certificate: [] };
for (const template of $$('[class$="-template"]')) {
  const well = template.querySelector('.well'), type = template.dataset.type;
  boxes(well).forEach((b) => { b.disabled = true; });
  const read = () => Object.fromEntries(boxes(well).filter((b) => b.tagName !== 'SELECT' || !/_(month|year)$/.test(b.name)).map((b) => [b.name, textOf(b)]));
  const close = () => { well.style.display = 'none'; boxes(template).forEach((b) => { b.value = ''; b.disabled = true; }); document.querySelectorAll('.oracletaleocwsv2-dynamic-content').forEach((d) => d.classList.remove('oracletaleocwsv2-disabled')); };
  document.querySelector('.oracletaleocwsv2-add-' + type + '-trigger').addEventListener('click', (e) => { e.preventDefault(); if (well.style.display === 'block') return;
    document.querySelectorAll('.oracletaleocwsv2-dynamic-content').forEach((d) => d.classList.add('oracletaleocwsv2-disabled')); well.style.display = 'block'; boxes(well).forEach((b) => { b.disabled = false; }); });
  well.querySelector('.oracletaleocwsv2-close-edit-trigger').addEventListener('click', (e) => { e.preventDefault(); close(); });
  well.querySelector('.oracletaleocwsv2-save-edit-trigger').addEventListener('click', (e) => { e.preventDefault();
    const missing = boxes(well).filter((b) => b.required && !b.disabled && (!b.value || b.value === '-1'));
    $$('.oracletaleocwsv2-error-text', well).forEach((x) => { x.textContent = ''; });
    missing.forEach((b) => { b.closest('.form-group').querySelector('.oracletaleocwsv2-error-text').textContent = 'This field is required'; });
    if (missing.length) return;
    const entry = read(), n = saved[type].push(entry), copy = template.cloneNode(true);
    copy.className = 'oracletaleocwsv2-instance'; copy.querySelector('.well').style.display = 'none';
    $$('label', copy).forEach((l) => l.setAttribute('for', l.getAttribute('for') + '_' + n));
    boxes(copy).forEach((b, i) => { b.value = boxes(template)[i].value; b.name += '_' + n; b.id += '_' + n; });
    copy.querySelector('h4').textContent = Object.values(entry).filter(Boolean).slice(0, 2).join(', '); template.before(copy); close(); });
  template.open = read;
}
window.entry = (type) => { const t = $$('[class$="-template"]').find((x) => x.dataset.type === type); return t.querySelector('.well').style.display === 'block' ? t.open() : {}; };`;

/** One visible step of the application; the finished first step is still in the page, hidden. */
export const page = ({ job, title, body, script }) => htmlPage(`<style>.oracletaleocwsv2-step, .well, .oracletaleocwsv2-datepicker { display: none } .oracletaleocwsv2-step.oracletaleocwsv2-active { display: block } .oracletaleocwsv2-disabled { opacity: .6 } .oracletaleocwsv2-disabled .well { opacity: 1 } .oracletaleocwsv2-error-text { color: #a00 } label { display: block }</style>
<div id="oracletaleocwsv2-wrapper" class="cws-v2"> <div class="oracletaleocwsv2-header"><h1>${job}</h1><p>Acme Medical Group</p></div>
<form method="post" id="TBE_theForm" name="TBE_theForm" role="form" enctype="multipart/form-data" onsubmit="return false">
<div class="oracletaleocwsv2-step" id="step-01"> <div class="oracletaleocwsv2-step-title" role="heading" aria-level="1" aria-label="Register"><label class="title">Register</label></div> ${text('email', 'Email', { required: true })} </div>
<div class="oracletaleocwsv2-step oracletaleocwsv2-active" id="step-02"> <div class="oracletaleocwsv2-step-title" tabindex="0" role="heading" aria-level="1" aria-label="${title}"> <input type="hidden" name="embeddedPageStepTitle" value="${title}"> <label class="title" id="navsteptitle"> ${title} </label> </div>
${body}</div>
<div class="oracletaleocwsv2-application-navigation"> <a class="oracletaleocwsv2-btn-arrow-nav oracletaleocwsv2-arrow-nav-prev" href="#" onclick="return false">Previous</a> <a class="oracletaleocwsv2-btn-arrow-nav oracletaleocwsv2-arrow-nav-next" href="#" onclick="return false">Next</a> </div> </form></div>
<script>${SCRIPT}\n${script}</script>`, { title: `${title} - ${job}` });

/** A person typing or choosing: `values` = { field name: text }. Waits for the box and leaves it with Tab. */
export async function enter(p, values, root = '') {
  for (const [name, value] of Object.entries(values)) {
    const css = `${root} [name="${name}"]`;
    const el = await p.waitForSelector(css, { visible: true });
    if (await el.evaluate((n) => n.tagName === 'SELECT')) await p.select(css, await el.evaluate((n, t) => [...n.options].find((x) => x.text.trim() === t).value, value));
    else { await el.click(); await el.type(value); }
    await p.keyboard.press('Tab');
  }
}
