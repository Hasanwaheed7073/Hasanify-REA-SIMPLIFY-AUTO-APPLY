/**
 * Cognito Forms (www.cognitoforms.com/<Org>/<Form>, services.cognitoforms.com/f/<id>). Markup read on three live forms (Vue with Element-UI).
 *
 *  • Nothing has a name. Text boxes have the ids cog-0, cog-1…; radios and check boxes have neither name nor id, and the real <input> is
 *    transparent behind a drawn circle. A question with choices is a <fieldset> whose <legend> is the question.
 *  • "Allow other": the last choice of a question is a label with a second box in it, <input type="text" aria-label="Other">.
 *  • A dropdown is a read-only <input role="combobox">; its list hangs at the end of <body> from the start, hidden. A click opens it.
 *  • Sections are <section> with an <h2> or <h3>; a Yes/No question may have only "Yes/No" as its own title, the question is the heading.
 *  • Pages: the button is called "Next: <name of the next page>", the next page is drawn into the same document.
 *  • From memory: the arrow keys of a dropdown, that typing into "Other" chooses it, how a date is read, the uploaded file, the thank-you page.
 */
import { appPage } from '../../harness/pages.mjs';

const star = '<span aria-hidden="true" class="cog-asterisk">*</span><span class="cog-offscreen">(required)</span>';
const rest = '<div class="cog-field__placeholder cog-input"><div class="cog-field__placeholder-inner"></div></div>';
const Kinds = { boxes: ['checkbox', 'checkboxes'], radio: ['radio', 'radiobuttons'] };
const plain = (id, extra) => `<div class="el-input"><input type="text" ${extra} id="${id}" class="el-input__inner"></div>`;
const listBox = (id, extra, value = '') => `<div class="el-select cog-input"><div class="el-input el-input--suffix"><input type="text" autocomplete="off" ${extra} id="${id}" aria-controls="${id}-listbox" role="combobox" aria-haspopup="listbox" aria-owns="${id}-listbox" aria-expanded="false" readonly="readonly" value="${value}" class="el-input__inner"><span class="el-input__suffix"><span class="el-input__suffix-inner"><i class="el-select__caret el-input__icon el-icon-arrow-up"></i></span></span></div></div>`;
const named = (id, label, auto, col) => `<div class="cog-input ${col}">${plain(id, `autocomplete="${auto}" aria-label="${label}" placeholder="${label}" title="${label}"`)}</div>`;

