/**
 * ADP "MyJobs" career sites (myjobs.adp.com). Behind the e-mail step the application is a wizard whose
 * questions come from the server as data; every control is one of ADP's "Synerg" web components (sdf-...).
 * This file imitates those components and the two ways the site uses them. Tags, ids, roles, events and
 * timings were read from the scripts the site loads for every visitor (v5.56.1) and, where the public
 * pages show one, compared with the live element.
 *  - A list is a div with role=button in a shadow root, without aria-haspopup. Its popup is in the same
 *    shadow root. The rows arrive from the server after opening, 20 at a time, and typing asks the server.
 *  - Round buttons are elements with role=radio; there is no native input anywhere.
 *  - The phone box ignores "input" and "change". It blocks every typed key and puts the digit in itself
 *    when the key is released (or takes the whole box over when an on-screen keyboard reports keyCode 229),
 *    and it understands paste.
 *  - In the forms built from data ("rows") the visible label is not linked to its control.
 */
import { setTimeout as wait } from 'node:timers/promises';

export const FORM_URL = 'https://myjobs.adp.com/hollowaylabs/cx/dynamic-job-app?reqId=5001000000100&assignmentId=1000042';
export const HEAD = `<style>body{margin:0;font:14px/1.5 Arial,sans-serif;color:#1c1d1f;background:#f4f4f5}header{background:#121c4e;color:#fff;padding:14px 24px}
#body-container{background:#fff;max-width:760px;margin:16px auto;padding:24px 36px 280px}.form-field{margin-bottom:15px}.form-control-label{display:block;font-weight:600}.required{color:#c22}
sdf-input,sdf-textarea,sdf-select-simple,sdf-phone-number-input,sdf-date-picker,sdf-radio-group{display:block;max-width:420px}sdf-radio-button{display:inline-flex;margin-right:18px;cursor:pointer}[hidden],.hidden{display:none!important}
.sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0)}.mt-8{margin-top:32px}.flex{display:flex}</style>`;

