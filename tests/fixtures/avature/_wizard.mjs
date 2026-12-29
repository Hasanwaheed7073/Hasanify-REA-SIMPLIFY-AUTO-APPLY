/**
 * Avature's application wizard: server-rendered HTML with a little jQuery.
 *
 * Copied from a real public form (tags, classes, order, attributes):
 *  - ids and names are plain numbers ("214"), so only the visible words say what a field is;
 *  - repeated parts are "datasets": a hidden sample row plus rows numbered from 0
 *    (`224-1-0` = dataset 224, column 1, row 0), and an "add another" link that clones the sample row;
 *  - the country can be fixed by the employer: its wrapper is marked aria-disabled;
 *  - many-of-a-list questions use select2, whose options come from the server while typing.
 */
import { htmlPage } from '../../harness/pages.mjs';

const HEAD = `<style>
  body { font: 16px/1.4 sans-serif } .wizard { max-width: 860px; margin: auto } fieldset { border: 0; padding: 0; margin: 0 0 24px } legend { font-weight: bold }
  .fieldSpec, .datasetfieldSpec { margin: 0 0 12px } label { display: block } input, select, textarea { width: 320px; box-sizing: border-box } .TableSampleRow { display: none }
  .fieldSpec--readonly select { pointer-events: none; opacity: .6 } .select2-hidden-accessible { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); border: 0; padding: 0 }
  .select2-container { display: inline-block; width: 320px; position: relative } .select2-selection--multiple { display: block; border: 1px solid #aaa; min-height: 32px; cursor: text } .select2-selection__rendered { list-style: none; margin: 0; padding: 0 }
  .select2-selection__choice { display: inline-block; border: 1px solid #ccc; margin: 2px; padding: 0 4px } .select2-search--inline { display: inline-block } .select2-search__field { border: 0; width: 160px }
  .select2-dropdown { position: absolute; background: #fff; border: 1px solid #aaa; width: 320px; z-index: 5 } .select2-results__options { list-style: none; margin: 0; padding: 0 } .select2-results__option { padding: 4px }
</style>`;

const star = (f) => (f.required ? '<span aria-hidden="true" class="labelRequiredIcon"> *</span>' : '');
const options = (id, list, chosen) => `<option class="WizardFieldInput" value="">${id === '220' ? 'Select a country' : 'Select an option'}</option>` + list.map(([v, t]) => `<option id="${id}_${v}" class="WizardFieldInput" value="${v}"${t === chosen ? ' selected' : ''}>${t}</option>`).join('');

/** The control itself; `id` is a number, or dataset-column-row inside a dataset. */
function control(f, id, { inRow = false } = {}) {
  const cls = `${inRow ? '' : 'form__item--odd'} ${f.kind ?? 'TextField'} WizardFieldInputContainer WizardFieldInput`;
  const common = `id="${id}" name="${id}" tabindex="0" class="${cls}" aria-labelledby="${id}-label"${f.required ? ' required aria-required="true"' : ''}`;
  if (f.options) return `<select ${common}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}>${options(id, f.options, f.chosen)}</select>`;
  if (f.type === 'textarea') return `<textarea ${common} placeholder=""></textarea>`;
  return `<input type="${f.type ?? 'text'}" ${common} value="" placeholder="" autocomplete="${f.autocomplete ?? 'on'}">`;
}

function field(f) {
  const id = String(f.id);
  const label = `<label class="${f.required ? 'requiredField ' : ''}WizardFieldLabel tc_formLabel" for="${id}" id="${id}-label">${f.label}${star(f)}</label>`;
  const text = f.description ? `<div class="description WizardFieldDescription tc_formDescription" id="${id}-description"><p>${f.description}</p></div>` : '';
  const body = f.skills ? select2(f, id) : f.readonly ? `<div class="tc_formField">${control(f, id)}</div>` : control(f, id);
  return `<div class="fieldSpec form__item--odd ${f.kind ?? 'TextField'}${f.required ? ' isRequired' : ''} fieldSpecPadder${f.readonly ? ' fieldSpec--readonly WizardFieldRestrictEditing' : ''}" id="fieldSpecContainer${id}"${f.readonly ? ' aria-disabled="true"' : ''}>${label}${text}${body}</div>`;
}