/** One field. f: { t: kind, q: title, keys or key, options, other, req, v: preset } — n() gives the next number. */
function field(f, n) {
  if (f.t === 'section') return `<div class="cog-row"><section aria-labelledby="cog-${n(1)}" tabindex="-1" class="cog-section cog-col cog-col--24 cog-section--heading"><div class="cog-section__inner cog-section__inner--no-background "><${f.h ?? 'h2'} id="cog-${n()}" class="cog-section__heading cog-heading"> ${f.q} </${f.h ?? 'h2'}>${f.help ? `<div class="cog-helptext cog-html"><p><em>${f.help}</em></p></div>` : ''}${(f.fields ?? []).map((x) => field(x, n)).join('')}</div></section></div>`;
  const req = f.req ? ' is-required' : '', title = ` ${f.q}${f.req ? star : ' '}`, wrap = (kind, inner) => `<div class="cog-row"><div class="cog-field cog-col cog-col--${f.col ?? 12} ${kind}${req}">${inner}${rest}</div></div>`;
  const group = (kind, inner) => `<div class="cog-row"><fieldset class="cog-field cog-col cog-col--24 ${kind}${req}"${kind.includes('radio') ? ' role="radiogroup"' : ''}><legend class="cog-label">${title}</legend>${inner}${rest}</fieldset></div>`;
  if (f.t === 'name') return group('cog-name', `<div class="cog-name"><div class="cog-row">${(f.keys.length > 2 ? [['First', 'given-name', 'cog-name__first'], ['MI', 'additional-name', 'cog-name__middle-initial cog-input--tiny'], ['Last', 'family-name', 'cog-name__last']] : [['First', 'given-name', 'cog-name__first'], ['Last', 'family-name', 'cog-name__last']]).map(([l, a, c]) => named(`cog-input-auto-${n.auto++}`, l, a, c)).join('')}</div></div>`);
  if (f.t === 'address') { const id = `cog-${n(1)}`, us = !f.abroad, at = (k) => `${id}-${k}`;
    return group(`cog-address cog-address--${us ? 'us' : 'international'}`, `<div class="cog-address"><div class="cog-row">${named(at('line1'), 'Address Line 1', 'address-line1', 'cog-address__street cog-input--full')}${named(at('line2'), 'Address Line 2', 'address-line2', 'cog-address__line-2 cog-input--full')}${named(at('city'), 'City', 'address-level2', 'cog-address__city cog-input--long')}
      <div class="cog-input cog-address__state cog-input--long">${us ? listBox(at('state'), 'aria-label="State" placeholder="State" title="State"') : plain(at('international-state'), 'autocomplete="address-level1" aria-label="State / Province / Region" placeholder="State / Province / Region" title="State / Province / Region"')}</div>
      ${us ? named(at('zip-code'), 'Zip Code', 'postal-code', 'cog-address__zip-code') : named(at('postal-code'), 'Postal / Zip Code', 'postal-code', 'cog-address__postal-code') + `<div class="cog-input cog-address__country cog-input--full">${listBox(at('country'), 'aria-label="Country" placeholder="Country" title="Country"')}</div>`}</div></div>`); }
  if (Kinds[f.t]) { const [type, kind] = Kinds[f.t], item = (value, inner, more = '') => `<label class="el-${type} ${more || 'cog-checkable__item'} cog-choice-option${f.v === value ? ' is-checked' : ''}"><span class="el-${type}__input"><span class="el-${type}__inner"></span><input type="${type}"${type === 'radio' ? ` role="radio" aria-checked="${f.v === value}" tabindex="-1"` : ''} class="el-${type}__original" value="${value}"${f.v === value ? ' checked' : ''}></span><span class="el-${type}__label">${inner}</span></label>`;
    return group(`cog-choice cog-choice--${kind}`, `<div class="cog-choice"><div class="cog-checkable cog-input${f.other ? ' cog-checkable--allow-other' : ''} cog-checkable--inline"><div class="el-${type}-group">${f.options.map((o) => item(o, `<span class="cog-choice__value">${o}</span>`)).join('')}${f.other ? item('', '<div class="el-input"><input type="text" autocomplete="off" aria-label="Other" placeholder="Other" class="el-input__inner"></div>', 'cog-checkable__allow-other') : ''}</div></div></div>`); }
  const id = `cog-${n(1)}`, label = `<label id="${id}-label" for="${id}" class="cog-label">${title}</label>`, must = `placeholder=""${f.req ? ' aria-required="true"' : ''}`;
  if (f.t === 'select') return wrap('cog-choice cog-choice--dropdown', label + `<div class="cog-choice">${listBox(id, must)}</div>`);
  if (f.t === 'area') return wrap('cog-text cog-text--multiplelines', label + `<div class="cog-input"><div class="el-textarea"><textarea autocomplete="off" id="${id}" ${must} class="el-textarea__inner"></textarea></div></div>`);
  if (f.t === 'date') return wrap('cog-date cog-date--date', label + `<div class="cog-picker cog-input"><div class="el-date-editor el-input el-input--prefix el-input--suffix el-date-editor--date"><input type="text" autocomplete="off" name="" ${must} id="${id}" class="el-input__inner"><span class="el-input__prefix"><i class="el-input__icon el-icon-date"></i></span></div></div>`);
  if (f.t === 'file') return wrap('cog-file', label + `<div class="cog-input"><div class="cog-upload"><div><div tabindex="-1" class="el-upload el-upload--picture"><div class="el-upload-dragger"><div><button type="button" class="el-button cog-button--secondary cog-upload__upload-button el-button--default cog-button"><span><span class="cog-button__text"> Upload </span></span></button><span class="cog-upload__drag-text">or drag files here.</span></div></div><input id="${id}" type="file" name="file" multiple="multiple" aria-required="true" class="el-upload__input"></div></div></div></div>`);
  return wrap(`cog-${f.t ?? 'text'} cog-text--singleline`, label + `<div class="cog-input">${plain(id, `autocomplete="${{ email: 'email', phone: 'tel' }[f.t] ?? 'off'}" ${must}`)}</div>`);
}

