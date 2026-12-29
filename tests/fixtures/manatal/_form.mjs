/**
 * Manatal: https://www.careers-page.com/<company>/job/<id>/apply (or /<company>/apply for an open application), a Vue 2 form.
 *
 * From the real pages: the form's own Vue template stands in the page source, so every tag, class, name, id, label ("for" is
 * empty or a literal "field.id"), option list and default below is the real one, as are the steps of its public script
 * application-form.js: the questions come from an API after the page, currencies, languages and nationalities each in a later
 * answer; select2 on lists with several answers (started again after every answer), flatpickr on dates; jobs and schools are
 * opened with "Add …", kept with "Save" and shown as text; everything else is read from the boxes when "Apply" is pressed.
 * Vue itself is not available to these tests: the page follows it by hand (v-model listens to input, lists to change).
 * Shortened: the lists of currencies, languages and nationalities (their first entries are the real first entries).
 *
 *   manatal({ employer, slug, title, fields: [{ key, slug?, kind?, response?, label, required, options }] })
 */
import { libPage } from '../../harness/pages.mjs';

export const CURRENCIES = [[1067, 'Barbados dollar'], [54, 'Guinean Franc'], [55, 'Guatemalan Quetzal'], [7, 'Hong Kong Dollar'], [3, 'Euro'], [18, 'Indian Rupee'], [1, 'US Dollar'], [71, 'Zambian Kwacha']];
const LANGUAGES = [[1, 'Abkhaz'], [2, 'Afar'], [3, 'Afrikaans'], [40, 'English'], [47, 'French'], [51, 'German'], [66, 'Hindi'], [152, 'Spanish']];
const NATIONS = [[2, 'Afghan (Afghanistan)'], [5, 'Ålandish (Åland Islands)'], [6, 'Albanian (Albania)'], [11, 'American Samoan (American Samoa)'], [102, 'Indian (India)'], [236, 'American (United States)'], [234, 'American Islander (United States Minor Outlying Islands)'], [242, 'Virgin Islander (United States Virgin Islands)']];
const FREQUENCY = [['hour', 'Hourly'], ['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly']];
const NOTICE = [['0', 'Immediately'], ...Array.from({ length: 12 }, (_, i) => [`${(i + 1) * 10} 00:00:00`, `${(i + 1) * 10} days`]), ['121 00:00:00', '120+ days']];
const YEARS = [[0, 'No experience'], ...Array.from({ length: 20 }, (_, i) => [i + 1, `${i + 1}+ year`])];
const DEGREES = ['High School diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Docterate'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const opts = (list) => list.map(([v, t]) => `<option value="${esc(v)}"> ${esc(t)} </option>`).join('');

function control(f) {
  const say = `placeholder="${esc(f.label)}"`, box = (type, extra = '', cls = '') => `<input type="${type}" ${say} name="${f.id}" class="form-control${cls}" id="field${f.id}"${extra}>`;
  const money = (which) => `<div class="row"> <div class="col-md-4 col-xs-12"> ${box('number', ' min="0" step="any"')} </div>
    <div class="col-md-4 col-xs-12"> <select ${say} name="${f.id}" class="form-control" id="${which}_currency" data-list="currencies"></select> </div>
    <div class="col-md-4 col-xs-12"> <select ${say} name="${f.id}" class="form-control" id="${which}_frequency">${opts(FREQUENCY)}</select> </div> </div>`;
  const choose = (inner, many) => `<div> <select ${say} name="${f.id}"${many ? ' multiple="multiple"' : ''} class="form-control${many ? ' multiselect' : ''}" id="field${f.id}"${many && !inner ? ` data-list="${f.slug}"` : ''}>${inner}</select> </div>`;
  const boxes = (type, cls) => `<div> <ul class="list-unstyled"> ${f.options.map((o) => `<li> <label class="${cls}"> ${esc(o)} <input type="${type}" id="${f.id}{index}" name="${f.id}" value="${esc(o)}"> <span class="checkmark"></span> </label> </li>`).join('\n')} </ul> </div>`;
  switch (f.slug ?? f.kind) {
    case 'resume': return `<div class="custom-file" style="width:fit-content;display:block;height:auto"> <input type="file" ${say} name="${f.id}" class="custom-file-input" id="field${f.id}"> <label class="custom-file-label">Choose file</label> <div></div> </div>`;
    case 'educations': case 'experiences': return `<div data-entries="${f.slug}"> <button type="button" class="btn btn-primary btn-success btn-xs btn-apply" data-add="${f.slug}"> Add ${f.slug === 'educations' ? 'Education' : 'Experience'} </button> </div>`;
    case 'current_salary': return money('current');
    case 'expected_salary': return money('expected');
    case 'gender': return choose(opts([['male', 'Male'], ['female', 'Female'], ['other', 'Other']]));
    case 'current_notice_period': return choose(`<option value="">Select Notice Period</option>${opts(NOTICE)}`);
    case 'years_of_experience': return choose(`<option value="">Select Years of Experience</option>${opts(YEARS)}`);
    case 'nationalities': case 'languages': return choose('', true);
    case 'dropdown': return choose(`<option value="">Select ${esc(f.label)}</option>${opts(f.options.map((o) => [o, o]))}`);
    case 'multiple_select_dropdown': return choose(opts(f.options.map((o) => [o, o])), true);
    case 'checkbox': return boxes('checkbox', 'checkcontainer');
    case 'multiple_choice': return boxes('radio', 'radiocontainer');
  }
  if (f.response === 'integer') return `<div>${box('number', ' step="0.01" min="0"')}</div>`;
  if (f.response === 'boolean') return `<div> <input type="checkbox" ${say} name="${f.id}" id="field${f.id}" class=""> <label for="field.id">${esc(f.label)}: ${f.required ? '<span>*</span>' : ''}</label> </div>`;
  if (f.response === 'longtext') return `<div> <textarea ${say} name="${f.id}" id="field${f.id}" class="form-control"></textarea> </div>`;
  if (f.response === 'datetime') return `<div> ${box('text', '', ' datetimefield')} </div>`;
  return `<div> ${box('text')} </div>`;
}
const field = (f) => `<div class="form-group"> ${f.response === 'boolean' ? '' : `<label for="">${esc(f.label)}: ${f.required ? '<span>*</span>' : ''}</label>`} ${control(f)} </div>`;

/** An open entry: placeholders are its only names. "End Date" comes when there is a start date (and goes for the current job). */
const OPEN = {
  educations: `<div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control" name="school" placeholder="School *"> </div>
    <div class="py-2 col-lg-6 col-xs-12"> <select class="form-control" name="" data-model="degree"> <option value="">Select Degree *</option> ${DEGREES.map((d) => `<option> ${d} </option>`).join(' ')} </select> </div>
    <div class="py-2 col-lg-12 col-xs-12"> <input type="text" class="form-control" name="specialization" placeholder="Specialization"> </div>
    <div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control datetimefield education_started_at" name="started_at" placeholder="Start Date"> </div> <div class="py-2 col-lg-6 col-xs-12" data-end="education"></div>
    <div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control" name="final_grade" placeholder="Final Grade"> </div> <div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control" name="score_type" placeholder="Score Type, Eg: %, GPA ..."> </div>
    <div class="py-2 col-lg-12 col-xs-12"> <input type="text" class="form-control" autocomplete="off" name="location" placeholder="Location"> </div> <div class="py-2 col-lg-12 col-xs-12"> <textarea type="text" class="form-control" name="description" placeholder="Description" rows="10"></textarea> </div>`,
  experiences: `<div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control" name="title" placeholder="Position name *"> </div> <div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control" name="employer" placeholder="Employer *"> </div>
    <div class="py-2 col-lg-4 col-xs-12"> <input type="text" class="form-control" name="salary" placeholder="Salary"> </div> <div class="py-2 col-lg-4 col-xs-12"> <input type="text" class="form-control" name="currency" placeholder="Currency"> </div>
    <div class="py-2 col-lg-4 col-xs-12"> <select class="form-control" data-model="frequency"> <option value="">Select frequency</option> ${[['hour', 'Hour'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')} </select> </div>
    <div class="py-2 col-lg-6 col-xs-12"> <input type="text" class="form-control datetimefield experience_started_at" name="started_at" placeholder="Start Date"> </div> <div class="py-2 col-lg-6 col-xs-12" data-end="experience"></div>
    <div class="py-2 col-lg-12 col-xs-12"> <input type="text" class="form-control" autocomplete="off" name="location" placeholder="Location"> </div> <div class="py-2 col-lg-12 col-xs-12"> <textarea type="text" class="form-control" name="description" placeholder="Description"></textarea> </div>
    <div class="py-2 col-lg-12 col-xs-12"> <input type="checkbox" name="is_current_employer"> <label for="is_current_employer">I currently work here</label> </div>`,
};
const SAVE = '<div class="py-2 col-lg-3 offset-md-10 col-xs-12"> <button type="button" class="btn btn-xs" data-act="cancel"> Cancel </button> <button type="button" class="btn btn-primary btn-success btn-xs btn-apply" data-act="save"> Save </button> </div>';

/** Runs in the page. */
function site(cfg) {
  const $$ = (s, root = document) => [...root.querySelectorAll(s)], app = document.getElementById('app');
  const get = (url, then) => fetch(url).then((r) => r.json()).then(then);
  const lists = { educations: [], experiences: [] };
  const again = () => $('.multiselect').each(function () { $(this).select2({ placeholder: `Select ${$(this).attr('placeholder')}` }); });
  const iso = (d) => { if (!d) return ''; const t = new Date(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  function show(kind) {
    const box = document.querySelector(`[data-entries=${kind}]`), add = box.querySelector('[data-add]');
    $$('.container', box).forEach((n) => { if (!lists[kind].some((e) => e.node === n)) n.remove(); });
    for (const e of lists[kind]) {
      if (e.status && !e.shown) {
        const rows = kind === 'educations' ? [['School', e.school], ['Degree', e.degree]] : [['Position name', e.title], ['Employer', e.employer]];
        if (e.start && e.end) rows.push(['Period', `${iso(e.start)} to ${iso(e.end)}`]);
        e.node.innerHTML = `<div class="row border-radius-5 border-1 education-experience-item py-2"><div class="container py-0">${rows.map(([k, v]) => `<div class="row align-items-center justify-content-md-center py-2"><div class="col-lg-2 col-4"><h6 class="my-0">${k}:</h6></div><div class="col-lg-10 col-8 px-0"><h6 class="my-0">${v}</h6></div></div>`).join('')}
          <button type="button" class="btn btn-sm btn-success btn-apply pull-right" data-act="edit"><i class="far fa-edit"></i></button> <button type="button" class="btn btn-sm btn-danger pull-right" data-act="cancel"><i class="fas fa-trash-alt"></i></button></div></div>`;
        e.shown = true;
      }
      box.insertBefore(e.node, add);
    }
    add.style.display = lists[kind].some((e) => !e.status) ? 'none' : '';
  }
  function open(kind) {
    const one = kind.slice(0, -1), e = { status: 0, start: '', end: '', now: false, node: document.createElement('div') };
    e.node.className = 'container px-0 py-0'; e.node.innerHTML = `<div class="row border-radius-5 border-1 education-experience-item py-2">${cfg.open[kind]}${cfg.save}</div>`;
    const end = () => {
      const at = e.node.querySelector(`[data-end=${one}]`), want = e.start && !e.now, have = at.firstElementChild;
      if (want && !have) { at.innerHTML = `<input type="text" class="form-control datetimefield ${one}_ended_at" name="ended_at" placeholder="End Date">`; at.firstElementChild.value = e.end; at.firstElementChild.addEventListener('input', (x) => { e.end = x.target.value; }); } else if (!want && have) have.remove();
    };
    for (const type of ['input', 'change']) e.node.addEventListener(type, (x) => {
      const t = x.target, k = t.dataset.model ?? { started_at: 'start', ended_at: 'end', is_current_employer: 'now' }[t.name] ?? t.name;
      if ((t.localName === 'select' || t.type === 'checkbox') !== (type === 'change')) return;
      e[k] = t.type === 'checkbox' ? t.checked : t.value.trim(); end();
    });
    lists[kind].push(e); show(kind);
    const wait = setInterval(() => { // from the site: the calendar is attached when the box is there, the second one after the first date
      const start = e.node.querySelector(`.${one}_started_at`); if (!start) return; clearInterval(wait);
      $(start).flatpickr({ maxDate: new Date(), disableMobile: 'true', onChange: (d) => { const w = setInterval(() => { const to = e.node.querySelector(`.${one}_ended_at`); if (to || e.now) clearInterval(w); if (to) $(to).flatpickr({ disableMobile: 'true', minDate: d[0] }); }, 200); } });
    }, 200);
  }
  app.addEventListener('click', (x) => {
    const b = x.target.closest('button'); if (!b) return;
    if (b.dataset.add) return open(b.dataset.add);
    for (const kind of Object.keys(lists)) {
      const e = lists[kind].find((n) => n.node.contains(b)); if (!e) continue;
      if (b.dataset.act === 'cancel') lists[kind] = lists[kind].filter((n) => n !== e);
      if (b.dataset.act === 'save' && (kind === 'educations' ? e.school && e.degree : e.title && e.employer)) { e.status = 1; e.sent = [iso(e.start), e.now ? 'now' : iso(e.end)]; lists[kind].sort((p, q) => (new Date(p.start) > new Date(q.start) ? -1 : 1)); }
      show(kind); return;
    }
  });
  app.style.display = '';
  get('/api/v1.0/jobs/4429810/application-form/', ({ html }) => {
    app.innerHTML = html;
    again();
    $('.datetimefield').flatpickr({ dateFormat: 'Y-m-d', maxDate: '9999-29', disableMobile: 'true' });
    for (const input of $$('.custom-file-input')) input.addEventListener('change', () => { input.nextElementSibling.textContent = input.files[0]?.name ?? 'Choose file'; });
    app.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; });
    for (const name of new Set($$('[data-list]').map((s) => s.dataset.list))) get(`/api/v1.0/${name}/`, (all) => { for (const s of $$(`[data-list=${name}]`)) s.insertAdjacentHTML('beforeend', all.map(([v, t]) => `<option value="${v}"> ${t} </option>`).join('')); again(); });
  });
  window.__answers = () => {
    const out = {}, text = (s) => (s?.selectedOptions ? [...s.selectedOptions].filter((o) => o.value).map((o) => o.text.trim()) : []);
    for (const f of cfg.fields) {
      const el = document.getElementById(`field${f.id}`), kind = f.slug ?? f.kind;
      if (kind === 'educations' || kind === 'experiences') Object.assign(out, { [f.key]: lists[kind].map((e) => [e.school ?? e.title, e.degree ?? e.employer, (e.sent ?? ['not saved']).join(' -> ')].join(' | ')), places: lists[kind].map((e) => e.location ?? ''), pay: lists[kind].map((e) => [e.salary, e.currency].filter(Boolean).join(' ')).filter(Boolean) });
      else if (/salary/.test(kind)) out[f.key] = el?.value ? [el.value, ...text(document.getElementById(`${kind.split('_')[0]}_currency`)), ...text(document.getElementById(`${kind.split('_')[0]}_frequency`))].join(' ') : '';
      else if (kind === 'multiple_choice' || kind === 'checkbox') out[f.key] = $$(`input[name="${f.id}"]:checked`).map((i) => i.value);
      else if (f.response === 'boolean') out[f.key] = el?.checked ? 'yes' : '';
      else if (kind === 'resume') out[f.key] = el?.files[0]?.name ?? '';
      else if (el?.localName === 'select') out[f.key] = text(el);
      else out[f.key] = el?.value ?? '';
      if (Array.isArray(out[f.key]) && !el?.multiple && !/s$|checkbox/.test(kind)) out[f.key] = out[f.key].join();
    }
    out.terms = app.querySelector('[name=terms_and_condition]')?.checked ? 'yes' : '';
    return out;
  };
}

export function manatal({ employer, slug, title, fields, website = true }) {
  const all = fields.map((f, i) => ({ ...f, id: 1572186 + i }));
  const form = `<div><div> <form> ${all.map(field).join('\n')}
    <div class="mt-3"> <div class=""> <input type="checkbox" name="terms_and_condition" value="checked"> <span style="font-size:13px"> I agree to the <a target="_blank" href="/${slug}/terms-and-conditions"> terms and conditions </a> &amp; <a target="_blank" href="/${slug}/privacy-policy"> privacy policy </a> </span> <br> </div>
    <br> <br> <button type="submit" name="submit" class="btn btn-primary mt-4 btn btn-success btn-lg btn-apply" id="submit-id-submit"> Apply </button> </div> </form> </div> </div>`;
  const body = `<nav class="navbar navbar-expand-lg"> <div class="container"> <a class="navbar-brand" href="/${slug}"> <img alt="${employer}" width="120" height="40" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="> </a> <ul class="navbar-nav ml-auto"> ${website ? '<li class="nav-item"> <a class="nav-link" href="https://www.acme.example" target="_blank"> <button type="button" class="btn btn-outline-secondary"> Company Website</button> </a> </li>' : ''} </ul> </div> </nav>
  <main> <div class="banner"> <h1 lang="en" class="mt-5 font-weight-light display-4 job-position-break"> ${esc(title)}</h1> </div> <div class="container mt-4 mb-5"> <div class="mt-5 pb-4"> <div id="app" style="display:none"></div> </div> </div> </main>
  <footer class="py-4 text-center bg-primary-color"> <a href="https://www.manatal.com/features/career-page"> Powered by <strong>Manatal</strong> </a> </footer>`;
  const css = '.container{width:900px;margin:0 auto} .form-group{margin-bottom:18px} .form-group>label{display:block} .form-control{width:100%;height:38px;box-sizing:border-box} textarea.form-control{height:90px} .row{display:flex;flex-wrap:wrap} .col-md-4,.col-lg-4{width:33%} .col-lg-6{width:49%} .col-lg-12{width:99%} .py-2{padding:6px 3px;box-sizing:border-box} ul{list-style:none;padding:0} .select2-container{min-width:300px}';
  const page = libPage({ title: `${title} - ${employer} | Career Page`, css: ['select2/dist/css/select2.css', 'flatpickr/dist/flatpickr.css'], scripts: ['jquery/dist/jquery.js', 'select2/dist/js/select2.js', 'flatpickr/dist/flatpickr.js'], head: `<style>${css}</style>`, body, js: `(${site})(${JSON.stringify({ fields: all, open: OPEN, save: SAVE })})` });
  const json = (value, delay) => () => ({ delay, type: 'application/json', body: JSON.stringify(value) });
  return { page, routes: { '/api/v1.0/jobs/4429810/application-form/': json({ html: form }, 350), '/api/v1.0/currencies/': json(CURRENCIES, 300), '/api/v1.0/languages/': json(LANGUAGES, 450), '/api/v1.0/nationalities/': json(NATIONS, 600) }, id: (key) => all.find((f) => f.key === key).id };
}