const tag = ([, t]) => `<li class="select2-selection__choice" title="${t}"><button type="button" class="select2-selection__choice__remove" tabindex="-1" aria-label="Remove item"><span aria-hidden="true">×</span></button><span class="select2-selection__choice__display">${t}</span></li>`;
const select2 = (f, id) => `<select name="${id}[]" tabindex="-1" class="form__item--odd ${f.kind} WizardFieldInputContainer WizardFieldInput select2-hidden-accessible" id="${id}" multiple aria-hidden="true">${(f.chosen ?? []).map(([v, t]) => `<option value="${v}" selected>${t}</option>`).join('')}</select><span class="select2 select2-container select2-container--default" dir="ltr"><span class="selection"><span class="select2-selection select2-selection--multiple" role="combobox" aria-labelledby="${id}-label" aria-haspopup="true" aria-expanded="false" aria-disabled="false" aria-controls="select2-${id}-results"><ul class="select2-selection__rendered" role="group">${(f.chosen ?? []).map(tag).join('')}<li class="select2-search select2-search--inline"><input id="${id}-search__field" class="select2-search__field" type="search" tabindex="0" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" role="searchbox" aria-autocomplete="list" aria-labelledby="${id}-label" placeholder="Select an option"></li></ul></span></span><span class="dropdown-wrapper" aria-hidden="true"></span></span>`;

/** One row of a dataset; `n` is a number, or "sample" for the hidden template. */
function row(d, n) {
  const cells = d.columns.map((f) => {
    const id = `${d.id}-${f.column}-${n}`;
    const label = `<label class="WizardFieldLabel tc_formLabel" for="${id}" id="${id}-label">${f.label}</label>`;
    const inner = f.type === 'month' ? `<div id="${id}-accessibleContainer">${label}${control(f, id, { inRow: true })}</div>` : label + control(f, id, { inRow: true });
    return `<div id="datasetFieldContainer${id}" class="datasetFieldContainer"><div class="datasetfieldSpec ${f.kind ?? 'TextField'} datasetfieldSpecPadder" id="fieldSpecContainer${id}">${inner}</div></div>`;
  }).join('');
  return `<div id="multipleDatasetEntry_${d.id}_${n}"${n === 'sample' ? ' class="TableSampleRow" aria-hidden="true"' : ''}>${cells}<a href="javascript:void(0)" name="removeRowFor_${d.id}" class="removeDatasetRow WizardFieldLink" tabindex="0" role="button" aria-label="remove this row in ${d.label}">remove</a></div>`;
}

const dataset = (d) => `<div class="fieldSpec form__item--hidden-label MultipleDatasetEntryFormField--cols2 MultipleDatasetEntryFormField fieldSpecPadder" id="fieldSpecContainer${d.id}"><p class="WizardFieldLabel tc_formLabel datasetField__label" id="${d.id}-label">${d.label}</p><div class="multipleDatasetWrapper tc_formField" id="${d.id}" role="group" aria-labelledby="${d.id}-label"><div id="multipleDatasetRowsContainer_${d.id}">${row(d, 'sample')}${row(d, 0)}</div><a href="#" id="addRowFor_${d.id}" class="addDatasetRow WizardFieldLink" tabindex="0" role="button" aria-label="add another entry to ${d.label}">add another</a><input type="hidden" id="multipleDatasetEntry_${d.id}_rowOffset" name="multipleDatasetEntry_${d.id}_rowOffset" value="0"></div></div>`;

const section = (s, i) => `<fieldset class="Section Section${i + 2}"><div class="Separator Separator${i + 2}" id="fieldSpecContainer${s.id}" tabindex="0" aria-label="${s.title}"><legend class="WizardFieldLabel tc_formTitle" id="${s.id}">${s.title}</legend></div>${s.items.map((f) => f.html ?? (f.columns ? dataset(f) : field(f))).join('')}</fieldset>`;

