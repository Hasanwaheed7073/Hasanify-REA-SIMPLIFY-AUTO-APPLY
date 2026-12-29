/**
 * UKG Pro Recruiting (recruiting.ultipro.com). Its application pages are React around UKG's own
 * "Ignite" web components. This file imitates those components by hand; tags, classes, roles,
 * names, events and timings were read from the component sources the site itself loads (v7.18).
 *  - Text boxes, lists and round buttons are light DOM inside <ukg-field> or <ukg-input-container>.
 *  - A list is an element with role=combobox whose accessible name also contains the choice. Its
 *    rows appear in a popup at the end of <body>. A chosen row is highlighted for 300 ms, the popup
 *    fades for another 300 ms, and only then does the site get the value. Escape, a scroll of the
 *    page or a click next to it close the popup without a choice.
 *  - Lists with 20 or more rows have a search box on top.
 *  - Round buttons get one shared name from their group when the page loads. The page's own code
 *    gives each button a different name, and that one is back after the next React render.
 *  - The file box is two shadow roots deep and is emptied after every choice.
 *  - Accordion panels start closed: their content is slotted into a hidden part of the shadow root.
 */
import { setTimeout as wait } from 'node:timers/promises';

export const BOARD = 'https://recruiting.ultipro.com/HOL1006HLAB/JobBoard/5b0c1d6e-7a42-4f53-9d1c-2e8f60a7c314';
export const JOB_ID = 'c4e81f9a-3b27-4d60-8a55-91d2f07b6e3c';

const CSS = `body{margin:0;font:16px/1.4 "Noto Sans",sans-serif;color:#222}main{max-width:760px;margin:0 auto;padding:16px 16px 260px}
ukg-field,ukg-input-container,ukg-card,ukg-card-content,ukg-accordion,ukg-accordion-panel,ukg-radio-group,ukg-section-header,ukg-label,ukg-assistive-message{display:block}ukg-field,ukg-input-container{margin:0 0 16px;max-width:380px}
.item-native,.ukg-field-container{border:1px solid rgba(0,0,0,.42);border-radius:6px;padding:6px 12px}ukg-label{font-size:14px;color:rgba(0,0,0,.6)}ukg-input,ukg-textarea{display:block}
.ukg-native-input,.ukg-textarea-native{width:100%;box-sizing:border-box;border:0;outline:0;font:inherit;padding:0;background:none}ukg-select{display:flex;height:24px;outline:none;cursor:pointer}.ukg-select-value{width:100%}.ukg-select-text{white-space:nowrap;overflow:hidden}.ukg-select-internal{display:none}
.control-label{display:block;font-weight:600;margin:12px 0 6px}ukg-radio-button{display:block;position:relative;width:fit-content;cursor:pointer}.ukg-radio-item-container{display:flex;padding:6px 8px}ukg-radio-icon{display:block;width:20px;height:20px;border:2px solid #555;border-radius:50%;box-sizing:border-box}ukg-radio-icon.on{background:#005151}ukg-radio-icon input{position:absolute;width:1px;height:1px;margin:0;opacity:0;clip-path:inset(50%)}.ukg-radio-content{padding-left:14px}
ukg-checkbox{display:inline-block;width:18px;height:18px;border:2px solid #555;border-radius:3px;vertical-align:middle;margin-right:8px}ukg-checkbox[aria-checked=true]{background:#005151}ukg-button{display:inline-block;padding:8px 20px;background:#005151;color:#fff;border-radius:20px;cursor:pointer}
ukg-interactive-popover{position:absolute;inset:0;pointer-events:none;z-index:1000}ukg-backdrop{position:fixed;inset:0;pointer-events:auto}ukg-interactive-popover>.ukg-popover-content{position:absolute;pointer-events:auto;background:#fff;border-radius:8px;box-shadow:0 2px 14px rgba(0,0,0,.35)}ukg-select-item-group{display:flex;flex-direction:column;max-height:300px;overflow-y:auto}ukg-select-item{display:flex;padding:9px 0;outline:none}.ukg-item-selected-animation{background:#dff}.inner-label{margin:0 16px}ukg-searchbar input{width:100%;box-sizing:border-box;padding:10px;border:0;border-bottom:1px solid #ccc}
ukg-modal.ukg-overlay-hidden,ukg-modal:not([role]){display:none}ukg-modal{position:absolute;inset:0;background:#fff;z-index:500;overflow:auto;padding:0 24px 260px}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.row-flex{display:flex;gap:16px}`;

