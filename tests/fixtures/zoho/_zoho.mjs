import { htmlPage } from '../../harness/pages.mjs';

/**
 * Zoho Recruit career site (<company>.zohorecruit.com/jobs/careers/<id>), built
 * with Zoho's own "Lyte" components. Nesting, class names, roles and behaviour
 * follow three live visits and the site's public scripts (career-website-common.js,
 * crux-elements.js):
 *  - a text box sits six elements deep in its row; the question is a <label>
 *    without "for" beside the outermost of them, the box itself has only a
 *    number as its name. In the education and work rows it is one level less.
 *  - the site keeps what the "input" event brings;
 *  - a drop-down is <div role="combobox">; its list is made on the first click
 *    and moved to the end of <body>. "-None-", "Month" and "Year" mean that
 *    nothing was chosen;
 *  - a phone number is stored as "dial code + what was typed". The dial code is
 *    a drop-down of its own, set from the country the visitor seems to be in;
 *    typing a number that starts with "+" changes it;
 *  - city, state and zip look places up while typing and keep free text;
 *  - "Autofill Application" reads an uploaded resume and overwrites the boxes with
 *    what it found, a moment later;
 *  - a skill counts only when it was picked from the list under the box, and
 *    the search text is thrown away when that list closes.
 * Simplified: 6 dial codes, few skills and places, plain listeners instead of
 * Lyte, no CAPTCHA picture (the box is there; nobody may fill it).
 */
const COUNTRIES = [['United States', '+1', 'US'], ['United Kingdom', '+44', 'GB'], ['India', '+91', 'IN'], ['Canada', '+1', 'CA'], ['France', '+33', 'FR'], ['Ireland', '+353', 'IE']];
const idOf = (i) => `7311220000000${63542 + i * 2}`;
const lyteInput = (id, name, { max = 255, ph = '' } = {}) => `<lyte-input id="${id}" class="cxW100Per cxBoxInput lyteInputBox vertical crc-form-textfield"><div class="lyteField"><input tabindex="" type="text" value="" id="" class="cxBorderBottom" maxlength="${max}" name="${name}" placeholder="${ph}" autocomplete="off" title="" pattern=".+"></div></lyte-input>`;
/** The closed drop-down. `list` is there from the start only for month and year menus. */
const dropdown = (id, shown, list = '') => `<lyte-dropdown id="cxd-${id}" class="cxBoxDropdown crc-form-dropdown"><div class="lyteDummyEventContainer" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}"><lyte-drop-button><span class="lyteMarginRight lyteDropdownLabel">${shown}</span><lyte-icon class="dropdown"></lyte-icon></lyte-drop-button></div><div class="lyteLoadMsg">Loading</div>${list}</lyte-dropdown>`;
const box = (inner) => `<div class="cxElementValue">${inner}</div>`;