/** What the page's own scripts do. */
const script = (names) => `<script>
  const text = (id) => { const e = document.getElementById(id); return !e ? '' : e.type === 'checkbox' ? (e.checked ? 'yes' : '') : e.type === 'file' ? e.files[0]?.name ?? '' : e.tagName !== 'SELECT' ? e.value : e.value ? [...e.selectedOptions].map((o) => o.text).join(' | ') : ''; };
  const names = ${JSON.stringify(names)};
  window.__answers = () => Object.fromEntries(Object.entries(names).map(([k, id]) => [k, text(id)]));
  document.addEventListener('click', (e) => {
    const add = e.target.closest('.addDatasetRow');
    if (add) {
      e.preventDefault();
      const id = add.id.split('_')[1], count = document.getElementById('multipleDatasetEntry_' + id + '_rowOffset');
      count.value = Number(count.value) + 1;
      const copy = document.getElementById('multipleDatasetEntry_' + id + '_sample').cloneNode(true);
      copy.removeAttribute('class'); copy.removeAttribute('aria-hidden');
      const holder = document.createElement('div');
      holder.innerHTML = copy.outerHTML.replaceAll('sample', count.value);
      document.getElementById('multipleDatasetRowsContainer_' + id).append(holder.firstChild);
    }
    const gone = e.target.closest('.removeDatasetRow');
    if (gone) gone.parentElement.remove();
  });
</script>`;

/**
 * select2 4.1 with a server search: opens on click, asks after 250 ms, an option is taken on mouseup.
 * Taking an option that is already chosen REMOVES it again (results.js: 'unselect'); window.__removed logs that.
 */
const SELECT2 = `<script>
  for (const box of document.querySelectorAll('.select2-container')) {
    const select = box.previousElementSibling, combo = box.querySelector('.select2-selection'), input = box.querySelector('input'), list = box.querySelector('ul');
    let drop, timer;
    const close = () => { if (!drop) return; drop.remove(); drop = null; combo.setAttribute('aria-expanded', 'false'); box.classList.remove('select2-container--open'); input.value = ''; input.focus(); };
    const chosen = (id) => [...select.options].find((o) => o.value === String(id));
    window.__removed = [];
    const choose = (id, label) => {
      if (chosen(id)) { chosen(id).remove(); list.querySelector('[title="' + label + '"]').remove(); window.__removed.push(label); select.dispatchEvent(new Event('change', { bubbles: true })); return close(); }
      select.add(new Option(label, id, true, true)); select.dispatchEvent(new Event('change', { bubbles: true }));
      const li = document.createElement('li'); li.className = 'select2-selection__choice'; li.title = label;
      li.innerHTML = '<button type="button" class="select2-selection__choice__remove" tabindex="-1" aria-label="Remove item"><span aria-hidden="true">×</span></button><span class="select2-selection__choice__display"></span>';
      li.lastChild.textContent = label; list.prepend(li); close();
    };
    const show = (items, note) => {
      const ul = drop.querySelector('ul'); ul.innerHTML = '';
      if (!items.length) { const li = document.createElement('li'); li.className = 'select2-results__option select2-results__message'; li.setAttribute('role', 'alert'); li.textContent = note; ul.append(li); }
      for (const o of items) { const li = document.createElement('li'); li.className = 'select2-results__option select2-results__option--selectable' + (chosen(o.id) ? ' select2-results__option--selected' : ''); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(!!chosen(o.id))); li.id = 'select2-' + select.id + '-result-' + o.id; li.textContent = o.text; li.dataset.id = o.id; ul.append(li); }
    };
    const search = () => { clearTimeout(timer); timer = setTimeout(async () => { const r = await fetch('/careers/_wizardPortalDatasetOptionsSearchApi', { method: 'POST', body: JSON.stringify({ term: input.value }) }); const data = await r.json(); if (drop) show(data.results, 'No results found'); }, 250); };
    const open = () => {
      if (drop) return;
      drop = document.createElement('span'); drop.className = 'select2-container select2-container--default select2-container--open';
      drop.innerHTML = '<span class="select2-dropdown select2-dropdown--below" dir="ltr"><span class="select2-results"><ul class="select2-results__options" role="listbox" aria-multiselectable="true" id="select2-' + select.id + '-results" aria-expanded="true" aria-hidden="false"></ul></span></span>';
      const r = combo.getBoundingClientRect(); Object.assign(drop.firstChild.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px' });
      document.body.append(drop); combo.setAttribute('aria-expanded', 'true'); box.classList.add('select2-container--open'); show([], 'Searching…'); search();
      drop.addEventListener('mouseup', (e) => { const li = e.target.closest('.select2-results__option--selectable'); if (li) choose(li.dataset.id, li.textContent); });
    };
    combo.addEventListener('click', () => { open(); input.focus(); });
    input.addEventListener('input', () => { open(); search(); });
    document.addEventListener('mousedown', (e) => { if (drop && !box.contains(e.target) && !drop.contains(e.target)) close(); });
  }
</script>`;