export const HEAD = `<style>${CSS}</style>`;

export const IGNITE = `
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
let ids = 0;
const uid = (p) => p + '-' + (++ids), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (tag, attrs, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs ?? {})) if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v); n.append(...kids.filter((k) => k != null)); return n; };
const emit = (n, type, detail = {}) => n.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable: true, detail }));
const labelOf = (n) => { const l = n.closest('ukg-field, ukg-item')?.querySelector('ukg-label'); if (l && !l.id) l.id = uid('ukg-label-id'); return l; };
const NONE = 'ukg-no-value';

/** The components are loaded lazily, so a tag is empty for a moment after React has put it on the page. */
class Ukg extends HTMLElement {
  p = {};
  set props(v) { Object.assign(this.p, v); if (this.ready) this.update(); }
  connectedCallback() { if (this.queued) return; this.queued = true; requestAnimationFrame(() => { this.dataset.tagName = this.localName.slice(4); this.build(); this.ready = true; this.update(); }); }
  build() {} update() {}
  shadow(...kids) { this.attachShadow({ mode: 'open' }).append(...kids); }
  css(text) { const s = new CSSStyleSheet(); s.replaceSync(text); this.shadowRoot.adoptedStyleSheets = [s]; }
}
const define = (tag, cls) => customElements.define(tag, cls);

define('ukg-label', class extends Ukg {
  build() { this.shadow(q('slot')); }
  update() { this.shadowRoot.querySelector('span')?.remove(); if (this.p.isRequired) this.shadowRoot.append(q('span', { 'aria-hidden': 'true' }, ' *')); }
});
define('ukg-assistive-message', class extends Ukg { build() { this.shadow(q('div', { class: 'ukg-assistive-message' }, q('slot'), q('slot', { name: 'end' }))); } });
define('ukg-section-header', class extends Ukg { build() { this.shadow(q('h' + this.getAttribute('heading-level'), {}, this.getAttribute('heading'))); } });
define('ukg-field', class extends Ukg {
  build() {
    this.shadow(q('div', { class: 'ukg-field-container' }, q('div', { class: 'input-wrapper' }, q('div', { class: 'first-input' }, q('slot', { name: 'label' }), q('slot', { name: 'input' })))),
      q('div', { class: 'ukg-field-assistive', id: uid('ukg-field') + '-assistive' }, q('slot', { name: 'message' })));
    this.css('.ukg-field-container{border:1px solid rgba(0,0,0,.42);border-radius:6px;padding:6px 12px}');
    this.addEventListener('click', (e) => { const n = this.querySelector('input:not([type=hidden]), textarea, ukg-select'); if (n && !n.contains(e.target)) n.localName === 'ukg-select' ? n.click() : n.focus(); });
  }
});

define('ukg-input', class extends Ukg {
  build() {
    const { name, type = 'text', maxlength, required, placeholder = '', onKeyPress } = this.p, l = labelOf(this), aria = this.getAttribute('aria-label'), by = this.getAttribute('aria-labelledby');
    this.removeAttribute('aria-label'); this.removeAttribute('aria-labelledby');
    this.native = q('input', { class: 'ukg-native-input', 'aria-label': aria, 'aria-labelledby': l?.id ?? by, autocomplete: 'off', autocapitalize: 'off', 'data-lpignore': 'false', name: name ?? uid('ukg-input'), type, maxlength, placeholder, required, spellcheck: 'false' });
    if (l) l.props = { isRequired: !!required };
    this.native.addEventListener('input', () => this.changed(this.native.value));
    this.native.addEventListener('blur', () => emit(this, 'ukgBlur'));
    if (onKeyPress) this.native.addEventListener('keypress', onKeyPress);
    this.append(q('div', { class: 'input-inner-container' }, this.native));
  }
  changed(value) { this.value = value; emit(this, 'ukgChange', { value }); }
  update() { const v = String(this.p.value ?? ''); this.value = v; if (this.native.value !== v) this.native.value = v; this.native.disabled = !!this.p.disabled; }
});
define('ukg-textarea', class extends Ukg {
  build() {
    const l = labelOf(this), by = this.getAttribute('aria-labelledby'); this.removeAttribute('aria-labelledby');
    this.native = q('textarea', { class: 'ukg-textarea-native', 'aria-labelledby': l?.id ?? by, name: this.p.name ?? uid('ukg-textarea'), maxlength: this.p.maxlength, rows: 4, placeholder: '', spellcheck: 'false' });
    this.native.addEventListener('input', () => { emit(this, 'ukgChange', { value: this.native.value }); this.grow(); });
    this.native.addEventListener('focus', () => this.grow()); this.append(this.native);
  }
  // The height is measured with a copy of the box that is on the page for a moment.
  grow() { const t = this.native.cloneNode(); t.style.height = t.style.minHeight = '0'; this.native.after(t); const h = t.scrollHeight; t.remove(); this.native.style.height = h ? h + 'px' : ''; }
  update() { const v = this.p.value; if (v != null && this.native.value !== v) this.native.value = v; this.grow(); }
});

define('ukg-select', class extends Ukg {
  build() {
    const by = this.getAttribute('aria-labelledby'), own = this.getAttribute('aria-label'); this.removeAttribute('aria-labelledby');
    this.name_ = () => labelOf(this)?.innerText.trim() ?? (by ? document.getElementById(by)?.innerText ?? '' : own ?? '');
    this.text = q('div', { class: 'ukg-select-text' }); this.inner = q('div', { class: 'ukg-select-internal' }); this.aux = q('input', { type: 'hidden', class: 'aux-input', name: this.p.name ?? uid('ukg-sel') });
    this.append(q('div', { class: 'ukg-select-value', 'aria-hidden': 'true' }, this.text), this.inner, this.aux);
    for (const [k, v] of Object.entries({ role: 'combobox', tabindex: '0', 'aria-expanded': 'false', 'aria-invalid': 'false', 'aria-required': this.p.required ? 'true' : null })) if (v) this.setAttribute(k, v);
    const l = labelOf(this); if (l) l.props = { isRequired: !!this.p.required };
    this.addEventListener('click', (e) => { e.stopPropagation(); this.open(); });
    this.addEventListener('keydown', (e) => { if (e.target === this && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); this.open(); } });
  }
  update() {
    const list = this.p.options ?? [], one = list.find((o) => o.value === this.p.value), shown = one && one.value !== NONE ? one.label : '';
    this.setAttribute('aria-haspopup', list.length >= 20 ? 'dialog' : 'listbox'); this.setAttribute('aria-label', this.name_() + (shown ? ': ' + shown : ''));
    this.text.classList.toggle('select-placeholder', !shown); this.text.replaceChildren(...(shown ? [q('span', { class: 'ukg-select-option' }, shown)] : []));
    if (this.rows !== list) { this.rows = list; this.inner.replaceChildren(...list.map((o) => q('ukg-select-option', { label: o.label }))); }
    this.aux.value = one && one.value !== NONE ? String(one.value ?? '') : '';
  }
  async open() {
    if (this.popup) return;
    const list = this.p.options ?? [], group = q('ukg-select-item-group', { role: 'listbox', 'aria-label': this.name_(), tabindex: '-1' });
    const rows = list.map((o) => { const n = q('ukg-select-item', { role: 'option', 'aria-label': o.label, 'aria-selected': String(o.value === this.p.value), tabindex: '0' }, q('div', { class: 'single-select-wrapper' }, q('div', { class: 'ukg-single-select-inner-container' }, q('label', { class: 'inner-label' }, o.label)))); n.addEventListener('click', () => { n.classList.add('ukg-item-selected-animation'); setTimeout(() => this.close(o), 300); }); return n; });
    group.append(...rows);
    const menu = q('ukg-menu-container', { id: 'ukg-menu-container-1', class: 'ukg-menu-container', tabindex: '-1' });
    if (list.length >= 20) { const s = q('input', { type: 'search', 'aria-label': 'Search in the list of options below', placeholder: 'Search', autocomplete: 'off' }); s.addEventListener('input', () => rows.forEach((n) => { n.hidden = !n.textContent.toLowerCase().includes(s.value.toLowerCase()); n.style.display = n.hidden ? 'none' : ''; })); menu.append(q('ukg-searchbar', { class: 'searchbar' }, s)); }
    menu.append(group);
    const back = q('ukg-backdrop', { class: 'ukg-popover-backdrop' }), box = q('div', { class: 'ukg-popover-content' }, q('div', { class: 'ukg-popover-viewport' }, menu));
    const popup = this.popup = q('ukg-interactive-popover', { class: 'ukg-menu ukg-match-width', role: 'none', 'data-tag-name': 'interactive-popover' }, back, box);
    back.addEventListener('click', () => this.close());
    await new Promise(requestAnimationFrame);
    const r = (this.closest('ukg-field') ?? this).getBoundingClientRect(); Object.assign(box.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 4 + 'px', width: r.width + 'px' });
    document.body.append(popup); box.animate([{ opacity: 0 }, { opacity: 1 }], 300);
    this.off = () => { document.removeEventListener('scroll', away); document.removeEventListener('keydown', esc); };
    const away = () => this.close(), esc = (e) => { if (e.key === 'Escape') this.close(); };
    document.addEventListener('scroll', away); document.addEventListener('keydown', esc);
    await wait(300); if (this.popup === popup) this.setAttribute('aria-expanded', 'true');
  }
  async close(option) {
    if (!this.popup || this.closing) return;
    this.closing = true; this.off?.(); this.popup.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    await wait(300); this.popup.remove(); this.popup = this.closing = null; this.setAttribute('aria-expanded', 'false'); this.focus();
    if (option && option.value !== this.p.value) { const oldValue = this.p.value, value = option.value === NONE ? null : option.value; this.p.value = value; this.update(); emit(this, 'ukgChange', { value, oldValue }); }
  }
});

define('ukg-radio-group', class extends Ukg {
  build() {
    const { name, options } = this.p;
    this.buttons = options.map((o) => {
      const id = 'ukg-rb-' + ids++, input = q('input', { type: 'radio', tabindex: '0', 'aria-labelledby': id, 'aria-checked': 'false', name, value: o.value }), icon = q('ukg-radio-icon', { 'data-tag-name': 'radio-icon' }, input, q('div', { class: 'ukg-radio-button-rippled' }));
      const b = q('ukg-radio-button', { 'data-tag-name': 'radio-button', name }, q('div', { class: 'ukg-radio-item-container ' }, icon, q('label', { id, class: 'ukg-radio-content' }, q('span', {}, o.label))));
      b.addEventListener('click', (e) => { e.preventDefault(); this.p.value = o.value; requestAnimationFrame(() => this.update()); emit(this, 'ukgChange', { value: o.value, checked: true }); });
      return { value: o.value, own: o.name, b, input, icon };
    });
    this.append(q('div', { class: 'ukg-radio-group-container' }, q('div', { class: 'ukg-radio-group' }, q('div', { class: 'ukg-radio-group-content', role: 'radiogroup' }, ...this.buttons.map((b) => b.icon.closest('ukg-radio-button'))))));
  }
  update() {
    for (const { value, own, b, input, icon } of this.buttons) {
      const on = value === this.p.value; input.checked = on; input.setAttribute('aria-checked', String(on)); icon.classList.toggle('on', on);
      if (own && this.shown) for (const n of [b, input]) n.setAttribute('name', own);
    }
    this.shown = true;
  }
});
define('ukg-checkbox', class extends Ukg {
  build() { this.setAttribute('role', 'checkbox'); this.tabIndex = 0; this.append(q('ukg-checkbox-icon')); this.addEventListener('click', () => emit(this, 'ukgCheckboxChanged', { checked: !this.p.checked })); }
  update() { this.setAttribute('aria-checked', String(!!this.p.checked)); }
});
define('ukg-switch', class extends Ukg {
  build() { this.native = q('input', { type: 'checkbox', role: 'switch', name: this.p.name, 'aria-label': this.getAttribute('switch-aria-label') }); this.append(this.native); this.addEventListener('click', (e) => { e.preventDefault(); emit(this, 'ukgChange', { checked: !this.p.checked }); }); }
  update() { requestAnimationFrame(() => { this.native.checked = !!this.p.checked; }); }
});

define('ukg-dropzone', class extends Ukg {
  build() {
    const id = uid('dropzone') + '-input';
    this.input = q('input', { type: 'file', id, name: 'file', 'aria-label': 'Browse files', accept: this.p.accept, multiple: true });
    this.input.addEventListener('change', () => { const files = [...this.input.files]; files.forEach((file) => emit(this, 'ukgDropzoneFileAdded', { file })); this.input.value = null; });
    this.shadow(this.input, q('div', { class: 'ukg-dropzone-inner' }, q('p', { class: 'ukg-dropzone-content' }, 'Drag and drop or ', q('label', { for: id, class: 'ukg-dropzone-label' }, 'browse files'))));
    this.css(':host{display:block;position:relative;border:1px dashed #777;border-radius:6px;padding:14px;text-align:center}:host([hidden]){display:none}input{position:absolute;width:1px;height:1px;opacity:0}');
  }
  update() { this.input.disabled = !!this.p.readOnly; }
});
define('ukg-upload', class extends Ukg {
  build() {
    this.drop = q('ukg-dropzone'); this.drop.props = { accept: this.p.accept }; this.list = q('div', { class: 'ukg-upload-files' });
    this.setAttribute('role', 'group'); this.shadow(q('div', { class: 'ukg-upload' }, this.drop, q('slot'), this.list), q('slot', { name: 'assistive' }));
    this.drop.addEventListener('ukgDropzoneFileAdded', (e) => this.send(e.detail.file));
  }
  async send(file) {
    this.drop.hidden = true; this.drop.props = { readOnly: true }; this.list.append(q('ukg-upload-file', {}, file.name));
    const body = new FormData(), from = Date.now(); body.append('file', file);
    const res = await fetch(this.p.url, { method: 'POST', body }); this.p.checkResponse(file, res); await wait(Math.max(0, 750 - (Date.now() - from)));
    emit(this, 'ukgUploadFileLoadingFinished', { file });
  }
});
/** A dialog. Its form is on the page all the time and only becomes visible when the dialog opens. */
define('ukg-modal', class extends Ukg {
  build() { this.setAttribute('role', 'dialog'); this.shadow(q('div', { class: 'modal-wrapper' }, q('slot'), q('slot', { name: 'edit-modal-footer' }))); }
  update() { this.classList.toggle('ukg-overlay-hidden', !this.p.open); }
});
define('ukg-nav-header', class extends Ukg { update() { if (!this.shadowRoot) this.shadow(q('h2')); this.shadowRoot.firstChild.textContent = this.p.heading; } });
define('ukg-accordion-panel', class extends Ukg {
  build() {
    const id = uid('expansion-panel'), button = q('button', { type: 'button', class: 'ukg-accordion-panel-button', id: id + '-trigger', 'aria-expanded': 'false', 'aria-controls': id }, q('span', { class: 'ukg-accordion-panel-header-text' }, q('slot', { name: 'header' }, this.getAttribute('header'))));
    const content = q('ukg-expansion-content', { 'aria-hidden': 'true', style: 'display:none' }, q('div', { class: 'ukg-accordion-expansion-content', role: 'group', 'aria-labelledby': id + '-trigger' }, q('slot')));
    this.shadow(q('ukg-expansion-panel', { id }, q('div', { class: 'ukg-accordion-panel-container' }, q('h2', { class: 'ukg-accordion-heading-wrapper' }, button)), content));
    this.css('button{font:inherit;font-weight:600;width:100%;padding:12px;text-align:left}h2{margin:0}ukg-expansion-content{display:block;overflow:hidden}');
    button.addEventListener('click', async () => {
      const open = button.getAttribute('aria-expanded') !== 'true'; button.setAttribute('aria-expanded', String(open)); content.style.display = ''; content.setAttribute('aria-hidden', String(!open));
      await content.animate(open ? [{ height: 0 }, { height: content.scrollHeight + 'px' }] : [{ height: content.scrollHeight + 'px' }, { height: 0 }], 300).finished; if (!open) content.style.display = 'none';
    });
  }
});

/** What the site's React wrappers do: properties on the element, attributes for plain values, listeners for its own events. */
function U({ tag, on = {}, children, value, ...rest }) {
  const ref = useRef(null), live = useRef(on); live.current = on;
  const attrs = {}, props = { value };
  for (const [k, v] of Object.entries(rest)) { if (!k.includes('-')) props[k] = v; if (['string', 'number'].includes(typeof v) || v === true) attrs[k === 'className' ? 'class' : k] = v === true ? '' : v; }
  useLayoutEffect(() => { ref.current.props = props; });
  useLayoutEffect(() => { const n = ref.current, set = Object.keys(live.current).map((t) => [t, (e) => { if (e.target === n) live.current[t](e); }]); set.forEach(([t, f]) => n.addEventListener(t, f)); return () => set.forEach(([t, f]) => n.removeEventListener(t, f)); }, []);
  return React.createElement(tag, { ref, ...attrs }, children);
}
const Input = ({ onChange, ...p }) => <U tag="ukg-input" on={{ ukgChange: onChange, ukgBlur: () => {} }} {...p} />;
const Select = ({ onChange, ...p }) => <U tag="ukg-select" on={{ ukgChange: (e) => onChange(e.detail.value) }} {...p} />;
const Radios = ({ onChange, ...p }) => <U tag="ukg-radio-group" on={{ ukgChange: (e) => onChange(e.detail.value) }} {...p} />;
const Field = ({ label, note, labelAria, children, ...p }) => <U tag="ukg-field" size="medium" {...p}>{label && <U tag="ukg-label" slot="label" aria-label={labelAria}>{label}</U>}{children}{note && <U tag="ukg-assistive-message" slot="message">{note}</U>}</U>;
/** The other wrapper: everything in the light DOM. */
const Container = ({ label, children, ...p }) => <ukg-input-container size="medium" {...p}><div class="ukg-input-container"><ukg-item class="ukg-input-container-item"><div class="item-native"><div class="item-inner"><div class="input-wrapper"><U tag="ukg-label">{label}</U>{children}</div></div></div></ukg-item><div class="ukg-input-container-assistive"></div></div></ukg-input-container>;
const Header = () => <header className="navbar" style={{ background: '#005151', color: '#fff', padding: 12 }}><a href="#" style={{ color: '#fff' }}>Holloway Labs Careers</a></header>;
const mount = (node) => createRoot(document.getElementById('root')).render(node);
const MONTHS = [{ value: NONE, label: 'No selection' }, ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((label, i) => ({ value: String(i + 1), label }))];
`;