const CONTROL = {
  text: (f) => `<crux-text-component id="rec-form_${f.id}" renderlookup="true" selected-value="">${box(lyteInput(f.id, `rec-form_${f.id}`))}</crux-text-component>`,
  email: (f) => `<crux-email-component id="rec-form_${f.id}">${box(lyteInput(f.id, `rec-form_${f.id}`))}</crux-email-component>`,
  number: (f) => `<crux-number-component id="rec-form_${f.id}">${box(lyteInput(f.id, `rec-form_${f.id}`, { max: 16 }))}</crux-number-component>`,
  link: (f) => `<crux-website-component id="rec-form_${f.id}">${box(lyteInput(f.id, `rec-form_${f.id}`))}</crux-website-component>`,
  area: (f) => `<crux-text-area-component id="rec-form_${f.id}">${box(`<lyte-text id="${f.id}"><div class="lyteField"><textarea class="" name="rec-form_${f.id}" rows="4"></textarea></div></lyte-text>`)}</crux-text-area-component>`,
  pick: (f) => `<crux-picklist-component id="rec-form_${f.id}">${box(dropdown(f.api, '-None-'))}</crux-picklist-component>`,
  // The title ("Mr.") and the first name share one row and one label.
  name: (f) => `<crux-picklist-component id="rec-form_${f.id}_s">${box(dropdown('Salutation', '-None-'))}</crux-picklist-component>${CONTROL.text(f)}`,
  phone: (f) => `<crux-phone-component id="rec-form_${f.id}">${box(`<div class="cxDropdownInputGroup"><lyte-dropdown id="cxd-${f.id}_code"><div class="lyteDummyEventContainer" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${f.id}_code"><lyte-drop-button><div class="sl-selected"><div class="flag-drop-box"><span class="zrc-flag"></span><lyte-icon class="dropdown"></lyte-icon></div><span class="flag-drop-code"></span></div></lyte-drop-button></div></lyte-dropdown>${lyteInput(`rec-form_${f.id}_input`, `rec-form_${f.id}`, { max: 30 })}</div>`)}</crux-phone-component>`,
  place: (f) => `<crux-text-component id="rec-form_${f.id}" renderlookup="true" selected-value="">${box(`<div class="cxLookupComponent cxBoxWithRightIcon"><div class="cxBoxLeftContent"><lyte-autocomplete id="${f.id}"><lyte-dropdown><div class="lyteDummyEventContainer" tabindex="-1" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${f.id}_places"><lyte-drop-button><lyte-input title="" class="lyteInputBox vertical cxBoxInput crc-form-textfield"><div class="lyteField"><input tabindex="" type="text" value="" id="inputId" class="" maxlength="255" name="" placeholder="" autocomplete="off" title="" pattern=".+"></div></lyte-input></lyte-drop-button></div><lyte-drop-box class="lyteDropdownHidden cxLookupDropbox cxDropbox"><lyte-drop-body class="cxVisibleLookup" role="listbox" id="${f.id}_places"><div class="lyteDropdownNoResult">No Results Found</div></lyte-drop-body></lyte-drop-box></lyte-dropdown></lyte-autocomplete></div></div>`)}</crux-text-component>`,
  skills: (f) => `<rec-skills-component id="rec-form_${f.id}" renderlookup="true" selected-value=""><skills-tag id="careersite-skills-tag"><ul class="skl-selected-skill"><li><lyte-input type="text" class="lyteInput vertical"><div class="lyteField"><input tabindex="0" type="text" value="" id="addSkills" class="skillset-input" name="-add-skills" placeholder="Search and add skills" autocomplete="off" title="" pattern=".+"></div></lyte-input></li></ul></skills-tag></rec-skills-component>`,
  tick: (f) => `<crux-boolean-component id="rec-form_${f.id}"><div class="cxElementValue"><lyte-checkbox class="crc-form-checkbox lyteCheckboxEmptyLabel"><label class="lyteCheckbox lyteDefault"><input aria-labelledby="chk-${f.id}" type="checkbox" id="" name="rec-form_${f.id}" value=""><span class="lyteCheckBoxDefault"><span class="" aria-hidden="true" id="chk-${f.id}"></span></span></label></lyte-checkbox></div></crux-boolean-component>`,
  file: (f) => `<rec-file-upload-component id="rec-form_${f.id}"><div class="cxElementValue crc-other-upload"><lyte-fileupload><input class="fileuploadInput" id="" type="file" name="rec-form_${f.id}_file"><button type="button" class="crc-browse" aria-label="Browse">Browse</button><div class="crc-file-list"></div></lyte-fileupload></div></rec-file-upload-component>`,
  radio: (f) => `<rec-multi-radio-component id="rec-form_${f.id}" renderlookup="true" selected-value=""><div class=" crc-multi-radio">${f.options.map((o, i) => `<lyte-radiobutton><label class="lyteRadioBtn lytePrimary"><input aria-labelledby="rb-${f.id}-${i}" type="radio" name="rec-form_${f.id}" value="${f.id}${i}" class="lyteHide"><span class="lyteRadioLayer"><span class="lyteRadioCheck"></span></span><span class="lyteRadioLabel" id="rb-${f.id}-${i}" aria-hidden="true">${o}</span></label></lyte-radiobutton>`).join('')}</div></rec-multi-radio-component>`,
  ticks: (f) => `<rec-multi-checkbox-component id="rec-form_${f.id}" renderlookup="true" selected-value=""><div class=" crc-multi-chkbox crc-custom-cheackbox">${f.options.map((o, i) => `<lyte-checkbox><label class="lyteCheckbox lyteDefault"><input aria-labelledby="cb-${f.id}-${i}" type="checkbox" id="" name="rec-form_${f.id}" value="${f.id}${i}"><span class="lyteCheckBoxDefault crc-mc-${i}"><span class="" aria-hidden="true" id="cb-${f.id}-${i}">${o}</span></span></label></lyte-checkbox>`).join('')}</div></rec-multi-checkbox-component>`,
};