const flat = (fields) => fields.flatMap((f) => (f.t === 'section' ? flat(f.fields ?? []) : [f]));
/** The site's own script: it keeps the answers the moment the site would hear of them. */
const script = (pages, names) => `
const PAGES = ${JSON.stringify(pages.map((p) => p.html))}, FIELDS = ${JSON.stringify(pages.map((p) => flat(p.fields)))}, NAMES = ${JSON.stringify(names)}, state = {};
let at = 0; window.__answers = () => ({ ...state, page: at + 1 });
const text = (box, key) => box && key && box.addEventListener('input', () => { state[key] = box.value; });
function dropdown(box, key, options) {
  const pop = document.createElement('div'); pop.className = 'el-select-dropdown el-popper cog-cognito cog-select-popper'; pop.style.cssText = 'display:none;position:absolute;background:#fff;border:1px solid #999;z-index:2000';
  pop.innerHTML = '<div class="el-scrollbar"><div class="el-select-dropdown__wrap el-scrollbar__wrap"><ul id="' + box.id + '-listbox" role="listbox" class="el-scrollbar__view el-select-dropdown__list"><li role="option" id="' + box.id + '-option-null" aria-selected="false" class="el-select-dropdown__item cog-select-option--empty"></li>' + options.map((o) => '<li role="option" id="' + box.id + '-option-' + o + '" aria-selected="false" class="el-select-dropdown__item"><div class="cog-choice-option"><span>' + o + '</span></div></li>').join('') + '</ul></div></div>';
  document.body.append(pop); let hover = -1; const items = [...pop.querySelectorAll('li')], shell = box.closest('.el-select');
  const close = () => { pop.style.display = 'none'; box.setAttribute('aria-expanded', 'false'); }, isOpen = () => pop.style.display !== 'none';
  const open = () => { const r = shell.getBoundingClientRect(); Object.assign(pop.style, { display: '', left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px', minWidth: r.width + 'px' }); box.setAttribute('aria-expanded', 'true'); };
  const pick = (i) => { const o = options[i - 1] ?? ''; state[key] = o; box.value = o; items.forEach((li, k) => { li.classList.toggle('selected', k === i); li.setAttribute('aria-selected', String(k === i)); }); close(); };
  shell.addEventListener('click', (e) => { e.stopPropagation(); if (isOpen()) close(); else open(); });
  items.forEach((li, i) => { li.addEventListener('mouseenter', () => { hover = i; }); li.addEventListener('click', (e) => { e.stopPropagation(); pick(i); }); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) open(); else hover = (hover + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; } else if (e.key === 'Enter') { e.preventDefault(); if (isOpen() && hover >= 0) pick(hover); else open(); } else if (e.key === 'Escape' || e.key === 'Tab') close(); });
  document.addEventListener('mouseup', (e) => { if (!pop.contains(e.target) && !shell.contains(e.target)) close(); });
}
function choices(el, f) {
  const all = [...el.querySelectorAll('input:not([type=text])')], other = el.querySelector('input[type=text]'), one = f.t === 'radio'; state[f.key] = f.v ?? '';
  const say = () => { const on = all.filter((x) => x.checked).map((x) => x.value || (other ? 'Other: ' + other.value : '')); state[f.key] = on.join('|'); all.forEach((x) => { x.closest('label').classList.toggle('is-checked', x.checked); if (one) x.setAttribute('aria-checked', String(x.checked)); }); };
  all.forEach((x) => x.addEventListener('change', () => { if (one) all.forEach((y) => { if (y !== x) y.checked = false; }); say(); }));
  other?.addEventListener('input', () => { const own = all.at(-1); if (one) all.forEach((y) => { y.checked = false; }); own.checked = !!other.value; say(); });
}
function date(box, key) { let last = ''; box.addEventListener('change', () => { const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(box.value.trim()), d = m && new Date(+m[3], m[1] - 1, +m[2]); if (box.value && !(d && d.getMonth() === m[1] - 1)) { box.value = last; return; } last = d ? +m[1] + '/' + +m[2] + '/' + m[3] : ''; box.value = last; state[key] = last; }); }
function file(el, key) { const box = el.querySelector('input'); el.querySelector('.el-upload').addEventListener('click', (e) => { if (e.target !== box) box.click(); }); box.addEventListener('change', async () => { const [f] = box.files; if (!f) return; await fetch('/f/upload', { method: 'POST', body: f }); state[key] = f.name; box.value = ''; const li = document.createElement('div'); li.className = 'cog-upload__file'; li.textContent = f.name; el.querySelector('.cog-upload').append(li); }); }
function show(i) {
  at = i; document.querySelectorAll('.el-select-dropdown').forEach((x) => x.remove());
  document.querySelector('.cog-body').innerHTML = '<div class="cog-page cog-wrapper cog-transition-ltr">' + PAGES[i] + '</div><div class="cog-footer"><div class="cog-page-navigation">' + (i ? '<button type="button" class="el-button cog-button cog-button--secondary cog-button--back">Back</button>' : '') + '<button type="button" class="el-button cog-button cog-button--primary cog-button--navigation go">' + (i < PAGES.length - 1 ? 'Next: ' + NAMES[i + 1] : 'Submit') + '</button></div></div>';
  document.querySelectorAll('.cog-page-progress__page').forEach((li, k) => li.classList.toggle('is-active', k === i));
  document.querySelectorAll('.cog-field').forEach((el, k) => { const f = FIELDS[i][k], boxes = [...el.querySelectorAll('input, textarea')];
    if (f.t === 'name') boxes.forEach((b, j) => text(b, f.keys[j]));
    else if (f.t === 'address') boxes.forEach((b, j) => (b.getAttribute('role') === 'combobox' ? dropdown(b, f.keys[j], f.options) : text(b, f.keys[j])));
    else if (f.t === 'radio' || f.t === 'boxes') choices(el, f); else if (f.t === 'select') dropdown(boxes[0], f.key, f.options); else if (f.t === 'date') date(boxes[0], f.key); else if (f.t === 'file') file(el, f.key); else text(boxes[0], f.key); });
  document.querySelector('.go').addEventListener('click', () => { document.querySelector('.cog-page').style.opacity = 0; setTimeout(() => { if (i < PAGES.length - 1) show(i + 1); else { at = 'sent'; document.querySelector('.cog-form__content').innerHTML = '<div class="cog-confirmation"><p>Thank you for filling out the form. Your response has been recorded.</p></div>'; } scrollTo(0, 0); }, 200); });
}
show(0);`;

