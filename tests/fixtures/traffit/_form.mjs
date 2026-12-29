/**
 * Traffit: https://<company>.traffit.com/public/form/a/<token> (the job ad: /public/an/<token>, the list: /career/). jQuery and Selectize.
 *
 * From real pages of five employers (English and Polish) and their public scripts (form.min.js, selectize.min.js, the word list): every
 * tag, class, name, id and data attribute, the English words the page puts in for `translate` marks, the trap ("Pozostaw puste",
 * pushed off the screen), the file box with two labels of which the second becomes the file's name, the list "select everything" over
 * the consents, the country list that starts with six countries and asks the server for others, the city list that is empty until a
 * country is chosen, drops its options with every search, shows ten at a time and names cities outside Poland "Austin, undefined,
 * Texas", and that nothing here is a real "change" event. The page itself never names the job's place. The order of the cities is the
 * server's. Shortened: countries and cities, consent texts. Left out: jQuery Validate, the calendar behind date boxes (they take
 * typed dates as well), the hint about mistyped mail addresses, session storage. Company, job, some questions: invented.
 *
 *   traffit({ company, job, lang, token, trap, title, fields: [{ key, label, type: text|area|list|many|place|file|date|link|number, sid, required, options: [[id, text]] }], consents: [text] })
 */
import { libPage } from '../../harness/pages.mjs';
import { selectize } from './_selectize.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const US = ['Oregon', 'Pennsylvania', 'Missouri', 'Kentucky', 'New York', 'Indiana', 'Minnesota', 'Utah', 'Ohio', 'Tennessee', 'Mississippi', 'North Carolina', 'Arkansas', 'Texas', 'Montana', 'Washington', 'Michigan', 'Nevada'];
const CITIES = { us: [...US.map((r, i) => ({ locality: 'Austin', region1: r, id: String(1076698582 - i * 731) })), { locality: 'Austinburg', region1: 'Ohio', id: '1076600001' }, { locality: 'Portland', region1: 'Oregon', id: '1076600002' }, { locality: 'Portland', region1: 'Maine', id: '1076600003' }], ca: [{ locality: 'Toronto', region1: 'Ontario', id: '1124279679' }, { locality: 'Austin', region1: 'Quebec', id: '1124000001' }] };
const COUNTRIES = [['pl', 'Polska'], ['de', 'Germany'], ['ca', 'Canada'], ['ae', 'United Arab Emirates'], ['gb', 'United Kingdom'], ['us', 'United States'], ['um', 'United States Minor Outlying Islands'], ['in', 'India']].map(([iso, country]) => ({ iso, country }));
const low = (s) => String(s).toLowerCase();
/** The server finds countries by a part of their name; cities by their name, or by "Austin, Texas" as a whole, not by "Austin, TX". */
const places = {
  '/api/v2/locations/countries': (req, url) => { const q = low(url.searchParams.get('country_name')), hits = COUNTRIES.filter((c) => low(c.country).includes(q)); return hits.length ? { delay: 150, type: 'application/json', body: JSON.stringify(hits) } : { delay: 150, status: 204, body: '' }; },
  ...Object.fromEntries(Object.entries(CITIES).map(([iso, list]) => [`/api/v2/locations/countries/${iso}/cities`, (req, url) => {
    const q = low(url.searchParams.get('city_name')).trim(), hits = list.filter((c) => low(c.locality).includes(q) || low(`${c.locality}, ${c.region1}`) === q || low(`${c.locality} ${c.region1}`) === q).map((c) => ({ country: iso === 'us' ? 'United States' : 'Canada', iso, ...c, latitude: '1.0', longitude: '2.0' }));
    return hits.length ? { delay: 200, type: 'application/json', body: JSON.stringify(hits) } : { delay: 200, status: 204, body: '' };
  }])),
};