/** items may also be ready-made: { html }; `extra` is a page's own script. */
export function wizard({ sections, names, title = 'Senior Data Analyst', company = 'Acme Payments', extra = '' }) {
  const body = sections.map(section).join('');
  return htmlPage(`<main id="main" class="main"><div class="main__content"><h2 class="banner__text__title">Register to apply</h2><form class="form form--step1 clearfix tpt_wizard" autocomplete="off" enctype="multipart/form-data" method="post">
<div id="wizard-id-16" class="wizard"><div id="liveErrorsContainer" role="alert" aria-live="polite"></div><input type="hidden" name="jobId" value="15001"><input type="hidden" name="currentStepIndex" value="0">${body}
<div class="buttons"><button type="submit" id="254-next" name="next" class="wizardButton button button--primary">Next</button><button type="reset" name="cancel" class="wizardButton button">Cancel</button></div></div></form></div></main>${script(names)}${body.includes('select2-selection--multiple') ? SELECT2 : ''}${extra}`,
  { title: `${title} - ${company} Careers`, head: HEAD });
}

// ── the parts most forms share ──────────────────────────────────────────────

const STATES = ['Alabama', 'Alaska', 'American Samoa', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Kansas', 'New Mexico', 'New York', 'Oklahoma', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'Washington', 'West Virginia', 'Wyoming'].map((t, i) => [4798 + i, t]);
const COUNTRIES = [[1, 'Afghanistan'], [10, 'Antigua and Barbuda'], [39, 'Canada'], [142, 'Mexico'], [230, 'United Kingdom of Great Britain and Northern Ireland'], [231, 'United States of America'], [232, 'United States Minor Outlying Islands']];

export const general = { id: 213, title: 'General Information', items: [
  { id: 214, label: 'First name', autocomplete: 'given-name', required: true }, { id: 215, label: 'Last name', autocomplete: 'family-name', required: true },
  { id: 2052, label: 'Most Recent Position Title', autocomplete: 'organization-title', required: true }, { id: 2053, label: 'Most Recent Employer', autocomplete: 'organization', required: true },
  { id: 216, label: 'Mobile phone number', type: 'tel', autocomplete: 'tel' }, { id: 217, label: 'Home phone number', type: 'tel', autocomplete: 'tel' },
  { id: 779, label: 'Email', type: 'email', kind: 'EmailField', autocomplete: 'email', required: true },
  { id: 220, label: 'Country', kind: 'CountryField', options: COUNTRIES, chosen: 'United States of America', readonly: true, required: true, description: 'You must live in the United States to be considered for this position.' },
  { id: 219, label: 'Home Address', kind: 'StreetField', autocomplete: 'street-address', required: true }, { id: 222, label: 'City', kind: 'CityField', autocomplete: 'address-level2', required: true },
  { id: 221, label: 'State', kind: 'SelectFormField', autocomplete: 'address-level1', options: STATES, required: true }, { id: 1575, label: 'Postal Code', kind: 'PostalCodeField', autocomplete: 'postal-code', required: true } ] };
export const generalNames = { firstName: 214, lastName: 215, recentTitle: 2052, recentEmployer: 2053, mobile: 216, email: 779, country: 220, street: 219, city: 222, state: 221, postalCode: 1575 };
export const generalExpect = { firstName: 'Jordan', lastName: 'Testwell', recentTitle: 'Senior Data Analyst', recentEmployer: 'Northwind Analytics', mobile: /512.?555.?0143/, email: 'jordan.testwell@example.com',
  country: 'United States of America', street: /^1200 Barton Springs Rd/, city: 'Austin', state: 'Texas', postalCode: '78704' };

export const work = { id: 223, title: 'Work Experience', items: [{ id: 224, label: 'Work history', columns: [
  { column: 1, label: 'Company' }, { column: 2, label: 'Position title' }, { column: 7, label: 'Description', type: 'textarea', kind: 'MultiLineFormField' },
  { column: 6, label: 'Is current position?', kind: 'SelectFormField', options: [[7, 'Yes'], [8, 'No']] }, { column: 4, label: 'Start date', type: 'month', kind: 'DateFormField' }, { column: 5, label: 'End date', type: 'month', kind: 'DateFormField' } ] }] };
export const education = { id: 225, title: 'Education History', items: [{ id: 226, label: 'Education History', columns: [
  { column: 1, label: 'Degree name' }, { column: 2, label: 'Type of Degree', kind: 'SelectFormField', options: [[16, 'GED'], [17, "Associate's Degree"], [18, "Bachelor's Degree"], [19, "Master's Degree"], [20, 'Doctorate']] }, { column: 3, label: 'University' },
  { column: 4, label: 'End date', type: 'month', kind: 'DateFormField' }, { column: 5, label: 'Start date', type: 'month', kind: 'DateFormField' }, { column: 6, label: 'Description', type: 'textarea', kind: 'MultiLineFormField' } ] }] };
export const rowNames = (n) => ({ [`job${n}Company`]: `224-1-${n}`, [`job${n}Title`]: `224-2-${n}`, [`job${n}Description`]: `224-7-${n}`, [`job${n}Current`]: `224-6-${n}`, [`job${n}Start`]: `224-4-${n}`, [`job${n}End`]: `224-5-${n}`,
  [`school${n}Degree`]: `226-1-${n}`, [`school${n}Type`]: `226-2-${n}`, [`school${n}Name`]: `226-3-${n}`, [`school${n}End`]: `226-4-${n}`, [`school${n}Start`]: `226-5-${n}`, [`school${n}Description`]: `226-6-${n}` });

// ── a person at the keyboard ────────────────────────────────────────────────

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const css = (id) => `[id="${id}"]`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Enter `value` into the control with this id the way its type wants it. */
export async function enter(page, id, value) {
  const [tag, type] = await page.$eval(css(id), (e) => [e.tagName, e.type]);
  if (tag === 'SELECT') return page.select(css(id), await page.$eval(css(id), (e, t) => [...e.options].find((o) => o.text === t).value, value));
  if (type !== 'month') return page.type(css(id), value);
  const [y, m] = value.split('-');
  await page.focus(css(id));
  await page.keyboard.type(MONTHS[m - 1]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type(y);
}
export async function enterAll(page, names, values) {
  for (const [k, v] of Object.entries(values)) await enter(page, names[k], v);
}
export const GENERAL = { firstName: 'Jordan', lastName: 'Testwell', recentTitle: 'Senior Data Analyst', recentEmployer: 'Northwind Analytics', mobile: '512-555-0143', email: 'jordan.testwell@example.com', street: '1200 Barton Springs Rd', city: 'Austin', state: 'Texas', postalCode: '78704' };