const CSS = '<style>body{font:15px sans-serif;max-width:860px;margin:auto}.cog-offscreen{position:absolute;left:-9999px}.cog-row{display:flex;flex-wrap:wrap;gap:8px}.cog-col--24,.cog-section{width:100%}fieldset{border:0;padding:0;margin:8px 0}.cog-field{margin:6px 0}.cog-input{position:relative}.el-radio,.el-checkbox{position:relative;display:inline-block;margin-right:18px;cursor:pointer}.el-radio__input,.el-checkbox__input{position:relative;display:inline-block}.el-radio__inner,.el-checkbox__inner{display:inline-block;width:14px;height:14px;border:1px solid #888}.is-checked>.el-radio__input>.el-radio__inner,.is-checked>.el-checkbox__input>.el-checkbox__inner{background:#409eff}.el-radio__original,.el-checkbox__original{opacity:0;position:absolute;z-index:-1;inset:0;margin:0}.el-upload__input{display:none}.el-select-dropdown__item{list-style:none;padding:4px 12px;min-height:20px}.cog-field__placeholder{display:none}ul{margin:0;padding:0}</style>';

/** pages: [{ name, fields }] */
export function cognito({ title, tab = title, intro = '', pages }) {
  const count = { k: 0 }, n = (up) => (up ? ++count.k : count.k); n.auto = 0;
  const drawn = pages.map((p) => ({ fields: p.fields, html: p.fields.map((f) => field(f, n)).join('') }));
  const steps = pages.length > 1 ? `<div class="cog-page-progress cog-page-progress--steps"><ol class="el-scrollbar__view">${pages.map((p) => `<li class="cog-page-progress__page"><a href=""><span class="cog-page-progress__page-title">${p.name}</span></a></li>`).join('')}</ol></div>` : '';
  return appPage(script(drawn, pages.map((p) => p.name)), { title: tab, head: CSS, body: `<main><form lang="en" aria-labelledby="cog-heading-19" tabindex="-1" class="cog-cognito cog-form cog-19 is-default cog-cognito--styled cog-form--light-background"><div class="cog-form__container"><div class="cog-form__content"><header class="cog-header cog-wrapper cog-header--row cog-header--left"><div class="cog-header__text"><h1 id="cog-heading-19" class="cog-heading">${title}</h1><div class="cog-header__description">${intro}</div></div></header>${steps}<div class="cog-body"></div></div></div></form></main>` });
}
