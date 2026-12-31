/**
 * Hasanify — Calendar (shared)
 * ---------------------------------------------------------------------------
 * Reads and drives date pickers of any make. It goes by what is drawn (the
 * numbers 1 to 28 in a row, twelve months, a handful of years), not by the
 * class names of one library.
 *
 *   sameDate(text, { y, m, d })   does this text show that day (or month)?
 *                                 → true, false, or null when there is no date in it
 *   shows(box)                    is this a calendar?
 *   chosenIn(box)                 the chosen day of a calendar that is always open, in words
 *   watch(field)                  notice from now on which calendar opens for this box; end it with done()
 *   pick(field, date, options)    open it (or take the one that { opening: watch(field) } saw), go to the month, choose the day, close it
 *                                 → 'picked' · 'none' (nothing opened) · 'blocked' (that day can't be
 *                                   chosen) · 'far' (only with { quick }: too many clicks away) · 'lost'
 */
(() => {
  'use strict';
  const C = globalThis.HasanifyControls;
  const O = globalThis.HasanifyOptions;
  const { norm } = O;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();
  const attr = (el, name) => el.getAttribute?.(name) ?? '';

  // ═════════════════════════════════════════════════════════════════════════
  // 1. Dates in words and numbers
  // ═════════════════════════════════════════════════════════════════════════

  const kept = new Map(); // language → the names of its months
  /** January is "jan", "january", what the page's own language calls it, and what a calendar in another language does. */
  function monthNames(lang) {
    if (kept.has(lang)) return kept.get(lang);
    const out = O.MONTHS.map((m, i) => new Set([norm(m), norm(m).slice(0, 3), ...O.MONTHS_ABROAD[i]]));
    out[8].add('sept');
    for (const month of ['long', 'short']) for (const more of [{}, { day: 'numeric' }]) {
      try {
        const f = new Intl.DateTimeFormat(lang, { month, timeZone: 'UTC', ...more });
        out.forEach((set, i) => { const name = f.formatToParts(Date.UTC(2023, i, 15)).find((p) => p.type === 'month')?.value; if (name && !/^\d+$/.test(name)) set.add(norm(name)); });
      } catch { /* not a language */ }
    }
    kept.set(lang, out);
    return out;
  }
  /** Is the whole text the name of a month? → 1 to 12, or 0 */
  function monthOf(text) {
    const cjk = /^(\d{1,2})\s*[月월]$/.exec(String(text).trim());
    if (cjk) return Number(cjk[1]);
    const t = norm(text);
    return t ? monthNames(document.documentElement.lang || navigator.language).findIndex((s) => s.has(t)) + 1 : 0;
  }
  /** The first month named in a text. */
  function monthIn(text) {
    for (const word of norm(text).split(' ')) { const m = /^\d+$/.test(word) ? 0 : monthOf(word); if (m) return m; }
    return Number(/(\d{1,2})\s*[月월]/.exec(text)?.[1] ?? 0);
  }
  /** "March 2027", "Mar. 2027", "2027年3月", "03/2027" → { y, m }, 0 for what isn't there */
  function headline(text) {
    const y = Number(/(?:^|\D)((?:19|20|21)\d\d)(?!\d)/.exec(text)?.[1] ?? 0);
    const m = monthIn(text) || Number(/(?:19|20)\d\d\s?[-/.]\s?(\d{1,2})(?!\d)/.exec(text)?.[1] ?? /(?:^|\D)(\d{1,2})\s?[-/.]\s?(?:19|20)\d\d/.exec(text)?.[1] ?? 0);
    return { y, m: m <= 12 ? m : 0 };
  }

  function sameDate(text, { y, m, d }) {
    const t = String(text ?? '');
    if (!/\d/.test(t)) return null;
    const iso = /(?:^|\D)(\d{4})-(\d{2})(?:-(\d{2}))?(?!\d)/.exec(t);
    if (iso) return Number(iso[1]) === y && Number(iso[2]) === m && (!d || !iso[3] || Number(iso[3]) === d);
    const rest = (t.match(/\d+/g) ?? []).map(Number);
    const at = rest.indexOf(y) >= 0 ? rest.indexOf(y) : rest.length > 1 && !rest.some((n) => n > 1000) ? (rest.at(-1) === y % 100 ? rest.length - 1 : rest[0] === y % 100 && rest.length > 2 ? 0 : -1) : -1;
    if (at < 0) return rest.length > 1 || rest.some((n) => n > 1000) ? false : null;
    rest.splice(at, 1);
    const named = monthIn(t);
    if (named) return named === m && (!d || !rest.length || rest.includes(d));
    if (!rest.length) return true; // only the year is asked
    const i = rest.indexOf(m);
    if (i < 0) return false;
    rest.splice(i, 1);
    return !d || !rest.length || rest.includes(d);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. What does a calendar show?
  // ═════════════════════════════════════════════════════════════════════════

  const own = (n) => [...n.childNodes].filter((c) => c.nodeType === Node.TEXT_NODE).map((c) => c.data).join(' ').replace(/\s+/g, ' ').trim();
  const NO_CELL = 'option, th, script, style, [role="columnheader"], [role="rowheader"], [class*="week-num" i], [class*="weeknum" i], [class*="week_num" i], .cw';

  /** Neighbours that count up by one from `first`: the cells of a grid, without the days of the months around it. */
  function runs(list, first, least) {
    const out = [];
    let run = [];
    const end = () => { if (run.length >= least) out.push(run.map(([n]) => n)); };
    for (const [n, v] of list) {
      if (run.length && v === run.at(-1)[1] + 1) { run.push([n, v]); continue; }
      end();
      run = first == null || v === first ? [[n, v]] : [];
    }
    end();
    return out;
  }
  const around = (cells) => { let n = C.parentOf(cells[0]); while (n && !(C.contains(n, cells.at(-1)) && C.contains(n, cells[cells.length >> 1]))) n = C.parentOf(n); return n; };

  /** The date a cell carries for itself: title="2027-03-15", aria-label="Monday, March 15th, 2027", data-date="1804982400000". */
  function dateOn(cell, grid) {
    for (let n = cell, i = 0; n && n !== grid && i < 3; n = C.parentOf(n), i++) {
      for (const a of ['data-date', 'data-day', 'datetime', 'data-value', 'title', 'aria-label', 'data-timestamp']) {
        if (a === 'data-value' && n.matches('.k-link, .k-calendar-td')) continue; // Kendo counts its months from 0 there; the title has the date in words
        const v = attr(n, a);
        if (/^\d{11,14}$/.test(v)) { const d = new Date(Number(v)); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }
        const at = v.length > 7 && /\d{4}/.test(v) ? headline(v) : null;
        if (at?.y && at.m) return at;
      }
    }
    return null;
  }

  /** What stands around a grid, up to the next one: its title, its lists of months and years, its arrows. */
  function headOf(grid, box, others) {
    let best = { y: 0, m: 0, root: grid };
    for (let n = grid, i = 0; n && i < 8; n = C.parentOf(n), i++) {
      if (others.some((o) => o !== grid && C.contains(n, o))) break;
      const parts = C.collect('*', n).filter((x) => !C.contains(grid, x) && C.rendered(x)).map((x) => (x.localName === 'select' ? x.selectedOptions[0]?.textContent ?? '' : x.localName === 'input' ? x.value : x.localName === 'option' ? '' : own(x))).filter((t) => t && t.length < 40);
      const at = headline(parts.join(' '));
      if (at.y >= best.y && (at.y || at.m)) best = { ...at, root: n };
      if ((at.y && at.m) || n === box) break;
    }
    return { ...best, root: best.root === grid ? box : best.root };
  }

  /** → [{ view: 'days' | 'months' | 'years', y, m, cells, grid, root }], best view first (a list of years may hang open over the days); empty when this is no calendar */
  function read(box) {
    const leaves = C.collect('*', box).filter((n) => { const t = own(n); return t && t.length <= 14 && !C.closest(n, NO_CELL) && C.rendered(n); });
    const days = runs(leaves.map((n) => [n, /^\d{1,2}$/.test(own(n)) ? Number(own(n)) : -1]).filter(([, v]) => v > 0), 1, 28).map((r) => r.slice(0, 31));
    const months = days.length ? [] : runs(leaves.map((n) => [n, monthOf(own(n))]).filter(([, v]) => v > 0), 1, 12);
    const dated = leaves.map((n) => [n, /^(?:1[89]|2[01])\d\d$/.test(own(n)) ? Number(own(n)) : -1]).filter(([, v]) => v > 0);
    const years = months.length ? [] : [...runs(dated, null, 6), ...runs(dated.reverse(), null, 6)]; // some lists begin with the last year
    const make = (view) => (cells, _, all) => {
      const grid = around(cells), grids = all.map(around), own15 = view === 'days' ? dateOn(cells[14], grid) : null;
      const head = headOf(grid, box, grids);
      return { view, cells, grid, box, ...head, ...(own15 ?? {}), slides: !!own15 && !!head.m && head.m !== own15.m && !!C.closest(grid, '.k-calendar') };
    };
    return [...days.map(make('days')), ...months.map(make('months')), ...years.map(make('years'))];
  }
  const shows = (box) => read(box).length > 0;

  const CHOSEN = '[aria-selected="true"], [aria-pressed="true"], [aria-current="date"][data-selected], [data-selected]:not([data-selected="false"]), [class~="selected"], [class*="--selected" i], [class*="-selected" i]';
  function chosenIn(box) {
    for (const cal of read(box)) {
      const cell = cal.cells.find((c) => { for (let n = c, i = 0; n && n !== cal.grid && i < 3; n = C.parentOf(n), i++) if (n.matches(CHOSEN)) return true; return false; });
      if (cell && cal.view === 'days' && cal.y && cal.m) return `${O.MONTHS[cal.m - 1]} ${own(cell)}, ${cal.y}`;
    }
    return '';
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Finding the one that opens
  // ═════════════════════════════════════════════════════════════════════════

  /** Watches the page while a field is pressed. */
  class Opening {
    constructor(field) {
      this.field = field;
      this.fresh = new Set();
      this.watch = new MutationObserver((list) => { for (const m of list) { if (m.type === 'attributes') this.fresh.add(m.target); else for (const n of m.addedNodes) if (n.nodeType === Node.ELEMENT_NODE) this.fresh.add(n); } });
      for (const root of new Set([document, field.el.getRootNode()])) this.watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'open', 'data-state', 'data-open'] });
      this.box = null;
    }
    /** The calendars on the screen now that belong to this field. */
    look() {
      const { el, inline } = this.field;
      if (inline) return read(this.box = el);
      if (this.box?.isConnected && C.rendered(this.box)) { const seen = read(this.box); if (seen.length) return seen; }
      const named = ['aria-controls', 'aria-owns'].flatMap((a) => attr(el, a).split(/\s+/)).filter(Boolean).map((id) => document.getElementById(id));
      const news = [...this.fresh].flatMap((n) => (n.isConnected && C.contains(n, el) ? [...n.children].filter((c) => !C.contains(c, el)) : [n]));
      const boxes = [...named, ...news].filter((n) => n?.isConnected && n !== el && !n.matches('body, html, [data-hasanify-ignore] *') && !C.contains(n, el) && C.rendered(n));
      const outer = boxes.filter((n) => !boxes.some((o) => o !== n && o.contains(n)));
      for (const n of outer) {
        if (n.getElementsByTagName('*').length > 4000) continue;
        if (shows(n)) return read(this.box = windowOf(n, el));
      }
      // Drawn again piece by piece: the calendar is the block around what changed.
      for (const n of outer) for (let p = C.parentOf(n), i = 0; p && i < 4 && !C.contains(p, el) && p.localName !== 'body'; p = C.parentOf(p), i++) if (shows(p)) return read(this.box = windowOf(p, el));
      this.box = null;
      return [];
    }
    async wait(ms) { for (const end = now() + ms; ;) { const seen = this.look(); if (seen.length || now() > end) return seen; await sleep(25); C.step(); } }
    async open() {
      const { el, inline } = this.field;
      if (inline || this.look().length) return this.look();
      const shell = C.shellOf(this.field), typed = el.localName === 'input';
      const icon = () => [...new Set([shell, C.parentOf(shell)])].filter(Boolean).flatMap((s) => [...s.querySelectorAll('button, [role="button"], [class*="calendar" i], [class*="addon" i], [class*="trigger" i], [class*="icon" i]')].map((n) => [n, s === shell]))
        .find(([n, own]) => n !== el && !C.contains(n, el) && C.visible(n) && opensCalendar(n, own))?.[0];
      const ways = [
        () => { if (typed) C.enter(el); C.press(el); return 220; },
        () => { const n = icon(); if (!n) return 0; C.press(n); return 260; },
        () => { if (!typed || !el.readOnly) return 0; C.tap(el, 'ArrowDown'); return 160; },
      ];
      for (const way of ways) { const ms = way(); const seen = ms ? await this.wait(ms) : []; if (seen.length) { await this.settled(); return this.look(); } }
      return [];
    }
    /** Pop-ups are drawn in steps: wait until two looks in a row are the same. */
    async settled(ms = 400) { for (let last = '', end = now() + ms; now() < end;) { const sig = signature(this.look()); if (sig && sig === last) return; last = sig; await sleep(30); } }
    done() { this.watch.disconnect(); }
  }
  const SAYS_CALENDAR = /calend[ae]r|calendrier|kalender|date[\s_-]?(?:picker|btn|button|icon|trigger|toggle)|\b(?:choose|pick|select|open|show|change|enter)\b[\w\s]{0,14}\bdate\b|datum[\w\s]{0,6}wählen|\bchoisir (?:une |la )?date|\b(?:elegir|seleccionar) (?:una |la )?fecha|\bscegli (?:una |la )?data|\bkies (?:een )?datum/iu;
  const SOMETHING_ELSE = /clear(?!fix)|close(?!d)|cancel|remove|delete|trash|\badd\b|info|help|tooltip|reset|copy|edit|[×✕✖?]/i;
  /** Is this the little button that opens the calendar of a box? `own`: it stands in the box of the field itself. An icon without a word counts there only. */
  function opensCalendar(n, own) {
    const says = C.saidBy(n), looks = [n, ...n.querySelectorAll('*')].slice(0, 6).map((x) => `${attr(x, 'class')} ${attr(x, 'data-testid')} ${attr(x, 'data-icon')}`).join(' ');
    if (!C.isHarmless(n) || attr(n, 'type') === 'submit' || SOMETHING_ELSE.test(`${says} ${looks}`)) return false;
    if (SAYS_CALENDAR.test(says)) return true;
    if (/[a-z]{2}/i.test(says)) return false; // says something else
    return SAYS_CALENDAR.test(looks) || (own && (/^(?:dialog|grid|true)$/.test(attr(n, 'aria-haspopup')) || /addon|trigger|toggle|icon|suffix|append/i.test(looks)));
  }
  const signature = (list) => list.map((c) => `${c.view} ${c.y}-${c.m} ${c.view === 'years' ? own(c.cells[0]) : ''}`).join('|');

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Getting to the right month
  // ═════════════════════════════════════════════════════════════════════════

  const BACK = /prev|back(?!drop|ground)|earlier|left|vorig|zur(?:ü|ue?)ck|pr[ée]c[ée]d|anterior|indietro|[«‹<←◀❮]/i, ON = /next|forward|later|right|n(?:ä|ae?)chst|weiter|suivant|siguiente|pr[óo]xim|seguinte|successiv|volgende|[»›>→▶❯]/i;
  const YEARS = /year|super|double|decade|jahr|ann[ée]e|a[ñn]o\b|[«»]/i;
  const OFF = /(?:^|[\s_-])disabled?(?:$|[\s_-])/i;
  /** The arrow or the cell, or the button or table cell it is drawn in, can't be used. */
  function disabled(n) {
    for (let x = n, i = 0; x && i < 3; x = C.parentOf(x), i++) {
      if (x.matches(':disabled, [aria-disabled="true"], [data-disabled]:not([data-disabled="false"])') || OFF.test(attr(x, 'class'))) return true;
      if (x.matches('td, th, [role="gridcell"], tr, table')) break;
    }
    return false;
  }
  /** Everything a button says about itself, its icon included. */
  function tells(n) {
    const icons = [...n.querySelectorAll('*')].slice(0, 6).map((x) => `${attr(x, 'class')} ${attr(x, 'data-testid')} ${attr(x, 'aria-label')} ${attr(x, 'data-icon')}`).join(' ');
    return ['aria-label', 'title', 'class', 'data-part', 'data-action', 'data-handler', 'data-testid', 'slot', 'name', 'id'].map((a) => attr(n, a)).concat(C.oneLine(n.textContent).slice(0, 24), icons).join(' ');
  }
  const outside = (cal, selector) => C.collect(selector, cal.root).filter((n) => !C.contains(cal.grid, n) && C.rendered(n));

  /** The arrows next to this month, else those of the whole calendar (they often stand beside the months, not in them). */
  function arrows(cal, forward) {
    const near = arrowsIn(cal, forward);
    return near.step || cal.root === cal.box ? near : arrowsIn({ ...cal, root: cal.box }, forward);
  }
  function arrowsIn(cal, forward) {
    const all = outside(cal, 'button, a, [role="button"], th, span, div, i, [data-action], [data-handler]').filter((n) => { const t = C.oneLine(n.textContent); return t.length <= 24 && !/\d/.test(t) && !monthOf(t) && !n.querySelector('select, input'); });
    const said = all.map((n) => [n, tells(n)]).filter(([, t]) => (forward ? ON.test(t) && !BACK.test(t.replace(ON, '')) : BACK.test(t) && !ON.test(t.replace(BACK, ''))));
    const real = said.filter(([n]) => n.matches('button, a, [role="button"], th, [data-action], [data-handler]')), list = real.length ? real : said;
    const inner = list.filter(([n]) => !list.some(([x]) => x !== n && n.contains(x)));
    const free = inner.filter(([n]) => !disabled(n)).map(([n, t]) => ({ n, years: YEARS.test(t) }));
    const plain = free.find((x) => !x.years);
    return { step: (plain ?? free[0])?.n, leap: plain ? free.find((x) => x.years)?.n : cal.view === 'days' && free.length > 1 ? free[0]?.n : null };
  }

  const yearOf = (o) => Number(/(?:19|20|21)\d\d/.exec(`${o.textContent} ${o.value}`)?.[0] ?? 0);
  function choose(select, option) {
    C.enter(select);
    select.value = option.value;
    option.selected = true;
    C.fire(select, new Event('input', { bubbles: true, composed: true }));
    C.fire(select, new Event('change', { bubbles: true }));
  }

  /** Ways towards the date, the best first: [name, action, clicks still needed]. */
  function waysTo(cal, date) {
    const out = [], away = cal.view === 'days' ? (date.y - cal.y) * 12 + (date.m - cal.m) : date.y - cal.y;
    const selects = outside(cal, 'select').filter((s) => !s.disabled);
    const years = selects.find((s) => [...s.options].filter(yearOf).length > 1 && [...s.options].every((o) => yearOf(o) || !o.value));
    const months = selects.find((s) => s !== years && s.options.length >= 2 && [...s.options].every((o) => monthOf(o.textContent) || /^\d{1,2}$/.test(o.textContent.trim())));
    if (years && date.y !== cal.y) {
      const list = [...years.options].filter(yearOf).sort((a, b) => Math.abs(yearOf(a) - date.y) - Math.abs(yearOf(b) - date.y));
      if (list[0] && !list[0].selected) out.push(['year list', () => choose(years, list[0]), 1]);
    }
    const box = outside(cal, 'input').find((i) => /^(?:19|20|21)\d\d$/.test(i.value) && !i.readOnly && !i.disabled);
    if (box && date.y !== cal.y) out.push(['year box', () => { C.enter(box); C.type(box, String(date.y)); C.tap(box, 'Enter'); C.leave(box); }, 1]);
    if (months && cal.view === 'days' && date.m !== cal.m) {
      const o = [...months.options].find((x) => (monthOf(x.textContent) || Number(x.textContent.trim())) === date.m);
      if (o) out.push(['month list', () => choose(months, o), 1]);
    }
    const { step, leap } = arrows(cal, away > 0);
    const title = outside(cal, 'button, a, [role="button"], th, [data-action], [data-part], div, span').filter((n) => !disabled(n)).filter((n) => { const t = C.oneLine(n.textContent); return (t.length < 40 && cal.y && t.includes(String(cal.y))) || /switch to year|choose (?:month|year)|year view/i.test(attr(n, 'aria-label')); })
      .filter((n) => n.matches('button, a, [role="button"], [data-action]') || /switch|title|label|caption|current/i.test(attr(n, 'class')) && getComputedStyle(n).cursor === 'pointer')
      .sort((a, b) => a.textContent.length - b.textContent.length)[0];
    const up = title && cal.view !== 'years' ? ['title', () => C.press(title), 4] : null;
    const steps = Math.abs(cal.view === 'days' ? away : cal.view === 'years' ? 1 : away);
    if (cal.view === 'days') {
      if (up && steps > 10) out.push(up);
      if (leap && steps >= 12) out.push(['leap', () => C.press(leap), Math.floor(steps / 12) + (steps % 12)]);
      if (step) out.push(['step', () => C.press(step), steps]);
    } else {
      if (up && steps > 4) out.push(up);
      if (step) out.push(['step', () => C.press(step), steps]);
    }
    if (up && !out.includes(up)) out.push(up);
    return out;
  }

  /** The element of a cell that takes the click: the button or table cell around the number, unless it holds the others too. */
  function cellOf(n, cal) {
    const outer = C.closest(n, 'button, a, [role="button"], [role="gridcell"], [role="option"], td');
    return outer && !cal.cells.some((c) => c !== n && C.contains(outer, c)) ? outer : n;
  }

  /** Go there and choose. → 'picked' | 'blocked' | 'far' | 'lost' */
  async function choosing(opening, date, { quick, longest }) {
    const dead = new Set(), end = now() + longest;
    const moved = async (sig, ms = 420) => { for (const till = now() + ms; now() < till;) { await sleep(12); const s = signature(opening.look()); if (s !== sig) return true; } return false; };
    let chosen = false, slides = 0;
    for (let i = 0; i < 500 && now() < end; i++) {
      C.step();
      const list = opening.look();
      if (!list.length) return chosen ? 'picked' : 'lost';
      const sig = signature(list);
      // Kendo slides from month to month: the title may already be another one than the days below it.
      if (list[0].view === 'days' && list[0].y && list[0].m && list[0].cells.length >= 28 && (list[0].slides || list[0].cells.length !== new Date(list[0].y, list[0].m, 0).getDate()) && ++slides < 25) { await sleep(40); continue; }
      slides = 0;
      const here = list.find((c) => c.view === 'days' && c.y === date.y && c.m === date.m);
      if (here) {
        const cell = here.cells[(date.d || 1) - 1];
        if (!cell || disabled(cell)) return 'blocked';
        C.press(cellOf(cell, here));
        return 'picked';
      }
      const hangs = list[0].view === 'days' && list[0].y !== date.y && !dead.has('year') && list.find((c) => c.view === 'years'); // a list of some years, opened by the title (react-datepicker)
      const cal = hangs || list[0];
      if (cal.view === 'months' && cal.y === date.y) {
        const cell = cal.cells[date.m - 1];
        if (disabled(cell)) return 'blocked';
        if (chosen === 'month') return 'picked'; // it stays open, and nothing smaller follows
        C.press(cellOf(cell, cal));
        chosen = 'month';
        await moved(sig, 260);
        continue;
      }
      if (cal.view === 'years') {
        const away = (c) => Math.abs(Number(own(c)) - date.y), near = cal.cells.reduce((a, c) => (away(c) < away(a) ? c : a));
        const cell = !away(near) || (hangs && away(near) < Math.abs(list[0].y - date.y)) ? near : null;
        if (cell) { if (disabled(cell)) return 'blocked'; if (dead.has('year')) return chosen ? 'picked' : 'lost'; C.press(cellOf(cell, cal)); chosen = 'year'; if (!(await moved(sig))) dead.add('year'); continue; }
        cal.y = Number(own(cal.cells[0])) > date.y ? date.y + 1 : date.y - 1; // which way
      }
      if (!cal.y) return 'lost';
      const way = waysTo(cal, date).find(([name]) => !dead.has(`${cal.view} ${name}`));
      if (!way) return 'lost';
      if (quick && i === 0 && way[2] > 30) return 'far';
      way[1]();
      if (!(await moved(sig))) dead.add(`${cal.view} ${way[0]}`);
      else if (way[0] === 'title') await opening.settled(300);
    }
    return 'lost';
  }

  /** A place next to the field that is nobody's button: pressing it is "clicking somewhere else". */
  function elsewhere(field) {
    let n = C.parentOf(C.shellOf(field));
    while (n && (C.closest(n, 'label') || C.closest(n, 'button, a, [role="button"]')) && n.localName !== 'body') n = C.parentOf(n);
    return n ?? document.body;
  }

  async function pick(field, date, { quick = false, longest = 9000, opening = new Opening(field) } = {}) {
    const { el } = field;
    const has = () => sameDate(C.read(field), date) === true;
    try {
      if (!(await opening.open()).length) return 'none';
      let out = await choosing(opening, date, { quick, longest });
      // Some calendars only close when a day is chosen, and until then nothing typed counts (Cornerstone).
      if (out === 'far') { await shut(opening, field); if (opening.look().length) out = await choosing(opening, date, { longest: Math.max(longest, 15000) }); }
      if (out === 'picked') for (let i = 0; i < 20 && !has(); i++) {
        await sleep(25);
        const button = i === 5 && opening.look().length ? C.buttons(opening.box).find((b) => C.visible(b) && C.KEEP.test(C.oneLine(C.textIn(b, { max: 30 }))) && C.isHarmless(b)) : null;
        if (button) C.press(button);
      }
      return out;
    } finally {
      if (!field.inline) await shut(opening, field);
      opening.done();
      if (el.isConnected && el.localName === 'input') C.leave(el);
    }
  }
  /** The calendar's own window: what floats over the page around these days, with its arrows. One that holds the date box as well is the window of the form: its "Apply" sends the application. */
  function windowOf(days, el) {
    let out = days;
    for (let n = days; n && !n.matches('body, html') && !C.contains(n, el); n = C.parentOf(n)) if (n.matches('[role="dialog"], dialog') || /absolute|fixed/.test(getComputedStyle(n).position)) out = n;
    return out;
  }
  /** Close what is still open, without closing a window around the form. */
  async function shut(opening, field) {
    const open = () => opening.look().length > 0;
    for (let i = 0; i < 4 && open(); i++) await sleep(30); // most close by themselves
    if (!open() || C.takenOver()) return; // the applicant uses it, or their press somewhere else closes it
    if (!C.closest(field.el, '[role="dialog"], [aria-modal="true"], dialog') || opening.box?.closest('[role="dialog"]')) C.tap(field.el.getRootNode().activeElement ?? field.el, 'Escape');
    for (let i = 0; i < 4 && open(); i++) await sleep(30);
    if (open()) { C.press(elsewhere(field)); await sleep(60); }
  }

  globalThis.HasanifyCalendar = Object.freeze({ sameDate, shows, read, chosenIn, watch: (field) => new Opening(field), pick, monthOf });
})();