const star = '<span class="crc-form-mandatory" aria-hidden="true">*</span>';
const row = (f) => `<div class="crc-form-row crc-rec-form_${f.id}"><label class="crm-from-label" id="crc-label-rec-form_${f.id}"><span class="crc-label-text"><span>${f.label}</span>${f.required ? star : ''}<rec-form-tooltip></rec-form-tooltip></span></label><div class="crc-form-field ${f.kind === 'place' ? 'crc-form-autocomplete' : ''}">${CONTROL[f.kind](f)}</div></div>`;
const section = (s) => `<div class="crc-form-row crc-form-sec" role="region" aria-label="${s.title}"><h2 class="cw-section-title">${s.title} <button type="button" class="cw-form-clear inactive" tabindex="-1" aria-hidden="true">Clear</button></h2><div class="wbf-doublewrapper">${s.rows
  ? `<rec-tabular-component id="rec-form_${s.rows}"><div class="crc-form-tabularblock" data-rows="${s.rows}"><div class="crc-tabular-add"><button type="button" class="tabular-group-add" aria-label="Add an entry to the ${s.title} tabular section. 0 of 10 entries added currently.">Add</button></div></div></rec-tabular-component>`
  : s.fields.map(row).join('')}</div></div>`;

/** "Autofill Application": the site reads the resume and writes what it found into the form. */
const READER = `<portal-easy-resume-component><div class="crc-easyresume-apply-wrapper crc-form-row"><h2 class="cw-section-title">Autofill Application</h2><p class="crc-content-text">Upload your resume and let the form fill itself.</p><div class="crc-easyresume-upload-wrapper"><rec-file-upload-component id="rec-easyresume"><div class="cxElementValue crc-other-upload"><lyte-fileupload><input class="fileuploadInput" id="" type="file" name="rec-easyresume_file"><span class="crc-upload-msg">Upload your resume or drag and drop it here <span class="cw-apply-note">(Optional)</span></span></lyte-fileupload></div></rec-file-upload-component></div><div class="crc-resume-progress disN">Your details were added to the form.</div></div></portal-easy-resume-component>`;

const CSS = `.cw-easyapply-loading-overlay{position:fixed;inset:0;background:#fff8;z-index:90}body{font:14px Arial;margin:0;color:#333}.jd-timeline{max-width:760px;margin:20px auto}lyte-dropdown,lyte-drop-box,lyte-drop-item,lyte-input,skills-tag,rec-tabular-component,[class^=crux],crux-text-component{display:block}
.crc-form-row{margin:0 0 14px}.crm-from-label{display:block;margin-bottom:4px}.crc-form-mandatory{color:#c00}.lyteField input,textarea{width:100%;height:32px;box-sizing:border-box}textarea{height:80px}
.lyteDropdownHidden,.disN{display:none!important}.lyteDummyEventContainer{border:1px solid #bbb;padding:6px;min-width:90px;cursor:pointer}.lyte-place .lyteDummyEventContainer{padding:0}.lyteDropdownDisabled{pointer-events:none;opacity:.5}
body>lyte-drop-box,body>.skl-pop,.cxLookupDropbox{position:absolute;background:#fff;border:1px solid #888;z-index:50;max-height:240px;overflow:auto;min-width:160px}lyte-drop-item,.skl-suggested-skill li{padding:6px 10px;cursor:pointer}
.cxDropdownInputGroup{display:flex}.cxDropdownInputGroup lyte-input{flex:1}.crc-form-duration,.crc-form-durationfield{display:flex;gap:8px}.fileuploadInput{position:absolute;width:0;height:0;opacity:0}.lyteDropdownNoResult,.lyteLoadMsg{display:none}
.skl-selected-skill{list-style:none;padding:0;margin:0}.skl-tag{display:inline-block;background:#eef;padding:4px 8px;margin:0 4px 4px 0}.cruxErrMsg{color:#c00;display:block}label{display:block}.lyteRadioBtn input{appearance:none;width:12px;height:12px;border:1px solid #666;border-radius:9px;margin:0 6px 0 0}.lyteRadioBtn input:checked{background:#26c}`;

