/**
 * Taleez' application form, taleez.com/apply/<job-slug>/applying (Angular 22), as seen in December 2026:
 *   - <tz-input formcontrolname="firstName"><input name="fname">: the form only knows what an input event told it
 *   - phone: a button with the country's code, a menu with a search box and a list that only draws the rows in view, and a masked box.
 *     The mask is the country's example number, digits only: a typed "+" is dropped, and the country never changes by typing. The site
 *     stores "+<code of the chosen country><number>" and marks the field when that is no valid number there (libphonenumber)
 *   - lists ("tz-select"): no ARIA at all. Closed, a <div class="trigger"> shows "Choisir..." or the answer and the text box beside it is
 *     transparent and 1 px wide; open, the text box takes its place and filters the rows in the overlay at the end of the page
 *   - every menu opens on mousedown and every row is chosen on mousedown (or Enter): a click event alone does nothing
 *   - "tz-drag-file" boxes, whose only words are "Déposer ou choisir un fichier"; a file is sent to the server at once
 *
 *   taleez({ job, company, questions: [{ key, label, type: 'radio' | 'select' | 'many' | 'file' | 'text' | 'textarea' | 'date', options, required }], country, width })
 *
 * From the real page and its scripts: markup, events, phone and date logic, wording, choices of LEVEL and YEARS.
 * Simulated: how the box looks after a file was sent, lists with several answers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { choose, inLanguage, press, write } from '../jobylon/_tools.mjs';

const SCRIPT = String.raw`
const { parsePhoneNumber, isValidPhoneNumber, getCountries, getCountryCallingCode } = libphonenumber;
const EXAMPLES = { DE: '01512 3456789', BE: '0470 12 34 56', CA: '(506) 234-5678', ES: '612 34 56 78', US: '(201) 555-0123', FR: '06 12 34 56 78', GB: '07400 123456', CH: '078 123 45 67' };
const named = new Intl.DisplayNames(['fr'], { type: 'region' });
const COUNTRIES = getCountries().map((c) => [c, named.of(c), getCountryCallingCode(c), EXAMPLES[c] ?? '']).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
const state = {}, plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const icon = (name, cls = '') => '<tz-icon class="' + cls + '"><span class="material-symbols-rounded">' + name + '</span></tz-icon>';
let nr = 0;
const pressed = (node, run) => node.addEventListener('mousedown', (e) => { if (e.buttons < 2) run(e); });
/** The overlay at the end of the page. A click elsewhere, Tab or Escape closes it. */
function overlay(anchor, cls, content, closed = () => {}) {
  const root = el('<div class="cdk-overlay-container"><div class="cdk-overlay-backdrop tz-backdrop-dropdown"></div><div class="cdk-overlay-connected-position-bounding-box"><div class="cdk-overlay-pane tz-overlay-dropdown ' + cls + '"><div tabindex="-1" class="dropdown-container"></div></div></div></div>');
  root.querySelector('.dropdown-container').append(content);
  const r = anchor.getBoundingClientRect(), pane = root.querySelector('.cdk-overlay-pane');
  Object.assign(pane.style, { left: r.left + 'px', width: Math.max(r.width, 340) + 'px' }, innerHeight - r.bottom < 320 && r.top > innerHeight - r.bottom ? { bottom: innerHeight - r.top + 4 + 'px' } : { top: r.bottom + 4 + 'px' });
  const key = (e) => { if (e.key === 'Escape' || e.key === 'Tab') close(); };
  const close = () => { if (!root.isConnected) return; root.remove(); removeEventListener('keydown', key, true); closed(); };
  addEventListener('keydown', key, true); root.firstElementChild.addEventListener('click', close);
  document.body.append(root);
  return close;
}
function text(host, key, type, name, holder = '') {
  const box = host.appendChild(el('<input tzautofocus type="' + type + '" placeholder="' + holder + '" tabindex="0" autocomplete="" maxlength="160" name="' + name + '" class="ng-untouched ng-pristine">'));
  box.addEventListener('input', () => { state[key] = box.value; box.classList.replace('ng-pristine', 'ng-dirty'); });
  box.addEventListener('blur', () => { box.classList.replace('ng-untouched', 'ng-touched'); });
}
/** The list of all countries: only the rows in view are on the page. */
function countries(button, chosen, pick) {
  const box = el('<tz-select-list-v2 tabindex="0" data-type="LIST" data-search="true" class="ng-untouched ng-pristine ng-valid _focused"><tz-inputv2 class="search mb-2 _focused">' + icon('search', 'mr-2') + '<input autocomplete="off" tabindex="-1" type="search" placeholder="Rechercher" class="ng-untouched ng-pristine ng-valid"></tz-inputv2><virtual-scroller id="listbox" role="listbox" class="listbox vertical selfScroll" tabindex="-1"><div class="total-padding"></div><div class="scrollable-content"></div></virtual-scroller></tz-select-list-v2>');
  const input = box.querySelector('input'), view = box.querySelector('virtual-scroller'), [size, rows] = view.children;
  let shown = COUNTRIES;
  const draw = () => {
    size.style.height = shown.length * 40 + 'px';
    const from = Math.max(0, Math.floor(view.scrollTop / 40) - 2);
    rows.style.transform = 'translateY(' + from * 40 + 'px)';
    rows.replaceChildren(...shown.slice(from, from + 12).map((c) => { const row = el('<button role="option" type="button" tabindex="-1" id="option-[object Object]"><div class="option-container"><div class="item-country"><tz-country-image class="mr-2"></tz-country-image><span>' + c[1] + ' (+' + c[2] + ')</span></div></div></button>'); pressed(row, () => { close(); pick(c); }); return row; }));
  };
  const close = overlay(button, 'select-list', box);
  view.addEventListener('scroll', draw); input.addEventListener('input', () => { shown = COUNTRIES.filter((c) => plain(c[1] + ' (+' + c[2]).includes(plain(input.value))); view.scrollTop = 0; draw(); });
  view.scrollTop = 0; draw(); view.scrollTop = Math.max(0, COUNTRIES.indexOf(chosen) - 2) * 40; draw(); setTimeout(() => input.focus());
}
function phone(host) {
  let land = COUNTRIES.find((c) => c[0] === HOME);
  const button = host.appendChild(el('<button class="btn-taleez btn-country"><tz-country-image></tz-country-image><span></span>' + icon('keyboard_arrow_down') + '</button>'));
  host.append(el('<tz-dropdown></tz-dropdown>'));
  const input = host.appendChild(el('<input type="text" class="tz-input ng-untouched ng-pristine">'));
  const mask = (digits) => { if (!land[3]) return digits; let i = 0, out = ''; for (const c of land[3]) { if (i >= digits.length) break; out += /\d/.test(c) ? digits[i++] : c; } return out; };
  const store = () => {
    const n = input.value.replace(/\D/g, ''); let national = n;
    try { national = parsePhoneNumber(n, HOME).nationalNumber; } catch {}
    state.phone = n ? '+' + land[2] + national : '';
    host.classList.toggle('errors', !!n && !isValidPhoneNumber(n, land[0]));
    host.nextElementSibling.textContent = host.classList.contains('errors') ? 'Le numéro de téléphone est incorrect.' : '';
  };
  const show = () => { button.children[1].textContent = '+' + land[2]; input.placeholder = land[3]; };
  input.addEventListener('input', () => { input.value = mask(input.value.replace(/\D/g, '').slice(0, land[3].replace(/\D/g, '').length || 15)); store(); });
  button.addEventListener('click', (e) => e.preventDefault());
  pressed(button, () => countries(button, land, (c) => { land = c; show(); input.value = mask(input.value.replace(/\D/g, '')); store(); setTimeout(() => input.focus()); }));
  show();
}
const day = (t) => { const [, y, m, d] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t) ?? [], [, d2, m2, y2] = /^(\d\d?)\/(\d\d?)\/(\d{4})$/.exec(t) ?? [], at = new Date(Date.UTC(+(y ?? y2), +(m ?? m2) - 1, +(d ?? d2))); return !isNaN(at) && at.getUTCMonth() === +(m ?? m2) - 1 ? at.toISOString().slice(0, 10) : null; };
const KINDS = {
  text: (host, q) => { const box = host.appendChild(el('<tz-input class="ng-untouched ng-pristine"></tz-input>')); text(box, q.key, 'text', '', 'Votre réponse'); },
  textarea: (host, q) => { const box = host.appendChild(el('<tz-textarea class="ng-untouched ng-pristine"><textarea rows="1" cdktextareaautosize class="cdk-textarea-autosize tz-textarea ng-untouched ng-pristine ng-valid" tabindex="0"></textarea></tz-textarea>')).firstElementChild; box.addEventListener('input', () => { state[q.key] = box.value; }); },
  date: (host, q) => { // Material's date box in French: day/month/year or an ISO date; anything else is no date
    const box = host.appendChild(el('<tz-datepicker class="ng-untouched"><input class="mat-datepicker-input tz-input" placeholder="" aria-haspopup="dialog" min="1926-12-29T17:33:57.578+05:30" max="2086-12-29T17:33:57.578+05:00">' + icon('calendar_today', 'calendar-icon') + '<mat-datepicker></mat-datepicker></tz-datepicker>'));
    const input = box.firstElementChild;
    input.addEventListener('input', () => { state[q.key] = input.value ? day(input.value.trim()) ?? 'no date: ' + input.value : ''; });
    input.addEventListener('blur', () => { const d = day(input.value.trim()); if (d) input.value = d.split('-').reverse().join('/'); });
  },
  radio: (host, q) => { const g = nr++; const box = host.appendChild(el('<mat-radio-group role="radiogroup" class="mat-mdc-radio-group column tz-component">' + q.options.map((o, i) => '<mat-radio-button class="mat-mdc-radio-button tz-component mat-accent" id="mat-radio-' + g + i + '"><label mat-internal-form-field class="mdc-form-field mat-internal-form-field" for="mat-radio-' + g + i + '-input"><span class="mdc-radio"><span class="mat-mdc-radio-touch-target"></span><input type="radio" aria-invalid="false" class="mdc-radio__native-control" id="mat-radio-' + g + i + '-input" name="mat-radio-group-' + g + '" value="' + (26392430 + g * 10 + i) + '" tabindex="0"><span aria-hidden="true" class="mdc-radio__background"></span></span><span class="mat-internal-form-field-label mdc-label"> ' + o + ' </span></label></mat-radio-button>').join('') + '</mat-radio-group>')); box.addEventListener('change', (e) => { state[q.key] = q.options[[...box.querySelectorAll('input')].indexOf(e.target)]; }); },
  select: (host, q) => {
    const many = q.type === 'many'; let chosen = [], close = null, rows = [];
    const box = host.appendChild(el('<tz-select searchable data-searchable="true" class="ng-untouched ng-pristine ng-valid"><tz-input class="ng-untouched ng-pristine ng-valid"><div class="trigger"><span class="value placeholder">Choisir...</span></div><input tzautofocus type="text" placeholder="Rechercher" tabindex="0" autocomplete="" maxlength="230" name="" class="ng-untouched ng-pristine ng-valid">' + icon('unfold_more', 'right') + '</tz-input><tz-dropdown></tz-dropdown></tz-select>'));
    const input = box.querySelector('input'), value = box.querySelector('.value'), list = el('<div class="scroll-content"><div class="category-select no-label"></div></div>');
    const toggle = (o) => {
      chosen = !many ? [o] : chosen.includes(o) ? chosen.filter((x) => x !== o) : [...chosen, o];
      state[q.key] = chosen.join(' | '); value.textContent = chosen.join(', ') || 'Choisir...'; value.className = chosen.length ? 'value ink' : 'value placeholder';
      input.value = ''; draw(); if (!many) close?.();
    };
    const draw = () => { rows = q.options.filter((o) => plain(o).includes(plain(input.value))); list.firstElementChild.replaceChildren(...rows.map((o) => { const row = el('<button type="button" tz-dropdown-item class="tz-dropdown-item"><span class="option-label"> ' + o + ' </span></button>'); pressed(row, (e) => { e.preventDefault(); toggle(o); }); return row; })); };
    const open = () => { if (close) return; draw(); box.classList.add('_focused'); close = overlay(box, 'scroll-content', list, () => { close = null; input.value = ''; box.classList.remove('_focused'); box.classList.add('dropdown-close'); }); setTimeout(() => input.focus()); };
    pressed(box.querySelector('tz-input'), open);
    input.addEventListener('input', draw);
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (close) { if (rows[0]) toggle(rows[0]); } else open(); } else if (!close && /^[a-z]$/i.test(e.key)) open(); });
  },
  file: (host, q) => {
    const box = host.appendChild(el('<tz-drag-file type="file" data-type="file" class="ng-untouched ng-pristine"><div class="drop-container"><div class="content"><tz-file-illustration></tz-file-illustration><div class="text"><span>Déposer ou&nbsp;</span> <span class="tz-link">choisir un fichier</span></div></div><div class="loader-container"><div class="loader"></div></div><input type="file"></div><div class="caption"> Taille fichier 5 Mo max - Formats acceptés .docx, .doc, .pdf, .png, .jpg, .jpeg, .odt, .pages </div></tz-drag-file>'));
    box.querySelector('input').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const body = new FormData(); body.append('file', f); if (!(await fetch('/api/public/upload-file-doc', { method: 'POST', body })).ok) return; state[q.key] = f.name; box.querySelector('.content').innerHTML = '<div class="text"><span class="file-name">' + f.name + '</span></div>'; });
  },
};
KINDS.many = KINDS.select;
const field = (label, required) => el('<div class="field"><label' + (required ? ' class="required"' : '') + '>' + label + '</label></div>');
function start() { // the server's page is thrown away and drawn again (ngSkipHydration)
  const form = document.querySelector('form'), fields = form.querySelector('.fields');
  const basic = (into, label, key, name, type) => { const f = field(label, true), host = f.appendChild(el('<tz-input formcontrolname="' + key + '" name="' + name + '" maxlength="160"></tz-input>')); text(host, key, type, name); f.append(el('<tz-field-error></tz-field-error>')); into(f); };
  basic((f) => fields.append(f), 'Prénom', 'firstName', 'fname', 'text'); basic((f) => fields.append(f), 'Nom', 'lastName', 'lname', 'text');
  const end = form.querySelector('.cgu'), add = (f) => end.before(f);
  basic(add, 'Email', 'mail', 'email', 'email');
  const tel = field('Téléphone', true), host = tel.appendChild(el('<tz-input-phone formcontrolname="phone" class="ng-untouched ng-pristine"></tz-input-phone>')); tel.append(el('<tz-field-error></tz-field-error>')); add(tel); phone(host);
  for (const q of QUESTIONS) { const wrap = el('<tz-form-question><div class="field question"><label' + (q.required === false ? '' : ' class="required"') + '><span>' + q.label + '</span></label></div></tz-form-question>'); KINDS[q.type ?? 'text'](wrap.firstElementChild, q); wrap.firstElementChild.append(el('<tz-field-error></tz-field-error>')); add(wrap); }
  document.getElementById('mat-mdc-checkbox-0-input').addEventListener('change', (e) => { state.tracking = e.target.checked ? 'yes' : ''; });
}
window.__answers = () => ({ ...state });
// mailTo() of the site's script goes to "mailto:?subject=Rappel de l'offre : …". Here the address is only noted, so that no mail program opens.
document.querySelector('.btn-apply-mail').addEventListener('click', () => { window.__mail = "mailto:?subject=Rappel de l'offre :  " + document.querySelector('h1').textContent + '&body=' + location.href; });
setTimeout(start, 350);`;
const CSS = `body{font:15px Arial;margin:0 auto;max-width:770px}.btn-apply-mail{display:none}@media screen and (max-width:1030px){.btn-apply-mail{display:flex}}.fields{display:flex;gap:16px}.field{margin:14px 0}.field label{display:block}.field label.required:after{content:" *"}.field input[type=text],.field input[type=email],.tz-input{height:36px;width:320px}tz-input-phone{display:flex}.btn-country{min-width:104px}.tz-textarea{width:100%;height:80px}
  .mat-mdc-radio-button label{display:flex;gap:8px;height:28px}.drop-container{position:relative;height:90px;border:1px dashed #999;text-align:center}.drop-container input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
  tz-select tz-input{position:relative;display:flex;align-items:center;height:40px;border:1px solid #bbb;padding:0 12px;box-sizing:border-box;cursor:pointer}tz-select .trigger{display:flex;flex:1}tz-select tz-input input[type=text]{opacity:0;width:1px;height:24px;padding:0;border:0;outline:0}tz-select._focused .trigger{display:none}tz-select._focused tz-input input[type=text]{opacity:1;flex:1}
  .cdk-overlay-container{position:fixed;inset:0;z-index:1000}.cdk-overlay-backdrop{position:absolute;inset:0}.tz-overlay-dropdown{position:absolute;background:#fff;border:1px solid #888;max-height:300px;overflow:auto}.tz-dropdown-item{display:block;width:100%;text-align:left;padding:8px 10px;cursor:pointer;border:0;background:#fff}
  virtual-scroller{display:block;position:relative;height:240px;overflow-y:auto}.total-padding{width:1px}.scrollable-content{position:absolute;top:0;left:0;width:100%}.scrollable-content button{display:block;width:100%;height:40px;text-align:left}`;

export function taleez({ job = 'Data analyst F/H', company = 'VALDOR MATERIAUX', city = 'Nantes', questions = [], country = 'FR', slug = 'data-analyst-f-h-nantes-valdor-materiaux-cdi-3', width } = {}) {
  const posting = { '@context': 'https://schema.org/', '@type': 'JobPosting', title: job, description: '<p>Au sein du service données.</p>', identifier: { '@type': 'PropertyValue', name: company, value: slug }, datePosted: '2026-12-01T08:12:06+0100', employmentType: ['FULL_TIME'], hiringOrganization: { '@type': 'Organization', name: company, logo: '' }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: country, addressLocality: city } } };
  return () => ({
    ...(width ? { viewport: { width, height: 900 } } : {}),
    html: inLanguage(htmlPage(`<app-root ng-version="22.2.0" ng-server-context="ssr"><app-apply><app-apply-classic><app-apply-header><header><div class="top-header"><tz-image alt="logo" class="logo clickable"></tz-image></div><div class="classic-content"><div class="title"><h1>${job}</h1><h2><span class="city"> ${city} </span><span class="contract"><span class="separator">- </span><span>CDI</span></span></h2></div><button class="btn-taleez btn-apply-mail lg"> Envoyer par email </button></div></header></app-apply-header>
<app-apply-form ngskiphydration="true"><form novalidate class="mt-4 ng-invalid ng-untouched ng-pristine"><div class="line"><a rel="nofollow" class="tz-link icon" href="/apply/${slug}"> Retour à l'offre </a><div class="infos"><span class="text">Champs requis</span></div></div><div class="fields mt-4"></div>
<div class="cgu text-sm">En postulant, vous acceptez les <a class="tz-link" href="https://app.taleez.com/cgu" target="_blank">conditions générales d'utilisation</a></div><app-mail-tracking-consent><mat-checkbox class="mat-mdc-checkbox tz-component mat-accent" id="mat-mdc-checkbox-0"><label class="mdc-form-field mat-internal-form-field" for="mat-mdc-checkbox-0-input"><span class="mdc-checkbox"><input type="checkbox" class="mdc-checkbox__native-control" id="mat-mdc-checkbox-0-input" tabindex="0"></span><span class="mdc-label">J’autorise ${company} à suivre l’ouverture des emails</span></label></mat-checkbox></app-mail-tracking-consent>
<button type="submit" class="btn-taleez btn-primary lg btn-apply"><span>Envoyer ma candidature</span></button></form></app-apply-form></app-apply-classic></app-apply></app-root><script src="/libphonenumber.js"></script><script>const HOME = '${country}', QUESTIONS = ${JSON.stringify(questions)};${SCRIPT}</script>`, { title: `Offre d'emploi - ${job} - ${company}`, head: `<meta property="og:site_name" content="Taleez.com"><meta property="og:title" content="${company} recrute : ${job} CDI à ${city}"><script id="jobPostingSnippet" type="application/ld+json">${JSON.stringify(posting)}</script><style>${CSS}</style>` }), 'fr'),
    routes: {
      '/libphonenumber.js': { body: fs.readFileSync(path.join(import.meta.dirname, '../../node_modules/libphonenumber-js/bundle/libphonenumber-max.js'), 'utf8'), type: 'text/javascript' },
      '/api/public/upload-file-doc': { body: '{"id":481516}', type: 'application/json' },
    },
  });
}

