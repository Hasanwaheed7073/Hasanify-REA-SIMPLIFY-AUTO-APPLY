/**
 * Ceipal, candidate portal: candidateportal.ceipal.com/submit-resume/<token>/<token>. Angular 20 with PrimeNG 20.
 *
 * From one live form (two visits): the address, "Candidate Portal" as title, no heading and no company name anywhere, order
 * and words of the first twelve fields, tags, classes, ids, ARIA, both kinds of panels, the options, the toast.
 * From the portal's public script (PrimeNG is in it): what every part does. What matters for filling:
 *   lists    <p-select>: a <span role=combobox> with the words and beside it a <div role=button aria-haspopup=listbox> called
 *            "dropdown trigger". A click anywhere on it opens and closes; the panel hangs on <body> and has a search box from
 *            eleven options on; a click on a row picks it, a click elsewhere closes the panel
 *   country  from two seconds after the start a new country empties state, city and zip, a new state empties city and zip;
 *            the states come from the server, 300 ms later
 *   city     asks the server 800 ms after the last key, but only with a country and a state. Until it answers the panel
 *            holds one row, "Enter the keyword to search". A picked city also writes its zip code
 *   resume   the file box stands inside the button; it is emptied at once and the name appears beside the button
 * The labels belong to nothing: no `for`, no box inside.
 * Not here, because only the script knows them and no live form showed them: skills as tags, dates, radio buttons, tick boxes,
 * pay, and the check whether an account with this e-mail exists. Invented: tokens, cities, zip codes.
 */
import { htmlPage } from '../../harness/pages.mjs';

export const AT = 'https://candidateportal.ceipal.com/submit-resume/tQ7-Invented0Token0For0Tests0aaaaaaaaaaaaaa/bR2-Invented0Token0For0Tests0bbbbbbbbbbbbbb';
export const STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'];
export const COUNTRIES = ['United States', 'India', 'Canada', 'Afghanistan', 'Albania', 'Algeria', 'Australia', 'Austria', 'Belgium', 'Brazil', 'France', 'Germany', 'Ireland', 'Japan', 'Mexico', 'Spain', 'United Arab Emirates', 'United Kingdom', 'United States Minor Outlying Islands', 'Uruguay'];
const CITIES = { Texas: [['Austin', '78701'], ['Austwell', '77950'], ['Houston', '77002'], ['Round Rock', '78664']], Minnesota: [['Austin', '55912']] };
export const WORK = ['H1-B', 'L1-B', 'L1-A', 'L2-EAD', 'B1', 'Citizen', 'GC', 'GC-EAD', 'OPT-EAD', 'TN Visa', 'US Citizen', 'H1 Visa', 'OPT', 'TN Permit Holder', 'Green Card Holder', 'H4 EAD', 'CPT', 'L2 EAD', 'Employment Auth. Document', 'Have H1 Visa', 'Canadian Citizen', 'Unspecified', 'Need H1 Visa'];
const text = (key, label, must) => ({ key, label, must, kind: 'text' });

/** The fields of the live form, in its order. */
export const FIELDS = [
  text('email', 'Email', true), text('firstname', 'First Name', true), text('middlename', 'Middle Name'), text('lastname', 'Last Name', true), text('mobileNumber', 'Contact Number', true), text('address', 'Address'),
  { key: 'country', label: 'Country', kind: 'select', options: COUNTRIES }, { key: 'state', label: 'State', kind: 'select', options: STATES }, { key: 'city', label: 'City', must: true, kind: 'city' }, text('postalCode', 'Zip Code'),
  { key: 'workAuthorization', label: 'Work Authorization', must: true, kind: 'select', options: WORK }, text('primarySkill', 'Job Title', true), { key: 'resume', label: 'Resume', must: true, kind: 'file' },
];