const SCRIPT = (fields, visitor, rowKinds, opened) => `
const FIELDS = ${JSON.stringify(fields)}, COUNTRIES = ${JSON.stringify(COUNTRIES)}, MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const PLACES = [{ Zip_Code: '78704', City: 'Austin', State: 'Texas', Country: 'United States' }, { Zip_Code: '78701', City: 'Austin', State: 'Texas', Country: 'United States' }, { Zip_Code: '', City: 'Austinburg', State: 'Ohio', Country: 'United States' }];
const SKILLS = ['SQL', 'SQL Server', 'Python', 'Tableau', 'Tableau Prep', 'dbt', 'dBase', 'Excel', 'Power BI'];
const site = window.__site = { values: {}, codes: {}, skills: [], rows: { ${rowKinds.map((k) => `${k}: []`).join(', ')} } };
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const inField = (f) => document.getElementById('rec-form_' + f.id);
const typed = (input, take) => input.addEventListener('input', () => take(input.value));
let openBox = null;
const close = () => { if (!openBox) return; openBox.box.classList.add('lyteDropdownHidden'); openBox.button.setAttribute('aria-expanded', 'false'); openBox = null; };
const under = (box, at) => { const r = at.getBoundingClientRect(); box.style.left = r.left + scrollX + 'px'; box.style.top = r.bottom + scrollY + 'px'; };
document.addEventListener('click', (e) => { if (openBox && !openBox.box.contains(e.target) && !openBox.button.contains(e.target)) close(); });

/** Lyte drop-down: "click" on the button opens it, "click" on an item chooses it. */
function dropdown(host, id, items, onSelect, { search = '', place = true } = {}) {
  const button = host.querySelector('.lyteDummyEventContainer');
  let box = null;
  const make = () => {
    box = el('<lyte-drop-box class="cxDropbox lyteDropdownHidden"><span class="lyteArrow"></span>' + (search ? '<lyte-drop-header><lyte-search><lyte-input class="lyteSearchInput lyteInput vertical"><div class="lyteField"><input tabindex="0" type="text" value="" id="' + search + '" name="" placeholder="' + (search === 'inputId' ? 'Search country with dial code' : '') + '" autocomplete="off"></div></lyte-input></lyte-search></lyte-drop-header>' : '') + '<lyte-drop-body id="' + id + '" role="listbox"></lyte-drop-body></lyte-drop-box>');
    items.forEach((it, i) => { const item = el('<lyte-drop-item role="option" aria-selected="' + (i === 0) + '"' + (it.aria != null ? ' aria-label="' + it.aria + '"' : '') + ' class="' + (it.cls || 'picklist_values') + '">' + it.html + '</lyte-drop-item>'); item.addEventListener('click', () => { for (const x of box.querySelectorAll('[role=option]')) x.setAttribute('aria-selected', String(x === item)); close(); onSelect(it); }); box.querySelector('lyte-drop-body').append(item); });
    const s = box.querySelector('input'); if (s) s.addEventListener('input', () => { for (const x of box.querySelectorAll('[role=option]')) x.classList.toggle('disN', !x.textContent.toLowerCase().includes(s.value.trim().toLowerCase())); });
  };
  if (!place) { make(); host.append(box); }
  button.addEventListener('click', () => {
    if (host.classList.contains('lyteDropdownDisabled')) return;
    if (openBox && openBox.button === button) return close();
    close(); if (!box) make();
    document.body.append(box); box.classList.remove('lyteDropdownHidden'); under(box, button);
    button.setAttribute('aria-expanded', 'true'); openBox = { box, button }; box.querySelector('input')?.focus();
  });
}
const picklist = (host, api, options, take) => { const label = host.querySelector('.lyteDropdownLabel'); dropdown(host, api, ['-None-', ...options].map((o) => ({ html: o, value: o === '-None-' ? '' : o })), (it) => { label.textContent = it.html; take(it.value); }); };

for (const f of FIELDS) {
  const host = inField(f), set = (v) => { site.values[f.key] = v; };
  if (['text', 'email', 'number', 'link', 'area', 'name'].includes(f.kind)) typed(host.querySelector('input[name], textarea'), set);
  if (f.kind === 'name') picklist(document.getElementById('rec-form_' + f.id + '_s').querySelector('lyte-dropdown'), 'Salutation', ['Mr.', 'Mrs.', 'Ms.'], (v) => { site.values.Salutation = v; });
  if (f.kind === 'pick') picklist(host.querySelector('lyte-dropdown'), f.api, f.options, set);
  if (f.kind === 'tick') host.querySelector('input').addEventListener('change', (e) => set(e.target.checked));
  if (f.kind === 'radio') host.addEventListener('change', (e) => set(f.options[[...host.querySelectorAll('input')].indexOf(e.target)]));
  if (f.kind === 'ticks') host.addEventListener('change', () => set(f.options.filter((o, i) => host.querySelectorAll('input')[i].checked)));
  if (f.kind === 'file') { const i = host.querySelector('input'); host.querySelector('button').addEventListener('click', () => i.click()); i.addEventListener('change', () => { set(i.files[0]?.name ?? ''); host.querySelector('.crc-file-list').textContent = i.files[0]?.name ?? ''; }); }
  if (f.kind === 'phone') {
    const input = host.querySelector('.cxDropdownInputGroup > lyte-input input'), code = host.querySelector('.flag-drop-code');
    const choose = (c) => { site.codes[f.key] = c[1]; code.textContent = '(' + c[1] + ')'; code.setAttribute('aria-label', f.label + ' : ' + c[0] + ' (' + c[1] + ')'); };
    choose(COUNTRIES.find((c) => c[2] === ${JSON.stringify(visitor)}));
    dropdown(host.querySelector('lyte-dropdown'), f.id + '_code', COUNTRIES.map((c) => ({ c, cls: 'countryListItem', html: '<div class="rec-adv-mobile-items"><span class="zrc-flag"></span><span class="lang-cn-name">' + c[0] + '</span><span class="zrc-cc">' + c[1] + '</span></div>' })), (it) => choose(it.c), { search: 'inputId', place: false });
    typed(input, set);
    // A number typed with "+" picks the country itself (the site looks on every key-up).
    input.addEventListener('keyup', () => { if (!input.value.startsWith('+')) return; const hit = COUNTRIES.filter((c) => input.value.replace(/[^+\\d]/g, '').startsWith(c[1])).sort((a, b) => b[1].length - a[1].length)[0]; if (hit) { choose(hit); input.value = input.value.slice(input.value.replace(/[\\s-]/g, '').indexOf(hit[1]) + hit[1].length).trim(); set(input.value); } });
  }
  if (f.kind === 'place') {
    const input = host.querySelector('input'), list = host.querySelector('lyte-drop-box'), body = list.querySelector('lyte-drop-body'); let timer;
    typed(input, (v) => { set(v); clearTimeout(timer); timer = setTimeout(() => { for (const o of body.querySelectorAll('[role=option]')) o.remove(); const hits = v.trim().length < 2 ? [] : PLACES.filter((p) => p[f.key].toLowerCase().startsWith(v.trim().toLowerCase())); for (const p of hits) { const o = el('<lyte-drop-item role="option">' + [p.Zip_Code, p.City, p.State, p.Country].filter(Boolean).join(', ') + '</lyte-drop-item>'); o.addEventListener('mousedown', (e) => e.preventDefault()); o.addEventListener('click', (e) => { e.stopPropagation(); list.classList.add('lyteDropdownHidden'); for (const g of FIELDS) if (p[g.key]) { inField(g).querySelector('input').value = p[g.key]; site.values[g.key] = p[g.key]; } }); body.append(o); } list.classList.toggle('lyteDropdownHidden', !hits.length || document.activeElement !== input); }, 250); });
    input.addEventListener('blur', () => { clearTimeout(timer); list.classList.add('lyteDropdownHidden'); });
  }
  if (f.kind === 'skills') {
    const input = host.querySelector('input'), ul = host.querySelector('ul'); let pop = null, timer;
    const hide = () => { pop?.remove(); pop = null; };
    const add = (s) => { if (!site.skills.includes(s)) { site.skills.push(s); ul.insertBefore(el('<li class="skl-tag">' + s + ' <span role="button" aria-label="Remove skill : ' + s + '" class="skl-close-icon">x</span></li>'), ul.lastElementChild); } input.value = ''; hide(); input.focus(); };
    typed(input, (v) => { clearTimeout(timer); timer = setTimeout(() => { hide(); const text = v.trim(); if (!text) return; const names = SKILLS.filter((s) => s.toLowerCase().startsWith(text.toLowerCase())); if (!names.some((s) => s.toLowerCase() === text.toLowerCase())) names.unshift(text);
      pop = el('<lyte-wormhole class="skl-pop"><div class="popoverWrapper skl-sugg-pop-over"><ul id="competencySkillsSuggestedList" class="skl-suggested-skill"></ul><div class="skl-tag-footer" aria-label="Choose skill proficiency">' + ['Master', 'Intermediate', 'Beginner'].map((x, i) => '<lyte-radiobutton><label class="lyteRadioBtn lyteDefault"><input aria-labelledby="prof-' + i + '" type="radio" name="skillTags" value="' + x.toLowerCase() + '"' + (i ? '' : ' checked') + '><span class="lyteRadioLabel" id="prof-' + i + '" aria-hidden="true">' + x + '</span></label></lyte-radiobutton>').join('') + '</div></div></lyte-wormhole>');
      for (const s of names) { const li = el('<li role="button" tabindex="0"></li>'); li.setAttribute('aria-label', 'Add skill : ' + s); li.textContent = s; li.addEventListener('click', () => add(s)); pop.querySelector('ul').append(li); }
      document.body.append(pop); under(pop, input); }, 200); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && pop) { e.preventDefault(); pop.querySelector('li')?.click(); } });
    document.addEventListener('click', (e) => { if (pop && !pop.contains(e.target) && e.target !== input) { hide(); input.value = ''; } });
  }
}

// Education and work rows ("Add", then "Add More").
const YEARS = Array.from({ length: 76 }, (_, i) => String(new Date().getFullYear() - i));
const COLUMNS = { school: [['school', 'Institute / School'], ['major', 'Major / Department'], ['degree', 'Degree'], ['dates', 'Duration'], ['now', 'Currently pursuing']], job: [['title', 'Occupation / Title'], ['company', 'Company'], ['summary', 'Summary'], ['dates', 'Work Duration'], ['now', 'I currently work here']] };
for (const block of document.querySelectorAll('[data-rows]')) {
  const kind = block.dataset.rows, base = kind === 'school' ? 460531 : 460567, adder = block.querySelector('.crc-tabular-add'), rows = site.rows[kind]; block.removeAttribute('data-rows');
  adder.querySelector('button').addEventListener('click', () => {
    const data = {}, n = rows.push(data), main = el('<div class="tabular-main-div" role="region" aria-label="Entry ' + n + ' of 10"></div>'); let to = [], from = [], error;
    const check = () => { const missing = data.now && !(data.fromMonth && data.fromYear); error.textContent = missing ? COLUMNS[kind][3][1] + ' cannot be empty.' : ''; };
    COLUMNS[kind].forEach(([key, label], i) => {
      const id = '7311220000000' + (base + i * 2), line = el('<div class="crc-form-tabularrow crc-rec-form_' + id + '"><label id="crc-form-tabular-label-' + id + '"> ' + label + ' <rec-form-tooltip></rec-form-tooltip></label></div>');
      if (key === 'dates') {
        line.append(el('<rec-month-range-component class="crc-form-dyn-elm"><div class="crc-form-duration"></div></rec-month-range-component>'));
        const range = line.querySelector('.crc-form-duration');
        for (const end of ['from', 'to']) {
          if (end === 'to') range.append(el('<label class="crc-form-monthto">To</label>'));
          const part = el('<rec-month-component class="crc-form-monthcomp"><div class="crc-form-durationfield"></div></rec-month-component>'); range.append(part);
          for (const unit of ['month', 'year']) {
            const did = id + '_' + n + '_' + end + '_' + unit, shown = unit === 'month' ? 'Month' : 'Year', list = unit === 'month' ? MONTHS.map((m, k) => ({ html: m, aria: LONG[k], value: String(k + 1) })) : YEARS.map((y) => ({ html: y, aria: '', value: y }));
            const drop = el('<rec-dropdown id="' + did + '"><lyte-dropdown id="cxd-' + did + '" class="crc-form-dropdown"><div class="lyteDummyEventContainer" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="cxdby-' + did + '"><lyte-drop-button><span class="lyteMarginRight lyteDropdownLabel">' + shown + '</span><lyte-icon class="dropdown"></lyte-icon></lyte-drop-button></div></lyte-dropdown></rec-dropdown>');
            part.firstElementChild.append(drop); (end === 'to' ? to : from).push(drop.firstElementChild);
            dropdown(drop.firstElementChild, 'cxdby-' + did, [{ html: '-None-', aria: '', value: '' }, ...list], (it) => { drop.querySelector('.lyteDropdownLabel').textContent = it.value ? it.html : shown; data[end + unit[0].toUpperCase() + unit.slice(1)] = it.value; check(); }, { search: 'dd-sch-' + did, place: false });
          }
        }
        error = line.appendChild(el('<span class="cruxErrMsg cruxErrorMsgDesc"></span>'));
      } else if (key === 'now') {
        line.append(el('<crux-boolean-component class="crc-form-dyn-elm" id="' + id + '_' + n + '"><div class="cxElementValue"><lyte-checkbox id="' + id + '_' + n + '_tab"><label class="lyteCheckbox lyteDefault"><input aria-labelledby="chk-' + id + '-' + n + '" type="checkbox" id="" name="' + id + '_' + n + '" value=""><span class="lyteCheckBoxDefault"><span class="" aria-hidden="true" id="chk-' + id + '-' + n + '"></span></span></label></lyte-checkbox></div></crux-boolean-component>'));
        line.querySelector('input').addEventListener('change', (e) => { data.now = e.target.checked; for (const d of to) d.classList.toggle('lyteDropdownDisabled', data.now); check(); });
      } else {
        const inner = key === 'summary' ? '<lyte-text><div class="lyteField"><textarea name="' + id + '_' + n + '"></textarea></div></lyte-text>' : '<lyte-input id="' + id + '_' + n + '_tab" class="cxW100Per cxBoxInput lyteInputBox vertical crc-form-textfield"><div class="lyteField"><input tabindex="" type="text" value="" id="" maxlength="255" name="' + id + '_' + n + '" placeholder="" autocomplete="on"></div></lyte-input>';
        line.append(el('<crux-text-component class="crc-form-dyn-elm" id="' + id + '_' + n + '"><div class="cxElementValue">' + inner + '</div></crux-text-component>'));
        typed(line.querySelector('input, textarea'), (v) => { data[key] = v; });
      }
      main.append(line);
    });
    main.append(el('<span class="crc-tabular-count">' + n + '</span>')); block.insertBefore(main, adder); adder.querySelector('button').textContent = 'Add More';
  });
}
// Seen on the live form (with a made-up reply): what the reader found replaces what was typed,
// everything else stays, an overlay covers the form meanwhile, and the file moves to "Resume".
document.querySelector('input[name="rec-easyresume_file"]')?.addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const cover = document.querySelector('.cw-easyapply-loading-overlay'); cover.classList.remove('disN'); e.target.value = '';
  const { data: [found] } = await (await fetch('/recruit/v2/public/parseresume?pagename=Careers', { method: 'POST', body: '{}' })).json();
  for (const f of FIELDS) {
    if (f.key === 'Resume') { site.values.Resume = file.name; inField(f).querySelector('.crc-file-list').textContent = file.name; }
    if (found[f.key] == null) continue;
    if (f.kind === 'skills') { const ul = inField(f).querySelector('ul'); for (const s of found[f.key].split(', ')) if (!site.skills.includes(s)) { site.skills.push(s); ul.insertBefore(el('<li class="skl-tag">' + s + '</li>'), ul.lastElementChild); } continue; }
    inField(f).querySelector(f.kind === 'phone' ? '.cxDropdownInputGroup > lyte-input input' : 'input').value = found[f.key]; site.values[f.key] = found[f.key];
  }
  cover.classList.add('disN'); document.querySelector('.crc-resume-progress').classList.remove('disN');
});
// Entries the applicant has already opened with "Add".
for (const [kind, n] of Object.entries(${JSON.stringify(opened)})) for (let i = 0; i < n; i++) [...document.querySelectorAll('.crc-form-sec')].find((x) => x.getAttribute('aria-label') === (kind === 'school' ? 'Educational Details' : 'Experience Details')).querySelector('.tabular-group-add').click();
document.querySelector('#crc-next').addEventListener('click', () => { window.__submitted = true; });
window.__answers = () => {
  const out = { ...Object.fromEntries(FIELDS.filter((f) => !['skills', 'phone'].includes(f.kind)).map((f) => [f.key, site.values[f.key] ?? ''])) };
  for (const f of FIELDS) { if (f.kind === 'phone') out[f.key] = site.values[f.key] ? site.codes[f.key] + ' ' + site.values[f.key] : ''; if (f.kind === 'skills') { out[f.key] = [...site.skills]; } if (f.kind === 'name') out.Salutation = site.values.Salutation ?? ''; }
  for (const [kind, rows] of Object.entries(site.rows)) rows.forEach((r, i) => { for (const [k] of COLUMNS[kind]) if (k !== 'dates') out[kind + (i + 1) + '.' + k] = r[k] ?? ''; for (const e of ['from', 'to']) out[kind + (i + 1) + '.' + e] = r[e + 'Month'] || r[e + 'Year'] ? (r[e + 'Year'] || '????') + '-' + (r[e + 'Month'] || '??') : ''; });
  out.captcha = document.querySelector('#captcha input').value; return out;
};`;