function site($, cfg) {
  const form = $('form[name=dynamic_form]');
  form.find('.submit-button').on('click', (e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; });
  $(document).on('keypress', (e) => { if (e.keyCode === 13 && e.target.type === 'text') e.preventDefault(); });
  $('select:not(.location-select)').selectize({ hideSelected: true, searchField: 'title', valueField: 'id', labelField: 'title', placeholder: 'Click to load the list.' });
  const first = [['pl', 'Polska'], ['ua', 'Ukraine'], ['hu', 'Hungary'], ['ro', 'România'], ['cz', 'Česká republika'], ['by', 'Belarus']].map(([iso, country]) => ({ iso, country }));
  let last = null, starting = true, empty = () => {};
  const ask = (url, done) => fetch(url).then((r) => (r.status === 200 ? r.json() : null)).then(done, () => done());
  $('select.location-select.country').selectize({
    plugins: ['traffit_plugin'], valueField: 'iso', labelField: 'country', searchField: 'country', maxOptions: 10, loadingClass: 'selectize-loading', placeholder: 'Start typing to find location.', hideSelected: true,
    onInitialize() { first.forEach((o) => this.addOption(o)); setTimeout(() => { starting = false; }, 200); },
    load(q, done) { if (!q.length) return done(); ask(`/api/v2/locations/countries?country_name=${encodeURIComponent(q)}`, done); },
    onChange(v) {
      if (!v || v === last) return; last = v;
      const city = document.getElementById(this.$input.attr('id').replace('_country', '')).selectize;
      if (!starting) { city.clearOptions(); city.$control_input.attr('placeholder', 'Start typing to find location.'); }
      empty = () => { city.clearOptions(); city.$control_input.attr('placeholder', 'Define the country in order to set the city.'); };
    },
  }).on('clearAllClicked', () => { last = null; empty(); });
  $('select.location-select.city').selectize({
    plugins: ['infinite_scroll', 'traffit_plugin'], valueField: 'id', labelField: 'locality', searchField: 'locality', maxOptions: 10, loadingClass: 'selectize-loading', placeholder: 'Start typing to find location.', hideSelected: true,
    render: { option: (o, esc) => `<div class="option">${esc(o.locality)}, ${esc(o.region2)}, ${esc(o.region1)}</div>`, item: (o, esc) => `<div class="item">${esc(o.locality)}, ${esc(o.region2)}, ${esc(o.region1)}</div>` },
    onDelete() { this.clearOptions(); },
    load(q, done) { const land = $(`#${this.$input.attr('id')}_country`).val(); this.clearOptions(); this.refreshOptions(); if (!q.length || !land) return done(); ask(`/api/v2/locations/countries/${land}/cities?city_name=${encodeURIComponent(q)}`, done); },
    onChange(v) {
      const o = this.options[v], box = this.$control.closest('.location-select-wrapper'), keys = ['latitude', 'longitude', 'locality', 'iso', 'region1', 'region2', 'region3', 'postcode', 'country'];
      if (o) for (const k of keys) box.append(`<input type="hidden" name="${this.$input.attr('name')}[${k}]" class="location-${k}" value="${o[k]}">`); else for (const k of keys) box.find(`input.location-${k}`).remove();
    },
  });
  $('.custom-file-input').on('change', function () { $(this).next('.custom-file-label').text(this.files[0]?.name ?? 'Click here to add a file'); });
  $('[data-sid=email]').attr({ placeholder: 'example@domain.com', inputmode: 'email', autocomplete: 'email', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'email-typo-hint-0' }).after('<div class="email-typo-hint" aria-live="polite" id="email-typo-hint-0"></div>');
  $('[data-icon=launch]').attr('placeholder', 'http://example.com');
  $('[data-mask]').on('input', function () { this.value = this.value.replace(/\D/g, ''); });
  window.markAllClause = (e) => { $("input:checkbox[id*='dynamic_form_provisions']").prop('checked', e.checked); };
  setTimeout(() => { $('.form-loader').hide(); form.removeClass('main__form--hidden'); }, 250);
  window.__answers = () => {
    const out = {};
    for (const [key, id] of Object.entries(cfg)) {
      const el = document.getElementById(id);
      if (el.matches('.city')) out[key] = ['locality', 'region1'].map((k) => $(el).closest('.location-select-wrapper').find(`.location-${k}`).last().val() ?? '').filter(Boolean).join(', ');
      else if (el.tagName === 'SELECT') { const all = [...el.options].filter((o) => o.selected && o.value).map((o) => o.textContent); out[key] = el.multiple ? all : all[0] ?? ''; } else out[key] = el.type === 'file' ? el.files[0]?.name ?? '' : el.type === 'checkbox' ? el.checked : el.value;
    }
    return out;
  };
}