export const SDF = `
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (tag, attrs, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs ?? {})) if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v); n.append(...kids.flat().filter((k) => k != null)); return n; };
const emit = (n, type, detail) => n.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable: true, detail }));
const sheet = new CSSStyleSheet();
sheet.replaceSync(\`.sdf-form-control-wrapper--sr-only,.sdf-input-sr-only,.sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.sdf-input-container,.trigger-button{display:flex;align-items:center;border:1px solid #888a90;border-radius:4px;height:34px;box-sizing:border-box;padding:0 10px}input,textarea{border:0;outline:0;font:inherit;width:100%;background:none}textarea{border:1px solid #888a90;box-sizing:border-box}
.trigger-button{cursor:pointer;justify-content:space-between}.trigger-button.sdf-context-phone-number{border:0;width:64px}.selected-label-placeholder{color:#6b6c72}.combo{position:relative}sdf-floating-pane{position:absolute;left:0;top:100%;margin-top:4px;min-width:250px;background:#fff;box-shadow:0 2px 12px #0005;border-radius:6px;z-index:1060}
:host(.floating-pane-hidden){display:none}.title{padding:8px 12px;font-weight:600}.list{max-height:240px;overflow-y:auto}.input-frame{padding:6px 12px}.input-frame input{border:1px solid #888a90;height:28px}sdf-select-item{display:block;padding:7px 12px;cursor:pointer}.no-matches-message{padding:7px 12px}
.radio-button svg{width:20px;height:20px;fill:none;stroke:#555}.radio-dot{fill:#1f3fd6}.direction-row{display:flex}.direction-column>*,::slotted(div){display:block}\`);
/** Every component draws itself a moment after it has been put on the page. */
class Sdf extends HTMLElement {
  p = {};
  set props(v) { Object.assign(this.p, v); if (this.ready) this.draw(); }
  connectedCallback() { if (this.asked) return; this.asked = true; requestAnimationFrame(() => { this.root = this.attachShadow({ mode: 'open' }); this.root.adoptedStyleSheets = [sheet]; this.build(); this.ready = true; this.draw(); this.classList.add('normal', 'hydrated'); }); }
  build() {} draw() {}
  labelRow({ tag = 'label', id, target, press }) {
    const hide = this.p.hideLabel ? ' sdf-form-control-wrapper--sr-only' : '', label = q(tag, { for: target, id, class: 'sdf-form-control-wrapper--label' + hide, part: 'label' }, this.p.label ?? '', this.p.required ? q('span', { class: 'sdf-form-control-wrapper--required-hint' }, '*') : null);
    if (press) label.addEventListener('click', press);
    return q('div', { class: 'sdf-form-control-wrapper--container' + hide, part: 'label-container' }, label);
  }
  messages() { return [q('div', { 'aria-live': 'polite', id: 'errorMessage' }, q('slot', { name: 'alert' })), q('div', { id: 'description' }, q('slot', { name: 'help' }))]; }
}
const define = (tag, cls) => customElements.define(tag, cls);

define('sdf-input', class extends Sdf {
  build() {
    const { name = 'sdf-input', type = 'text', placeholder = '', maxlength } = this.p, i = this.input = q('input', { 'aria-describedby': 'errorMessage description', autocomplete: 'off', class: '', id: 'input', inputmode: 'text', name, placeholder, tabindex: '0', type, maxlength });
    i.addEventListener('input', (e) => { e.stopPropagation(); this.value = i.value; emit(this, 'sdfInput', i.value); });
    i.addEventListener('change', (e) => { e.stopPropagation(); this.value = i.value; emit(this, 'sdfChange', i.value); });
    this.root.append(this.labelRow({ target: 'input', press: () => i.focus() }), q('div', { class: 'content-wrapper' }, q('div', { id: 'progressBarDescription', class: 'sdf-input-sr-only' }), q('div', { class: 'sdf-input-container w-input-auto', part: 'frame' }, q('slot', { name: 'before' }), i, q('slot', { name: 'after' }))), ...this.messages());
  }
  show(text) { if (this.input.value !== text) this.input.value = text; }
});
define('sdf-textarea', class extends Sdf {
  build() {
    const t = this.input = q('textarea', { id: 'input', 'aria-describedby': 'description errorMessage', tabindex: '0', maxlength: 1000, rows: this.p.rows ?? 10, cols: 50, class: 'normal', part: 'frame', inputmode: this.p.inputmode });
    t.addEventListener('input', () => { this.value = t.value; emit(this, 'sdfInput', t.value); }); t.addEventListener('change', () => emit(this, 'sdfChange', t.value));
    this.root.append(this.labelRow({ target: 'input' }), t, ...this.messages());
  }
});

define('sdf-floating-pane', class extends Sdf {
  build() { this.root.append(q('div', { class: 'floating-pane-container' }, q('div', { class: 'content-container' }, q('div', { class: 'floating-pane-header has-supporting-content' }, q('div', { class: 'title' }, q('slot', { name: 'header-label' })), q('div', { class: 'supporting-content' }, q('slot', { name: 'supporting-content' }))), q('slot')))); }
});
define('sdf-select-item', class extends Sdf {
  build() { this.root.append(q('div', { id: 'content' }, q('slot'))); this.addEventListener('click', () => emit(this, 'sdfSelect', this)); this.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopImmediatePropagation(); emit(this, 'sdfSelect', this); } }); }
});
define('sdf-select-simple', class extends Sdf {
  build() {
    const { label = '', context = '', filterable } = this.p, t = this.trigger = q('div', { 'aria-expanded': 'false', 'aria-disabled': 'false', 'aria-labelledby': 'label selected-label select-placeholder', 'aria-describedby': 'description errorMessage', class: 'trigger-button' + (context && ' sdf-context-' + context), role: 'button', part: 'frame', tabindex: '0' });
    this.shown = q('span'); t.append(this.shown, q('sdf-icon', { class: 'expansion-control', part: 'expansion-trigger-control', 'aria-hidden': 'true', role: 'presentation' }, '\\u25be'));
    this.box = q('div', { role: 'listbox', id: 'listbox', 'aria-labelledby': 'label', 'aria-disabled': 'false', tabindex: '-1' });
    this.list = q('div', { class: 'list floating-pane-content' }, this.box);
    this.pane = q('sdf-floating-pane', { 'show-header': true, 'tab-behavior': 'auto-close', class: 'floating-pane-hidden', attachment: 'bottom-start', 'close-on-click-outside': true }, q('div', { slot: 'header-label' }, q('span', {}, label)));
    if (filterable) { this.filter = q('input', { part: 'filter-input', type: 'text', class: 'filter', id: 'select-filter-input', 'aria-label': 'Enter text to filter your options', placeholder: 'Filter...', role: 'combobox', 'aria-controls': 'listbox', 'aria-expanded': 'true', autocomplete: 'off', tabindex: '-1' }); this.filter.addEventListener('input', (e) => { e.stopPropagation(); if (this.p.filterAsync) emit(this, 'sdfFilter', this.filter.value); else this.rows(this.filter.value); }); this.pane.append(q('div', { class: 'input-frame', part: 'filter-input-frame', slot: 'supporting-content' }, this.filter)); }
    this.pane.append(q('div', { class: 'sr-only', 'aria-hidden': '', id: 'label' }, label), this.list);
    t.addEventListener('mousedown', () => { this.wasOpen = this.isOpen; });
    t.addEventListener('click', () => { if (!this.wasOpen) this.open(); this.wasOpen = false; });
    t.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); this.open(); } if (e.key === ' ') e.preventDefault(); });
    t.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') this.open(); });
    this.pane.addEventListener('mousedown', (e) => e.stopPropagation());
    this.pane.addEventListener('keydown', (e) => { if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); const all = [this.filter, ...this.box.children].filter(Boolean), at = all.indexOf(this.root.activeElement); all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus(); });
    this.pane.addEventListener('keyup', (e) => { if (e.key === 'Escape') this.close(); });
    this.pane.addEventListener('sdfSelect', (e) => { e.stopPropagation(); this.value = this.p.value = e.detail.option; this.draw(); this.close(); emit(this, 'sdfChange', this.value); });
    this.outside = (e) => { if (this.isOpen && !e.composedPath().includes(this.pane)) this.close(); };
    this.root.append(this.labelRow({ id: 'label', press: () => this.open() }), q('div', { class: 'combo' }, t, this.pane), ...this.messages());
  }
  draw() {
    const { value, placeholder = '', shows = 'label' } = this.p; this.value = value;
    this.shown.replaceWith(this.shown = value ? q('span', { id: 'selected-label', part: 'selected-label' }, q('span', {}, value[shows])) : q('span', { class: 'selected-label-placeholder', id: placeholder ? 'select-placeholder' : null, part: 'placeholder' }, placeholder));
    this.rows('');
  }
  rows(text) {
    const { items = [], loading, value } = this.p; this.box.setAttribute('aria-busy', String(!!loading));
    const seen = items.filter((o) => o.label.toLowerCase().includes(text.toLowerCase()));
    this.box.replaceChildren(...(loading ? [q('sdf-shimmer', { rows: 5 })] : seen.length ? seen.map((option) => { const n = q('sdf-select-item', { role: 'option', 'aria-selected': String(option.value === value?.value), 'aria-label': option.label, 'embedded-context': 'select', tabindex: '-1' }, option.label); n.option = option; return n; }) : [q('div', { role: 'option', 'aria-disabled': 'true', 'aria-selected': 'false', class: 'no-matches-message' }, 'No match found')]));
  }
  /** Opening and closing take a moment; a choice made while the popup is still opening closes it afterwards. */
  open() {
    if (this.isOpen || this.closing) return;
    this.opening ??= (async () => { this.trigger.setAttribute('aria-expanded', 'true'); emit(this, 'sdfOpening'); this.pane.classList.remove('floating-pane-hidden'); await wait(90); this.isOpen = true; this.opening = null; addEventListener('mousedown', this.outside); emit(this, 'sdfOpened'); setTimeout(() => (this.filter ?? this.box.firstChild)?.focus()); })();
  }
  async close() {
    if (this.closing) return; this.closing = true; await this.opening;
    if (this.isOpen) { this.isOpen = false; removeEventListener('mousedown', this.outside); await wait(90); this.pane.classList.add('floating-pane-hidden'); this.trigger.setAttribute('aria-expanded', 'false'); if (this.filter) this.filter.value = ''; emit(this, 'sdfClosed'); this.trigger.focus(); }
    this.closing = false;
  }
});

const CALLING = [['AU', 'Australia', '61'], ['CA', 'Canada', '1'], ['DE', 'Germany', '49'], ['IN', 'India', '91'], ['MX', 'Mexico', '52'], ['PH', 'Philippines', '63'], ['PR', 'Puerto Rico', '1'], ['GB', 'United Kingdom', '44'], ['US', 'United States', '1']].map(([value, label, code]) => ({ value, label, code }));
const MOVES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Enter', 'Escape', 'Home', 'End', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'];
const digit = (c) => (c >= '0' && c <= '9') || c === '+';
define('sdf-phone-number-input', class extends Sdf {
  build() {
    this.country = CALLING.find((c) => c.value === 'US');
    this.codes = q('sdf-select-simple', { 'exclude-from-form': true }); this.codes.props = { hideLabel: true, label: this.p.label, items: CALLING, value: this.country, shows: 'value', context: 'phone-number' };
    this.codes.addEventListener('sdfChange', (e) => { e.stopImmediatePropagation(); this.country = e.detail; this.take(this.input.value.replace(/\\D/g, ''), 0); });
    const i = this.input = q('input', { id: 'input', type: 'tel', autocomplete: 'off', placeholder: 'Enter phone number', 'aria-describedby': 'description erorrMessage' });
    i.addEventListener('keydown', (e) => { if (!MOVES.includes(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault(); });
    i.addEventListener('keyup', (e) => this.released(e));
    i.addEventListener('paste', (e) => { e.preventDefault(); const text = e.clipboardData?.getData('text/plain') ?? ''; const at = i.selectionStart; if (text) this.put(text); this.take(i.value, at + text.length); });
    i.addEventListener('cut', (e) => { e.preventDefault(); const at = i.selectionStart; e.clipboardData?.setData('text/plain', i.value.slice(at, i.selectionEnd)); this.put(''); this.take(i.value, at); });
    this.root.append(this.labelRow({ target: 'input', press: () => i.focus() }), q('slot', { name: 'before' }), q('div', { class: 'sdf-input-container', part: 'frame' }, this.codes, i), q('slot', { name: 'after' }), ...this.messages());
  }
  put(text) { const i = this.input, v = i.value; i.value = v.slice(0, i.selectionStart) + text + v.slice(i.selectionEnd); }
  released(e) {
    const i = this.input, soft = (e.which || e.keyCode) === 229, key = e.key && !soft ? e.key : i.value.slice(-1); let at = i.selectionStart;
    if (digit(key)) { if (!i.value || !soft) this.put(key); this.take(i.value, at + 1); }
    else if (e.key === 'Backspace' || e.key === 'Delete') {
      if (at !== i.selectionEnd) { this.put(''); return this.take(i.value, at); }
      const v = i.value;
      if (e.key === 'Delete') { while (at < v.length && !digit(v[at])) at++; this.take(v.slice(0, at) + v.slice(at + 1), at); }
      else if (at) { while (at > 1 && !digit(v[at - 1])) at--; this.take(v.slice(0, at - 1) + v.slice(at), at - 1); }
    }
  }
  /** Format what is in the box, tell the site when it is a complete number, and put the cursor back behind the same digit. */
  take(text, at) {
    const before = [...text.slice(0, at)].filter(digit).length, plus = text.trim().startsWith('+'), all = text.replace(/\\D/g, ''), one = this.country.code === '1';
    if (plus) { const c = CALLING.filter((c) => all.startsWith(c.code)); if (c.length && !c.includes(this.country)) this.country = c.at(-1); this.codes.props = { value: c.length ? this.country : null }; }
    const n = plus ? all.slice(this.country.code.length) : one && all.length > 10 ? all.replace(/^1/, '') : all, us = (d) => (d.length > 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : d.length > 3 ? d.slice(0, 3) + '-' + d.slice(3) : d);
    const shown = plus ? ['+' + all.slice(0, this.country.code.length), n.slice(0, 3), n.slice(3, 6), n.slice(6)].filter(Boolean).join(' ') : this.country.code === '1' ? us(n) : n;
    this.input.value = shown; let pos = 0; for (let seen = 0; pos < shown.length && seen < before; pos++) if (digit(shown[pos])) seen++; this.input.setSelectionRange(pos, pos);
    const good = !n || (this.country.code === '1' ? /^[2-9]\\d\\d[2-9]\\d{6}$/.test(n) : n.length >= 8);
    emit(this, good ? 'sdfChange' : 'sdfInvalidNumber', { valueNational: n, valueInternational: n && '+' + this.country.code + n });
  }
});

let groups = 0;
define('sdf-radio-button', class extends Sdf {
  build() {
    this.setAttribute('role', 'radio'); this.tabIndex = 0;
    this.art = q('div', { class: 'radio-button' }); this.root.append(this.art, q('div', { class: 'label-container', part: 'label-container' }, q('label', { id: 'label', for: 'toggle', part: 'label' }, this.p.label, q('slot')), q('span', { class: 'description' }, q('slot', { name: 'description' }))));
    this.addEventListener('click', (e) => { e.preventDefault(); this.toggle(); }); this.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); this.toggle(); } });
  }
  toggle() { if (this.p.checked) return; this.props = { checked: true }; const d = { label: this.p.label, checked: true, value: this.p.value }; emit(this, 'sdfChange', d); emit(this, 'sdfInput', d); }
  draw() { this.setAttribute('aria-checked', String(!!this.p.checked)); this.art.innerHTML = '<svg part="graphic" class="' + (this.p.checked ? 'toggled' : '') + '" preserveAspectRatio="none" viewBox="0 0 25 25"><circle class="radio-outline" cx="12.5" cy="12.5" r="11"></circle>' + (this.p.checked ? '<circle class="radio-dot" cx="12.5" cy="12.5" r="4"></circle>' : '') + '</svg>'; }
});
define('sdf-radio-group', class extends Sdf {
  build() {
    const id = 'sdf-radio-group-' + ++groups;
    this.root.append(this.labelRow({ tag: 'span', id: id + '-label' }), q('div', { class: 'direction-' + (this.p.direction ?? 'column'), role: 'radiogroup', 'aria-labelledby': id + '-label', 'aria-describedby': id + '-description ' + id + '-errorMessage' }, q('slot')), q('div', { 'aria-live': 'polite', id: id + '-errorMessage' }, q('slot', { name: 'alert' })), q('div', { id: id + '-description' }, q('slot', { name: 'help' })));
    for (const type of ['sdfChange', 'sdfInput']) this.addEventListener(type, (e) => { if (e.target === this) return; e.stopImmediatePropagation(); if (this.value === e.detail.value) return; this.value = e.detail.value; for (const b of this.querySelectorAll('sdf-radio-button')) b.props = { checked: b.p.value === this.value }; emit(this, 'sdfChange', e.detail); emit(this, 'sdfInput', e.detail); });
  }
});

/** A text box with a calendar button; the site gets YYYY-MM-DD, or nothing while the text is no date. */
define('sdf-date-picker', class extends Sdf {
  build() {
    const box = this.box = q('sdf-input'); box.props = { label: this.p.label, hideLabel: this.p.hideLabel, placeholder: this.p.placeholder, required: this.p.required };
    const iso = (t) => { const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(t.trim()); if (!m) return ''; const d = new Date(Date.UTC(+m[3], m[1] - 1, +m[2])); return d.getUTCDate() === +m[2] ? d.toISOString().slice(0, 10) : ''; };
    for (const type of ['sdfInput', 'sdfChange']) box.addEventListener(type, (e) => { e.stopImmediatePropagation(); this.value = iso(e.detail); if (type === 'sdfChange' && this.value) { const [y, m, d] = this.value.split('-'); box.show(m + '/' + d + '/' + y); } emit(this, this.value || !e.detail ? type : 'sdfInvalidDate', this.value); });
    box.append(q('sdf-button', { id: 'trigger-icon', slot: 'after', variant: 'text', 'icon-only': true, icon: 'date', role: 'button', tabindex: '0', 'aria-label': 'Open calendar' }, '\\u25a6')); this.root.append(box);
  }
});

/** The site's form state. A question is only known to the site once a component has told it so. */
const answers = {}; window.__answers = () => ({ ...answers });
const make = (tag, attrs, props, on = {}) => { const n = q(tag, attrs); n.props = props; for (const [t, f] of Object.entries(on)) n.addEventListener(t, f); return n; };
/** A list control of the data-driven forms: rows come from the server each time it opens. */
function serverList(f, set) {
  let page = 1, items = [], total = 0, text = '', timer, scroll;
  const el = make('sdf-select-simple', { id: 'field_' + f.id, filterable: true, filterasync: true, hidelabel: true, class: 'w-full', style: 'min-width: 250px' }, { hideLabel: true, label: f.label, placeholder: 'Select...', filterable: true, filterAsync: true, loading: true });
  const ask = async () => { const r = await (await fetch('/gateway/staffing/v1/code-lists/' + f.list + '?' + new URLSearchParams({ pageNumber: page, pageSize: 20, filterString: text, parent: f.parent ? answers[f.parent]?.value ?? answers[f.parent] ?? '' : '' }))).json(); total = r.meta.totalNumber; return r.listItems.map((o) => ({ label: o.longName, value: o.codeValue })); };
  const load = async () => { page = 1; el.props = { loading: true }; const got = await ask(); items = [{ label: '-', value: '-' }, ...got]; await wait(100); el.props = { items, loading: false }; };
  el.addEventListener('sdfOpening', () => { text = ''; load(); if (!scroll) { scroll = true; setTimeout(() => el.list.addEventListener('scroll', () => { if (el.list.scrollHeight - el.list.scrollTop - el.list.offsetHeight > 1) return; clearTimeout(timer); timer = setTimeout(async () => { if (total <= items.length) return; page++; items = [...items, ...await ask()]; const top = el.list.scrollTop; el.props = { items }; el.list.scrollTop = top; }, 300); }), 100); } });
  el.addEventListener('sdfFilter', (e) => { clearTimeout(timer); timer = setTimeout(() => { text = e.detail; if (el.isOpen) load(); }, 750); });
  el.addEventListener('sdfChange', (e) => { if (e.detail.value === '-') { el.props = { value: null }; set(''); } else set(e.detail.value); });
  el.clear = () => { el.props = { value: null }; set(''); };
  return el;
}
const CONTROLS = {
  'sdf-input': (f, set) => make('sdf-input', { hidelabel: '' }, { hideLabel: true, label: f.label, name: f.label, type: f.kind === 'NUMBER' ? 'number' : 'text' }, { sdfInput: (e) => set(e.detail.trim()) }),
  'sdf-phone-number': (f, set) => q('div', { class: 'flex w-full' }, make('sdf-phone-number-input', { hidelabel: '', class: 'w-full md:w-2/3' }, { hideLabel: true, label: f.label }, { sdfChange: (e) => set(e.detail.valueInternational) }), make('sdf-input', { class: 'md:w-2/12 w-3/12 -mt-6 hidden' }, { label: 'Extension', placeholder: 'Ext.' })),
  'sdf-single-select': serverList,
  'sdf-date': (f, set) => make('sdf-date-picker', { hidelabel: '', placeholder: 'MM/DD/YYYY' }, { hideLabel: true, label: f.label, placeholder: 'MM/DD/YYYY' }, { sdfChange: (e) => set(e.detail) }),
  'sdf-yes-no': (f, set) => { const g = make('sdf-radio-group', { direction: 'row', class: 'radio-container' }, { direction: 'row' }, { sdfInput: (e) => set(e.detail.value) }); for (const [value, label] of [['true', 'Yes'], ['false', 'No']]) g.append(make('sdf-radio-button', { value }, { value, label })); return g; },
  'radio-group': (f, set) => { const g = make('sdf-radio-group', { class: 'radio-container' }, { direction: f.direction ?? 'column', hideLabel: !f.groupLabel, label: f.groupLabel }); for (const [value, label] of f.options) { const b = make('sdf-radio-button', {}, { value, label }, { sdfChange: () => set(value) }); g.append(q('div', {}, b)); } return g; },
};
let forms = 0;
/** One form of the wizard, drawn from the server's list of questions. */
function dynamicForm(fields, changed = () => {}) {
  const id = 'metadata-form-' + forms++, body = q('van-metadata-form', { id }), made = {};
  for (const f of fields) {
    const group = q('adp-form-group', { class: 'form-group pristine untouched' }, q('label', { class: 'form-control-label', id: id + '__group__' + f.id + '__label__' }, q('span', { class: 'valid-label' }, f.label + ' ', f.required ? q('span', { class: 'required' }, '*') : null)), q('span', { class: 'spacer' }));
    body.append(q('div', { class: 'form-field' }, q('van-metadata-input', { class: 'van-type-' + f.type + ' input-wrapper', 'aria-labelledby': f.id + '-error' }, group), q('rm-sr-field-error', {}, q('span', { class: 'sr-only', id: f.id + '-error' }, 'field'))));
    setTimeout(() => { made[f.id] = CONTROLS[f.type](f, (v) => { if (answers[f.id] === v) return; answers[f.id] = v; group.className = 'form-group touched dirty'; for (const o of fields) if (o.parent === f.id) made[o.id].clear(); changed(f.id, v, made); }); group.lastChild.before(made[f.id]); });
  }
  return q('rm-dynamic-form', {}, q('div', { 'aria-live': 'polite' }), body, q('div', { 'aria-live': 'polite' }));
}
const wizard = (title, content) => document.body.append(q('header', {}, 'Holloway Labs'), q('cx-job-application-wizard-body', {}, q('div', { id: 'body-container' }, q('h1', { class: 'step-title' }, title), content, q('div', { class: 'mt-8' }, q('sdf-button', { emphasis: 'secondary', role: 'button', tabindex: '0', 'aria-label': 'Previous' }, 'Previous '), q('sdf-button', { emphasis: 'primary', role: 'button', tabindex: '0', 'aria-label': 'Next' }, 'Next')))));
`;