/** One form. sections: [{title, fields: [{key, label, kind, required, options, api}]} | {title, rows: 'school' | 'job'}]; opened: {school: 1, job: 2} */
export function zohoPage({ sections, visitor = 'US', opened = {}, reader = false }) {
  let n = 0;
  const all = sections.map((s) => (s.rows ? s : { ...s, fields: s.fields.map((f) => ({ ...f, id: idOf(n++) })) }));
  const fields = all.flatMap((s) => s.fields ?? []);
  return htmlPage(`<div id="career-website-main"><career-website-detail type="apply"><section class="cw-jobtitle"><h1 class="job_detil">Data Analyst</h1><p>Kestrel Office Supplies | Full time</p></section><div class="jd-timeline"><div class="cw-easyapply-loading-overlay disN"></div><portal-manual-apply>${reader ? READER : ''}<rec-form-component id="rec-form"><div class="rec-form-container">${all.map(section).join('')}
  <div class="crc-form-row crc-form-sec" role="region" aria-label="CAPTCHA"><h2 class="cw-section-title">CAPTCHA</h2><div class="wbf-doublewrapper"><div class="crc-form-row"><label class="crm-from-label"><span class="crc-label-text"><span>CAPTCHA</span>${star}</span></label><div class="crc-form-field"><rec-captcha-component><div class="cxElementValue"><lyte-input id="captcha"><div class="lyteField"><input type="text" value="" id="" name="" placeholder="Type below image text" autocomplete="off"></div></lyte-input></div></rec-captcha-component></div></div></div></div>
  </div></rec-form-component></portal-manual-apply><div class="cw-form-footer"><button type="button" class="cw-cancel">Cancel</button> <button type="button" id="crc-next" class="cw-submit">Next</button></div></div></career-website-detail></div>
<script>${SCRIPT(fields, visitor, all.filter((s) => s.rows).map((s) => s.rows), opened)}</script>`,
  { title: 'Kestrel Office Supplies - Data Analyst', head: `<style>${CSS}</style>` });
}

