/**
 * Selectize 0.12.4 as far as Traffit uses it, rebuilt after its public source: the same boxes and classes, the search that listens to
 * keyup only, options drawn at most maxOptions at a time, "change" told through jQuery alone (no real event), and the two plugins:
 * infinite_scroll (ten more once the list is scrolled down) and Traffit's own one: a list that gets the focus forgets its answer and
 * takes it back when it loses the focus with nothing chosen, if that option is still known by then.
 */
export function selectize($) {
  const esc = (s) => `${s}`.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = (s) => `${s}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const PLUGINS = {
    infinite_scroll() {
      const start = this.settings.maxOptions, list = this.$dropdown_content;
      list.on('scroll', () => { if ((list.scrollTop() + list.innerHeight()) / list[0].scrollHeight > 0.85 && this.settings.maxOptions < this.total) { this.settings.maxOptions += 10; this.refreshOptions(); } });
      this.typed = () => { this.settings.maxOptions = start; this.refreshOptions(); };
    },
    traffit_plugin() {
      let kept = null;
      const all = $('<span id="clearAll" tabindex="-1" title="Clear" style="z-index:10;position:absolute;top:8px;right:25px;cursor:pointer;padding:0 5px;background-color:#fff">&times;</span>');
      this.$wrapper.append(all);
      const { onFocus, onBlur } = this;
      this.onFocus = () => { const v = this.getValue(); if (v) { kept = v; this.clear(); } onFocus.call(this); };
      this.onBlur = () => { if (!this.getValue()) this.setValue(kept); onBlur.call(this); };
      const show = () => all.toggle(!!this.$input.val()); show(); this.$input.on('change', show);
      this.$wrapper.on('click', '#clearAll', (e) => { e.preventDefault(); this.clear(); kept = null; this.$input.trigger('clearAllClicked'); });
    },
  };
  class Selectize {
    constructor(el, settings) {
      this.$input = $(el); el.selectize = this;
      this.settings = { maxOptions: 1000, plugins: [], ...settings };
      Object.assign(this, { options: {}, order: 0, items: [], loaded: {}, loading: 0, total: 0, lastValue: '', isFocused: false, isOpen: false, ignoreFocus: false, isInputHidden: false, ready: false });
      const s = this.settings, many = el.multiple, cls = el.className;
      s.mode = many ? 'multi' : 'single';
      for (const o of el.querySelectorAll('option')) if (o.value) this.addOption({ [s.valueField]: o.value, [s.labelField]: o.textContent });
      this.$wrapper = $('<div>').addClass(`selectize-control ${cls} ${s.mode} ${s.plugins.map((p) => `plugin-${p}`).join(' ')}`);
      this.$control = $('<div class="selectize-input items"></div>').appendTo(this.$wrapper);
      this.$control_input = $('<input type="text" autocomplete="off">').attr({ tabindex: '', placeholder: s.placeholder }).appendTo(this.$control);
      this.$dropdown = $('<div>').addClass(`selectize-dropdown ${s.mode} ${cls} ${s.plugins.map((p) => `plugin-${p}`).join(' ')}`).hide().appendTo(this.$wrapper);
      this.$dropdown_content = $('<div class="selectize-dropdown-content"></div>').appendTo(this.$dropdown);
      if (el.id) { this.$control_input.attr('id', `${el.id}-selectized`); $(`label[for="${el.id}"]`).attr('for', `${el.id}-selectized`); }
      let timer; const search = this.onSearchChange; this.onSearchChange = (v) => { clearTimeout(timer); timer = setTimeout(() => search.call(this, v), 300); };
      this.$dropdown.on('mouseenter', '[data-selectable]', (e) => this.setActive($(e.currentTarget)));
      this.$dropdown.on('mousedown click', '[data-selectable]', (e) => { e.preventDefault(); e.stopPropagation(); this.pick($(e.currentTarget)); });
      this.$control.on({ mousedown: (e) => { if (!this.isFocused) return void setTimeout(() => this.focus(), 0); if (e.target !== this.$control_input[0]) { if (!many) { if (this.isOpen) this.close(); else this.open(); } return false; } },
        click: (e) => { if (!this.isFocused) { this.focus(); e.preventDefault(); } } });
      this.$control_input.on({ mousedown: (e) => e.stopPropagation(), keydown: (e) => this.onKeyDown(e), keyup: () => this.onKeyUp(), focus: () => this.onFocus(), blur: () => this.onBlur() });
      $(document).on('mousedown', (e) => { if (!this.isFocused) return; if (e.target === this.$dropdown[0] || e.target.parentNode === this.$dropdown[0]) return false; if (!this.$control[0].contains(e.target)) this.blur(); });
      this.required = el.required;
      this.$input.empty().attr('tabindex', -1).hide().after(this.$wrapper);
      this.write(true); this.refresh(); this.$input.addClass('selectized'); this.ready = true;
      for (const p of s.plugins) PLUGINS[p].call(this);
      s.onInitialize?.call(this);
    }
    onKeyDown(e) {
      if (e.which === 13) { if (this.isOpen && this.$active?.length) { this.pick(this.$active); e.preventDefault(); } return; }
      if (e.which === 27) { if (this.isOpen) { e.preventDefault(); e.stopPropagation(); this.close(); } return; }
      if (e.which === 40 || e.which === 38) {
        if (e.which === 40 && !this.isOpen && this.hasOptions) this.open();
        else if (this.$active?.length) { const all = this.$dropdown.find('[data-selectable]'), next = all.eq(all.index(this.$active) + (e.which === 40 ? 1 : -1)); if (next.length) { this.setActive(next); next[0].scrollIntoView({ block: 'nearest' }); } }
        return void e.preventDefault();
      }
      if (e.which === 8 && !this.$control_input.val() && this.items.length) { e.preventDefault(); this.remove(this.items.at(-1)); this.settings.onDelete?.call(this); return; }
      if (e.which !== 9 && (this.full() || this.isInputHidden) && !e.ctrlKey) e.preventDefault();
    }
    onKeyUp() { const v = this.$control_input.val(); if (this.lastValue !== v) { this.lastValue = v; this.onSearchChange(v); this.refreshOptions(); this.typed?.(); } }
    onSearchChange(v) { if (!this.settings.load || Object.hasOwn(this.loaded, v)) return; this.loaded[v] = true; this.load(v); }
    load(v) {
      this.$wrapper.addClass(this.settings.loadingClass); this.loading++;
      this.settings.load.call(this, v, (list) => { this.loading--; if (list?.length) { list.forEach((o) => this.addOption(o)); this.refreshOptions(this.isFocused && !this.isInputHidden); } if (!this.loading) this.$wrapper.removeClass(this.settings.loadingClass); });
    }
    onFocus() { if (this.ignoreFocus) return; this.isFocused = true; this.showInput(); this.refreshOptions(true); this.refresh(); }
    onBlur() { if (!this.isFocused) return; this.isFocused = false; if (this.ignoreFocus) return; this.ignoreFocus = true; this.close(); this.setText(''); this.setActive(null); this.refresh(); this.ignoreFocus = false; }
    focus() { this.ignoreFocus = true; this.$control_input[0].focus(); setTimeout(() => { this.ignoreFocus = false; this.onFocus(); }, 0); }
    blur() { this.$control_input[0].blur(); this.onBlur(); }
    pick($o) { this.setText(''); this.addItem($o.attr('data-value')); }
    addOption(o) { const k = `${o[this.settings.valueField]}`; if (!Object.hasOwn(this.options, k)) this.options[k] = { ...o, $order: ++this.order }; }
    clearOptions() { this.loaded = {}; this.options = {}; this.clear(); }
    search(q) {
      const words = plain(q).split(/\s+/).filter(Boolean), field = this.settings.searchField;
      const hits = Object.entries(this.options).filter(([k]) => !(this.settings.hideSelected && this.items.includes(k))).map(([k, o]) => { const t = plain(o[field]); return { k, o, score: words.every((w) => t.includes(w)) ? words.reduce((n, w) => n + w.length / t.length + (t.startsWith(w) ? 0.5 : 0), 1) : 0 }; });
      return hits.filter((h) => h.score).sort((a, b) => b.score - a.score || a.o.$order - b.o.$order);
    }
    refreshOptions(open = true) {
      const q = this.$control_input.val().trim(), hits = this.search(q), s = this.settings, was = this.$active?.attr('data-value'); this.total = hits.length;
      const draw = s.render?.option ?? ((o) => `<div class="option">${esc(o[s.labelField])}</div>`), mark = q && new RegExp(`(${q.split(/\s+/).map((w) => w.replace(/[.?*+^$[\]\\(){}|-]/g, '\\$&')).join('|')})`, 'gi');
      this.$dropdown_content.empty().append(hits.slice(0, s.maxOptions).map(({ k, o }) => { const el = $(draw(o, esc)).attr({ 'data-selectable': '', 'data-value': k }); return mark ? el.html(el.html().replace(mark, '<span class="highlight">$1</span>')) : el; }));
      this.hasOptions = hits.length > 0;
      if (!this.hasOptions) { this.setActive(null); if (open && this.isOpen) this.close(); return; }
      const rows = this.$dropdown_content.children(), same = rows.filter((i, r) => r.getAttribute('data-value') === was);
      this.setActive(same.length ? same : rows.first()); if (open && !this.isOpen) this.open();
    }
    setActive($o) { this.$active?.removeClass('active'); this.$active = $o?.length ? $o.addClass('active') : null; }
    open() { if (this.isOpen || (this.settings.mode === 'multi' && this.full())) return; this.focus(); this.isOpen = true; this.refresh(); this.$dropdown.css({ width: this.$control.outerWidth(), top: this.$control.outerHeight(), left: 0, display: 'block' }); }
    close() { if (this.settings.mode === 'single' && this.items.length) { this.hideInput(); this.$control_input[0].blur(); } this.isOpen = false; this.$dropdown.hide(); this.setActive(null); this.refresh(); }
    hideInput() { this.setText(''); this.$control_input.css({ opacity: 0, position: 'absolute', left: -10000 }); this.isInputHidden = true; }
    showInput() { this.$control_input.css({ opacity: 1, position: 'relative', left: 0 }); this.isInputHidden = false; }
    setText(v) { if (this.$control_input.val() !== v) { this.$control_input.val(v); this.lastValue = v; } }
    full() { return this.settings.mode === 'single' && this.items.length > 0; }
    getValue() { return this.settings.mode === 'multi' ? this.items : this.items.join(','); }
    /** Several changes of one step are told once. */
    once(fn) { if (this.held) return fn(); this.held = true; this.changed = false; fn(); this.held = false; if (this.changed) this.tell(); }
    tell() { if (this.held) { this.changed = true; return; } this.settings.onChange?.call(this, this.$input.val()); this.$input.trigger('change'); }
    setValue(v, silent) { this.once(() => { this.clear(silent); this.addItem(v, silent); }); }
    addItem(v, silent) {
      this.once(() => {
        v = `${v}`; if (this.items.includes(v)) { if (this.settings.mode === 'single') this.close(); return; }
        if (!Object.hasOwn(this.options, v)) return;
        if (this.settings.mode === 'single') this.clear(silent);
        const o = this.options[v], s = this.settings, $item = $((s.render?.item ?? ((x) => `<div class="item">${esc(x[s.labelField])}</div>`))(o, esc)).attr('data-value', v);
        this.items.push(v); this.$control_input.before($item); this.refresh(); this.refreshOptions(this.isFocused && s.mode !== 'single'); if (this.full()) this.close();
        this.$control_input.removeAttr('placeholder'); this.write(silent);
      });
    }
    remove(v) { this.$control.children(`[data-value="${v}"]`).remove(); this.items = this.items.filter((x) => x !== v); if (!this.items.length) this.$control_input.attr('placeholder', this.settings.placeholder); this.refresh(); this.write(); }
    clear(silent) { if (!this.items.length) return; this.$control.children(':not(input)').remove(); this.items = []; this.$control_input.attr('placeholder', this.settings.placeholder); this.write(silent); this.refresh(); this.showInput(); }
    write(silent) { const s = this.settings; this.$input.html(this.items.map((v) => `<option value="${esc(v)}" selected="selected">${esc(this.options[v]?.[s.labelField] ?? '')}</option>`).join('') || (s.mode === 'multi' ? '' : '<option value="" selected="selected"></option>')); if (this.ready && !silent) this.tell(); }
    refresh() {
      const some = this.items.length > 0, full = this.full();
      if (this.required) { this.$control_input.prop('required', !some); this.$input.prop('required', some); }
      for (const [c, on] of Object.entries({ focus: this.isFocused, required: this.required, invalid: this.required && !some, full, 'not-full': !full, 'input-active': this.isFocused && !this.isInputHidden, 'dropdown-active': this.isOpen, 'has-options': Object.keys(this.options).length > 0, 'has-items': some })) this.$control.toggleClass(c, !!on);
    }
  }
  $.fn.selectize = function (settings) { return this.each(function () { new Selectize(this, settings); }); };
}