/** Let the pop-up of an earlier choice close and the page react, as a person's next look does. */
export const calm = async (page) => { await page.waitForFunction(() => !document.querySelector('ukg-interactive-popover'), { timeout: 5000 }); await wait(60); };
export const type = async (page, selector, text) => { const box = await page.waitForSelector(selector, { visible: true, timeout: 5000 }); await box.click(); await page.keyboard.type(text, { delay: 1 }); };
export const choose = async (page, selector, label) => {
  await calm(page);
  const list = await page.waitForSelector(selector, { visible: true, timeout: 5000 });
  await list.evaluate((n) => n.scrollIntoView({ block: 'center' })); await wait(120);
  await list.click();
  await page.waitForSelector('ukg-select[aria-expanded=true]', { timeout: 5000 });
  const search = await page.$('ukg-searchbar input'); if (search) { await search.click(); await page.keyboard.type(label); }
  await (await page.waitForSelector(`ukg-select-item[aria-label="${label}"]`, { visible: true, timeout: 5000 })).click();
  await calm(page);
};
export const tick = async (page, name, label) => { const b = await page.waitForSelector(`ukg-radio-group[name="${name}"] ::-p-text(${label})`, { visible: true, timeout: 5000 }); await b.click(); await wait(60); };
/** Open every closed section, as the applicant has to. */
export const openSections = async (page) => { await page.waitForSelector('ukg-accordion-panel >>> button', { timeout: 5000 }); await wait(100); for (const b of await page.$$('ukg-accordion-panel >>> button[aria-expanded=false]')) { await b.evaluate((n) => n.scrollIntoView({ block: 'center' })); await b.click(); await wait(400); } };