export const LEVEL = { key: 'level', label: "Votre niveau d'étude", type: 'select', required: false, options: ['Aucun diplôme', 'BEP, CAP ou équivalent', 'Baccalauréat (bac +0)', "DUT, BTS, Diplôme d'état ou équivalent (bac +2)", 'Licence, Bachelor ou équivalent (bac +3)', 'Master 1 ou équivalent (bac +4)', "Master, Diplôme d'ingénieur ou équivalent (bac +5)", 'Doctorat et équivalent (> bac +5)'] };
export const YEARS = { key: 'years', label: 'Votre expérience', type: 'select', required: false, options: ['Aucune expérience', "1 an d'expérience", ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `${n} ans d'expérience`), "+ de 10 ans d'expérience"] };
export const ME = { firstName: 'Jordan', lastName: 'Testwell', mail: 'jordan.testwell@example.com', phone: '+15125550143' };
/** The question's block on the page. */
export const block = async (page, label) => (await page.waitForFunction((t) => [...document.querySelectorAll('tz-form-question')].find((q) => q.querySelector('label > span').textContent === t), { timeout: 5000 }, label)).asElement();
export async function dial(page, name, code) { await page.click('.btn-country'); await page.waitForSelector('.select-list input'); await page.keyboard.type(name.slice(-4)); await press(page, '.select-list [role="option"]', `${name} (+${code})`); }
export async function number(page, digits) { await write(page, 'tz-input-phone input', digits); }
export async function person(page) {
  await page.waitForSelector('[name="fname"] input');
  await write(page, 'input[name="fname"]', 'Jordan'); await write(page, 'input[name="lname"]', 'Testwell'); await write(page, 'input[name="email"]', 'jordan.testwell@example.com');
  await dial(page, 'États-Unis', 1); await number(page, '5125550143');
}
export async function pick(page, label, option) { const b = await block(page, label); const at = (await b.evaluateHandle((n, t) => [...n.querySelectorAll('mat-radio-button label')].find((l) => l.textContent.trim() === t), option)).asElement(); await at.click(); }
export async function fromMenu(page, label, option) { const b = await block(page, label); await (await b.$('tz-input')).click(); await press(page, '.tz-dropdown-item', option); }
export async function answer(page, label, text) { const box = await (await block(page, label)).$('input, textarea'); await box.click({ count: 3 }); await page.keyboard.press('Backspace'); if (text) await page.keyboard.type(text); await page.keyboard.press('Tab'); }
export const upload = async (page, label) => { const b = await block(page, label); await choose(page, async () => (await b.$('.drop-container')).click()); await page.waitForFunction((n) => n.querySelector('.file-name'), { timeout: 5000 }, b); };
