/**
 * Kendo UI 2025.4 the way Crelate's form uses it, written anew: the same tags, classes, roles and events, none of its code.
 * The markup was recorded in a live page, what it does was read in the public script.
 *   kendo.multiSelect(select, { rows: [[value, text]], max, hint, autoClose, changed, left })
 *   kendo.datePicker(input, { changed, left })
 */
window.kendo = (() => {
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const icon = (name, more = '') => `<span class="k-icon k-svg-icon k-svg-i-${name}${more}"><svg viewBox="0 0 512 512" focusable="false" xmlns="http://www.w3.org/2000/svg"></svg></span>`;
  const on = (el, types, fn) => types.split(' ').forEach((t) => el.addEventListener(t, fn));
  const put = (el, attrs) => { for (const [k, v] of Object.entries(attrs)) if (v == null) el.removeAttribute(k); else el.setAttribute(k, v); };

  /** Slides in for 200 ms and is gone 100 ms after it was closed: until then it counts as open. A press or scrolling elsewhere closes it. */
  function popup(inner, anchor, { opens, closes }) {
    inner.classList.add('k-popup'); inner.style.display = 'none'; put(inner, { 'data-role': 'popup', 'aria-hidden': 'true' }); document.body.append(inner);
    let frame = null, state = 'closed', timer = 0;
    const away = (e) => { if (!inner.contains(e.target) && !anchor.contains(e.target)) close(); };
    const visible = () => state !== 'closed';
    function open() {
      if (visible()) return;
      opens(); state = 'open';
      if (!frame) { frame = make('<div class="k-animation-container" role="region"><div class="k-child-animation-container"></div></div>'); document.body.append(frame); frame.firstChild.append(inner); }
      const r = anchor.getBoundingClientRect();
      frame.style.cssText = `position:absolute;z-index:10002;overflow:hidden;display:block;left:${r.left + scrollX}px;top:${r.bottom + scrollY}px`;
      inner.style.display = ''; inner.style.minWidth = `${r.width}px`; inner.setAttribute('aria-hidden', 'false');
      document.documentElement.addEventListener('pointerdown', away);
      clearTimeout(timer); timer = setTimeout(() => { frame.classList.add('k-animation-container-shown'); frame.style.overflow = ''; }, 200);
    }
    function close() {
      if (state !== 'open') return;
      closes(); state = 'closing'; frame.classList.remove('k-animation-container-shown'); document.documentElement.removeEventListener('pointerdown', away);
      clearTimeout(timer); timer = setTimeout(() => { state = 'closed'; frame.style.display = 'none'; setTimeout(() => inner.setAttribute('aria-hidden', 'true')); }, 100);
    }
    on(window, 'scroll', () => { if (frame?.classList.contains('k-animation-container-shown')) close(); });
    return { open, close, visible };
  }

  function multiSelect(select, { rows: all, max = null, hint = '', autoClose = true, changed, left }) {
    const { id } = select, box = make('<span class="k-multiselect k-input cr-form-select multiple k-input-solid k-input-md k-rounded-md" unselectable="on"></span>');
    select.before(box); box.append(select); select.multiple = true; select.style.display = 'none'; select.dataset.role = 'multiselect';
    select.innerHTML = all.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    box.insertAdjacentHTML('beforeend', `<div class="k-input-values"><div unselectable="on" class="k-selection-multiple k-chip-list k-chip-list-md" id="${id}_taglist"></div><input class="k-input-inner" data-validate="false" inputmode="text" autocomplete="off" title="" tabindex="0" role="combobox" aria-expanded="false" aria-controls="${id}_listbox" aria-autocomplete="list" aria-describedby="${id}_taglist" aria-disabled="false" aria-readonly="false" aria-busy="false"></div><span unselectable="on" class="k-clear-value k-hidden" title="clear" role="button" tabindex="-1">${icon('x')}</span><span style="position:absolute;visibility:hidden;top:-3333px;left:-3333px"></span>`);
    const [tags, input] = box.querySelector('.k-input-values').children, clear = box.querySelector('.k-clear-value');
    const list = make(`<div class="k-list-container k-multiselect-popup"><div class="k-list k-list-md" id="${id}-list"><div class="k-list-group-sticky-header" style="display:none"></div><div class="k-list-content k-list-scroller" unselectable="on"><ul unselectable="on" tabindex="-1" aria-hidden="true" id="${id}_listbox" data-role="staticlist" role="listbox" aria-multiselectable="true" class="k-list-ul"></ul></div><div class="k-no-data" style="display:none">No data found.</div></div></div>`);
    const ul = list.querySelector('ul'), current = crypto.randomUUID();
    let rows = all, value = [], old = '', word = '', typing = 0;
    const room = () => max == null || value.length < max, here = () => document.activeElement === input, at = () => ul.querySelector('.k-focus');
    const pop = popup(list, box, {
      opens: () => { put(input, { 'aria-expanded': 'true', 'aria-activedescendant': at() && current }); ul.setAttribute('aria-hidden', 'false'); },
      closes: () => { put(input, { 'aria-expanded': 'false', 'aria-activedescendant': null }); ul.setAttribute('aria-hidden', 'true'); },
    });
    const focus = (li) => { at()?.removeAttribute('id'); at()?.classList.remove('k-focus'); if (!li) return; li.classList.add('k-focus'); li.id = current; if (pop.visible()) input.setAttribute('aria-activedescendant', current); };
    function draw() {
      ul.innerHTML = rows.map(([v, t], i) => `<li tabindex="-1" role="option" unselectable="on" class="k-list-item${value.includes(v) ? ' k-selected' : ''}" aria-selected="${value.includes(v)}" data-offset-index="${i}"><span class="k-list-item-text">${t}</span></li>`).join('');
      list.querySelector('.k-no-data').style.display = rows.length ? 'none' : ''; focus(ul.firstChild);
    }
    /** The hint is no placeholder: it stands in the box as its text until the box is entered. */
    function show(hinting = !here() && !value.length) { word = here() && !autoClose && input.value !== hint ? input.value : ''; input.classList.toggle('k-readonly', hinting); input.value = hinting ? hint : word; }
    function set(next) {
      value = next;
      tags.innerHTML = value.map((v) => `<div class="k-chip k-chip-md k-rounded-md k-chip-solid k-chip-solid-base" unselectable="on" aria-selected="true" role="option" aria-keyshortcuts="Enter Delete"><span unselectable="on" class="k-chip-content"><span class="k-chip-label">${all.find((r) => r[0] === v)[1]}</span></span><span class="k-chip-actions"><span class="k-chip-action k-chip-remove-action" unselectable="on" aria-hidden="true" aria-label="delete" title="delete">${icon('x-circle', ' k-icon-sm')}</span></span></div>`).join('');
      const some = value.length ? (v) => v : () => null; put(tags, { role: some('listbox'), 'aria-multiselectable': some('true'), 'aria-label': some(`${id}_taglist listbox`), 'aria-orientation': some('horizontal') });
      for (const o of select.options) o.selected = value.includes(o.value);
      for (const li of ul.children) { const has = value.includes(rows[li.dataset.offsetIndex][0]); li.classList.toggle('k-selected', has); li.setAttribute('aria-selected', String(has)); }
      show();
    }
    const tell = () => { clear.classList.toggle('k-hidden', !value.length && (!input.value || input.value === hint)); if (old === String(value)) return; old = String(value); changed(value); };
    /** Only as many as it may hold: a full list doesn't even open. */
    const open = () => { if (!room()) return; if (rows !== all && !input.value) { rows = all; draw(); } pop.open(); if (!at()) focus(ul.firstChild); };
    const toggle = (li) => { const [v] = rows[li.dataset.offsetIndex]; if (value.includes(v)) set(value.filter((x) => x !== v)); else if (room()) set([...value, v]); tell(); if (autoClose) pop.close(); };
    const search = () => { clearTimeout(typing); typing = setTimeout(() => { if (input.value === word) return; word = input.value; rows = all.filter(([, t]) => t.toLowerCase().startsWith(word.toLowerCase())); draw(); if (room()) pop.open(); else pop.close(); tell(); }, 100); };
    on(box, 'mousedown', (e) => {
      const typed = e.target === input; if (!typed) e.preventDefault();
      if (e.target.closest('[class*="-i-x"]')) return;
      if (!typed && !here()) input.focus();
      if (!pop.visible()) open();
    });
    on(box, 'click', () => { if (!here()) input.focus(); });
    on(input, 'focus', () => { show(false); box.classList.add('k-focus'); });
    on(input, 'focusout', () => { clearTimeout(typing); box.classList.remove('k-focus'); show(!value.length); pop.close(); if (rows !== all) { rows = all; draw(); } left?.(); });
    on(input, 'input paste', search);
    on(input, 'keydown', (e) => {
      const shown = pop.visible();
      if (e.key === 'ArrowDown') { e.preventDefault(); if (shown) focus(at()?.nextElementSibling ?? ul.lastChild); else open(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown && at()?.previousElementSibling) focus(at().previousElementSibling); else pop.close(); }
      else if (e.key === 'Enter' && shown) { e.preventDefault(); if (at()) toggle(at()); }
      else if (e.key === 'Escape') { if (shown) e.preventDefault(); else { set([]); tell(); } pop.close(); }
      else if (/^(?:Backspace|Delete)$/.test(e.key) && !input.value) { set(value.slice(0, -1)); tell(); pop.close(); }
      else if (!/^(?:ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) search();
    });
    on(clear, 'click', () => { set([]); input.value = ''; tell(); input.focus(); });
    on(tags, 'click', (e) => { const x = e.target.closest('.k-chip .k-icon'); if (!x) return; e.preventDefault(); e.stopPropagation(); const n = [...tags.children].indexOf(x.closest('.k-chip')); set(value.filter((_, i) => i !== n)); tell(); pop.close(); });
    on(list, 'mousedown', (e) => e.preventDefault());
    on(ul, 'click', (e) => { const li = e.target.closest('li'); if (li) toggle(li); });
    draw(); show();
    return { value: () => value };
  }

  const MONTHS = 'January February March April May June July August September October November December'.split(' '), DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  const two = (n) => String(n).padStart(2, '0'), text = (d) => `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()}`, long = (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${two(d.getDate())}, ${d.getFullYear()}`;

  /** Days, months or years. Every cell carries its date with the months counted from 0: March 15 is data-value="2027/2/15". */
  function calendar(host, choose) {
    const arrow = (way, side) => `<span tabindex="-1" data-href="#" data-action="${way}" role="button" class="k-calendar-nav-${way} k-button k-button-md k-rounded-md k-button-flat k-button-flat-base k-icon-button" aria-label="${way === 'prev' ? 'Previous' : 'Next'}" aria-disabled="false">${icon(`caret-alt-${side}`, ' k-button-icon')}</span>`;
    const cal = make(`<div data-role="calendar" class="k-calendar k-calendar-md"><div class="k-header k-hstack">${arrow('prev', 'left')}<span tabindex="-1" data-href="#" data-action="nav-up" role="button" class="k-calendar-nav-fast k-button k-button-md k-rounded-md k-button-flat k-button-flat-base k-flex" aria-disabled="false"><span class="k-button-text"></span></span>${arrow('next', 'right')}</div><div class="k-calendar-view k-align-items-start k-justify-content-center k-hstack"></div><div class="k-calendar-footer"><button type="button" tabindex="-1" class="k-calendar-nav-today k-flex k-button k-button-md k-button-flat k-button-flat-primary k-rounded-md" role="link" title="${long(new Date())}"><span class="k-button-text">${long(new Date())}</span></button></div></div>`);
    host.append(cal);
    const area = cal.children[1], title = cal.querySelector('.k-calendar-nav-fast'), start = (y) => y - (y % 10);
    let now = new Date(), view = 0, table = null, moving = 0, value = null;
    const cell = (d, words, more = '', says = '') => `<td class="k-calendar-td${more}" role="gridcell"><span tabindex="-1" class="k-link " data-href="#" data-value="${d.getFullYear()}/${d.getMonth()}/${view ? 1 : d.getDate()}"${says}>${words}</span></td>`;
    function cells() {
      const y = now.getFullYear(), m = now.getMonth();
      if (view === 1) return [4, MONTHS.map((name, i) => cell(new Date(y, i, 1), name.slice(0, 3), '', ` aria-label="${name}"`))];
      if (view === 2) return [4, Array.from({ length: 12 }, (_, i) => cell(new Date(start(y) - 1 + i, 0, 1), start(y) - 1 + i, i % 11 ? '' : ' k-other-month'))];
      return [7, Array.from({ length: 42 }, (_, i) => { const d = new Date(y, m, 1 - new Date(y, m, 1).getDay() + i); return cell(d, d.getDate(), `${d.getMonth() === m ? '' : ' k-other-month'}${d.getDay() % 6 ? '' : ' k-weekend'}${+d === +value ? ' k-selected' : ''}`, ` title="${long(d)}"`); })];
    }
    /** The old month and the new one stand side by side while they slide. */
    function go(next, to = view) {
      const later = next > now, turned = to !== view; now = next; view = to;
      const [wide, all] = cells(), row = (list) => `<tr role="row" class="k-calendar-tr">${list}</tr>`, body = []; for (let i = 0; i < all.length; i += wide) body.push(row(all.slice(i, i + wide).join('')));
      const fresh = make(`<table tabindex="0" role="grid" class="k-calendar-table" cellspacing="0">${view ? '' : `<thead class="k-calendar-thead">${row(DAYS.map((d) => `<th scope="col" class="k-calendar-th" aria-label="${d}">${d.slice(0, 2)}</th>`).join(''))}</thead>`}<tbody class="k-calendar-tbody">${body.join('')}</tbody></table>`);
      title.firstChild.textContent = [`${MONTHS[now.getMonth()]} ${now.getFullYear()}`, now.getFullYear(), `${start(now.getFullYear())}-${start(now.getFullYear()) + 9}`][view];
      put(title, { title: `Navigate to ${['year', 'decade', 'century'][view]} view` }); area.className = `${area.className.replace(/ k-calendar-\w+view/, '')} k-calendar-${['month', 'year', 'decade'][view]}view`;
      const still = moving; clearTimeout(moving); moving = 0;
      if (table && !still) {
        const slide = make('<div style="position:relative;display:flex"></div>'); slide.append(...(later ? [table, fresh] : [fresh, table])); area.replaceChildren(slide);
        moving = setTimeout(() => { area.replaceChildren(fresh); moving = 0; }, turned ? 600 : 500);
      } else area.replaceChildren(fresh);
      table = fresh;
    }
    const step = (n) => { const d = new Date(now); if (view) d.setFullYear(d.getFullYear() + n * 10 ** (view - 1)); else { d.setDate(1); d.setMonth(d.getMonth() + n); } go(d); };
    on(cal, 'click', (e) => {
      const way = e.target.closest('[data-action]')?.dataset.action, td = e.target.closest('td');
      if (way) { e.preventDefault(); e.stopPropagation(); if (way === 'nav-up') { if (view < 2) go(now, view + 1); } else step(way === 'next' ? 1 : -1); return; }
      if (e.target.closest('.k-calendar-nav-today')) return choose(new Date(new Date().setHours(0, 0, 0, 0)));
      if (!td) return undefined;
      const day = new Date(...td.firstElementChild.dataset.value.split('/').map(Number));
      return view ? go(day, view - 1) : choose(day);
    });
    on(cal, 'mousedown', (e) => e.preventDefault());
    return { show: (d) => { value = d; view = 0; table = null; go(d ?? new Date()); } };
  }

  /** What is typed is only read on Enter or when the box is left. */
  function datePicker(input, { changed, left }) {
    const { id } = input, box = make('<span class="k-datepicker k-input cr-form-date k-input-solid k-input-md k-rounded-md"></span>');
    input.before(box); box.append(input); input.classList.add('k-input-inner');
    put(input, { 'data-role': 'datepicker', inputmode: 'text', type: 'text', role: 'combobox', 'aria-expanded': 'false', 'aria-haspopup': 'grid', 'aria-controls': `${id}_dateview`, autocomplete: 'off', 'aria-disabled': 'false', 'aria-readonly': 'false' });
    const button = make(`<button aria-label="select" tabindex="-1" class="k-input-button k-button k-icon-button k-button-md k-button-solid k-button-solid-base" type="button" role="button">${icon('calendar', ' k-button-icon')}</button>`); box.append(button);
    const view = make(`<div class="k-calendar-container" id="${id}_dateview"></div>`);
    let value = null, was = '', typing = false, cal = null;
    const pop = popup(view, box, { opens: () => { cal ??= calendar(view, (d) => { change(d); pop.close(); }); cal.show(value); input.setAttribute('aria-expanded', 'true'); }, closes: () => input.setAttribute('aria-expanded', 'false') });
    const parse = (t) => { const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(t) ?? /^\s*()(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(t); if (!m) return null; const [y, mo, d] = m[4] ? [m[2], m[3], m[4]] : [m[3], m[1], m[2]], out = new Date(+y, mo - 1, +d); return out.getMonth() === mo - 1 ? out : null; };
    function change(to) {
      const before = input.value, next = to instanceof Date ? to : parse(to), other = +next !== +value;
      value = next; input.value = next ? text(next) : to;
      if ((other && !typing) || input.value !== before) changed();
      if (other) was = input.value;
      typing = false;
    }
    on(button, 'mousedown', (e) => e.preventDefault());
    on(button, 'click', () => { if (pop.visible()) pop.close(); else pop.open(); if (document.activeElement !== input) input.focus(); });
    on(input, 'focus', () => box.classList.add('k-focus'));
    on(input, 'focusout', () => { pop.close(); if (input.value !== was) change(input.value); box.classList.remove('k-focus'); left?.(); });
    on(input, 'keydown', (e) => {
      if (!pop.visible() && e.key === 'Enter' && input.value !== was) change(input.value);
      else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); pop.open(); }
      else if (pop.visible()) { if (e.key === 'Escape') { e.preventDefault(); pop.close(); } } else typing = true;
    });
    return { value: () => value, text: () => (value ? text(value) : '') };
  }
  return { multiSelect, datePicker };
})();
