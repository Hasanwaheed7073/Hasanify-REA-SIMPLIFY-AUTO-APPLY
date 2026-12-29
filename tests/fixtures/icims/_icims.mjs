/**
 * Shared parts of a simulated iCIMS career portal (careers-<company>.icims.com), for an
 * invented company. iCIMS could not be opened from here, so all of it is rebuilt from what
 * public sources show of real portals (2022 to October 2026):
 *  - the frame, the rows, ids and names, the steps, Month/Day/Year boxes and "Add More" blocks:
 *    open-source test pages reduced from real portals;
 *  - the resume box, its hidden fields and the reload with resumeSubmitted=1: a published capture
 *    of a live portal and the bug reports of another autofill extension;
 *  - the list widget: descriptions of iCIMS's own icimsDropdown.js. A hidden <select> with a link
 *    beside it; it opens when the mouse goes DOWN on the link, shows 25 rows at a time, searches
 *    half a second after a key comes up in its box, and the <select> only ever holds the pick.
 * The outer page and what the list server answers are invented.
 */
export const HOST = 'https://careers-hollowaylabs.icims.com', JOB = '/jobs/4821/senior-data-analyst', url = `${HOST}${JOB}/login?mode=job`;
const NONE = '— Make a Selection —';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const LISTS = {
  'lists.country': 'Argentina,Australia,Austria,Bangladesh,Belgium,Brazil,Canada,Chile,China,Colombia,Costa Rica,Denmark,Egypt,Finland,France,Germany,Ghana,Greece,Hong Kong,India,Indonesia,Ireland,Israel,Italy,Japan,Kenya,Malaysia,Mexico,Netherlands,New Zealand,Nigeria,Norway,Pakistan,Peru,Philippines,Poland,Portugal,Romania,Singapore,South Africa,South Korea,Spain,Sweden,Switzerland,Taiwan,Thailand,Turkey,Ukraine,United Arab Emirates,United Kingdom,United States,United States Minor Outlying Islands,Uruguay,Vietnam',
  'lists.state': 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming',
  'lists.school': 'Arizona State University,Auburn University,Baylor University,Boise State University,Boston University,Clemson University,Colorado State University,Cornell University,Duke University,Emory University,Florida State University,Georgia State University,Howard University,Indiana University,Iowa State University,Kansas State University,Louisiana State University,Marquette University,Michigan State University,New York University,Ohio State University,Oregon State University,Penn State University,Purdue University,Rice University,Rutgers University,Temple University,Texas A&M University,Texas State University,Texas Tech University,University of Houston,University of North Texas,University of Texas at Austin,University of Texas at Dallas,Other - Universities',
  'lists.school.degree': "High School Diploma,Associate's,Bachelor's,Master's,Doctorate,Other",
  'lists.school.major': 'Accounting,Anthropology,Architecture,Art History,Biology,Business Administration,Chemistry,Civil Engineering,Communications,Computer Engineering,Computer Science,Dance,Economics,Education,Electrical Engineering,English,Environmental Science,Finance,French,Geography,Geology,History,Industrial Engineering,Journalism,Linguistics,Marketing,Mathematics,Mechanical Engineering,Music,Nursing,Philosophy,Physics,Political Science,Psychology,Sociology,Spanish,Statistics,Theater',
};
const wordsOf = (list) => LISTS[list].split(',').map((label, i) => ({ value: String(12000 + i), label }));
const US = wordsOf('lists.country').find((w) => w.label === 'United States').value;
/** What the server answers when a list opens or is searched: 25 rows at a time, states only for the country picked. */
function profileOptions(req, u) {
  const q = u.searchParams, list = q.get('list'), page = +q.get('page');
  const all = list === 'lists.state' && q.get('parentValue') !== US ? [] : wordsOf(list).filter((w) => w.label.toLowerCase().includes(q.get('q').toLowerCase()));
  return { type: 'application/json', delay: 120, body: JSON.stringify({ words: all.slice(page * 25, page * 25 + 25), more: all.length > page * 25 + 25 }) };
}