// ---- what a person does (used by human() only) ----

const rowOf = (label) => `[...document.querySelectorAll('.crc-form-row, .crc-form-tabularrow')].filter((r) => (r.querySelector(':scope > label')?.textContent ?? '').replace('*', '').trim() === ${JSON.stringify(label)})`;
const find = async (page, label, sel, nth = 0) => { const h = (await page.evaluateHandle(`${rowOf(label)}[${nth}]?.querySelector(${JSON.stringify(sel)})`)).asElement(); if (!h) throw new Error(`no ${sel} for "${label}"`); return h; };
export async function typeInto(page, label, text, { sel = 'input:not([role])', nth = 0 } = {}) { const h = await find(page, label, sel, nth); await h.click(); await h.type(text); await page.keyboard.press('Tab'); }
/** Open a drop-down and click the entry with this text. */
export async function pickFrom(page, label, text, { nth = 0, menu = 0 } = {}) {
  const h = (await page.evaluateHandle(`${rowOf(label)}[${nth}].querySelectorAll('.lyteDummyEventContainer')[${menu}]`)).asElement();
  await h.click();
  const item = (await page.evaluateHandle((t) => [...document.querySelectorAll('body > lyte-drop-box:not(.lyteDropdownHidden) [role=option]')].find((o) => o.textContent.trim() === t || o.querySelector('.lang-cn-name')?.textContent === t), text)).asElement();
  if (!item) throw new Error(`"${text}" is not offered for "${label}"`);
  await item.click();
}
export async function choose(page, label, text, kind = 'radio') { const h = (await page.evaluateHandle(`[...${rowOf(label)}[0].querySelectorAll('label')].find((l) => l.textContent.trim() === ${JSON.stringify(text)})`)).asElement(); if (!h) throw new Error(`no ${kind} "${text}" for "${label}"`); await h.click(); }