/** What the page's lists ask the server for: 20 rows at a time, searched on the server. */
export const codeLists = (lists) => Object.fromEntries(Object.entries(lists).map(([name, all]) => [`/gateway/staffing/v1/code-lists/${name}`, (req, url) => {
  const p = url.searchParams, parent = p.get('parent'), rows = (Array.isArray(all) ? all : all[parent] ?? []).filter(([, longName]) => longName.toLowerCase().includes((p.get('filterString') ?? '').toLowerCase())), from = (p.get('pageNumber') - 1) * 20;
  return { type: 'application/json', delay: 120, body: JSON.stringify({ listItems: rows.slice(from, from + 20).map(([codeValue, longName]) => ({ codeValue, longName })), meta: { totalNumber: rows.length } }) };
}]));

/** A person at work. Selectors go through the shadow roots with >>>. */
const show = async (page, selector) => { const n = await page.waitForSelector(selector, { visible: true, timeout: 5000 }); await n.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(60); return n; };
export const type = async (page, selector, text) => { await (await show(page, selector)).click(); await page.keyboard.type(text, { delay: 2 }); await page.keyboard.press('Tab'); };
export const pick = async (page, selector, row, search) => {
  await (await show(page, `${selector} >>> .trigger-button`)).click();
  if (search) { await wait(200); await page.keyboard.type(search, { delay: 5 }); await wait(1100); }
  await (await page.waitForSelector(`${selector} >>> sdf-select-item[aria-label="${row}"]`, { visible: true, timeout: 5000 })).click(); await wait(200);
};
export const tick = async (page, selector) => { await (await show(page, selector)).click(); await wait(60); };