/** Runs inside the frame: the list widget, dependent lists, "Add More", and what the form would send. */
function portal(server, NONE) {
  const lists = new Map(), byId = (id) => document.getElementById(id), make = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
  const chosen = (s) => { const o = s.selectedOptions[0]; return o && !['', '0', '-999'].includes(o.value) ? o.text : ''; };
  const hide = (el, on) => el.classList.toggle('dropdown-invisible', on);
  function build(select) {
    const id = select.id, on = (n) => select.getAttribute('icimsdropdown-' + n) === '1', parent = select.getAttribute('data-ddd-parent-link');
    const link = make(`<a id="${id}_icimsDropdown" class="dropdown-select" role="combobox" tabindex="0" aria-expanded="false" aria-labelledby="label_${id}"><span id="${id}_fakeSelected_icimsDropdown" class="dropdown-text"></span><div class="dropdown-arrow-container"><i class="dropdown-arrow"></i></div></a>`);
    const box = make(`<div id="${id}_icimsDropdown_ctnr" class="dropdown-container dropdown-invisible" aria-owns="${id}_dropdown-results" aria-expanded="false"><input type="text" class="dropdown-search dropdown-invisible" autocomplete="off" placeholder="— Type to Search —" title="— Type to Search —" aria-label="— Type to Search —" aria-hidden="true"><div aria-live="polite"><ul id="${id}_dropdown-results" class="dropdown-results" role="listbox"></ul></div></div>`);
    const search = box.querySelector('input'), rows = box.querySelector('ul'), text = link.firstElementChild;
    if (select.getAttribute('aria-required')) { link.setAttribute('aria-required', 'true'); select.removeAttribute('aria-required'); }
    let words = [], page = 0, more = false, asked = '', timer = 0;
    const face = () => { const t = chosen(select); text.innerHTML = t ? '' : '<span class="dropdown-placeholder"></span>'; (t ? text : text.firstChild).textContent = t || (select.value === '-999' ? select.options[0].text : NONE); };
    const draw = () => {
      const top = rows.scrollTop;
      rows.innerHTML = words.length ? '' : '<li class="dropdown-result result-group result-selectable" role="option" dropdown-index="0" aria-label="No Results">No Results</li>';
      if (words.length) [{ label: NONE }, ...words].forEach((w, i) => { const li = make('<li class="dropdown-result result-selectable" role="option"></li>'); li.id = `result-selectable_${id}_${i - 1}`; li.setAttribute('dropdown-index', i - 1); li.setAttribute('aria-label', w.label); li.title = li.textContent = w.label; rows.append(li); });
      rows.scrollTop = top;
    };
    async function load(q, p) {
      asked = q;
      let res = { words: [...select.options].filter((o) => o.value && o.text.toLowerCase().includes(q.toLowerCase())).map((o) => ({ value: o.value, label: o.text })), more: false };
      if (on('ajax')) res = await fetch('/jobs/profileoptions?' + new URLSearchParams({ id, list: select.getAttribute('list'), parentValue: parent ? byId(id.replace(/PersonProfileFields.*/, '') + parent).value : '', q, page: p })).then((r) => r.json());
      if (q === asked) { words = p ? [...words, ...res.words] : res.words; page = p; more = res.more; draw(); }
    }
    const close = () => { clearTimeout(timer); hide(box, true); hide(search, true); search.setAttribute('aria-hidden', 'true'); link.setAttribute('aria-expanded', 'false'); };
    const open = () => { lists.forEach((l) => l.close()); hide(box, false); link.setAttribute('aria-expanded', 'true'); search.value = ''; words = []; rows.innerHTML = ''; if (on('search')) { hide(search, false); search.removeAttribute('aria-hidden'); setTimeout(() => search.focus()); } load('', 0); };
    const optionSelected = (w) => {
      if (!on('ajax')) select.value = w.value;
      else { select.innerHTML = '<option value="" legacy="true"></option>'; if (w.value) { select.options[0].value = w.value; select.options[0].text = w.label; } }
      face(); close(); select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    rows.addEventListener('click', (e) => { const li = e.target.closest('.result-selectable'), i = +li?.getAttribute('dropdown-index'); if (li && !li.classList.contains('result-group')) optionSelected(i < 0 ? { value: '' } : words[i]); });
    rows.addEventListener('scroll', () => { if (more && rows.scrollTop + rows.clientHeight > rows.scrollHeight - 20) { more = false; load(asked, page + 1); } });
    search.addEventListener('keyup', () => { clearTimeout(timer); if (search.value !== asked) timer = setTimeout(() => load(search.value, 0), 500); });
    select.classList.add('dropdown-hide'); select.after(link, box); lists.set(link, { box, face, open, close }); face();
  }
  const buildAll = (root) => root.querySelectorAll('select[icimsdropdown-enabled="1"]').forEach(build);
  document.addEventListener('mousedown', (e) => {
    const link = e.target.closest?.('a.dropdown-select'), inside = e.target.closest?.('.dropdown-container');
    if (link) return link.getAttribute('aria-expanded') === 'true' ? lists.get(link).close() : lists.get(link).open();
    lists.forEach((l) => l.box !== inside && l.close());
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Tab') lists.forEach((l) => l.close()); });
  document.addEventListener('DOMContentLoaded', () => buildAll(document));
  Object.assign(window, {
    pageDirtyFlag: false, SourceChange() {},
    icimsChangeParent(parent, child) { byId(child).innerHTML = chosen(byId(parent)) ? '<option value="" legacy="true"></option>' : '<option value="-999" selected>Please select a country</option>'; lists.get(byId(child + '_icimsDropdown')).face(); },
    /** The new block arrives from the server a moment after the press; the button moves to it. */
    showGroup(collection, from, to) {
      setTimeout(() => {
        const last = document.querySelector(`[class~="${collection}${from}-Container"]`), block = make(byId('more_' + collection).textContent.replaceAll('{n}', to.slice(1)));
        last.after(block); last.querySelector('.iCIMS_CollectionButtonsRow').classList.add('iCIMS_NoDisplay'); buildAll(block); byId('portalAriaLiveStatusDiv').textContent = block.querySelector('legend').textContent + ' was added.';
      }, 200);
    },
    /** What the form would send, lists by the text of the pick; `server` = what the server already has. */
    __answers() {
      const out = { ...server };
      for (const form of document.forms) for (const el of form.elements) {
        if (!el.name || el.disabled || /submit|button|hidden/.test(el.type) || (/radio|checkbox/.test(el.type) && !el.checked)) continue;
        out[el.name] = el.tagName === 'SELECT' ? chosen(el) : el.type === 'file' ? el.files[0]?.name ?? '' : el.value;
      }
      return out;
    },
  });
}

const CSS = 'body{font:14px Arial;margin:16px}.iCIMS_508_Label,.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.iCIMS_NoDisplay,.dropdown-invisible,.dropdown-hide{display:none!important}.iCIMS_TableRow{display:flex;gap:12px;margin:8px 0}.iCIMS_InfoField{width:220px}.dropdown-select{display:inline-flex;justify-content:space-between;width:260px;border:1px solid #999;padding:6px;cursor:pointer}.dropdown-container{position:absolute;z-index:9;background:#fff;border:1px solid #999;width:272px}.dropdown-results{list-style:none;margin:0;padding:0;max-height:180px;overflow:auto}.dropdown-result{padding:5px;cursor:pointer}.iCIMS_FileFieldButton{position:relative;display:inline-block;border:1px solid #333;padding:8px;overflow:hidden}.iCIMS_FileFieldButton input{position:absolute;inset:0;opacity:0}fieldset{margin:12px 0}';
const STEPS = [['profileStep', 'Candidate Profile'], ['personQuestionsStep', 'Candidate Questions'], ['eeoStep', 'EEO']];
/** One step of the portal, as the frame receives it. `more` = { collection: html of the next block, with {n} for its number }. */
export const frame = (step, body, { server = {}, more = {}, heading = STEPS[step]?.[1] } = {}) => `<!doctype html><html lang="en" class="framed no-touch"><head><meta charset="utf-8"><title>${heading} - Senior Data Analyst</title><style>${CSS}</style><script>(${portal})(${JSON.stringify(server)}, ${JSON.stringify(NONE)})</script></head>
<body class=" iCIMS_chrome iCIMS_chrome120"><div class="iCIMS_MainWrapper iCIMS_CandidatePage  "><div class="iCIMS_TopHeader"><div class="iCIMS_TopHeader_Left"><a class="iCIMS_Anchor_Nav" href="/jobs/intro?in_iframe=1"><span class="iCIMS_NavigationText">Search Again</span></a></div></div>
<div id="beanErrors"></div><div id="portalAriaLiveStatusDiv" role="status" aria-live="polite" class="iCIMS_508_Label"></div><hr>
${step == null ? '' : `<div class="iCIMS_Steps"><ul>${STEPS.map(([id, t], i) => `<li class="iCIMS_Steps_${i < step ? 'Completed' : i === step ? 'Current' : 'NotCurrent'}" id="Step_${id}" title="${t}"><span class="iCIMS_Steps_Content sr-only" title="${t}">Step &nbsp; ${i + 1} &nbsp; of &nbsp; 3. &nbsp; ${t}(${i < step ? 'Completed' : i === step ? 'Current' : 'Incomplete'} Step)</span></li>`).join('')}</ul></div><div class="iCIMS_PageStepText">${heading}</div><hr>`}
<div class="iCIMS_CenteredPageContent">${body}</div></div>${Object.entries(more).map(([c, html]) => `<script type="text/plain" id="more_${c}">${html}</script>`).join('')}</body></html>`;

const outer = (src) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Senior Data Analyst in Austin, Texas | Holloway Labs</title></head><body><header><a href="/">Holloway Labs</a> <a href="/jobs/search">Careers</a></header>
<input type="hidden" id="icimsPortalId" name="icimsPortalId" value="101"><input type="hidden" id="icimsJobId" name="icimsJobId" value="4821"><div id="icims_iframe_span"></div>
<script>document.getElementById('icims_iframe_span').innerHTML = '<iframe id="icims_content_iframe" name="icims_content_iframe" title="iCIMS Content iFrame" width="100%" height="2400" frameborder="0" src="${src}"></iframe>';</script></body></html>`;
/** The portal's server. steps: { candidate: (req, url) => html or a response, … }; `first` is the address the frame starts at. */
export const site = (first, steps) => ({ routes: {
  '/jobs/profileoptions': profileOptions,
  ...Object.fromEntries(Object.entries({ login: () => '', ...steps }).map(([step, answer]) => [`${JOB}/${step}`, (req, u) => (u.searchParams.has('in_iframe') ? answer(req, u) : outer(`${JOB}/${first}&in_iframe=1`))])),
} });
export const go = (to) => ({ status: 302, headers: { location: `${HOST}${JOB}/${to}&in_iframe=1` } });

// ---- Rows and controls ------------------------------------------------------
const STAR = '<span class="Field_Required"><span class="Field_RequiredStar">* </span></span>', FORM = 'iCIMS_Forms_Global customFieldContainer iCIMS_Forms_';
const must = (on) => (on ? ' aria-required="true" i_required="true"' : '');
/** A row of the table; `block` = [collection, number] inside a numbered block, where the label's words sit in a span. */
export const row = (id, label, control, { required, block, own } = {}) => `<div ${block ? `data-collection="${block[0]}" data-index="${block[1]}" ` : ''}${own ? `role="group" aria-labelledby="label_${id}" ` : ''}class="${block ? block.join('-') + ' ' : ''}iCIMS_TableRow iCIMS_FieldRow_Inline iCIMS_FieldRow_${id} "><div class="iCIMS_InfoField iCIMS_InfoField_Candidate iCIMS_TableCell"><label ${block ? '' : 'tabindex="-1" '}id="label_${id}"${own ? '' : ` for="${id}"`}>${block ? `<span class="iCIMS_LabelText" name="labelText">${label}</span>` : label}</label>${own === 'date' ? `&nbsp;<label id="label_${id}_desc"><span class="iCIMS_LabelText" name="labelText">(Month / Day / Year)</span></label>` : ''}${required ? STAR : ''}</div><div class="iCIMS_InfoData iCIMS_InfoData_Candidate iCIMS_TableCell">${control}</div></div>`;
export const text = (id, { type = 'text', max = 128, value = '', ac, required } = {}) => `<input type="${type}" id="${id}" name="${id}" value="${esc(value)}" class="${FORM}TextField iCIMS_Forms_Qnull form-control" onchange="pageDirtyFlag=true;" maxlength="${max}"${must(required)}${ac ? ` autocomplete="${ac}"` : ''}>`;
export const area = (id) => `<textarea id="${id}" name="${id}" class="${FORM}TextBox iCIMS_Forms_Qnull form-control" onchange="pageDirtyFlag=true;" cols="40" rows="6"></textarea>`;
/** A plain list. Newer portals mark their native lists role=combobox. */
export const select = (id, label, options, { required, none = NONE, change = '' } = {}) => `<select id="${id}" name="${id}" data-label="${label}" role="combobox" aria-expanded="false" aria-controls="${id}_listbox" class=" ${FORM}ListEditorField iCIMS_Forms_Qnull form-control"${must(required)} onchange="pageDirtyFlag=true;${change}" icimsdropdown-enabled="0"><option value="">${none}</option>${options.map((o) => `<option value="${esc([].concat(o)[0])}">${[].concat(o).at(-1)}</option>`).join('')}</select>`;
/** A list the widget takes over. ajax: its options come from the server. */
export const list = (id, label, { ajax = 1, search = 1, name = '', options = '<option value="" legacy="true"></option>', attrs = '', change = '', required } = {}) => `<select id="${id}" name="${id}" data-label="${label}" role="combobox" class=" ${FORM}IdDropDown iCIMS_Forms_Qnull form-control" list="${name}" ${attrs}${must(required)} onchange="pageDirtyFlag=true;${change}" icimsdropdown-enabled="1" icimsdropdown-ajax="${ajax}" icimsdropdown-search="${search}" icimsdropdown-selected="">${options}</select>`;
const MONTHS = 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'.split(',');
/** Month and day lists and a year box; their names are read as "<question> Month". */
export const date = (id) => { const part = (p, name, control) => `<div class="iCIMS_DateField-${name} iCIMS_TableCell"><label id="label_${id}_${p}" class="iCIMS_508_Label" for="${id}_${p}">${name}</label>${control(`id="${id}_${p}" name="${id}_${p}" onchange="pageDirtyFlag=true;" aria-labelledby="label_${id} label_${id}_${p}"`)}</div>`; return `<div class="iCIMS_Forms_Global  iCIMS_Forms_DateOnlyField iCIMS_Forms_Qnull  iCIMS_Table"><div class="iCIMS_TableRow">${part('Month', 'Month', (a) => `<select ${a} class="iCIMS_Forms_Global iCIMS_Forms_MonthInput iCIMS_Forms_DropDown form-control"><option value="0"></option>${MONTHS.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join('')}</select>`)}${part('Date', 'Day', (a) => `<select ${a} class="iCIMS_Forms_Global iCIMS_Forms_DayInput iCIMS_Forms_DropDown form-control"><option value="0"></option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select>`)}${part('Year', 'Year', (a) => `<input type="text" size="6" maxlength="4" ${a} class="iCIMS_Forms_Global iCIMS_Forms_YearInput form-control">`)}</div></div>`; };
export const section = (title, body) => `<div role="group"><h2 class="iCIMS_SubHeader iCIMS_SubHeader_Candidate">${title}</h2><div class="iCIMS_ProfileFormTable iCIMS_Table">${body}</div></div>`;
/** A numbered block ("Addresses (1)"), with its "Add More" link when there can be another one. */
export const block = (collection, n, legend, rows, add) => `<div tabindex="-1" class="iCIMS_CollectionContainer ${collection}-${n}-Container"><fieldset class="iCIMS_CollectionGroup iCIMS_OddRow"><legend><span tabindex="-1" class="iCIMS_LabelText" name="labelText" id="${collection}_-${n}_label">${legend} (${n})</span></legend>${rows}</fieldset>${add ? `<div class="iCIMS_CollectionButtonsRow"><div class="iCIMS_CollectionButtons ${collection}-${n}-Button iCIMS_TableRow"><div class="iCIMS_InfoData iCIMS_TableCell"><a role="button" class="iCIMS_Anchor" href="javascript:void(0)" onclick="pageDirtyFlag=true; showGroup('${collection}', '-${n}', '-${add}', ${add}, 'recruit')" id="${collection}Button_-${n}">Add More (${legend})</a></div></div></div>` : ''}</div>`;

// ---- For human() and steps() ------------------------------------------------
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const inner = (page) => page.frames().find((f) => /in_iframe=1/.test(f.url()));
/** The form lives in a frame: wait until the extension runs there too. */
export const ready = async (tab) => { for (let i = 0; i < 100 && (await tab.realms()).length < 2; i++) await wait(50); };
/** Fill one control the way a person does, whatever it is. */
export async function put(page, id, value) {
  const f = inner(page), q = (s) => `[id="${id}${s}"]`;
  if (await f.$(q('_icimsDropdown'))) {
    await f.click(q('_icimsDropdown'));
    if (await f.$(`${q('_icimsDropdown_ctnr')} input.dropdown-search:not(.dropdown-invisible)`)) { await wait(300); await page.keyboard.type(value); await wait(900); }
    return (await f.waitForSelector(`${q('_dropdown-results')} li[title="${value}"]`, { visible: true })).click();
  }
  const el = await f.waitForSelector(q(''));
  if (await el.evaluate((e) => e.tagName === 'SELECT')) return el.select(await el.evaluate((e, t) => [...e.options].find((o) => o.text === t).value, value));
  await el.click({ clickCount: 3 }); await page.keyboard.type(value);
}