const ICON = { text: 'text_format', area: 'text_format', list: 'keyboard_arrow_down', many: 'list', date: 'today', link: 'launch', number: 'looks_one' };
export function traffit({ company, job, lang = 'en', token, trap = false, title = 'Your data:', fields, consents = [] }) {
  const root = 'dynamic_form_properties_1366', keys = {}, star = '<span class="required-star required-star--label" aria-hidden="true">&nbsp;*</span>';
  const one = (f, i) => {
    const id = `${root}_${5626 + i}`, need = f.required ? ' required="required"' : '', name = `dynamic_form[properties][1366][${5626 + i}]`;
    const more = `data-length="12" data-icon="${ICON[f.type] ?? ''}" data-description="" data-sid="${f.sid ?? ''}" data-field-id="${i + 3}" data-is-unique="0"`;
    keys[f.key] = id;
    if (f.type === 'place') {
      keys.country = `${id}_country`; keys.city = id; delete keys[f.key];
      const list = (part, word, n) => `<div class="form-group${part === 'city' ? ' is-empty' : ''} location-select-wrapper"> <label class=" required" for="${n}"> ${f.label} (<span translate>${word}</span>)&nbsp;<span class="required-star">*</span> </label> <select id="${n}" name="${part === 'city' ? name : n}" class="location-select ${part}" required></select> <div class="loader-div" style="display:none"></div> </div>`;
      return `<div class="form__geo-wrapper"> ${list('country', 'Country', `${id}_country`)} ${list('city', 'City', id)} </div>`;
    }
    const label = `<label class="${f.required ? 'required' : ''}" for="${id}">${esc(f.label)}${f.required ? star : ''}</label>`;
    const box = f.type === 'file' ? `<span class="label__additional-info">(<span translate>20MB upload limit</span>)</span> <div class="custom-file"> <input type="file" class="custom-file-input" id="${id}" name="${name}"${need}> <label class="custom-file-label" for="${id}" data-browse="" translate>Click here to add a file</label> <div class="custom-file__icon"><i class="fal fa-paperclip"></i></div> </div>`
      : f.type === 'area' ? `<textarea id="${id}" name="${name}"${need} ${more} class="form-control"></textarea>`
        : f.type === 'list' || f.type === 'many' ? `<select id="${id}" name="${name}${f.type === 'many' ? '[]" multiple="multiple' : ''}" ${more} class=""${need}>${f.required ? '' : '<option value=""></option>'}${f.options.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`
          : `<input type="text" id="${id}" name="${name}"${need} ${more}${f.type === 'number' ? ' data-mask="0#"' : ''} class="${f.type === 'date' ? 'datepicker form-control ' : ''}form-control"${f.type === 'date' ? ' placeholder="YYYY/MM/DD"' : ''} />`;
    return `<div class="form-group"> <div class="sub-title"></div> ${label} ${box} </div>`;
  };
  const inner = fields.map(one).join('\n');
  consents.forEach((t, i) => { keys[`consent${i}`] = `dynamic_form_provisions_${i + 1}`; });
  if (consents.length > 2) keys.all = 'markAll';
  if (trap) keys.trap = 'website_url';
  const consent = consents.map((t, i) => { const id = `dynamic_form_provisions_${i + 1}`; return `<div class="form-group checkbox-row"><div class="custom-control custom-checkbox"> <input type="checkbox" id="${id}" name="dynamic_form[provisions][${i + 1}]"${i ? '' : ' required="required"'} data-length="12" data-icon="" data-description="" class="custom-control-input" value="1" /> <label for="${id}" make-hide class="${i ? '' : 'required '}custom-control-label"> ${i ? '' : '<span class="required-star">*</span>'} <div class="clause-text"><div>${esc(t)}</div></div> </label> </div></div>`; }).join('');
  const body = `<div class="public-wrapper"> <div class="public-wrapper__top"><div class="wcag-desktop"><button class="wcag-desktop__button" data-font-selector="16"> A </button><button class="wcag-desktop__button" data-hc title="Enable high contrast mode"></button></div></div>
  <div class="public-container traffit-public-form"> <main class="traffit-public-form__main"> <div class="public-header public-header__row"> <img src="data:," alt="${company}" class="info__company-logo" /> <div class="info__advert-data"> <h1 class="advert-data__name">${esc(job)}</h1> </div> </div>
  <div class="tracker-banner"><span class="tracker-banner__text" translate>Smart Tracker enabled – after applying you will track every stage of recruitment</span></div> <div class="form-loader loader-div"></div>
  <form name="dynamic_form" method="post" novalidate="novalidate" enctype="multipart/form-data" class="main__form main__form--hidden">
    ${trap ? '<input type="hidden" name="_ft" value="MTc5"> <input type="hidden" name="_bx" value=""> <div class="form-aux" aria-hidden="true" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden"> <label for="website_url">Pozostaw puste</label> <input type="text" id="website_url" name="website_url" value="" autocomplete="off" tabindex="-1"> </div>' : ''}
    <div id="dynamic_form_properties"> <div class="form__section__wrapper"> <fieldset class="form__section"> <legend class="form__legend"> <h2 class="section__title"><label class="required">${title}</label> </h2> </legend> <div class="section__content"><div id="${root}" data-size="" data-istitle="data-istitle" data-subtitle=""> ${inner} </div></div> </fieldset> </div> </div>
    <div class="form-group"> <div class="sub-title"></div> ${consents.length > 2 ? '<div id="selectAllCheckbox" class="form-group field-wrapper"> <div class="custom-control custom-checkbox"> <input type="checkbox" class="custom-control-input" id="markAll" onchange="markAllClause(this)"> <label class="custom-control-label" for="markAll" data-checked="false"> <span class="traffit-link" translate>Zaznacz wszystkie</span> </label> </div> </div>' : ''} <div id="dynamic_form_provisions" data-provision="data-provision">${consent}</div></div>
    <div class="form__button-wrapper"> <button type="submit" id="dynamic_form_submit" name="dynamic_form[submit]" class="submit-button"> <span translate>${lang === 'pl' ? 'Wyślij' : 'Send'}</span> </button> </div></form> </main> </div> <div class="mobile-info-box mobile-info-box--show"> <span>ID: 258</span> </div> </div>
  <footer class="public-footer" data-advert-id="258"> Powered by <a href="http://traffit.com" target="_blank"><img class="public-footer__logo" src="data:," alt="Traffit" /></a> </footer>`;
  const url = `https://${company.toLowerCase().replace(/\W+/g, '')}.traffit.com/public/form/a/${token}?source=career_page`;
  const page = libPage({ title: esc(job), scripts: ['jquery/dist/jquery.js'], body, js: `(${selectize})(jQuery); (${site})(jQuery, ${JSON.stringify(keys)});`,
    head: `<meta property="og:url" content="${url}"><meta property="og:title" content="${esc(job)}"><style>body{font:14px sans-serif;margin:0} .public-container{width:760px;margin:0 auto 260px} .main__form--hidden{visibility:hidden} fieldset{border:0;padding:0} .form-group{position:relative;margin:0 0 18px} .form-control{display:block;width:96%;padding:7px;font:inherit} .custom-file{position:relative;height:36px} .custom-file-input{position:relative;z-index:2;width:100%;height:36px;margin:0;opacity:0} .custom-file-label{position:absolute;inset:0;border:1px solid #aaa;padding:8px}
.custom-control{position:relative;padding-left:24px} .custom-control-input{position:absolute;left:0;z-index:-1;opacity:0;width:16px;height:16px} .custom-control-label::before{content:"";position:absolute;left:0;top:2px;width:14px;height:14px;border:1px solid #888;background:#fff} .custom-control-input:checked~.custom-control-label::before{background:#36c}
.selectize-control{position:relative} .selectize-input{border:1px solid #aaa;padding:7px;min-height:18px;cursor:text} .selectize-input input{border:0;outline:0;width:60%} .selectize-dropdown{position:absolute;z-index:10;background:#fff;border:1px solid #888} .selectize-dropdown-content{overflow-y:auto;overflow-x:hidden;max-height:200px} .option{padding:6px;height:20px} .active{background:#def} .item{display:inline-block} .multi .item{background:#eee;margin-right:4px;padding:1px 5px} .clause-text{max-height:60px;overflow:hidden}</style>` });
  return { url, page, routes: places };
}

/** What a person does with a list. */
export const by = {
  open: async (p, id) => { await p.click(`#${id} + .selectize-control .selectize-input`); await p.waitForFunction((i) => document.getElementById(i).selectize.isFocused, {}, id); },
  pick: async (p, id, text, scroll = false) => {
    const css = `#${id} + .selectize-control .option`;
    if (scroll) await p.waitForFunction((c, t) => { const all = [...document.querySelectorAll(c)]; const hit = all.find((x) => x.textContent === t); if (!hit) all.at(-1)?.scrollIntoView(); return !!hit; }, { polling: 150 }, css, text);
    // The list is drawn again right after it opened and when the server has answered: a person clicks once it stands still.
    await p.waitForFunction((i) => { const s = document.getElementById(i).selectize, now = s.$dropdown_content[0].firstChild; if (s.loading || s.still !== now) { s.still = now; s.since = Date.now(); } return Date.now() - s.since > 450; }, { polling: 50 }, id);
    const el = (await p.waitForFunction((c, t) => [...document.querySelectorAll(c)].find((x) => x.getClientRects().length && x.textContent === t), {}, css, text)).asElement();
    await el.evaluate((x) => x.scrollIntoView({ block: 'nearest' })); await el.click();
  },
};