function app({ fields }) {
  const model = {}, write = {}, born = Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const ask = async (path, body) => (await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
  let ids = 17;

  /** What Angular calls setValue: into the model, onto the screen, and on to whoever depends on it. */
  function set(key, v, shown = true) {
    const old = model[key];
    model[key] = v;
    if (shown) write[key]?.(v ?? '');
    if (old === v || Date.now() - born < 2000) return;
    if (key === 'country') { set('state', null); set('city', null); set('postalCode', null); wait(300).then(async () => { states.options = await ask('/api/applicants/getStateList', { country: v }); }); }
    if (key === 'state') { set('city', null); set('postalCode', null); }
  }
  const states = fields.find((f) => f.key === 'state') ?? {};
  const toast = (title, says) => { const t = el(`<div class="toast toast-error"><div class="toast-content"><div class="toast-body"><div class="toast-title">${title}</div><div class="toast-message">${says}</div></div><div class="toast-actions"><button aria-label="Close notification" class="toast-close"><span class="close-icon">×</span></button></div></div></div>`); document.querySelector('.toaster-container').replaceChildren(t); t.querySelector('button').onclick = () => t.remove(); setTimeout(() => t.remove(), 5000); };

  /** A panel below its box, at the end of <body>. PrimeNG closes it with the first click that is neither on the box nor on the panel. */
  function panel(host, inner, closed) {
    const at = host.getBoundingClientRect(), box = el(`<div class="p-overlay p-component" style="position:absolute;z-index:1002;min-width:${at.width}px;top:${at.bottom + scrollY + 2}px;left:${at.left + scrollX}px"><div class="p-overlay-content">${inner}</div></div>`);
    const outside = (e) => { if (!host.contains(e.target) && !box.contains(e.target)) shut(); };
    const shut = () => { document.removeEventListener('click', outside); box.style.pointerEvents = 'none'; box.animate([{ opacity: 1 }, { opacity: 0 }], 100).onfinish = () => box.remove(); closed(); };
    document.body.append(box);
    box.animate([{ opacity: 0, transform: 'scaleY(.8)' }, { opacity: 1, transform: 'none' }], 120);
    document.addEventListener('click', outside);
    return { box, shut };
  }

  const KINDS = {
    text(f) {
      const box = el(`<input pinputtext="" type="text" pkeyfilter="alphanum" id="${f.key}" placeholder="${f.label}" class="p-component p-inputtext">`);
      box.addEventListener('input', () => set(f.key, box.value, false));
      write[f.key] = (v) => { box.value = v; };
      return box;
    },
    select(f) {
      const id = `pn_id_${ids++}`, host = el(`<p-select appendto="body" optionvalue="code" optionlabel="name" placeholder="Select" id="${id}" class="p-component p-inputwrapper p-select"><span role="combobox" class="p-placeholder p-select-label" aria-disabled="false" aria-label="Select" aria-haspopup="listbox" aria-expanded="false" tabindex="0">Select</span><div role="button" aria-label="dropdown trigger" aria-haspopup="listbox" class="p-select-dropdown" aria-expanded="false" data-pc-section="trigger"><svg width="14" height="14"></svg></div><p-overlay></p-overlay></p-select>`);
      const [label, trigger] = host.children;
      let open = null, rows = [], on = -1, typed = '', timer = 0;
      const all = () => ['Select', ...f.options], expand = (v) => [label, trigger].forEach((x) => x.setAttribute('aria-expanded', v));
      const light = (n) => { on = n; open?.box.querySelectorAll('li').forEach((li, i) => { li.dataset.pFocused = i === n; if (i === n) li.scrollIntoView({ block: 'nearest' }); }); };
      const draw = (q = '') => { rows = all().filter((o) => o.toLowerCase().includes(q.toLowerCase())); open.box.querySelector('ul').innerHTML = rows.map((o, i) => `<p-selectitem><li pripple="" role="option" class="p-select-option p-ripple" id="${id}_${i}" aria-label="${o}" aria-setsize="${rows.length}" aria-posinset="${i + 1}" aria-selected="${o === model[f.key]}" data-p-disabled="false"><span>${o}</span></li></p-selectitem>`).join('') || '<li role="option" class="p-select-empty-message">No results found</li>'; };
      const show = () => {
        open = panel(host, `<div class="p-component p-component-overlay p-select-overlay"><span role="presentation" class="p-hidden-accessible p-hidden-focusable" tabindex="0"></span>${all().length > 10 ? `<div class="p-select-header"><p-iconfield class="p-iconfield"><input pinputtext="" type="text" role="searchbox" autocomplete="off" class="p-select-filter p-component p-inputtext" aria-owns="${id}_list"></p-iconfield></div>` : ''}<div class="p-select-list-container" style="max-height:200px"><ul role="listbox" id="${id}_list" class="p-select-list" aria-label="Option List"></ul></div><span role="presentation" class="p-hidden-accessible p-hidden-focusable" tabindex="0"></span></div>`, () => { open = null; expand(false); label.removeAttribute('aria-controls'); });
        expand(true); label.setAttribute('aria-controls', `${id}_list`); draw(); light(Math.max(0, rows.indexOf(model[f.key])));
        const list = open.box.querySelector('ul'), search = open.box.querySelector('input'), at = (e) => [...list.querySelectorAll('.p-select-option')].indexOf(e.target.closest('.p-select-option'));
        list.addEventListener('click', (e) => { if (at(e) >= 0) pick(rows[at(e)]); });
        list.addEventListener('mouseover', (e) => { if (at(e) >= 0 && at(e) !== on) light(at(e)); });
        search?.addEventListener('input', () => { draw(search.value); on = -1; });
        search?.addEventListener('keydown', keys);
        search?.focus();
      };
      const pick = (o) => { set(f.key, o === 'Select' ? '' : o); open?.shut(); label.focus({ preventScroll: true }); };
      const keys = (e) => {
        if (/^Arrow(?:Down|Up)$/.test(e.key)) { e.preventDefault(); if (!open) show(); else light(Math.min(rows.length - 1, Math.max(0, on + (e.key === 'ArrowDown' ? 1 : -1)))); }
        else if (e.key === 'Enter' || (e.key === ' ' && e.target === label)) { e.preventDefault(); if (!open) show(); else if (rows[on]) pick(rows[on]); else open.shut(); }
        else if (e.key === 'Escape') { e.preventDefault(); open?.shut(); label.focus(); }
        else if (e.key.length === 1 && e.target === label) { if (!open) show(); typed += e.key.toLowerCase(); clearTimeout(timer); timer = setTimeout(() => { typed = ''; }, 500); const n = rows.findIndex((o) => o.toLowerCase().startsWith(typed)); if (n >= 0) light(n); }
      };
      host.addEventListener('click', () => { label.focus({ preventScroll: true }); if (open) open.shut(); else show(); });
      label.addEventListener('keydown', keys);
      write[f.key] = (v) => { const says = v || 'Select'; label.textContent = says; label.setAttribute('aria-label', says); label.classList.toggle('p-placeholder', !v); };
      return host;
    },
    city(f) {
      const host = el('<p-autocomplete optionlabel="name" optionvalue="code" class="form-input w-full p-autocomplete p-component p-inputwrapper" style="position:relative"><input pinputtext="" aria-autocomplete="list" role="combobox" class="p-autocomplete-input p-component p-inputtext" type="text" value="" autocomplete="off" placeholder="City" name="city" aria-expanded="false"><p-overlay></p-overlay></p-autocomplete>'), box = host.firstElementChild;
      let open = null, rows = [], timer = 0;
      const draw = () => { if (open) open.box.querySelector('ul').innerHTML = rows.map((c, i) => `<li pripple="" role="option" class="p-autocomplete-option p-ripple" id="city_${i}" aria-label="${c.name}" aria-setsize="${rows.length}" aria-posinset="${i + 1}" aria-selected="${c.name === model.city}">${c.name}</li>`).join('') || '<li role="option" class="p-autocomplete-empty-message"> Enter the keyword to search </li>'; };
      const show = () => { if (open) return draw(); open = panel(host, '<div class="p-autocomplete-overlay p-component p-component-overlay"><div class="p-autocomplete-list-container" style="max-height:200px"><ul role="listbox" class="p-autocomplete-list" id="city_list" aria-label="Option List"></ul></div></div>', () => { open = null; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-controls'); }); box.setAttribute('aria-expanded', 'true'); box.setAttribute('aria-controls', 'city_list'); draw(); open.box.addEventListener('click', (e) => { const c = rows[[...open.box.querySelectorAll('.p-autocomplete-option')].indexOf(e.target.closest('li'))]; if (c) { set('city', c.name); if (c.postalCode) set('postalCode', c.postalCode); open.shut(); box.focus(); } }); };
      box.addEventListener('input', () => {
        const q = box.value; set('city', q, false); clearTimeout(timer);
        if (!q) { setTimeout(() => open?.shut(), 150); return; }
        timer = setTimeout(async () => {
          rows = []; show();
          if (!model.country || !model.state) return toast('Mandatory Information Missing', `Please select ${model.country ? 'State' : 'Country'}`);
          rows = (await ask('/api/jobs/getCities', { country: model.country, stateIds: model.state, city: q })).data; draw();
        }, 800);
      });
      box.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Tab') open?.shut(); if (e.key === 'Enter') e.preventDefault(); });
      write.city = (v) => { box.value = v; };
      return host;
    },
    file(f) {
      const host = el('<div><div class="flex flex-column gap-2"><p-fileupload mode="basic" chooselabel="Upload" chooseicon="pi pi-upload" maxfilesize="1000000"><div class="p-component p-fileupload p-fileupload-basic" data-pc-name="fileupload"><div class="p-fileupload-basic-content"><p-button><button pripple="" class="p-ripple p-button p-component p-fileupload-choose-button" type="button" data-pc-name="button"><input type="file" accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/kswps" aria-label="Browse Files" data-pc-section="input"><span class="p-button-label" data-pc-section="label">Upload</span></button></p-button><span class="name"></span></div></div></p-fileupload></div></div>'), box = host.querySelector('input');
      host.querySelector('button').addEventListener('click', (e) => { if (e.target !== box) box.click(); });
      box.addEventListener('change', () => { const file = box.files[0]; if (!file) return; host.querySelector('.name').textContent = ` ${file.name} `; model[f.key] = file.name; model.uploads = (model.uploads ?? 0) + 1; box.value = ''; });
      return host;
    },
  };

  document.querySelector('app-submit-resume').innerHTML = `<div class="submit-resume-page"><div class="submit-resume-container"><p-card class="mb-3 p-card p-component" data-pc-name="card"><div class="p-card-body"><div class="p-card-content"><div class="flex detailsHead"><div class="mTitle-2">Submit Resume</div></div></div></div></p-card>
<p-card class="mb-3 p-card p-component" data-pc-name="card"><div class="p-card-body"><div class="p-card-content"><form novalidate="" class="w-full"><div class="formgrid grid formRow custonGrid"><input type="hidden" formcontrolname="jobBoard" value=""><input type="hidden" formcontrolname="type" value=""><input type="hidden" formcontrolname="userId" value="">
<div class="field col-12"><p-checkbox formcontrolname="termsConditions" inputid="termsConditions" required="" class="p-checkbox p-component"><input type="checkbox" class="p-checkbox-input" id="termsConditions" required=""><div class="p-checkbox-box"></div></p-checkbox> <label for="termsConditions" class="ml-2 mb-0">I agree to the terms and conditions</label></div></div>
<div class="field termsCandi mb-0 mt-3"><p-accordion class="w-full pr-0 p-accordion p-component"><p-accordion-panel value="terms" class="p-accordionpanel"><p-accordion-header class="p-ripple p-accordionheader" aria-expanded="false" role="button" tabindex="0">Terms and Conditions</p-accordion-header><p-accordion-content class="p-accordioncontent" role="region"><div style="height:0;visibility:hidden;overflow:hidden"><div><b>Terms</b> These rules are invented for a test page.</div></div></p-accordion-content></p-accordion-panel></p-accordion></div>
<div class="form-actions mt-4 flex gap-2"><p-button label="Apply" class="pActBtn fillBtn"><button pripple="" class="p-ripple p-button p-component" type="button"><span class="p-button-label">Apply</span></button></p-button><p-button label="Cancel" class="pActBtn"><button pripple="" class="p-ripple p-button p-button-outlined p-component" type="button"><span class="p-button-label">Cancel</span></button></p-button></div></form></div></div></p-card></div></div>`;
  const terms = document.querySelector('#termsConditions');
  for (const f of fields) {
    const field = el(`<div class="field col-12 md:col-6 lg:col-4"><app-dynamic-form-component><div><label class="formL-1"> ${f.label} ${f.must ? '<span class="mandatory">*</span>' : ''}</label><div class="formL-2 flex"></div></div></app-dynamic-form-component></div>`);
    const row = field.querySelector('.formL-2'), pop = el('<p-popover></p-popover>'), part = KINDS[f.kind](f);
    row.append(...(f.kind === 'text' ? [part, pop] : [pop, part]));
    terms.closest('.field').before(field);
  }
  terms.addEventListener('change', () => { model.termsConditions = terms.checked || ''; });
  document.querySelector('.fillBtn button').onclick = () => { window.__submitted = (window.__submitted ?? 0) + 1; };
  window.__answers = () => Object.fromEntries(Object.entries(model).map(([k, v]) => [k, v ?? '']));
}

const CSS = `<style>body{font:14px sans-serif;margin:0}.submit-resume-container{max-width:1000px;margin:0 auto}.custonGrid{display:flex;flex-wrap:wrap}.field{width:31%;padding:8px;box-sizing:border-box}.field.col-12:not(.lg\\:col-4),.termsCandi{width:100%}.formL-1{display:block;margin-bottom:4px}.mandatory{color:red}.flex{display:flex;gap:8px}
p-select,p-autocomplete,p-button,p-fileupload,p-checkbox,p-popover,p-overlay{display:inline-block}.p-inputtext{height:34px;width:250px;box-sizing:border-box;border:1px solid #bbb}.p-select{display:inline-flex;width:250px;height:34px;border:1px solid #bbb;cursor:pointer}.p-select-label{flex:1;padding:8px;outline:0;overflow:hidden;white-space:nowrap}.p-placeholder{color:#777}.p-select-dropdown{width:34px;display:flex;align-items:center;justify-content:center}
.p-overlay{background:#fff;border:1px solid #bbb;box-shadow:0 2px 8px #0003}.p-select-list-container,.p-autocomplete-list-container{overflow:auto}ul{list-style:none;margin:0;padding:0}.p-overlay li{padding:7px 10px;cursor:pointer}[data-p-focused=true]{background:#e6eefc}.p-hidden-accessible{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
.p-checkbox{position:relative;width:20px;height:20px}.p-checkbox-input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;z-index:1;cursor:pointer}.p-checkbox-box{width:18px;height:18px;border:1px solid #888}.p-checkbox-input:checked+.p-checkbox-box{background:#36c}.p-fileupload-choose-button{position:relative;overflow:hidden}.p-fileupload-choose-button input{display:none}.p-button{padding:8px 14px}.toaster-container{position:fixed;top:10px;right:10px}.toast{background:#fee;border:1px solid #c33;padding:8px}</style>`;

export const ceipal = ({ fields = FIELDS, head = '' } = {}) => () => ({
  html: htmlPage(`<app-root ng-version="20.3.0"><app-header><div class="header"><lib-menu><p-menubar class="p-component p-menubar"><ul role="menubar" tabindex="0" id="pn_id_14" class="p-menubar-root-list"></ul></p-menubar></lib-menu></div></app-header><div class="bodyWrap"><router-outlet></router-outlet><app-submit-resume></app-submit-resume></div><app-global-loader></app-global-loader><app-toaster><div class="toaster-container position-top-right"></div></app-toaster></app-root>
<script>setTimeout(() => (${app})(${JSON.stringify({ fields })}), 400)</script>`, { title: 'Candidate Portal', head: CSS + head }),
  routes: {
    '/api/applicants/getStateList': (req) => ({ body: JSON.stringify(JSON.parse(req.postData() || '{}').country === 'United States' ? STATES : ['Alberta', 'Ontario', 'Quebec']), type: 'application/json', delay: 150 }),
    '/api/jobs/getCities': (req) => { const { stateIds, city } = JSON.parse(req.postData() || '{}'); return { body: JSON.stringify({ data: (CITIES[stateIds] ?? []).filter(([c]) => c.toLowerCase().includes(String(city).toLowerCase())).map(([name, postalCode]) => ({ code: name, name, postalCode })) }), type: 'application/json', delay: 350 }; },
  },
});
