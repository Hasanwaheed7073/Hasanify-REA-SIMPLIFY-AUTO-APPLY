/**
 * Hasanify — Controls (shared)
 * ---------------------------------------------------------------------------
 * Knows how form controls are built, labelled and operated, and nothing about
 * the applicant.
 *
 *   scan()                 every question on the page, in reading order
 *   describe(field)        the words around it (input of HasanifyQuestions.plan)
 *   optionsOf(field)       choices that are readable without opening anything
 *   read(field)            what it holds now, as the applicant sees it ('' = empty)
 *   fillText / fillSelect / choose / openMenu / attach   operate it like a person would
 *
 * A field is { el, kind, members?, parts?, container?, rich? }. Kinds:
 *   text · textarea · select · radio · checkbox · checkbox-group · file
 *   combobox   a text box with a list      listbox   a button with a list
 *   date       two or three boxes (month, day, year) that make one date
 *
 * Job boards draw most controls themselves, so nothing here relies on one
 * library's class names alone: a control is recognised by its role, by how it
 * is wired (aria-controls, <label>), or by what it shows ("Select…"), and every
 * action is checked afterwards by reading the control back.
 */
(() => {
  'use strict';
  const { norm, isPlaceholder, polarity, MONTHS, PRESENT } = globalThis.HasanifyOptions;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();

  // ═════════════════════════════════════════════════════════════════════════
  // 1. The page: shadow roots, visibility, text
  // ═════════════════════════════════════════════════════════════════════════

  /** Shadow root of an element, closed ones included (extensions may look inside). */
  function shadowOf(el) {
    if (el.shadowRoot) return el.shadowRoot;
    if (!el.localName?.includes('-')) return null;
    try { return globalThis.chrome?.dom?.openOrClosedShadowRoot?.(el) ?? null; } catch { return null; }
  }
  const hostOf = (n) => { const r = n.getRootNode?.(); return r instanceof ShadowRoot ? r.host : null; };
  const parentOf = (n) => n.parentElement ?? hostOf(n);
  function closest(el, selector) {
    for (let n = el; n; n = hostOf(n)) { const hit = n.closest?.(selector); if (hit) return hit; }
    return null;
  }
  function contains(outer, inner) {
    if (outer.contains(inner)) return true;
    for (let n = hostOf(inner); n; n = hostOf(n)) if (outer.contains(n)) return true;
    return false;
  }
  /** In the element's own shadow root, else in the ones around it, else in the page. */
  function byId(el, id) {
    for (let n = el; n; n = hostOf(n)) { const hit = n.getRootNode().getElementById?.(id); if (hit) return hit; }
    return document.getElementById(id);
  }
  const refs = (el, name) => (el.getAttribute(name) ?? '').split(/\s+/).filter(Boolean).map((id) => byId(el, id)).filter(Boolean);
  const attr = (el, name) => el.getAttribute(name) ?? '';

  /** Children as they are drawn: shadow content instead of the host's own, slotted nodes in their slot. */
  function childrenOf(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return node.childNodes;
    const shadow = shadowOf(node);
    if (shadow) return shadow.childNodes;
    if (node.localName === 'slot') { const given = node.assignedNodes(); if (given.length) return given; }
    return node.childNodes;
  }

  const shadowRoots = new Set();
  /** querySelectorAll over the page and every shadow root, in document order. */
  function collect(selector, root = document, out = []) {
    const all = [...root.querySelectorAll('*')];
    if (!all.some(shadowOf)) { for (const el of root.querySelectorAll(selector)) out.push(el); return out; }
    for (const el of all) {
      if (el.matches(selector)) out.push(el);
      const inner = shadowOf(el);
      if (inner) { shadowRoots.add(inner); collect(selector, inner, out); }
    }
    return out;
  }

  // ── Buttons ──
  // Web components are often a button without saying so (<ukg-button>), or keep the
  // real one in their shadow while its words stay outside (<spl-button>).
  const BUTTON = 'button, [role="button"], a, input[type="button"], input[type="submit"]';
  const isButton = (n) => n.nodeType === Node.ELEMENT_NODE && (n.matches(BUTTON) || /-(?:button|btn)$/.test(n.localName));
  /** The button an event went to. */
  const buttonOf = (e) => (e.composedPath?.() ?? [e.target]).find((n) => n.nodeType === Node.ELEMENT_NODE && isButton(n)) ?? null;
  const buttons = (root) => collect('*', root).filter((n) => isButton(n) && (n.matches(BUTTON) || !(n.querySelector(BUTTON) || shadowOf(n)?.querySelector(BUTTON))));

  /** Everything a button says: its words, and what its icon is called. */
  const saidBy = (b) => [...new Set([textIn(b, { max: 80 }), attr(b, 'aria-label'), b.title, b.localName === 'input' ? b.value : ''].map(oneLine).filter(Boolean))].join(' ');
  /** It sends, deletes, gives consent, signs out or pays: that is for the applicant alone, wherever the button stands. */
  const HARM = /\b(?:submit|send|delete|remove|withdraw|discard|trash|erase|accept all|agree|log ?(?:out|off)|sign ?(?:out|off)|unsubscribe|pay|purchase|absenden|abschicken|bewerben|löschen|entfernen|verwerfen|zurückziehen|abmelden|envoyer|postuler|supprimer|retirer|déconnexion|enviar|postular|eliminar|borrar|quitar|retirar|cerrar sesión|excluir|remover|candidatar|sair|inviare?|candidati|eliminare?|elimina|rimuovi|ritira|esci|verzenden|versturen|solliciteren|verwijder(?:en)?|intrekken|uitloggen)\b/iu;
  const isHarmless = (b) => !HARM.test(saidBy(b));

  const rendered = (el) => el.isConnected && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }) : el.getClientRects().length > 0);
  /** Drawn with a size a person could point at. */
  const visible = (el) => { if (!rendered(el)) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };

  // ── What can be seen ──
  // A box nobody can see is a trap for robots ("leave this empty"), or it takes what the applicant doesn't know they give.
  // Unseen is what is transparent, cut off, too small, out of reach, covered, or written in the colour of its own ground. What
  // only has to be scrolled to can be seen, and so can a control that is laid invisibly behind a drawn one.

  const LEAST = 5; // pixels, both ways
  const area = (left, top, right, bottom) => ({ left, top, right, bottom });
  const overlap = (a, b) => area(Math.max(a.left, b.left), Math.max(a.top, b.top), Math.min(a.right, b.right), Math.min(a.bottom, b.bottom));
  const hasRoom = (a) => a.right - a.left >= LEAST && a.bottom - a.top >= LEAST;
  const isWindow = (n) => (n.localName === 'dialog' || n.hasAttribute('popover')) && n.matches(':modal, :popover-open'); // drawn over everything, whatever it stands in
  /** These hold even what is fixed to the window. */
  const isMoved = (cs) => [cs.transform, cs.translate, cs.scale, cs.rotate, cs.perspective, cs.filter, cs.backdropFilter].some((v) => v && v !== 'none') || /transform|perspective|filter|paint|layout|strict|content/.test(`${cs.willChange} ${cs.contain}`);

  /** What can be reached by scrolling the page. Sideways nobody goes farther than a page. */
  function pageArea() {
    const root = document.documentElement, body = document.body ?? root, page = document.scrollingElement ?? root, all = body.getBoundingClientRect();
    const shown = page.clientWidth, whole = /hidden|clip/.test(getComputedStyle(root).overflowX + getComputedStyle(body).overflowX) ? shown : Math.min(page.scrollWidth, shown + Math.max(shown, 1600));
    const left = getComputedStyle(body).direction === 'rtl' ? shown - whole : 0;
    const flow = area(left - scrollX, Math.min(-scrollY, all.top), left + whole - scrollX, Math.max(page.scrollHeight - scrollY, all.top + Math.max(all.height, body.scrollHeight)));
    return { dim: 1, flow, absolute: flow, fixed: area(0, 0, shown, innerHeight) };
  }

  /** What `clip` and `clip-path` leave of a box, for the shapes that are in use. */
  function cutOf(cs, r) {
    const [, shape, says] = /^(rect|inset|circle|ellipse|polygon)\((.*)\)/.exec(cs.clipPath !== 'none' ? cs.clipPath : /absolute|fixed/.test(cs.position) ? cs.clip : '') ?? [];
    if (!shape) return null;
    const px = (v, whole, otherwise = 0) => { const n = parseFloat(v); return Number.isNaN(n) ? otherwise : /%$/.test(v) ? (n * whole) / 100 : n; };
    const { width: w, height: h } = r;
    if (shape === 'rect') { const [t, e, b, s] = says.split(/[\s,]+/); return area(r.left + px(s, w), r.top + px(t, h), r.left + px(e, w, w), r.top + px(b, h, h)); }
    if (shape === 'inset') { const [t, e = t, b = t, s = e] = says.split(/\s*round\b/)[0].split(/\s+/); return area(r.left + px(s, w), r.top + px(t, h), r.right - px(e, w), r.bottom - px(b, h)); }
    if (shape === 'polygon') {
      const points = says.split(',').map((p) => p.trim().split(/\s+/).slice(-2)), xs = points.map(([x]) => r.left + px(x, w)), ys = points.map(([, y]) => r.top + px(y, h));
      return area(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    }
    return px(says.split(/\s*\bat\b/)[0], Math.max(w, h), LEAST) * 2 < LEAST ? area(0, 0, 0, 0) : null;
  }

  /** How much of its content a box lets through. What it cuts off is gone; what it scrolls can be reached, as long as the box itself can be seen. */
  function through(n, cs, r, own) {
    const how = [cs.overflowX, cs.overflowY];
    if (how.every((x) => x === 'visible') || /^(?:inline|contents)$/.test(cs.display)) return own;
    const scale = [r.width / (n.offsetWidth || r.width || 1), r.height / (n.offsetHeight || r.height || 1)], isSeen = hasRoom(overlap(r, own));
    const along = (i, from, to, start, shown, offset, whole, back) => {
      if (how[i] === 'visible') return [from, to];
      const at = start * scale[i] + (i ? r.top : r.left), end = at + shown * scale[i];
      if (/auto|scroll/.test(how[i])) { const first = (back ? end - whole * scale[i] : at) - offset * scale[i]; return isSeen ? [first, first + whole * scale[i]] : [0, 0]; }
      // As tall as the window: a page that moves its content by itself instead of scrolling.
      return i && r.height >= innerHeight * 0.9 ? [at - whole * scale[i], at + whole * scale[i]] : [Math.max(from, at), Math.min(to, end)];
    };
    const [left, right] = along(0, own.left, own.right, n.clientLeft, n.clientWidth, n.scrollLeft, n.scrollWidth, cs.direction === 'rtl');
    const [top, bottom] = along(1, own.top, own.bottom, n.clientTop, n.clientHeight, n.scrollTop, n.scrollHeight, cs.flexDirection === 'column-reverse');
    return area(left, top, right, bottom);
  }

  /** The back of something that was turned over, and shows nothing there. */
  function isTurned(n) {
    let m = new DOMMatrix();
    for (let x = n; x; x = parentOf(x)) {
      const cs = getComputedStyle(x);
      if (x !== n && cs.transformStyle !== 'preserve-3d') break;
      if (cs.transform !== 'none') m = new DOMMatrix(cs.transform).multiply(m);
    }
    return m.m33 < 0;
  }
  /** A mask that lets nothing through: a gradient from nothing to nothing. */
  const isMasked = (cs) => /gradient\(/.test(cs.webkitMaskImage) && !/[a-z]\(/.test(cs.webkitMaskImage.replace(/rgba\([^)]*, 0\)|(?:repeating-)?(?:linear|radial|conic)-gradient\(/g, ''));
  const colorOf = (text) => { const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(text); return m && [+m[1], +m[2], +m[3], +(m[4] ?? 1)]; };
  const isSolid = (cs) => cs.backgroundImage !== 'none' || (colorOf(cs.backgroundColor)?.[3] ?? +(/\/ ([\d.]+)\)$/.exec(cs.backgroundColor)?.[1] ?? 1)) > 0.9;
  /** Below zero: it lies behind the ground of the blocks it stands in. */
  function isBehind(n) {
    for (let x = parentOf(n); x && x !== document.body; x = parentOf(x)) {
      const cs = getComputedStyle(x);
      if (isMoved(cs) || cs.zIndex !== 'auto' || +cs.opacity < 1 || cs.isolation === 'isolate' || /fixed|sticky/.test(cs.position)) return false;
      if (isSolid(cs)) return true;
    }
    return false;
  }

  /** What was found out about the elements around the controls. Controls share them, so it is kept as long as one look at the page takes. */
  let looks = null;
  /**
   * How an element, and everything in it, shows: `dim` how much shines through, `own` where it can be seen itself, and where its content can:
   * `flow` what stands in it, `absolute` and `fixed` what is placed against something farther out, and isn't cut off by what lies between.
   */
  function shows(n) {
    const known = looks.get(n);
    if (known) return known;
    const up = n.assignedSlot ?? parentOf(n), out = up && !isWindow(n) ? shows(up) : pageArea();
    const cs = getComputedStyle(n), r = n.getBoundingClientRect(), cut = cutOf(cs, r), page = n === document.body || n === document.documentElement;
    const inCut = (a) => (cut ? overlap(a, cut) : a);
    const own = inCut(page ? out.flow : out[cs.position] ?? out.flow), moved = !page && isMoved(cs);
    let flow = page ? own : through(n, cs, r, own);
    if (cs.position === 'fixed' && r.height > innerHeight) flow = area(flow.left, Math.min(flow.top, r.top), flow.right, Math.max(flow.bottom, r.bottom)); // taller than the window
    let dim = out.dim * cs.opacity * (/opacity\(([\d.]+)\)/.exec(cs.filter)?.[1] ?? 1);
    if (isMasked(cs) || (cs.zIndex < 0 && isBehind(n)) || (cs.backfaceVisibility === 'hidden' && isTurned(n))) dim = 0;
    const found = { dim, own, flow, absolute: moved || cs.position !== 'static' ? flow : inCut(out.absolute), fixed: moved ? flow : inCut(out.fixed) };
    looks.set(n, found);
    return found;
  }
  /** What of it can be seen, now or by scrolling to it. → [width, height] */
  function sizeSeen(el) {
    if (!el || !rendered(el)) return [0, 0];
    const kept = looks;
    looks ??= new Map();
    try {
      const { dim, own } = shows(el), a = overlap(el.getBoundingClientRect(), own);
      return dim < 0.1 ? [0, 0] : [Math.max(0, a.right - a.left), Math.max(0, a.bottom - a.top)];
    } finally { looks = kept; }
  }
  /** Not only there, but seen, or to be seen by scrolling. */
  const canSee = (el) => sizeSeen(el).every((side) => side >= LEAST);

  /** Written in the colour of its own ground or in none at all, and without an edge. */
  function isCamouflaged(el) {
    const cs = getComputedStyle(el), ink = colorOf(cs.webkitTextFillColor), ground = colorOf(cs.backgroundColor);
    const like = (c) => c[3] < 0.1 || (ground[3] > 0.9 && [0, 1, 2].every((i) => Math.abs(c[i] - ground[i]) < 10));
    if (!ink || !ground || !like(ink) || [cs.textShadow, cs.boxShadow, cs.backgroundImage].some((v) => v !== 'none')) return false;
    return SIDES.every((side) => !parseFloat(cs[`border${side}Width`]) || like(colorOf(cs[`border${side}Color`]) ?? [0, 0, 0, 1]));
  }

  /** Boxes that were seen with nothing over them. */
  const openly = new WeakSet();
  /** Something solid lies over it that belongs to the page there. That shows only where the window is; what floats over the page (a menu bar, a cookie window) moves on. */
  function isCovered(el) {
    if (openly.has(el)) return false;
    const r = el.getBoundingClientRect(), y = (r.top + r.bottom) / 2, spots = [r.left + LEAST / 2, (r.left + r.right) / 2, r.right - LEAST / 2];
    if (y < 0 || y >= innerHeight || spots.some((x) => x < 0 || x >= innerWidth)) return false;
    const covers = (x) => {
      let over = document.elementFromPoint(x, y), solid = false;
      for (let inner; over && (inner = shadowOf(over)?.elementFromPoint(x, y)) && inner !== over;) over = inner;
      if (!over || contains(el, over) || labelNodes(el).some((l) => contains(l, over))) return false;
      for (let n = over; n && !contains(n, el); n = parentOf(n)) {
        const cs = getComputedStyle(n);
        if (/fixed|sticky/.test(cs.position) || n.matches(`${DIALOG}, ${IGNORED}`)) return false;
        solid ||= isSolid(cs) || n.matches('img, video, canvas, iframe');
      }
      return solid;
    };
    if (spots.every(covers)) return true;
    openly.add(el);
    return false;
  }

  const TRAP_NAME = /honey ?pot|\bhp\b|bot ?(?:field|trap|check)|leave (?:this |it )?(?:field )?(?:blank|empty)|do not (?:fill|complete|enter)|if you are (?:a )?human/;

  const NO_TEXT = new Set(['script', 'style', 'noscript', 'template', 'svg', 'select', 'datalist', 'textarea', 'input', 'iframe', 'canvas', 'video', 'audio', 'object', 'math']);
  /** Visible words inside a node; blocks are separated by line breaks, and what stands next to each other by `beside`. `without` leaves a node out, or says what to write instead of it. */
  function textIn(root, { without, max = 2000, beside = ' ' } = {}) {
    let out = '';
    (function walk(node, inRow) {
      for (const n of childrenOf(node)) {
        if (out.length > max) return;
        if (n.nodeType === Node.TEXT_NODE) { out += n.data.replace(/\s+/g, ' '); continue; }
        if (n.nodeType !== Node.ELEMENT_NODE || NO_TEXT.has(n.localName)) continue;
        const instead = without?.(n);
        if (instead) { if (instead !== true && !out.trimEnd().endsWith(instead.trim())) out += instead; continue; }
        if (n.localName === 'br') { out += '\n'; continue; }
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const inline = /^(?:inline|contents|)$/.test(cs.display), gap = inline ? '' : inRow || /^inline|^table-cell/.test(cs.display) ? beside : '\n';
        const apart = (side) => (inline && parseFloat(cs[`margin${side}`]) + parseFloat(cs[`padding${side}`]) > 2 ? ' ' : ''); // <span class="ml-1">0/50</span>
        out += gap || apart('Left');
        walk(n, /flex|grid/.test(cs.display) && !/column/.test(cs.flexDirection));
        out += gap || apart('Right');
      }
    })(root, false);
    return out.replace(UNSEEN, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
  }
  const UNSEEN = /[\u200b\u2060\ufeff]/g; // characters without a width: MUI puts one where a label could be
  const oneLine = (s) => String(s ?? '').replace(UNSEEN, '').replace(/\s+/g, ' ').trim();
  /** Words of a node that may itself be hidden (labels referenced by id often are). */
  const wordsOf = (node, opts) => oneLine(textIn(node, opts)) || oneLine(node.textContent);

  // ═════════════════════════════════════════════════════════════════════════
  // 2. What is a control?
  // ═════════════════════════════════════════════════════════════════════════

  const IGNORED = '[data-hasanify-ignore], [inert]';
  const CANDIDATE = 'input, textarea, select, button, a, iframe, [contenteditable], [role="combobox"], [role="listbox"], [role="radio"], [role="checkbox"], [role="switch"], [role="spinbutton"], [role="button"], [aria-haspopup], div[onclick], span[onclick], novo-select > [tabindex]';
  const DIALOG = '[role="dialog"], [role="alertdialog"], dialog[open], [aria-modal="true"]';
  const TYPED = new Set(['text', 'email', 'tel', 'url', 'number', 'search', 'date', 'month', 'week', 'datetime-local']);
  const TOGGLE = '[role="radio"], [role="checkbox"], [role="switch"]';
  /** Boxes of known phone widgets: only the number box in them is a question. */
  const PHONE_WIDGET = '.iti, .intl-tel-input, .react-tel-input, .PhoneInput, .vue-tel-input';
  /** The search box and the filters of a job list: a choice there hides jobs. */
  const FILTERS = 'search, [role="search"], [class~="filters" i], [class*="-filters" i], [class*="_filters" i], [id$="filters" i], [class~="facets" i]';
  const SITE_CHROME = `nav, [role="navigation"], [role="toolbar"], [role="menubar"], .ql-toolbar, .tox, .cke_top, ${FILTERS}`;

  /** Buttons found to be dropdowns: they stay dropdowns when they show the chosen value instead of "Select…". */
  const triggers = new WeakSet();
  /** Boxes to search in an opened list ("Search country…"): a part of it, no question. Also while it fades out and nothing refers to it any more. */
  const searches = new WeakSet();
  const HAS_CHOICES = '[role="listbox"], [role="option"]';
  /** Does this box stand together with the choices, somewhere inside of the control? */
  const isWithChoices = (box, el) => { for (let n = parentOf(box); n && n !== el; n = parentOf(n)) if (n.matches(HAS_CHOICES) || n.querySelector(HAS_CHOICES)) return true; return false; };
  function noteSearch(list) {
    if (!list.matches(HAS_CHOICES) && !list.querySelector(HAS_CHOICES)) return;
    const boxes = [...list.querySelectorAll('input')].filter((i) => TYPED.has(i.type));
    if (boxes.length === 1 || list.matches('[role="listbox"]')) for (const b of boxes) searches.add(b);
  }
  const NOT_A_LIST = /\b(?:files?|resume|résumé|cv|photo|image|documents?|attachments?|date|folder|plan|theme)\b/i;
  const showsEmpty = (text) => !!text && text.length <= 60 && isPlaceholder({ text }) && /select|choose|pick|wähl|chois|selec/i.test(text) && !NOT_A_LIST.test(text);
  const CALENDAR = /calendar|date ?picker|(?:pick|choose|select|open) (?:a |the )?(?:date|month)|datum/i;

  /** Is this the arrow or the clear button of a search box next to it? */
  function belongsToBox(el, text) {
    if (!text && attr(el, 'role') === 'button' && [...(parentOf(el)?.children ?? [])].some((k) => k !== el && attr(k, 'role') === 'combobox')) return true; // PrimeNG: the arrow beside the box that shows the choice
    const name = `${attr(el, 'aria-label')} ${el.title ?? ''} ${text}`.trim();
    if (text && !/^(?:open|close|toggle|show|hide|expand|collapse|clear|remove|menu|options?)\b/i.test(name)) return false;
    for (let n = parentOf(el), i = 0; n && i < 4; n = parentOf(n), i++) if (n.querySelector('input[role="combobox"], input[aria-autocomplete], input[aria-haspopup]')) return true;
    return false;
  }

  /** No aria-haspopup, but it says whether it is open, and the list lies right behind it (ADP). */
  const opensList = (el) => !attr(el, 'aria-haspopup') && el.hasAttribute('aria-expanded') && (refs(el, 'aria-controls')[0] ?? parentOf(el)?.querySelector('[role="listbox"]'))?.matches('[role="listbox"]') === true;
  /** A button, link or box that opens a list of answers. */
  /** Bootstrap: a button without a word above a menu of choices, until something is chosen. */
  const isBareList = (el) => /^dropdown$/.test(attr(el, 'data-bs-toggle') || attr(el, 'data-toggle')) && !attr(el, 'aria-label') && !el.title && (el.nextElementSibling?.matches('.dropdown-menu') ?? false) && el.nextElementSibling.querySelectorAll('.dropdown-item:not([href])').length > 1;
  function isTrigger(el) {
    if (triggers.has(el)) return true;
    const popup = attr(el, 'aria-haspopup');
    const plain = el.localName === 'button' || el.localName === 'a' || attr(el, 'role') === 'button' || el.matches('novo-select > [tabindex]'); // Bullhorn
    if (!popup && !plain) return false;
    if (popup === 'false' || el.type === 'submit' && !popup && el.localName === 'input') return false;
    if (el.localName === 'a' && !/^(?:#.*|javascript:.*)?$/i.test(attr(el, 'href'))) return false;
    if (el.querySelector('input:not([type="hidden"]):not([aria-hidden="true"]), textarea')) return false;
    if (closest(el, `${SITE_CHROME}, [role="menu"], [role="listbox"]`)) return false;
    const text = oneLine(textIn(el, { max: 200 }));
    if (text.length > 120 || CALENDAR.test(`${attr(el, 'aria-label')} ${el.title ?? ''} ${text}`)) return false;
    let yes;
    if (popup === 'listbox' || opensList(el)) yes = !belongsToBox(el, text);
    else if (popup) yes = showsEmpty(text) || (popup !== 'dialog' && !!text && labelNodes(el).length > 0);
    else yes = (showsEmpty(text) || (!text && isBareList(el))) && !belongsToBox(el, text);
    if (yes) triggers.add(el);
    return yes;
  }

  /** The editable page inside an editor frame (CKEditor, TinyMCE). */
  function editorIn(frame) {
    try {
      const body = frame.contentDocument?.body;
      return body && (body.isContentEditable || frame.contentDocument.designMode === 'on') ? body : null;
    } catch { return null; } // another site's frame
  }

  /** "Select all that apply": such a box only repeats what was ticked in the panel behind it. */
  const MANY = /\b(?:select|choose|check|pick|tick|mark) (?:all|one or more)\b/i;
  /** "Search and add skills": what is typed there only searches. */
  const PICKS = /\b(?:search|type|start typing) (?:and|&|to|or) (?:add|select|choose|pick)\b/i;
  const SEARCHES = /\b(?:search|filter|suchen?|buscar|pesquisar|rechercher|cerca|zoeken)\b/i;
  /** The search box of an open list (Select2, a small window with choices): what is typed there answers nothing. */
  function isListSearch(el) {
    if (labelNodes(el).length || !(el.type === 'search' || attr(el, 'role') === 'searchbox' || SEARCHES.test(`${el.placeholder} ${attr(el, 'aria-label')} ${attr(el, 'class')}`))) return false;
    const floats = (n) => /^(?:absolute|fixed)$/.test(getComputedStyle(n).position);
    let box = parentOf(el);
    for (let i = 0; box && i < 6 && !floats(box); i++) box = parentOf(box);
    const list = box && floats(box) ? box.querySelector('[role="listbox"], [role="tree"], ul') : null;
    if (!list) return false;
    for (let n = parentOf(list); n && n !== box; n = parentOf(n)) if (floats(n)) return false; // a question in a window of the page, with its own list below
    return [...box.querySelectorAll('input:not([type="hidden"]), textarea, select')].every((x) => x === el || list.contains(x));
  }
  const DATE_HINT = /\b(?:dd?|mm?|yyyy|yy)[\s./-]+(?:dd?|mm?|yyyy|yy)\b|\bdate\b/i;
  function inputKind(el) {
    const { type } = el; // the property: unknown types count as "text"
    if (type === 'radio' || type === 'checkbox' || type === 'file') return type;
    if (!TYPED.has(type)) return null;
    if (/^(?:date|month|week|datetime-local)$/.test(type)) return 'text';
    const role = attr(el, 'role'), popup = attr(el, 'aria-haspopup');
    if (closest(el, PHONE_WIDGET)) return type === 'tel' || /tel|phone/i.test(`${el.name} ${el.id} ${el.className} ${attr(el, 'autocomplete')}`) ? 'text' : null;
    if (/^(?:dialog|grid)$/.test(popup) || (popup && DATE_HINT.test(el.placeholder))) return el.readOnly ? 'calendar' : 'text'; // a date with a calendar
    if (el.readOnly && isDateBox(el, role === 'combobox' || /^(?:listbox|true|menu|tree)$/.test(popup))) return 'calendar';
    if (type === 'tel' && !el.readOnly && !/code|country|prefix/i.test(`${attr(el, 'autocomplete')} ${attr(el, 'aria-label')} ${el.name} ${el.placeholder}`)) return 'text'; // the list it announces is the one behind its flag (Tally)
    const box = closest(el, '[role="combobox"], [aria-haspopup="listbox"]');
    const listed = role === 'combobox' || /^(?:list|both)$/.test(attr(el, 'aria-autocomplete')) || /^(?:listbox|true|menu|tree)$/.test(popup) || (box && box !== el) || el.inputMode === 'none' || attr(el, 'data-uxi-widget-type') === 'selectinput'
      || !!closest(el, '[class*="select__control"], [class*="Select-control"], .selectize-input, .choices, .vs__dropdown-toggle, .ng-select-container, tz-select');
    if (listed) return role === 'spinbutton' ? 'text' : 'combobox';
    if (el.readOnly) return showsEmpty(el.value || el.placeholder) ? 'combobox' : null;
    return MANY.test(el.placeholder) || PICKS.test(el.placeholder) ? 'combobox' : 'text';
  }

  /** A box for each digit of a code: boxes for one character in a row, with the same words between them or none ("Digit 2", "Digit 3"). */
  function digitBoxes(el) {
    if (el.localName !== 'input' || el.maxLength !== 1) return [];
    const between = (a, b) => { const r = document.createRange(); r.setStartAfter(a); r.setEndBefore(b); return r.toString(); };
    for (let n = parentOf(el), i = 0; n && i < 4; n = parentOf(n), i++) {
      const row = [...n.querySelectorAll('input:not([type="hidden"])')];
      if (row.some((x) => x.maxLength !== 1)) break;
      if (row.length > 3) return new Set(row.slice(1).map((x, at) => norm(`${between(row[at], x)} ${attr(x, 'aria-label')}`).replace(/ ?\d+/g, ''))).size === 1 ? row : [];
    }
    return [];
  }
  /** For a code that was just sent to the applicant. What is typed there is often sent at once. */
  const ONCE = 'input[autocomplete~="one-time-code"]', A_CODE = /\b(?:code|otp|pin|passcode|token|verif\w*|einmal\w*|digits?)\b/, OF_A_PLACE = /\b(?:zip|postal|post|country|area|dial\w*|referral|job)\b/;
  const forDigits = (el) => /^(?:numeric|tel|decimal)$/.test(attr(el, 'inputmode')) || /^(?:tel|number)$/.test(el.type) || (el.maxLength > 0 && el.maxLength < 11);
  /** Eightfold marks every ordinary box as a one-time code, only to keep the browser's own autofill away. */
  const marksAll = (el) => [...el.getRootNode().querySelectorAll(ONCE)].some((x) => !forDigits(x) && !A_CODE.test(norm(`${attr(x, 'aria-label')} ${[...(x.labels ?? [])].map((l) => l.textContent).join(' ')} ${attr(x, 'placeholder')} ${x.name}`)) && (x.labels?.length || attr(x, 'aria-label')));
  function isCodeBox(el, label) {
    if (digitBoxes(el).length) return true;
    if (!el.matches(ONCE)) return false;
    const t = norm(label);
    return !t || (A_CODE.test(t) && !OF_A_PLACE.test(t)) || !marksAll(el);
  }

  const PICKER = /date-?_?picker|flatpickr|\bpika|calendar|datepick/i;
  const DATE_WORDS = /\b(?:date|dob|birthday|month|datum|fecha|data)\b/;
  /** These mean a date only when they are the whole label: "From", "End", "Completed on", not "Which office would you like to work from?" */
  const DATE_LABEL = /^(?:\w+ )?(?:(?:start|beg[ai]n|end|finish|graduat|complet)(?:s|ed|ing|n|ion)?|from|until|to|availab\w*|von|bis|beginn|ende|debut|fin|desde|hasta|inicio)(?: \w+)?$/;
  /** A box nobody can type into, beside words about time: a calendar fills it. One that says it opens a list has to look like a date picker. */
  function isDateBox(el, saysList) {
    if (PICKER.test(`${attr(el, 'class')} ${attr(el, 'data-provide')} ${attr(el, 'data-toggle')} ${attr(parentOf(el) ?? el, 'class')}`) || DATE_HINT.test(el.placeholder)) return true;
    if (saysList || (el.value && !/\d/.test(el.value))) return false;
    const label = norm(labelNodes(el).map((l) => wordsOf(l)).join(' ') || attr(el, 'aria-label') || `${el.name} ${el.id}`);
    return DATE_LABEL.test(label) || (label.length <= 60 && DATE_WORDS.test(label));
  }
  const dateButtons = new WeakSet();
  const ASKS_DATE = /\b(?:pick|select|choose|enter|add|set)\b.{0,14}\b(?:date|day|month)\b|\b(?:dd?|mm?)[/. -]{1,3}(?:dd?|mm?)[/. -]{1,3}y{2,4}\b|\b(?:tt|jj)[/.]mm[/.]jjjj\b/i;
  /** "Pick a date": a button that opens a calendar, and shows the date later. Not the small calendar button of a text box. */
  function isDateButton(el) {
    if (dateButtons.has(el)) return true;
    if (el.localName !== 'button' && attr(el, 'role') !== 'button' || el.type === 'submit' && el.form && !attr(el, 'aria-haspopup')) return false;
    const text = oneLine(textIn(el, { max: 80 })), popup = /^(?:dialog|grid|true)$/.test(attr(el, 'aria-haspopup'));
    if (!text || text.length > 50 || !(ASKS_DATE.test(text) || (popup && labelNodes(el).length && (/\d{4}/.test(text) || PICKER.test(attr(el, 'class')))))) return false;
    if (closest(el, `${SITE_CHROME}, table, [role="grid"], [role="menu"], [role="listbox"]`)) return false;
    for (let n = parentOf(el), i = 0; n && i < 2; n = parentOf(n), i++) if (n.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([aria-hidden="true"])')) return false;
    dateButtons.add(el);
    return true;
  }
  /** Calendars that are part of the form, always open and without a box of their own. */
  function openCalendars(found) {
    const Calendar = globalThis.HasanifyCalendar, out = [];
    if (!Calendar) return out;
    for (const el of collect('[role="grid"], [role="application"], table, [class*="calendar" i], [class*="datepicker" i], [class*="date-picker" i], [data-scope="date-picker"]')) {
      if (!canSee(el) || closest(el, `${IGNORED}, ${SITE_CHROME}`) || out.some((o) => contains(o, el) || contains(el, o))) continue;
      if (el.textContent.replace(/\D/g, '').length < 47) continue; // so many digits have the days 1 to 28, with or without spaces between them
      let floats = false;
      for (let n = el, i = 0; n && i < 8 && !floats; n = parentOf(n), i++) floats = /absolute|fixed/.test(getComputedStyle(n).position);
      let near = parentOf(el);
      for (let i = 0; near && i < 2; near = parentOf(near) ?? near, i++) if (found.some((f) => f.kind !== 'radio' && f.kind !== 'checkbox' && contains(near, f.el))) break;
      if (floats || found.some((f) => (f.kind === 'text' || f.kind === 'calendar') && contains(near, f.el)) || Calendar.read(el)[0]?.view !== 'days') continue;
      // With its title and arrows: "March 2027".
      let box = el;
      for (let n = el, i = 0; n && i < 5; n = parentOf(n), i++) { if (Calendar.read(n)[0]?.y) { box = n; break; } }
      const onlyTitle = (n) => norm(textIn(n, { without: (x) => x === box })).split(' ').every((w) => /^\d*$/.test(w) || Calendar.monthOf(w)); // a "Next" beside it may be that of the form
      for (let n = parentOf(box), i = 0; n && i < 4 && onlyTitle(n); n = parentOf(n), i++) box = n;
      if (Calendar.read(box)[0]?.y) out.push(box);
    }
    return out;
  }

  function kindOf(el) {
    const tag = el.localName, role = attr(el, 'role');
    if (tag === 'input') return inputKind(el);
    if (tag === 'textarea') return role === 'searchbox' ? 'combobox' : 'textarea'; // Select2 searches in one
    if (tag === 'select') return 'select';
    if (tag === 'iframe') return editorIn(el) ? 'textarea' : null;
    if (role === 'radio') return 'radio';
    if (role === 'checkbox' || role === 'switch') return 'checkbox';
    if (role === 'spinbutton') return 'text';
    if (el.isContentEditable) return el.parentElement?.isContentEditable ? null : role === 'combobox' ? 'combobox' : 'textarea';
    if (closest(el, PHONE_WIDGET)) return null;
    if (role === 'combobox') return [...el.querySelectorAll('input:not([type="hidden"]):not([aria-hidden="true"]), textarea')].some((n) => !isWithChoices(n, el)) ? null : 'listbox';
    if (role === 'listbox') return el.hasAttribute('aria-expanded') && !el.querySelector('input') ? 'listbox' : null;
    return isTrigger(el) ? 'listbox' : isDateButton(el) ? 'calendar' : null;
  }

  /** Widgets that hide a real <select> and draw their own: the <select> is the better handle. */
  const SELECT_WIDGET = /select2|chosen|chzn|nice-select|bootstrap-select|ss-main|ui-selectmenu|sumo|multiselect|custom-select|jcf-select|ms-parent/i;
  function widgetOf(select) {
    if (select.options.length < 2 || closest(select, '.k-multiselect')) return null; // Kendo doesn't look at its <select> again: its own box is the handle, also once there are tags in it
    const near = [select.nextElementSibling, select.nextElementSibling?.nextElementSibling, select.previousElementSibling], up = select.parentElement;
    if (up?.querySelectorAll('select').length === 1 && [...up.children].some((n) => n !== select && n.localName !== 'label' && visible(n) && wordsOf(n))) near.push(up); // the hidden one stands inside of it
    return near.find((n) => n && n.localName !== 'select' && SELECT_WIDGET.test(`${n.className} ${n.id}`) && rendered(n)) ?? null;
  }
  /** What stands on the page for a hidden list. */
  const drawnOver = (select) => (canSee(select) ? null : widgetOf(select));

  const isMirror = (el) => (attr(el, 'aria-hidden') === 'true' || el.hidden) && el.tabIndex < 0; // Choices.js lays the hidden one over its own, transparent
  /** Radix draws a button with the role of a choice, and beside it hides a native one that only follows: a press on that one changes nothing. */
  const isFollower = (el) => el.localName === 'input' && isMirror(el) && !!(el.closest('label') ?? el.parentElement)?.querySelector(TOGGLE);

  /** A component draws an upload box of its own over this one, which is still sent with the form although nobody ever sees it. */
  function isReplaced(el) {
    for (let n = el, up = n.parentElement; up; n = up, up = n.parentElement) if (up.shadowRoot && !n.assignedSlot) return !!up.shadowRoot.querySelector('input[type="file"]');
    return false;
  }
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  const hasEdge = (cs) => cs.boxShadow !== 'none' || SIDES.some((side) => parseFloat(cs[`border${side}Width`]) > 0);
  const hasIcon = (n) => [...n.querySelectorAll('button, [role="button"], svg, img, i')].some(canSee);
  /** Does this block look like a list: an edge, a ground, an arrow, or the choice it holds? */
  const hasLook = (n) => ['', '::before', '::after'].some((part) => { const cs = getComputedStyle(n, part); return (!part || cs.content !== 'none') && (hasEdge(cs) || isSolid(cs)); }) || hasIcon(n)
    || [...n.querySelectorAll('[class*="placeholder" i], [class*="value" i], [class*="select" i]')].some((x) => /\S/.test(x.textContent) && canSee(x));
  /** Libraries draw a box and lay the real control invisibly over it, park it beside it, or let it grow with what is typed. Then the drawn one has to be seen. */
  function hasDrawn(el) {
    const r = el.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, isClear = +getComputedStyle(el).opacity < 0.1;
    const near = (b, by) => x >= b.left - by && x <= b.right + by && y >= b.top - by && y <= b.bottom + by;
    for (let n = parentOf(el), i = 0; n && i < 5 && !n.matches('form, body'); n = parentOf(n), i++) {
      if ([...n.querySelectorAll('input:not([type="hidden"]), select, textarea')].some((o) => o !== el && !isMirror(o))) return false;
      const b = n.getBoundingClientRect();
      if (i < 2 && r.right < 0 && attr(el, 'role') === 'combobox' && canSee(n) && n.querySelector(ANSWER)) return true; // Tom Select puts it out of sight while an answer is shown
      if (near(b, 200) && canSee(n) && ((!isClear && near(b, 2)) || hasLook(n))) return true;
    }
    return false;
  }
  const SAYS_FILE = /\b(?:up ?load|attach\w*|browse|drop|fil(?:es?|er)?|documents?|resumes?|cvs?|curriculum|lebenslauf|datei\w*|hochladen|durchsuchen|anhang|anhänge|dokumente?|fichiers?|joindre|parcourir|archivos?|adjunt\w*|subir|arquivos?|anexar|curr[ií]culo|allegat\w*|carica|bestand\w*|bijlage\w*|uploaden|bifoga|vedhæft|vedlegg|bilag|liite\w*|tiedosto\w*|plik\w*|załącz\w*|soubor\w*|příloh\w*)\b|résumé|ファイル|履歴書|添付|文件|简历|附件|上传|파일|이력서|첨부/i;
  const DOOR = 'button, [role="button"], label, a, input[type="button"], input[type="submit"]';
  /** A file box is nearly always hidden behind a button or a drop zone. That is what has to be seen: it lies under the box, stands around it, or farther away and speaks of files. */
  function hasPlace(el) {
    if (canSee(el) || labelNodes(el).some(canSee)) return true;
    let n = parentOf(el);
    for (let i = 1; n && i < 4 && !canSee(n); i++) n = parentOf(n);
    if (!n || !canSee(n)) return false;
    const r = n.getBoundingClientRect(), over = overlap(r, el.getBoundingClientRect());
    if (over.right > over.left && (over.right - over.left) * (over.bottom - over.top) > (r.width * r.height) / 2 && n.textContent.trim()) return true;
    if (SAYS_FILE.test(textIn(n, { max: 6000, without: (x) => contains(x, el) }))) return true;
    const isAlone = (x) => ![...x.querySelectorAll('input, select, textarea')].some((o) => !/^(?:hidden|file|submit|button|reset|image)$/.test(o.type) && canSee(o));
    if (isAlone(n) && (hasEdge(getComputedStyle(n)) || hasIcon(n))) return true;
    for (let i = 0; n && i < 4 && !n.matches('form, body'); n = parentOf(n), i++) {
      const doors = [...n.querySelectorAll(DOOR)].filter(canSee);
      if (doors.length && (isAlone(n) || doors.some((b) => SAYS_FILE.test(saidBy(b))))) return true;
    }
    return false;
  }

  /** Can the applicant see this control, and use it right now? */
  function usable(el, kind) {
    if (el.matches(':disabled') || attr(el, 'aria-disabled') === 'true') return false;
    if (kind === 'file') return !isReplaced(el) && hasPlace(el);
    if (kind === 'checkbox' && /cookie/i.test(`${el.id} ${el.name}`)) return false; // of the banner
    if (kind === 'radio' || kind === 'checkbox') return !isFollower(el) && (canSee(el) || labelNodes(el).some(canSee) || (rendered(el) && !!el.parentElement && canSee(el.parentElement)));
    const isDrawn = () => rendered(el) && hasDrawn(el);
    if (kind === 'text' && attr(el, 'role') === 'spinbutton') return canSee(el) || isDrawn();
    if (kind === 'combobox') return !isMirror(el) && (canSee(el) || isDrawn());
    if (kind === 'select') return (!isMirror(el) && (canSee(el) || (hasRoom(el.getBoundingClientRect()) && !closest(el, `[role="combobox"], [aria-haspopup], ${PHONE_WIDGET}`) && isDrawn()))) || canSee(widgetOf(el));
    if (el.localName !== 'iframe' && (kind === 'text' || kind === 'textarea')) return !el.readOnly && !isMirror(el) && canSee(el) && !isCamouflaged(el) && !isCovered(el);
    return canSee(el);
  }

  // ── Groups ──────────────────────────────────────────────────────────────

  /** <label for> elements (also when the id exists twice, or belongs to a <div>), wrapping labels, and the label of a hidden box right beside this one (the box that shows "March 15, 2027" for it). */
  function labelNodes(el) {
    const labelsFor = (id) => { try { return id ? [...el.getRootNode().querySelectorAll(`label[for="${CSS.escape(id)}"]`)] : []; } catch { return []; } };
    const out = [...(el.labels ?? [])];
    if (!out.length) out.push(...labelsFor(el.id));
    if (!out.length) { const wrap = el.closest('label'); if (wrap) out.push(wrap); }
    if (!out.length) out.push(...labelsFor(el.closest('.select2-container')?.previousElementSibling?.id)); // it stands for a hidden <select>
    if (!out.length && el.localName === 'input') for (const twin of [el.previousElementSibling, el.nextElementSibling]) if (twin?.localName === 'input' && twin.type === 'hidden') out.push(...labelsFor(twin.id));
    if (out.length > 1 && !el.labels?.length) out.splice(0, out.length, nearestTo(el, out));
    const names = out.length > 1 ? out.filter((l) => !l.matches(COMPLAINTS)) : out; // jQuery Validation writes "Please enter …" into a second label
    return names.length ? names : out;
  }
  /** Of several nodes, the one that shares the closest ancestor with el. */
  function nearestTo(el, nodes) {
    for (let n = el.parentElement; n; n = n.parentElement) { const hit = nodes.find((x) => n.contains(x)); if (hit) return hit; }
    return nodes[0];
  }

  const saysOn = (m) => ['aria-checked', 'aria-pressed', 'aria-selected'].some((a) => attr(m, a) === 'true') || /^(?:checked|on|active)$/.test(attr(m, 'data-state'))
    || (m.localName === 'button' && !m.hasAttribute('aria-pressed') && /(?:^|[_\s-])(?:active|selected|checked)(?:[_\s-]|$)/i.test(attr(m, 'class')));
  const isOn = (m) => (m.localName === 'input' ? m.checked : saysOn(m) || (chosenLooks.size > 0 && !saysState(m) && [lookOf(m)].some((look) => chosenLooks.has(look) && !otherLooks.has(look))));

  // Two plain buttons "Yes" and "No": the page changes a class or a colour, and nothing else says which one is chosen. What a button
  // looks like after it was pressed is how this page shows a choice, for its other questions as well.
  const chosenLooks = new Set(), otherLooks = new Set();
  const saysState = (m) => ['aria-checked', 'aria-pressed', 'aria-selected', 'data-state'].some((a) => m.hasAttribute(a)) || !!m.querySelector('input');
  const isSilent = ({ kind, members }) => kind === 'radio' && members?.length > 1 && members.every((m) => m.localName !== 'input' && !saysState(m) && !saysOn(m));
  /** Classes, styles and marks of a choice and of the box around it alone: not its words, and not what the mouse or the focus does to it. */
  function lookOf(m) {
    let top = m;
    for (let n = m.parentElement, i = 0; n && i < 3 && n.querySelectorAll('button, [role="button"], [role="radio"]').length === 1; n = n.parentElement, i++) top = n;
    const marks = (n) => [...n.attributes].filter((a) => /^(?:true|false|on|off|0|1|active|inactive|selected|checked|unchecked)$/.test(a.value) && !/hover|focus|press/.test(a.name)).map((a) => `${a.name}=${a.value}`);
    return [top, ...top.querySelectorAll('*')].slice(0, 20).filter((n) => !/ripple/i.test(attr(n, 'class')))
      .map((n) => [n.localName, ...[...n.classList].filter((c) => !/hover|focus/i.test(c)).sort(), attr(n, 'style'), ...marks(n)].join(' ')).join('|');
  }
  /** Do they look as if one of them is chosen? */
  function looksChosen(field) {
    if (!isSilent(field)) return false;
    const looks = field.members.map(lookOf), kinds = new Set(looks);
    return kinds.size === 2 && (looks.length === 2 || [...kinds].some((k) => looks.filter((l) => l === k).length === 1));
  }
  /** Call it before one of them is pressed. The function it returns tells what became of it: true chosen, false taken back, null nothing to be seen (yet). */
  function watchChoice(field, member) {
    if (!member || !isSilent(field)) return null;
    field.memberTexts ??= new Map(field.members.map((m) => [m, optionText(m, field)]));
    const at = field.members.indexOf(member), before = field.members.map(lookOf);
    return () => {
      const now = field.members.every((m) => m.isConnected) ? field.members : renew(field).members;
      if (now?.length !== before.length) return null;
      const after = now.map(lookOf), others = after.filter((_, i) => i !== at);
      if (after.every((look, i) => look === before[i])) return null;
      const on = !others.includes(after[at]);
      chosenLooks.add(on ? after[at] : before[at]);
      for (const look of on ? others : after) otherLooks.add(look);
      return on;
    };
  }

  /** What the names of all choices have in common is the question: aria-labelledby="question answer1", "question answer2". */
  const sharedIds = (field) => field.shared ??= field.members?.length > 1 ? attr(field.members[0], 'aria-labelledby').split(/\s+/).filter((id) => id && field.members.every((m) => attr(m, 'aria-labelledby').split(/\s+/).includes(id))) : [];
  const sharedName = (field) => sharedIds(field).map((id) => byId(field.members[0], id)).filter(Boolean).map((n) => wordsOf(n)).filter((t) => !isGeneric(t)).join(' ');
  /** Text of one choice, without the question when both are referenced. */
  function optionText(m, field) {
    const say = (l) => oneLine(textIn(l, { without: (n) => n !== m && n.matches?.('[role="listbox"]') }));
    const other = field?.members?.length > 1 ? field.members[m === field.members[0] ? 1 : 0] : null; // a label it shares with another choice is the question
    const labels = labelNodes(m).filter((l) => !other || !(l.contains(other) || labelNodes(other).includes(l)));
    // Rating boxes that share one id: the question's label points at the first of them too. The label around the box is its own.
    const around = labels.filter((l) => l.contains(m)).map(say).filter(Boolean);
    const own = labels.length > 1 && around.length ? around : labels.map(say).filter(Boolean);
    if (own.length) return [...new Set(own)].join(' ');
    if (m.localName !== 'input') { const t = oneLine(textIn(m)); if (t) return t; }
    const shared = field ? sharedIds(field) : [];
    const named = attr(m, 'aria-labelledby').split(/\s+/).filter((id) => id && !shared.includes(id)).map((id) => byId(m, id)).filter((n) => n && n !== m).map((n) => wordsOf(n)).join(' ');
    if (named) return named;
    // LinkedIn names every radio button after the question: that is no choice.
    const name = oneLine(attr(m, 'aria-label'));
    if (name && !(field?.members?.length > 1 && field.members.every((x) => oneLine(attr(x, 'aria-label')) === name))) return name;
    // TalentLyft: "Yes" and "No" are only drawn, as a check mark and a cross.
    if (m.type === 'radio' && field?.members?.length === 2) {
      const icon = labels.flatMap((l) => [...l.querySelectorAll('[class]')]).map((n) => attr(n, 'class')).join(' ');
      if (/(?:^|[\s-])(?:check|tick|thumbs-up)(?:-\w+)?(?=\s|$)/.test(icon) && !/checkmark/.test(icon)) return 'Yes';
      if (/(?:^|[\s-])(?:times|xmark|cross|close|thumbs-down|ban)(?=\s|$)/.test(icon)) return 'No';
    }
    // Text right behind the box, then the smallest box around it that says anything.
    for (let s = m.nextSibling; s; s = s.nextSibling) { const t = s.nodeType === Node.TEXT_NODE ? oneLine(s.data) : s.nodeType === Node.ELEMENT_NODE && !s.matches('input, br') ? oneLine(textIn(s)) : ''; if (t) return t; if (s.nodeType === Node.ELEMENT_NODE && s.matches('input')) break; }
    for (let n = parentOf(m), i = 0; n && i < 3; n = parentOf(n), i++) { if (field?.members?.some((x) => x !== m && contains(n, x))) break; const t = oneLine(textIn(n)); if (t) return t; }
    return m.value && m.value !== 'on' ? m.value : '';
  }
  /** All choices of a group. "a Yes", "b No": the letter only says which key to press. */
  function textsOf(field) {
    const texts = field.members.map((m) => optionText(m, field));
    const lettered = texts.length > 1 && texts.every((t, i) => t.length > 2 && t[0].toLowerCase() === String.fromCharCode(97 + i) && /^[a-z][.)]?\s+\S/i.test(t));
    return lettered ? texts.map((t) => t.replace(/^[a-z][.)]?\s+/i, '')) : texts;
  }
  const optionValue = (m) => (m.localName === 'input' ? (m.value === 'on' ? '' : m.value) : attr(m, 'data-value') || attr(m, 'data-option') || attr(m, 'value'));

  const GROUP = '[role="radiogroup"], [role="group"], fieldset, [role="list"], ul, ol, dl';
  const OTHER_BOX = /\bother\b|specify|please (?:list|explain)/i;
  /** "Other: [ ]" beside the choices, or in the label of the last one: that box is a part of their question. */
  const isOtherBox = (el) => OTHER_BOX.test(`${el.placeholder ?? ''} ${attr(el, 'aria-label')} ${el.name ?? ''} ${el.id}`) || !!el.closest('label')?.querySelector('input[type="radio"], input[type="checkbox"]');
  function commonParent(els) {
    let n = parentOf(els[0]);
    while (n && !els.every((e) => contains(n, e))) n = parentOf(n);
    return n;
  }

  /**
   * Which of `toggles` answer the same question as `el`? Same name first. Then
   * the smallest container that holds several, as long as nothing in it asks
   * something new.
   */
  function groupFor(el, kind, toggles, fields) {
    if (el.localName === 'input' && el.name) {
      const same = toggles.filter((t) => t.localName === 'input' && t.name === el.name && t.form === el.form && t.getRootNode() === el.getRootNode());
      const group = kind === 'radio' ? same : together(el, same, fields);
      if (group.length > 1) return group;
    }
    const pure = (box) => fields.every((f) => !contains(box, f) || f.type === kind || toggles.includes(f) || isOtherBox(f));
    const rest = toggles.filter((t) => t === el || !(t.localName === 'input' && t.name && (kind === 'radio' ? toggles.filter((x) => x.name === t.name && x.form === t.form) : together(t, toggles.filter((x) => x.name === t.name && x.form === t.form), fields)).length > 1));
    let members = [el];
    for (let box = parentOf(el), i = 0; box && box !== document.body && i < 12; box = parentOf(box), i++) {
      const inside = rest.filter((t) => contains(box, t));
      if (!pure(box)) break;
      const named = box.matches(GROUP) || box.localName === 'form';
      if (inside.length > members.length) {
        if (members.length > 1 && asksAnew(box, members, inside)) break;
        members = inside;
      }
      if (members.length > 1 && named) break;
    }
    if (members.length < 2 || kind === 'radio') return members;
    // Check boxes standing together may each be a question of their own ("I agree to …").
    const box = commonParent(members);
    const texts = members.map((m) => optionText(m, { members }));
    const semantic = members.length > 1 && closest(box, '[role="group"], [role="radiogroup"], fieldset, [role="list"], ul, ol');
    const asked = questionOf(members, box, fields);
    const listLike = texts.filter((t) => t && t.length <= 60 && !/^(?:i|we|by|please|yes,? i)\b/i.test(t)).length >= texts.length * 0.6;
    return asked && (listLike || /\?|apply|select|choose|check|which/i.test(asked)) && (semantic || listLike) ? members : [el];
  }
  /**
   * Check boxes with one name are one question only while nothing else is asked
   * between them: every job on a form may have its own "I currently work here".
   * A name that repeats the box's own text says nothing about the question.
   */
  function together(el, same, fields) {
    if (same.length < 2 || norm(el.name) === norm(optionText(el))) return [el];
    const set = new Set(same), run = [];
    let mine = false;
    for (const f of fields) {
      if (set.has(f)) { run.push(f); mine ||= f === el; continue; }
      if (!run.length || isOtherBox(f)) continue;
      if (mine) break;
      run.length = 0;
    }
    return mine ? run : [el];
  }
  /** Is there text between the group so far and the next toggle, other than the labels of the choices? */
  function asksAnew(box, members, inside) {
    const next = inside.find((t) => !members.includes(t));
    const [first, second] = members[0].compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING ? [members.at(-1), next] : [next, members[0]];
    const range = document.createRange();
    try { range.setStartAfter(first); range.setEndBefore(second); } catch { return true; }
    let between = oneLine(range.toString());
    for (const t of [first, second]) { const label = optionText(t, { members: inside }); if (label) between = between.replace(label, ''); }
    return /\p{L}{2,}/u.test(between);
  }
  /** Question printed for a group: legend, reference, or the words before its first choice. */
  function questionOf(members, box, fields) {
    if (!box) return '';
    const named = groupName(box) || sharedName({ members });
    if (named) return named;
    const size = members.length + fields.filter((f) => !members.includes(f) && contains(box, f) && isOtherBox(f)).length; // at this moment every choice counts as a field
    return around({ el: members[0], members, container: box, kind: members[0].type, size }).text;
  }
  function groupName(box) {
    const legend = [...box.children].find((c) => c.localName === 'legend') ?? (box.localName === 'fieldset' ? box.querySelector('legend') : null);
    const byRef = refs(box, 'aria-labelledby').map((n) => nameIn(n)).filter((t) => t && !isGeneric(t)).join(' ');
    const aria = oneLine(attr(box, 'aria-label'));
    return byRef || (legend && nameIn(legend)) || (isGeneric(aria) ? '' : aria);
  }

  /** Pairs of buttons that work like radios: "Yes" / "No", or a row of toggle buttons. */
  function buttonGroup(el) {
    if (el.matches(CLICKED)) return plainPair(el);
    if (!(el.localName === 'button' || attr(el, 'role') === 'button') || el.hasAttribute('aria-haspopup') || el.hasAttribute('aria-expanded')) return null;
    const own = oneLine(textIn(el, { max: 80 }));
    // Buttons that carry the name of one question, as radio buttons do (Homerun).
    if (el.localName === 'button' && el.type === 'button' && attr(el, 'name') && own && !closest(el, SITE_CHROME)) {
      const members = [...el.getRootNode().querySelectorAll(`button[type="button"][name="${CSS.escape(el.name)}"]`)].filter((b) => canSee(b) && !closest(b, IGNORED)), texts = members.map((b) => oneLine(textIn(b, { max: 100 })));
      if (members.length > 1 && members.length <= 24 && texts.every(Boolean) && new Set(texts).size === texts.length && !texts.some((t) => TAKES_FILES.test(t))) return { members, box: commonParent(members) };
    }
    if (!own || own.length > 60 || (!el.hasAttribute('aria-pressed') && !polarity(own)) || closest(el, `${SITE_CHROME}, [role="alertdialog"]`)) return null;
    for (let box = el.parentElement, i = 0; box && i < 3; box = box.parentElement, i++) {
      const buttons = [...box.querySelectorAll('button, [role="button"]')].filter((b) => canSee(b) && !closest(b, IGNORED));
      if (buttons.length < 2) continue;
      const texts = buttons.map((b) => oneLine(textIn(b, { max: 80 })));
      const sides = texts.map(polarity);
      const yesNo = buttons.length <= 4 && sides.includes('yes') && sides.includes('no') && texts.every((t) => t && t.length <= 40);
      return yesNo || (buttons.length <= 12 && buttons.every((b) => b.hasAttribute('aria-pressed')) && texts.every(Boolean)) ? { members: buttons, box } : null;
    }
    return null;
  }
  /** "Which languages do you speak?": a row of toggle buttons doesn't say itself whether the second one takes the place of the first. */
  const SEVERAL = /\b(?:(?:which|what) (?:of (?:the )?(?:following )?)?(?:\w+ ){0,2}?\w{2,}(?<![iosu])s(?: of [\w ]{2,30}?)? (?:do|are|have|can|could|would|will|did|apply)|all (?:that|which) apply|all applicable|(?:select|choose|pick) (?:multiple|several|up to)|mehrere|mehrfach\w*|plusieurs|varias|varios|meerdere|(?:welche|welke) \w+en|quel(?:le)?s|cuales|que \w+[aeo]s|quais|quali)\b/;
  const takesSeveral = (f) => f.members.every((m) => m.hasAttribute('aria-pressed') && !polarity(oneLine(textIn(m)))) && [MANY, SEVERAL].some((rx) => rx.test(norm(groupName(f.container) || around(f).text)));

  const ROWS = { listbox: '[role="option"]', grid: '[role="row"][aria-selected]' };
  /** Something that opens lies over the page, or belongs to the box or button it shares its place with. A list that is always open has its question behind that one. */
  function isOpened(box) {
    const id = box.id && CSS.escape(box.id), near = latest.find((f) => /^(?:text|combobox|listbox)$/.test(f.kind) && contains(parentOf(box), f.el));
    if (id && box.getRootNode().querySelector(`[aria-controls~="${id}"], [aria-owns~="${id}"]`)) return true;
    if (near && !refs(box, 'aria-labelledby').some((n) => near.el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)) return true;
    for (let n = box, i = 0; n && i < 6 && !questionsIn(n) && !n.matches('form, main, body'); n = parentOf(n), i++) if (/absolute|fixed/.test(getComputedStyle(n).position)) return true;
    return false;
  }
  /** Bold, italic: the bar of an editor stands right beside it, without a word between them. */
  const isOfEditor = (bar) => latest.some(({ el, kind }) => {
    if (kind !== 'textarea') return false;
    const range = document.createRange(), [first, second] = bar.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING ? [bar, el] : [el, bar];
    try { range.setStartAfter(first); range.setEndBefore(second); } catch { return false; }
    return !/\p{L}{2,}/u.test(range.toString());
  });
  /**
   * Choices that are always open and no native ones: the rows of a list, tags, a bar of toggle buttons, chips under a question. Only with words of
   * their own. A sign-in, an upload and a share have rows of buttons too: those have to ask for an answer.
   */
  function openChoices() {
    const out = [], any = '[role="listbox"], [role="grid"], [role="toolbar"], [role="group"], [role="radiogroup"], fieldset';
    for (const box of collect(any)) {
      const role = attr(box, 'role'), rows = ROWS[role], isBar = role === 'toolbar';
      if (questionsIn(box) || !visible(box) || (front && !contains(front, box)) || closest(box, `${IGNORED}, ${CHIPS}, ${FILTERS}, [role="combobox"], [role="alertdialog"]`) || closest(isBar ? parentOf(box) : box, SITE_CHROME)) continue;
      const members = [...box.querySelectorAll(rows ?? 'button, [role="button"]')].filter(visible), texts = members.map((m) => oneLine(textIn(m, { max: 100 })));
      if (members.length < 2 || !texts.every((t) => t && t.length <= 80) || members.every(isOn) || [...box.querySelectorAll(`input, select, textarea, a[href], ${rows ? 'button, [role="button"]' : any}`)].some(visible)) continue;
      if (rows ? isOpened(box) : isBar ? isOfEditor(box) || !members.every((m) => m.hasAttribute('aria-pressed')) : members.length > 24 || texts.some((t) => TAKES_FILES.test(t)) || !members.every((m) => isHarmless(m) && !(m.type === 'submit' && m.form) && !m.hasAttribute('aria-haspopup') && !m.hasAttribute('aria-expanded'))) continue;
      const field = { el: members[0], kind: isBar || attr(box, 'aria-multiselectable') === 'true' ? 'checkbox-group' : 'radio', members, container: box }, by = groupBox({ ...field, size: 0 });
      let asked = groupName(by);
      const named = !isGeneric(asked) && (!!rows || (isBar && asked !== oneLine(attr(by, 'aria-label'))));
      if (isGeneric(asked)) { const near = around({ ...field, size: 0 }); asked = near.after ? '' : near.text; }
      if (DOCUMENT.test(norm(asked)) || !(named || /\p{L}.*[?*✱∗]\s*$/u.test(asked) || attr(box, 'aria-required') === 'true')) continue;
      out.push(field);
    }
    return out;
  }

  const CLICKED = 'div[onclick]:not([role]), span[onclick]:not([role])';
  /** Paycor: Yes and No are two <div onclick>. Nothing says that they are choices, so it takes these two words, and no third thing to click beside them. */
  function plainPair(el) {
    const side = (m) => { const t = oneLine(textIn(m, { max: 20 })); return /^\p{L}+$/u.test(t) ? polarity(t) : null; };
    if (!side(el) || closest(el, SITE_CHROME)) return null;
    for (let box = el.parentElement, i = 0; box && i < 3; box = box.parentElement, i++) {
      const members = [...box.querySelectorAll(CLICKED)].filter(visible);
      if (members.length > 1) return members.length === 2 && ['yes', 'no'].every((s) => members.some((m) => side(m) === s)) ? { members, box } : null;
    }
    return null;
  }

  // ── Dates in pieces ─────────────────────────────────────────────────────

  const PART = [
    ['m', /^(?:mm?|mon|months|mois|mese?|maand|miesiac|maned|manad)$|\bmonth$|monat$/], ['d', /^(?:dd?|tt|jj|gg|jour|dia|giorno|dag|dzien)$|\b(?:day|tag)$/],
    ['y', /^(?:yy(?:yy)?|jjjj|aaaa|rrrr|annee|ano|anno|jaar|rok|ar)$|\byear$|jahr$/],
  ];
  const partIn = (text) => { const t = norm(text); return t ? PART.find(([, rx]) => rx.test(t))?.[0] ?? '' : ''; };
  const isPart = (text) => !/\s/.test(norm(text)) && !!partIn(text);
  function partOf(field) {
    const { el } = field;
    if (!['text', 'select', 'combobox', 'listbox'].includes(field.kind) || /^(?:date|month)$/.test(el.type)) return '';
    if (field.kind === 'select') {
      const texts = [...el.options].map((o) => oneLine(o.textContent)).filter((t) => t && !isPlaceholder({ text: t }));
      if (texts.length >= 12 && texts.length <= 13 && texts.filter((t) => MONTHS.some((m) => norm(t).includes(norm(m).slice(0, 3)))).length >= 12) return 'm';
      if (texts.length >= 5 && texts.filter((t) => /^(?:19|20)\d\d$/.test(t)).length >= texts.length - 1) return 'y';
      if (texts.length >= 28 && texts.length <= 32 && texts.every((t) => /^\d{1,2}$/.test(t))) return 'd';
      if (texts.length === 12 && texts.every((t) => /^\d{1,2}$/.test(t))) return 'm';
    }
    return partIn(el.placeholder) || partIn(attr(el, 'data-type')) || partIn(attr(el, 'aria-label')) || partIn(labelNodes(el).map((l) => wordsOf(l)).join(' ')) || partIn(String(el.name || el.id || '').replace(/[\d_-]+$/, '')) || (field.kind === 'listbox' || field.kind === 'combobox' ? partIn(shown(field) || textIn(el)) : '');
  }
  /** A number box that only calls itself "Year": Workday's dates that ask for nothing else. */
  const onlyPart = ({ el, kind }) => (kind === 'text' && attr(el, 'role') === 'spinbutton' && /^(?:month|day|year|mm|dd|yyyy)$/.test(norm(attr(el, 'aria-label'))) ? partIn(attr(el, 'aria-label')) : '');
  /** Month, day and year boxes next to each other are one date. */
  function joinDates(fields) {
    const out = [];
    for (let i = 0; i < fields.length; i++) {
      const run = {}, list = [];
      for (let j = i; j < fields.length && j < i + 3; j++) { const p = partOf(fields[j]); if (!p || run[p]) break; run[p] = fields[j]; list.push(fields[j]); }
      const box = list.length > 1 && commonParent(list.map((f) => f.el));
      if (box && fields.every((f) => list.includes(f) || !contains(box, f.el)) && box.getBoundingClientRect().height < 220) {
        out.push({ el: list[0].el, kind: 'date', parts: run, container: box });
        i += list.length - 1;
      } else if (onlyPart(fields[i])) out.push({ el: fields[i].el, kind: 'date', parts: { [onlyPart(fields[i])]: fields[i] }, container: closest(fields[i].el, '[role="group"]') ?? parentOf(fields[i].el) });
      else out.push(fields[i]);
    }
    return out;
  }
  /** "MM/DD/YYYY", "TT.MM.JJJJ" → ['m', 'd', 'y'] in the order it is written, [] when the text shows none. */
  const orderIn = (text) => /\b(mm?|dd?|tt|jj|gg|yyyy|jjjj|aaaa)[\s./-]+(mm?|dd?|tt|jj|gg)[\s./-]+(yyyy|yy|jjjj|aaaa|dd?)\b/i.exec(text)?.slice(1).map((t) => partIn(t)) ?? [];
  /**
   * Boxes in a row for 3, 3 and 4 characters are one phone number, for 2, 2 and 4 one date, when only the first of them has a name
   * or none has. Where the page doesn't say which part of the date is the month, that stays open.
   */
  function joinPieces(fields) {
    const room = ({ kind, el }) => (kind === 'text' && el.localName === 'input' && el.maxLength > 0 ? el.maxLength : 0);
    const named = ({ el }) => { const name = ownLabel(el) || attr(el, 'aria-label') || el.placeholder; return /\p{L}{2}/u.test(name) && !/\b(?:area|prefix|exchange|line|suffix|part|digits)\b/i.test(name); };
    const out = [];
    for (let i = 0; i < fields.length; i++) {
      const run = fields.slice(i, i + 3), els = run.map((f) => f.el), sizes = run.map(room).join('-');
      const box = /^(?:3-3-4|2-2-4)$/.test(sizes) && !run.slice(1).some(named) && commonParent(els);
      if (!box || !fields.every((f) => run.includes(f) || !contains(box, f.el)) || box.getBoundingClientRect().height > 220) { out.push(fields[i]); continue; }
      const order = sizes === '2-2-4' ? orderIn(`${ownLabel(els[0])} ${textIn(box, { max: 300 })}`) : [];
      out.push(order.length ? { el: els[0], kind: 'date', parts: Object.fromEntries(order.map((p, n) => [p, run[n]])), container: box } : { el: els[0], kind: 'text', pieces: els, container: box });
      i += 2;
    }
    return out;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Every question on the page
  // ═════════════════════════════════════════════════════════════════════════

  /** Element → how many fields lie below it (from the last scan): tells where one question's words end. */
  let census = new Map();
  /** A file box may hang at the end of the page: where it is asked for, it takes room as well. */
  const placesOf = (f) => (f.spot?.area ? [...elementsOf(f), f.spot.area] : elementsOf(f));
  /** The fields of the last scan, and what was worked out about blocks of the page since. */
  let latest = [], blocks = new Map(), layouts = new Map(), names = new Map();
  const elementsOf = (f) => f.members ?? f.pieces ?? (f.parts ? Object.values(f.parts).flatMap(elementsOf) : [f.el]);
  function count(fields) {
    census = new Map(); latest = fields; blocks = new Map(); layouts = new Map(); names = new Map();
    for (const f of fields) {
      const seen = new Set();
      for (const el of placesOf(f)) for (let n = el; n && !seen.has(n); n = parentOf(n)) { seen.add(n); census.set(n, (census.get(n) ?? 0) + 1); }
    }
  }
  const holdsOthers = (node, field) => (census.get(node) ?? 0) > (placesOf(field).some((e) => contains(node, e)) ? field.size ?? 1 : 0);
  /** How many questions stand inside this node? */
  const questionsIn = (node) => census.get(node) ?? 0;
  /** The block that belongs to this question alone: its label, its hint, its little buttons ("Clear selection"). */
  function areaOf(field) {
    let area = field.spot?.box ?? field.container ?? field.rich ?? field.el;
    for (let n = parentOf(area); n && !holdsOthers(n, field) && !n.matches('form, main, dialog, body, html, [role="dialog"], [role="main"], [role="form"]'); n = parentOf(n)) area = n;
    return area;
  }
  const LISTLIKE = '[role="listbox"], [role="menu"], [role="tree"], [role="grid"], [role="option"], [class*="dropdown" i], [class*="picker" i], [class*="calendar" i], [class*="popover" i], [class*="popper" i], [class*="select2" i], [class*="flatpickr" i], [class*="pika-" i]';
  /** The list, calendar or small window this element is drawn in, when that stands apart from every question. `list`: only what looks like choices. */
  function popupOf(el, { list = false } = {}) {
    let hit = null;
    for (let n = el; n && n.localName !== 'body' && !questionsIn(n); n = parentOf(n)) if (n.matches(LISTLIKE) || (!list && (n.matches('[role="dialog"], dialog') || /^(?:absolute|fixed)$/.test(getComputedStyle(n).position)))) hit = n;
    return hit;
  }
  /** Is this one of the choices of a question, or the words beside one? */
  const isChoice = (field, el) => !!field.members?.some((m) => contains(m, el) || labelNodes(m).some((l) => contains(l, el)));
  /** Is this the row of an open list that says what the list shows already? */
  const isChosenRow = (field, el) => { const row = closest(el, ROW) ?? refs(el, 'aria-activedescendant')[0]; return !!row && norm(wordsOf(row)) === norm(read(field)); };

  /** A page that is being written itself: one in design mode, and the page inside an editor frame, which the page around it lists as one of its questions. */
  function isEditorPage() {
    if (document.designMode === 'on') return true;
    if (window === window.parent || !document.body?.isContentEditable) return false;
    try { return !!window.parent.document; } catch { return false; }
  }

  // ── What belongs to the site ──
  // Around an application stand the boxes of the site itself: its search and filters, its newsletter, the country switch, a chat, the
  // cookie window. None of them is a question, and a choice there may load another page. They are known by the place they stand in, by
  // what that place calls itself, and by what the button beside them does.

  /** Header, footer and menus of the page, not the header of an article or a form. Older sites have only the name for it. */
  const EDGE = `nav, [role="navigation"], [role="toolbar"], [role="menubar"], .ql-toolbar, .cke_top, .tox-toolbar, ${FILTERS},
    :is(header, footer, [role="banner"], [role="contentinfo"]):not(:is(main, article, section, form, dialog, [role="main"], [role="dialog"], [aria-modal="true"]) *),
    :is(body, body > div) > :is([id="header" i], [id="footer" i], [class~="header" i], [class~="footer" i], [class~="site-header" i], [class~="site-footer" i])`;
  /** What a search box asks for. */
  const SEEKS = /\bkey ?words?\b|\b(?:search|find)(?: for| by| in| all| our| open| the| this)* (?:jobs?|job titles?|titles?|roles?|positions?|openings?|vacanc(?:y|ies)|careers?|faqs?|site|website|help|messages?)\b|\b(?:stichwort|suchbegriff|mots? cles?|palabras? claves?|palavras? chave|parol[ae] chiave|trefwoord|nyckelord|sokord|sogeord|nokkelord|slow\w* kluczow)/;
  const ALERTS = /\b(?:job|e ?mail|career) ?(?:alerts?|agents?)\b|\b(?:job ?)?newsletters?\b|\bsubscribe\b|\bmailing list\b|\bnotify me\b|\bkeep me (?:posted|updated|informed)\b|\bsend me (?:\w+ )?(?:jobs?|alerts?|updates?|openings?)\b|\bjob ?abo\b|\babonnieren\b|\bsuchauftrag\b|\bs ?abonner\b|\balertes? (?:e ?mail|emploi)\b|\bcreer une alerte\b|\bsuscrib\w+\b|\b(?:crear|criar)(?: una?)? alerta\b|\bcrea(?: un)? ?alert\b|\bvacature ?alert\b|\babonne(?:er|ren)\b|\bprenumerera\b/;
  const SHARES = /\b(?:share|e ?mail|send|refer|recommend) (?:this )?(?:job|position|opening|vacancy|posting)\b(?! applic)|\b(?:tell|refer|e ?mail)(?: to)? (?:a|your) friend\b|\bweiterempfehlen\b/;
  const CHATS = /^(?:start|begin|open)(?: an?| the| your)?(?: live)? ?chat(?: now)?$|^chat (?:now|starten)$|\bchat with (?:us|an? \w+)\b|^live chat$|^start(?: the| a)? conversation$|^(?:demarrer|commencer|iniciar)(?: une?| la| le| el| o)? (?:chat|conversation|discussion|conversacion|conversa)$/;
  /** [what the button beside such boxes says, what has to be said there as well when that isn't enough, and may there be nothing but choices?] */
  const SERVES = [
    [/^(?:search|find)(?: for| all| our| open)* (?:jobs?|work|positions?|vacanc(?:y|ies)|roles?|openings?|careers?)$|^(?:jobs?|stellen\w*) (?:suchen|finden)$|^(?:rechercher|trouver)(?: \w+){0,2} (?:emplois?|offres?|postes?)$|^buscar(?: \w+)? (?:empleos?|trabajos?|ofertas?|vacantes|vagas?)$|^cerca(?: \w+)? (?:lavoro|offerte)$|^(?:zoek )?vacatures?(?: zoeken)?$/],
    [/^(?:search|find|go|ok|suchen?|finden|los|rechercher|chercher|buscar|pesquisar|procurar|cerca|zoek(?:en)?|sok|sog|szukaj|hae)$/, SEEKS],
    [/^(?:apply|clear|reset|remove|more|all|show|hide)(?: all| the| these)? filters?$|^filters?(?: results| jobs)?$|^show (?:\d+ )?(?:results|jobs)$|^filter (?:anwenden|zurucksetzen|loschen)$|^(?:appliquer|effacer|reinitialiser)(?: tous)?(?: les)? filtres$|^(?:aplicar|borrar|limpiar|limpar)(?: los| os)? filtros$|^filters? (?:wissen|toepassen)$/, null, true],
    [ALERTS], [SHARES], [CHATS],
    [/^(?:get|send|text|sms|e ?mail)(?: me)?(?: the| a| my| your| our)? (?:download )?(?:link|app)$|^download(?: the| our)? app$/, /\bapps?\b/],
  ];
  /** The same said by a heading or a name, for boxes whose button says nothing ("Submit"). */
  const PLACE = 'form, [role="form"], [role="region"], [role="complementary"], aside, section, dialog, [role="dialog"]';
  const isNamedSo = (text) => /^(?:job |site )?search(?: bar| form| box| jobs?)?$|^(?:filters?|refine)\b|\bfilter (?:results|jobs)\b/.test(text) || [ALERTS, SHARES, CHATS].some((rx) => rx.test(text));
  const CALLED = /(?:^|[\s_-])(?:newsletter|(?:job|e?mail)-?alerts?|subscribe|mailing-?list)(?=$|[\s_-])/i;
  /** The button of an application. */
  const LEADS_ON = /\b(?:next|continue|appl(?:y|ication)|weiter|bewerb\w*|suivant|continuer|postuler|candidatur\w*|siguiente|continuar|solicitud|avanti|volgende|solliciteren)\b/;
  const SIGNS_IN = /\b(?:sign ?in|log ?(?:in|on)|anmelden|einloggen|se connecter|connexion|iniciar sesion|entrar|accedi|inloggen|logga in|logg inn|log ind|zaloguj)\b/;
  /** A list of these switches the site when it stands apart from the form with the questions. */
  const SWITCHES = /^(?:(?:select|choose|change|your|the|a|site|preferred) )*(?:country|region|language|locale|lang|currency|land|sprache|wahrung|pays|langue|devise|pais|idioma|moneda|paese|lingua|valuta|taal)(?: (?:region|site|language|currency))*$/;
  /** The box of a chat: what is typed there is a message to somebody. */
  const WRITES = /^(?:(?:type|write|enter|send|compose)(?: \w+){0,3} (?:message|reply|response)s?(?: here| below)?|(?:nachricht|schreib\w*)(?: \w+){0,3} (?:eingeben|schreiben|nachricht)|(?:ecri\w*|tap\w*|saisi\w*|escrib\w*|escreva|digite|scrivi|typ)(?: \w+){0,2} (?:message|mensaje|mensagem|messaggio|bericht))$/;

  const PUSH = 'button, [role="button"], input[type="submit"], input[type="button"]';
  const saidOn = (b) => norm(b.localName === 'input' ? b.value : b.textContent.length < 80 ? b.textContent : '') || norm(attr(b, 'aria-label'));
  const formOf = (el) => el.form ?? closest(el, 'form');
  const isTyped = (f) => /^(?:text|textarea|combobox)$/.test(f.kind);
  /** What the last look took for the site's own: blocks of the page. And the edge of the page that holds the application after all. */
  let sites = [], home = null;
  /** Does it belong to the site around the application? */
  function ofSite(el) {
    if (sites.some((b) => contains(b, el))) return true;
    const edge = closest(el, `${EDGE}, ${DIALOG}`);
    return !!edge && edge !== home && !edge.matches(DIALOG);
  }
  /** Some boards ask their questions one by one in a chat. There the last message asks, and no choices are offered for it; a site that only offers its help says one thing. */
  function isInterview(el) {
    let talk = null;
    for (let n = parentOf(el), i = 0; n && i < 4 && !talk; n = parentOf(n), i++) talk = n.querySelector(TALK);
    const said = talk && !contains(talk, el) && !parentOf(talk).querySelector('input[type="radio"], input[type="checkbox"]') ? textIn(talk, { max: 4000 }).split('\n').filter((t) => oneLine(t)) : [];
    return said.length > 1 && said.some((t) => ASKS.test(t)) && !/\b(?:how (?:can|may) (?:i|we)|help|support|assist)\b/i.test(said.join(' '));
  }
  function withoutSite(found, all) {
    sites = []; home = null;
    if (!found.length) return found;
    const inside = (box) => found.filter((f) => contains(box, f.el));
    const words = (f) => norm(labelNodes(f.el).map((l) => l.textContent).join(' ')) || norm(attr(f.el, 'aria-label') || f.el.placeholder || attr(f.el, 'data-placeholder'));
    const pushes = all.filter((b) => b.matches(PUSH)).map((b) => ({ b, says: saidOn(b) })).filter((p) => p.says);
    const leadsOn = (box) => pushes.some((p) => LEADS_ON.test(p.says) && contains(box, p.b) && canSee(p.b));
    /** Few boxes, and none that an application has and these haven't. */
    const isSmall = (list) => list.filter(isTyped).length <= 5 && !list.some((f) => f.kind === 'file');

    for (const { b, says } of pushes) {
      const hit = SERVES.find(([rx]) => rx.test(says)), form = formOf(b);
      if (!hit || LEADS_ON.test(says) || b.matches('[aria-pressed], [aria-haspopup]') || !canSee(b)) continue;
      let box = parentOf(b);
      while (box && !inside(box).length) box = parentOf(box);
      const isFor = (x) => { const list = inside(x); return !x.matches('body, main') && isSmall(list) && (hit[2] || list.some(isTyped)) && list.every((f) => !isTyped(f) || formOf(f.el) === form) && !leadsOn(x); };
      if (!box || !isFor(box) || (hit[1] && !hit[1].test(`${norm(box.textContent)} ${inside(box).map(words).join(' ')}`))) continue;
      // The whole form when that is its only button. Without a form: what is searched for often stands in a block beside the place.
      if (form && isFor(form) && !pushes.some((p) => p.b !== b && p.b.type === 'submit' && contains(form, p.b))) box = form;
      else for (let up = parentOf(box); up && !up.matches('form') && isFor(up) && inside(up).every((f) => contains(box, f.el) || SEEKS.test(words(f))); up = parentOf(up)) box = up;
      sites.push(box);
    }

    for (const place of new Set(found.filter((f) => isTyped(f) && !ofSite(f.el)).map((f) => closest(f.el, PLACE)).filter(Boolean))) {
      const list = inside(place), first = list[0]?.el;
      if (!isSmall(list) || leadsOn(place)) continue;
      let area = place;
      while (parentOf(area) && !area.matches('body, main, article') && inside(parentOf(area)).length === list.length) area = parentOf(area);
      const heading = [...area.querySelectorAll(HEADING)].filter((h) => h.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
      if ([attr(place, 'aria-label'), ...refs(place, 'aria-labelledby').map((n) => n.textContent), heading?.textContent].some((t) => t && isNamedSo(norm(t))) || CALLED.test(`${attr(place, 'id')} ${attr(place, 'class')} ${attr(place, 'name')}`)) sites.push(place);
    }

    for (const f of found) {
      const { el } = f, says = isTyped(f) ? words(f) : '', form = formOf(el);
      // A chat asks as well: its box to write in and "Who are you?" are not for us, the choices it offers are.
      if (!WRITES.test(says) || (form && inside(form).filter(isTyped).length > 1)) { /* no chat */ } else if (isInterview(el)) home ??= closest(el, EDGE); // the box often stands in a "footer" of the chat
      else {
        const chat = closest(el, '[class*="chat" i], [class*="messeng" i], [class*="conversation" i], [role="dialog"], aside');
        sites.push(el, ...(chat && isSmall(inside(chat)) ? inside(chat).filter(isTyped).map((x) => x.el) : []));
      }
      const notice = closest(el, `${DIALOG}, [id*="cookie" i], [class*="cookie" i]`);
      if (notice && !notice.matches('body, html') && inside(notice).filter(isTyped).length < 2 && /\bcookies?\b/.test(norm(`${attr(notice, 'aria-label')} ${notice.textContent.slice(0, 400)}`))) sites.push(notice);
      if (/^(?:select|listbox|combobox)$/.test(f.kind) && !(form && (inside(form).length > 1 || leadsOn(form)))) {
        const switched = [words(f)].concat(words(f) ? [] : [norm(el.options?.[0]?.textContent), norm(el.name)]).find((t) => SWITCHES.test(t));
        if (switched && (/lang|locale|sprache|idioma|lingua|taal/.test(switched) || found.some((o) => isTyped(o) && formOf(o.el) && formOf(o.el) !== form && inside(formOf(o.el)).length > 1))) sites.push(el);
      }
    }

    // The sign-in boxes beside an application. Alone on the page they are the door to it.
    for (const secret of all.filter((el) => el.type === 'password' && !/new-/.test(attr(el, 'autocomplete')) && canSee(el))) {
      let box = parentOf(secret);
      while (box && !(inside(box).some(isTyped) && pushes.some((p) => SIGNS_IN.test(p.says) && contains(box, p.b)))) box = parentOf(box);
      if (box && inside(box).filter(isTyped).length < 3 && all.filter((el) => el.type === 'password' && contains(box, el)).length === 1 && found.some((f) => isTyped(f) && !contains(box, f.el) && !ofSite(f.el))) sites.push(box);
    }

    const rest = found.filter((f) => !ofSite(f.el));
    if (rest.length || !found.some((f) => !sites.some((b) => contains(b, f.el)))) return rest;
    // Nothing but what stands in the header or the footer: is it a whole form?
    const edges = new Set(found.map((f) => closest(f.el, EDGE)).filter(Boolean));
    home = [...edges].find((e) => !e.matches(FILTERS) && (inside(e).filter(isTyped).length > 2 || inside(e).some((f) => f.kind === 'file'))) ?? null;
    return found.filter((f) => !ofSite(f.el));
  }

  const GO_ON = /^(?:next(?: step)?|continue|proceed|review(?: (?:your |my )?application)?|submit(?: (?:your |my )?application)?|apply(?: now)?|send application|save (?:and|&) (?:continue|next)|weiter|bewerben|jetzt bewerben|absenden|suivant|continuer|postuler|siguiente|continuar|enviar(?: solicitud)?|avanti|volgende|solliciteren)\W*$/i;
  /**
   * An application opened in a window on top of the page (LinkedIn, Wellfound):
   * the search and message boxes behind it are not part of it. Cookie notices,
   * calendars and chat windows are no applications.
   */
  function inOpenWindow(found, all) {
    const windows = all.filter((el) => el.matches(DIALOG) && canSee(el));
    front = null;
    for (const box of windows.reverse()) {
      const inside = found.filter((f) => contains(box, f.el));
      if (!inside.length) continue;
      const asks = inside.filter((f) => f.kind !== 'radio' && f.kind !== 'checkbox' && !partOf(f));
      const goesOn = [...box.querySelectorAll('button, [role="button"], input[type="submit"]')].some((b) => canSee(b) && GO_ON.test(oneLine(textIn(b, { max: 60 })) || b.value || ''));
      const modal = attr(box, 'aria-modal') === 'true' || box.matches(':modal');
      if (asks.length > (modal ? 0 : 1)) front ??= box;
      if (inside.length < found.length && (goesOn || (asks.length > 1 && (modal || inside.length > found.length - inside.length)))) { front = box; return inside; }
    }
    return found;
  }
  /** The window with questions that lies over the page: nothing behind it can be pressed now. */
  let front = null;
  const frontWindow = () => (front?.isConnected && visible(front) ? front : null);

  /** Uploaders drawn twice, for phones and for computers: only the one that is shown counts. */
  function hiddenTwin(f, files) {
    const hiddenBox = (el) => { let top = null; for (let n = parentOf(el), i = 0; n && i < 8; n = parentOf(n), i++) if (getComputedStyle(n).display === 'none') top = n; return top; };
    const box = hiddenBox(f.el);
    if (!box?.querySelector('button, label, [role="button"]')) return false;
    let near = parentOf(box);
    for (let i = 0; near && i < 3; near = parentOf(near), i++) if (files.some((x) => x !== f && contains(near, x.el) && !hiddenBox(x.el))) return true;
    return false;
  }

  const DOCUMENT = /\b(?:resumes?|cvs?|curriculum(?: vitae)?|lebenslauf|curriculo|cover(?:ing)? letters?|anschreiben|motivations?(?:schreiben|brief)|lettre de motivation)\b/;
  const DROP_AREA = '.dz-clickable, [class*="dropzone" i], [class*="drop-zone" i], [class*="file-drop" i], [class*="uploader" i]';
  /** Where a file box belongs that hangs somewhere else: the heading and the button of an upload ("Add Resume*" [Select]), or the area to drop files on. */
  function uploadSpots() {
    const spots = [], isSeen = (n) => canSee(n) && !closest(n, `${IGNORED}, ${SITE_CHROME}`);
    const isTaken = (box) => (census.get(box) ?? 0) > 0 || !!box.querySelector('input[type="file"]') || spots.some((s) => s.box.contains(box) || box.contains(s.box));
    for (const n of collect('label, button, [role="button"], a:not([href]), a[href="#"], h2, h3, h4, h5, h6, legend, [role="heading"]')) {
      if (!isSeen(n)) continue;
      const text = oneLine(textIn(n, { max: 120 }));
      if (!text || text.length > 60 || !DOCUMENT.test(norm(text)) || (n.localName === 'a' && !TAKES_FILES.test(text))) continue;
      let box = n;
      for (let i = 0; i < 4 && box && !box.matches('button, [role="button"], a') && !box.querySelector('button, [role="button"]'); i++) box = parentOf(box);
      if (!box || box.localName === 'body' || isTaken(box)) continue;
      spots.push({ box, text, required: /[*✱∗]\s*$/.test(text) || !!box.querySelector('[aria-required="true"]') });
    }
    for (const box of collect(DROP_AREA)) if (box.localName !== 'input' && isSeen(box) && !isTaken(box)) spots.push({ box, area: box, text: oneLine(textIn(box, { max: 160 })) });
    return spots.sort((a, b) => (a.box.compareDocumentPosition(b.box) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }
  const spotOf = new WeakMap();
  /** The first box for the first place. Dropzone hangs a new box behind the others after every file: those that are known keep their place. */
  function giveSpots(lost) {
    const spots = lost.length ? uploadSpots() : [], had = lost.map((f) => spots.find((s) => s.box === spotOf.get(f.el))), free = spots.filter((s) => !had.includes(s));
    if (lost.length < spots.length) return;
    lost.forEach((f, i) => { const spot = had[i] ?? free.shift(); if (spot) { f.spot = spot; spotOf.set(f.el, spot.box); } });
  }
  /**
   * The button of the closed menu a file box waits in (ClearCompany: "Upload ▾"). In the menu "My account" it is none of this form.
   */
  function menuButton(el) {
    let menu = null;
    for (let n = parentOf(el), i = 0; n && i < 8; n = parentOf(n), i++) if (!rendered(n)) menu = n;
    const button = menu?.previousElementSibling;
    return button?.matches('button, [role="button"], a') && button.matches('[aria-haspopup], [aria-expanded], [data-toggle="dropdown"], [data-bs-toggle="dropdown"]') && visible(button) ? button : null;
  }
  function takesFile(el) {
    const button = menuButton(el);
    return button ? !el.disabled && TAKES_FILES.test(oneLine(textIn(button, { max: 120 }))) : usable(el, 'file');
  }

  /** "Drop files here or click to browse", "Upload resume": what an upload place says. */
  const TAKES_FILES = /^\W*(?:(?:drag|drop|ziehen|glisse[rz]|arrastr\p{L}+|trascina|sleep)(?!\p{L}).{0,90}|(?:click|tap) (?:here )?to (?:upload|attach|add|browse|select)(?!\p{L}).{0,60}|(?:upload|attach|choose|select|browse|add|import)(?: (?:a|an|your|my|the|new|from|for|pdf|or|and|drop|drag))*(?: (?:files?|documents?|attachments?|resumes?|résumés?|cvs?|device|computer|here))*|(?:datei|dokument|lebenslauf)\p{L}* (?:hochladen|auswählen|anhängen)|(?:télécharger|ajouter|joindre|parcourir)(?: .{0,30})?|(?:subir|adjuntar|cargar|anexar|enviar|carregar)(?: .{0,30})?(?:archivo|arquivo|ficheiro|cv|currículum|currículo))\W*$/iu;
  /**
   * An upload place without a file box: that comes with the window which opens (Airtable), or the page makes one when
   * the button is pressed. Only where a resume or cover letter is asked, and only on pages that show no file box at all.
   */
  function openers(raw) {
    if (raw.some((f) => f.kind === 'file')) return [];
    const taken = new Set(raw.flatMap(elementsOf)), out = [];
    for (const el of collect(`button, [role="button"], a:not([href]), a[href="#"], ${DROP_AREA}`)) {
      if (taken.has(el) || !canSee(el) || el.matches(':disabled') || closest(el, `${IGNORED}, ${SITE_CHROME}`) || out.some((o) => contains(o, el) || contains(el, o))) continue;
      const text = oneLine(textIn(el, { max: 160 })) || oneLine(attr(el, 'aria-label'));
      if (!text || text.length > 120 || !TAKES_FILES.test(text)) continue;
      const f = { el, kind: 'file' };
      if (DOCUMENT.test(norm(text)) || DOCUMENT.test(norm(around(f).text))) out.push(el);
    }
    return out;
  }

  function scan() {
    looks = new Map();
    try { return findFields(); } finally { looks = null; }
  }
  function findFields() {
    if (isEditorPage()) return [];
    const all = collect(`${CANDIDATE}, ${DIALOG}`).filter((el) => !closest(el, IGNORED));
    const covered = new Set(); // inside a widget that is driven through its <select>
    let found = [];
    for (const el of all) {
      const kind = kindOf(el);
      if (!kind || !(kind === 'file' ? takesFile(el) : usable(el, kind))) continue;
      if (closest(el, '.flatpickr-calendar:not(.inline)')) continue; // the month and year of the calendar that belongs to a box
      if ((kind === 'text' || kind === 'combobox') && isListSearch(el)) continue;
      if ((kind === 'radio' || kind === 'checkbox') && el.localName === 'input') { const box = closest(el, TOGGLE); if (box && box !== el) continue; }
      if ((kind === 'radio' || kind === 'checkbox') && el.localName !== 'input' && [...(el.closest('label')?.querySelectorAll(`input[type="${kind}"]`) ?? [])].some((n) => !contains(el, n) && usable(n, kind))) continue; // Jobvite: an icon beside the real one
      if (kind === 'select') { const w = drawnOver(el); if (w) for (const x of [w, ...w.querySelectorAll('*')]) if (!contains(x, el)) covered.add(x); }
      if (kind === 'text' && digitBoxes(el).indexOf(el) > 0) continue; // six boxes for one code are one question
      if ((kind === 'text' || kind === 'textarea') && TRAP_NAME.test(norm(`${el.name ?? ''} ${el.id} ${labelNodes(el).map((l) => l.textContent).join(' ')}`))) continue;
      found.push({ el, kind });
    }
    // The (closed) list that a button opens is part of the button.
    const lists = new Set(found.flatMap((f) => (f.kind === 'listbox' || f.kind === 'combobox' ? ['aria-controls', 'aria-owns'].flatMap((a) => refs(f.el, a).filter((n) => n !== f.el)) : [])));
    for (const l of [...lists, ...found.flatMap((f) => (f.kind === 'listbox' ? [f.el] : []))]) noteSearch(l);
    found = found.filter((f) => !lists.has(f.el) && !searches.has(f.el));
    const files = found.filter((f) => f.kind === 'file');
    if (files.length > 1) found = found.filter((f) => f.kind !== 'file' || !hiddenTwin(f, files));
    for (const el of openCalendars(found)) {
      found = found.filter((f) => !contains(el, f.el)); // its lists of months and years
      found.push({ el, kind: 'calendar', inline: true });
      all.push(el);
    }
    found = inOpenWindow(withoutSite(found, all), all);

    count(found); // every choice for itself: which words belong to which group depends on what stands between them
    const controls = found.map((f) => f.el); // for "is there another question in here?"
    const toggles = { radio: [], checkbox: [] };
    for (const f of found) toggles[f.kind]?.push(f.el);
    const taken = new Set();
    let raw = [];
    const push = (f) => { for (const e of elementsOf(f)) taken.add(e); raw.push(f); };
    const kinds = new Map(found.map((f) => [f.el, f.kind]));
    for (const el of all) {
      if (taken.has(el) || covered.has(el)) continue;
      const kind = kinds.get(el);
      if (!kind) {
        const pair = buttonGroup(el);
        if (pair && !pair.members.some((m) => taken.has(m)) && !ofSite(el)) push({ el: pair.members[0], kind: 'radio', members: pair.members, container: pair.box });
        continue;
      }
      if (kind === 'radio' || kind === 'checkbox') {
        const members = groupFor(el, kind, toggles[kind].filter((t) => !taken.has(t)), controls);
        const group = kind === 'radio' || members.length > 1;
        push(group ? { el: members[0], kind: kind === 'radio' ? 'radio' : 'checkbox-group', members, container: commonParent(members) } : { el, kind });
        continue;
      }
      push({ el, kind, ...(kind === 'calendar' && el.localName !== 'input' && el.localName !== 'button' && attr(el, 'role') !== 'button' ? { inline: true } : {}), ...(kind === 'textarea' && el.localName !== 'textarea' ? { rich: el.localName === 'iframe' ? editorIn(el) : el } : {}) });
    }
    count(raw);
    for (const f of openChoices()) { const at = raw.findIndex((r) => f.el.compareDocumentPosition(r.el) & Node.DOCUMENT_POSITION_FOLLOWING); raw.splice(at < 0 ? raw.length : at, 0, f); }
    count(raw);
    for (const f of raw) if (f.kind === 'radio' && f.members.length > 1 && takesSeveral(f)) f.kind = 'checkbox-group';
    // "Add Resume" [Select]: a menu with ways to upload, not a list of answers.
    const uploads = raw.filter((f) => f.kind === 'listbox' && DOCUMENT.test(norm(ownLabel(f.el) || around(f).text)));
    if (uploads.length) { raw = raw.filter((f) => !uploads.includes(f)); count(raw); }
    // File boxes far away from their button: hidden menus and drop zones at the end of the page.
    giveSpots(raw.filter((f) => f.kind === 'file' && isGeneric(ownLabel(f.el)) && isGeneric(attr(f.el, 'aria-label')) && isGeneric(around(f).text)));
    const doors = openers(raw);
    if (doors.length) { for (const el of doors) raw.push({ el, kind: 'file', opener: true }); raw.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)); count(raw); }
    const fields = joinPieces(joinDates(raw));
    count(fields);
    for (const f of fields) if (f.members?.length > 1 && holdsOthers(f.container, f)) f.size = 1 + fields.filter((o) => o.kind === 'text' && contains(f.container, o.el) && isOtherBox(o.el)).length;
    return fields;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 4. What does the page say about it?
  // ═════════════════════════════════════════════════════════════════════════

  const HEADING = 'h1, h2, h3, h4, h5, h6, legend, [role="heading"]';
  /** Text that names no question: stars, counters, the number of the question, "optional", error messages. */
  const NOISE = /^(?:[\s*✱∗•·.,:;|/()–—-]*|[$€£¥₹]|per|[i?ⓘ]|\(?(?:optional|required|mandatory|new)\)?\*?|(?:question|frage) ?#?\d{1,3} ?[.):]?|\d{1,3} ?[.)]|(?!24 ?\/ ?7\b)\d+ ?(?:\/|of) ?\d+(?: characters?)?.*|\d+ characters? (?:left|remaining).*|or|and|(?:this )?(?:field |question )?is (?:a )?required(?: field)?\.?|(?:a )?required field|error:?.*|(?:please )?(?:fill (?:in|out)|complete|answer) this (?:field|question)\.?|×|✕|loading\W*|current value is .*|(?:total )?\d+ (?:files?|items?) selected\b.*|no (?:files?|items?) (?:chosen|selected)\b.*)$/i;
  /** How many answers may be picked: never the question itself. */
  const HOW_MANY = [
    '(?:please |you (?:can|may) (?:also )?)?(?:select|choose|pick|check|tick|mark) (?:all (?:that|which) appl(?:y|ies)(?: to you)?|all applicable|(?:multiple|several|one or more|as many|any|up to \\w+|at least \\w+|(?:a )?max(?:imum)?(?: of)? \\w+|\\d+|one|two|three)(?: (?:of|the|following|possible|different|more|options?|answers?|choices?|items?|responses?|as|you|like|want|wish|need|that|apply|applicable|if|below|from|list|only|or))*)',
    '(?:(?:du kannst|sie konnen|bitte|es konnen) )?(?:mehrere|alle|eine?) (?:zutreffenden? |moglichen? )?(?:optionen?|antworten?|auswahlmoglichkeiten?)(?: (?:auswahlen|wahlen|ausgewahlt werden|moglich|sind moglich))+|mehrfach(?:auswahl|nennung(?:en)?|antworten?)(?: (?:ist|sind))? moglich',
    '(?:vous pouvez |veuillez )?(?:selectionne[rz]|choisi(?:r|ssez)|coche[rz]) (?:plusieurs|une ou plusieurs|toutes les|une) (?:options?|reponses?|cases?)(?: (?:possibles?|applicables?|qui s ?appliquent))*|plusieurs (?:reponses|choix) (?:sont )?possibles?',
    '(?:puedes? |por favor |voce pode |pode |puoi )?(?:selec\\w*|selez\\w*|elig\\w+|elegir|escog\\w+|escolh\\w+|scegli\\w*|marc\\w+) (?:varias|multiples|multiplas|una o mas|uma ou mais|una o piu|piu|todas (?:las|as)|tutte le|una?|uma) (?:opcion(?:es)?|opcoes|opcao|opzion[ei]|respuestas?|respostas?|rispost[ae])(?: (?:que (?:se )?(?:correspondan|apliquen|aplicam)|posibles|aplicaveis))*',
    '(?:je kunt |u kunt )?(?:meerdere|een of meer) (?:opties|antwoorden)(?: (?:selecteren|kiezen|zijn|mogelijk))+',
  ].join('|');
  /** "Jordan_CV.pdf (34 KB)": what was uploaded, not what is asked. */
  const FILE_NAME = /^\S(?:.{0,90}[^\s,.;:/|(])?\.(?:pdf|docx?|rtf|odt|txt|pages)(?:\s*\(?[\d.,]+\s*(?:bytes?|[kmg]i?b)\)?)?$/i;
  /** Labels that say what kind of box it is, not what belongs in it. */
  const FILE_TYPE = '(?:pdf|docx?|rtf|txt|odt|html?|jpe?g|png|gif|xlsx?|csv)';
  const GENERIC = new RegExp(`^(?:${[
    '(?:please )?(?:select|choose|pick|search|find|type(?= )|enter|write)(?: (?:here|one|an? option|an? answer|your answer|to search|text|option|a file|your file|files?|from .*|the .*option.*|value|or type|or select|answer|or drop.*|or drag.*|required))*',
    'select dots|start typing|files?|(?:hidden )?file (?:input|upload|name)|dates?|text(?: ?(?:box|area|field|input))?|input|(?:your |my )?answers?|(?:your )?response|value|current value is .*',
    'upload(?: (?:a |your )?(?:files?|documents?|options))?(?: here)?(?: \\d+ ?[mk]b.*)?|attach(?: (?:a )?files?)?|(?:or )?browse(?: (?:your )?(?:files?|device|computer))?(?: no files? (?:chosen|selected))?|drop (?:or select|files?|your files?).*|drag and drop.*|no (?:files?|items?) (?:chosen|selected).*|(?:total )?\\d+ (?:files?|items?) selected.*',
    '(?!.*(?:resume|\\bcv\\b|lebenslauf))(?:(?:(?:hier )?klicken|click|tap|cliquez|haga clic|haz clic|clique|clicca|klik)\\b.*\\b(?:files?|datei(?:en)?|fichiers?|archivos?|arquivos?|ficheiros?|bestand(?:en)?)\\b.*|(?:deposer|glisser|arrastrar?|ziehen)\\b.*\\b(?:datei(?:en)?|fichiers?|archivos?|arquivos?)|enter (?:it )?manually|(?:datei(?:en)?|fichiers?|archivos?)\\b.*\\b(?:ablegen|(?:rein|hin)?ziehen|deposer|glisser|arrastrar)\\b.*)',
    `(?:accepted|supported|allowed|valid|permitted) (?:file )?(?:formats?|types?|files?|extensions?).*|(?:the )?(?:max|maximum|file|max file|maximum file) size.*|${FILE_TYPE}(?:(?: (?:or|and|oder|und|ou|et|of))? ${FILE_TYPE})*(?: .*\\b(?:[mk]b|px)\\b.*)?`,
    '(?:us|u s|canadian|australian)? ?dollars?|usd|eur|euros?|gbp|cad|aud|inr|currency(?: symbol)?',
    '(?:question |frage )?\\d{1,3}|(?:segmented|combo|radio|button|toggle|check ?box|option)s? ?(?:control|group|list)|combo ?box|list ?box|drop ?down(?: (?:list|menu))?|single line text|multi(?:ple)? line text|rich text editor.*|options?|comments?|fields?|number|checkbox|yes(?: (?:or )?no)?|true|label|untitled.*|open|toggle(?: .*)?|required|optional|other response|choice|menu',
    HOW_MANY,
  ].join('|')})$`);
  const isGeneric = (t) => { const n = norm(t); return !n || GENERIC.test(n) || FILE_NAME.test(oneLine(t)); };

  function anchorOf(field) {
    if (field.spot?.area) return field.spot.area;
    if (field.members?.length > 1 || field.kind === 'date' || field.pieces) return field.container ?? field.el;
    if (field.members) return field.members[0];
    return field.el;
  }

  /** Blocks whose name is the name of the page, not of a question. */
  const LANDMARK = 'main, form, article, [role="main"], [role="form"], [role="dialog"], [role="tabpanel"], [role="document"], [role="application"]';
  const nameOf = (box) => (box.matches('[aria-labelledby], [role="group"], [role="radiogroup"], [role="region"], fieldset') && !box.matches(LANDMARK) ? groupName(box) : '');

  const holds = (k) => k.nodeType === Node.ELEMENT_NODE && (census.get(k) ?? 0) > 0;
  /** A conversation. What was said before the last message is answered already: the box below it is for that one. */
  const TALK = '[role="log"], [aria-label*="conversation" i], [class*="conversation" i], [class*="chat" i], [class*="message-list" i], [class*="messagelist" i]';
  function lastSaid(k, lines) {
    const talk = lines.length > 1 && lines.some((l) => ASKS.test(l.text)) && k.nodeType === Node.ELEMENT_NODE && (k.matches(TALK) ? k : k.querySelector(TALK));
    if (!talk) return lines;
    let node = talk, said = [talk];
    while (said.length === 1 && node.nodeType === Node.ELEMENT_NODE) { node = said[0]; said = [...childrenOf(node)].filter((c) => linesOf(c).length); }
    return said.length ? linesOf(said.at(-1)) : lines;
  }
  /** "[ ] years [ ] months": every box of the row is followed by its words, drawn the same way, and nothing stands before the first. */
  function wordsBehind(kids) {
    const at = kids.flatMap((k, i) => (holds(k) ? [i] : []));
    if (at.length < 2) return false;
    const says = (k) => linesOf(k).some((l) => !NOISE.test(l.text));
    if (kids.slice(0, at[0]).some(says)) return false;
    const next = at.map((i, n) => kids.slice(i + 1, at[n + 1] ?? kids.length).find(says));
    return next.every((k) => k && k.nodeName === next[0].nodeName && oneLine(k.textContent).length <= 40);
  }

  /** A row of boxes in a table: the words for a box stand at the top of its column, or (also seen) in the row right below it. */
  function columnWords(cell, row) {
    const cells = [...row.cells], first = cells.findIndex(holds), says = (c) => linesOf(c).map((l) => l.text).filter((t) => !NOISE.test(t)).join(' ');
    if (cells.slice(first).some((c) => !holds(c) && says(c))) return ''; // the words stand between the boxes
    const rows = [...(row.closest('table')?.rows ?? [])], at = rows.indexOf(row), titles = (r) => !!r && !holds(r) && [...r.cells].filter(says).length > 1;
    const from = titles(rows[rows.findIndex(holds) - 1]) ? rows.slice(0, at).findLast((r) => !holds(r)) : rows[at + 1];
    if (!titles(from)) return '';
    let left = cells.slice(0, cells.indexOf(cell)).reduce((n, c) => n + c.colSpan, 0);
    const title = [...from.cells].find((c) => (left -= c.colSpan) < 0);
    return title && says(title) ? [...cells.slice(0, first).map(says).filter((t) => t && !PART_TITLE.test(norm(t))), says(title)].join(' ') : ''; // "College", "Employer 2" only say which one it is
  }

  /**
   * The words printed next to a control: climbs out of it until something is
   * written there that names a question ("No file selected" doesn't), and stops
   * where the next question begins.
   * → { text: best guess for the label, all: everything found at that level }
   */
  function around(field) {
    const mine = elementsOf(field), isList = field.kind === 'combobox' || field.kind === 'listbox';
    let node = anchorOf(field), behind = '', spare = null;
    const next = field.kind === 'text' ? latest[latest.findIndex((f) => f.el === field.el) + 1] : null, unit = next && unitOf(next) ? next : null; // "$ [ ] per [Hour]" is one question
    // What a list shows as chosen, or while it is empty, stands in front of its box as well.
    const shows = isList ? (n) => n.nodeType === Node.ELEMENT_NODE && (n.matches(ANSWER) || standsEmpty(n)) : () => false, words = (k) => (shows(k) ? [] : linesOf(k, shows));
    // Words inside a group's own box but before its first choice are its question.
    if (mine.length > 1 && field.container && field.kind !== 'row') {
      const inside = linesBefore(field.container, mine[0], field);
      if (inside.length) { spare = pickLabel(inside); if (!spare.generic) return spare; }
    }
    for (let depth = 0; depth < 14; depth++) {
      const up = parentOf(node);
      if (!up || up.localName === 'body' || up.localName === 'html') break;
      const column = up.localName === 'tr' && holdsOthers(up, field) ? columnWords(node, up) : '';
      if (column && !isGeneric(column)) return { text: column, all: column, row: up };
      const kids = [...childrenOf(up)];
      const at = kids.indexOf(node);
      if (at >= 0 && wordsBehind(kids)) { const text = linesOf(kids.slice(at + 1).find((k) => linesOf(k).length)).map((l) => l.text).join(' '); return { text, all: text, after: true }; }
      let blocked = false;
      const before = [];
      if (at < 0) before.push(...linesOf(up, (n) => n !== node && contains(n, node) ? false : contains(node, n)));
      for (let i = at - 1; i >= 0 && !shows(up); i--) {
        const k = kids[i];
        if (k.nodeType === Node.ELEMENT_NODE && (census.get(k) ?? 0) > 0) { blocked = true; break; }
        before.unshift(...lastSaid(k, words(k)));
      }
      const real = before.filter((l) => !NOISE.test(l.text));
      if (real.length) { const hit = pickLabel(real); if (!hit.generic) return hit; spare ??= hit; }
      if (!holdsOthers(up, field)) { const name = nameOf(up); if (name && !isGeneric(name)) return { text: name, all: name }; }
      if (!behind) for (let i = at + 1; at >= 0 && i < kids.length; i++) {
        const k = kids[i];
        if (k.nodeType === Node.ELEMENT_NODE && (census.get(k) ?? 0) > 0) break;
        const t = words(k).map((l) => l.text).filter((x) => !NOISE.test(x));
        if (t.length) { if (!kids.slice(i + 1).some(holds)) behind = t.join('\n'); break; } // between two boxes it belongs to the next one
      }
      if (blocked || (holdsOthers(up, field) && !((census.get(up) ?? 0) === 2 && unit && contains(up, unit.el)))) break;
      node = up;
    }
    const last = behind.split('\n').find((t) => !isGeneric(t));
    if (last || !spare) return { text: last ?? behind.split('\n')[0] ?? '', all: behind, after: !!behind };
    return spare;
  }

  /**
   * Several controls behind one label: a salutation list in front of the first
   * name, a dial code in front of the number. The label belongs to the last
   * text box; the others only hear of it.
   */
  function sharedLabel(field) {
    let node = anchorOf(field);
    while (node && !holdsOthers(node, field)) node = parentOf(node);
    const size = node ? census.get(node) : 0;
    if (!node || node.localName === 'body' || size > 3) return null;
    const kin = latest.filter((f) => elementsOf(f).every((e) => contains(node, e)));
    if (kin.length !== size) return null;
    const own = textIn(node, { without: (n) => kin.some((f) => elementsOf(f).includes(n)) || n.matches('[role="listbox"], [role="option"], button') });
    if (/\p{L}{3,}/u.test(own)) return null; // they have words of their own
    const near = around({ el: node, kind: 'row', members: kin.flatMap(elementsOf), container: node, size });
    if (!near.text || near.after || near.generic) return null;
    const main = kin.filter((f) => f.kind === 'text' || f.kind === 'textarea').at(-1) ?? kin.at(-1);
    return { ...near, mine: main.el === field.el };
  }
  const isDate = (f) => f.kind === 'date' || f.kind === 'calendar' || (f.kind === 'text' && (/^(?:date|month)$/.test(f.el.type) || DATE_HINT.test(f.el.placeholder)));
  /** Two dates in one block, with nothing else but perhaps a tick box ("I still work here"): a start and an end. → { side, text: the label they share } */
  function rangeOf(field) {
    if (!isDate(field)) return null;
    let node = anchorOf(field);
    while (node && node.localName !== 'body' && !holdsOthers(node, field)) node = parentOf(node);
    if (!node || node.localName === 'body') return null;
    const kin = latest.filter((f) => contains(node, f.el)), dates = kin.filter(isDate);
    if (dates.length !== 2 || kin.some((f) => f.kind !== 'checkbox' && !isDate(f))) return null;
    const name = nameOf(node), near = name && !isGeneric(name) ? { text: name } : around({ el: node, kind: 'row', members: kin.flatMap(elementsOf), container: node, size: kin.length });
    return { side: dates[0].el === field.el ? 'start' : 'end', text: near.after ? '' : near.text };
  }
  const SKIP_NEAR = 'button, [role="button"], a[href="#"], a[href=""], a[href^="javascript:"], a:not([href]), [role="alert"], [aria-live="assertive"], [role="listbox"], [role="tooltip"], [role="status"], .error, .error-message, .invalid-feedback, .help-block.error';
  /** "File Name | Date Submitted": the heads of a table that only shows things name no question. */
  const headsList = (n) => n.localName === 'thead' && !holds(n.parentElement) && [...n.querySelectorAll('th, td')].filter((c) => /\p{L}/u.test(c.textContent)).length > 1;
  /** "option Yes, selected": said to screen readers only. */
  const whispers = (n) => n.matches('[aria-live], [role="log"]') && !visible(n);
  function linesOf(node, without) {
    if (node.nodeType === Node.TEXT_NODE) { const t = oneLine(node.data); return t ? [{ text: t, heading: false }] : []; }
    if (node.nodeType !== Node.ELEMENT_NODE || NO_TEXT.has(node.localName) || node.matches(SKIP_NEAR) || !rendered(node) && getComputedStyle(node).display !== 'contents' || whispers(node)) return [];
    const heading = node.matches(HEADING) || !!node.querySelector(HEADING);
    const r = node.getBoundingClientRect();
    const hiddenBox = r.height === 0 && getComputedStyle(node).overflow === 'hidden';
    if (hiddenBox) return [];
    const titles = heading ? new Set([node, ...node.querySelectorAll(HEADING)].filter((n) => n.matches(HEADING)).map((n) => wordsOf(n, { without: badge }))) : null;
    return textIn(node, { without: (n) => n.matches(SKIP_NEAR) || whispers(n) || without?.(n) || badge(n) || headsList(n) }).split('\n').filter(Boolean).map((text) => ({ text, heading, title: !!titles?.has(text) }));
  }
  function linesBefore(box, first, field) {
    const out = [];
    let passed = null;
    (function walk(node) {
      for (const k of childrenOf(node)) {
        if (k === first || (k.nodeType === Node.ELEMENT_NODE && contains(k, first))) {
          if (k === first) return true;
          // The wrapper of the first choice holds that choice's label, not the question.
          if (!elementsOf(field).some((m) => m !== first && contains(k, m))) return true;
          return walk(k) ?? true;
        }
        if (holds(k)) { out.length = 0; passed = k; } else out.push(...linesOf(k)); // what stands before another question's control belongs to that question
      }
      return undefined;
    })(box);
    const labels = new Set(field.members?.map((m) => optionText(m, field)));
    if (passed?.matches(`input, ${TOGGLE}`)) labels.add(optionText(passed)); // "( ) No Veteran status": the last choice before this question
    return out.filter((l) => !NOISE.test(l.text) && !labels.has(l.text) && !(field.parts && isPart(l.text)));
  }
  const ASKS = /\?\W*$/;
  /** Several lines before a control: the one that asks, else the first that isn't just a section heading. */
  function pickLabel(lines) {
    // Another heading in between: what stands before it belongs to something else (an empty list of jobs, say).
    const from = lines.findLastIndex((l, i) => i > 0 && l.title && !isGeneric(l.text));
    if (from > 0 && !lines.slice(0, from).some((l) => ASKS.test(l.text) && !l.title)) return pickLabel(lines.slice(from));
    const all = lines.map((l) => l.text).join('\n');
    const useful = lines.filter((l) => !isGeneric(l.text));
    if (!useful.length) return { text: lines[0].text, all, generic: true };
    if (useful.length < lines.length) return { ...pickLabel(useful), all };
    const asks = lines.find((l) => ASKS.test(l.text));
    if (asks) return { text: asks.text, all };
    const plain = lines.filter((l) => !l.heading);
    const near = lines.at(-1);
    const first = lines[0].heading && plain.length && plain.at(-1).text.length <= 60 && !/[.!:]$/.test(plain.at(-1).text) ? near : lines[0];
    return { text: first.text, all, heading: first.heading };
  }

  /** "First" and "Full Name": the title of a group with other boxes in it is no part of this one's name. */
  const titlesOthers = (n, el) => { const box = n.localName === 'legend' ? n.closest('fieldset') : n.id ? el.closest(`[role="group"][aria-labelledby~="${CSS.escape(n.id)}"]`) : null; return !!box && (census.get(box) ?? 0) > 1; };
  /** A mark in an element of its own among the words of a name: "0/50", "Optional", "New". "Required" is a star in words. */
  function badge(n) {
    const t = n.childElementCount ? '' : oneLine(n.textContent);
    return !/[\p{L}\d]/u.test(t) ? false : MUST_BADGE.test(t) ? ' *' : NOISE.test(t);
  }
  /** The words of a name without its marks and without what the site complains about, unless there are no others. */
  function nameIn(node, without) {
    const skip = (n) => n.matches('input, select, textarea') || without?.(n), t = oneLine(textIn(node, { without: (n) => skip(n) || n.matches(COMPLAINTS) || badge(n) }));
    return /\p{L}/u.test(t) ? t : wordsOf(node, { without: skip });
  }
  const HALF_A_NAME = /^(?:amount|value|time ?frame|frequency|period|currency|unit|per|min(?:imum)?|max(?:imum)?)$/i;
  /** Text of the control's own label: { text, named } ('' when it has none or only a generic one). */
  function ownLabel(el) {
    const parts = [];
    const by = refs(el, 'aria-labelledby').filter((n) => n !== el && !contains(n, el) && !contains(el, n)), own = by.filter((n) => !titlesOthers(n, el));
    // iCIMS: "Desired Salary Min" + "Amount", "Timeframe". Such a word is no name by itself.
    const named = (own.length && !own.every((n) => HALF_A_NAME.test(nameIn(n).replace(STAR, '').trim())) ? own : by).map((n) => nameIn(n)).filter(Boolean);
    const useful = named.filter((t) => !isGeneric(t));
    parts.push(...(useful.length ? useful : named));
    if (!useful.length) for (const l of labelNodes(el)) {
      const byRef = refs(l, 'aria-labelledby').filter((n) => !contains(n, el)).map((n) => nameIn(n)).filter((t) => t && !isGeneric(t));
      if (byRef.length) { parts.push(...byRef); continue; }
      const other = (n) => n === el || contains(n, el) && n.matches('[role="combobox"], [aria-haspopup]') || n.matches('button, [role="button"], [role="listbox"], [role="option"], [role="alert"]') && !contains(n, el);
      const bare = textIn(l, { without: (n) => other(n) || !contains(n, el) && (n.matches(COMPLAINTS) || badge(n)) }), t = /\p{L}/u.test(bare) ? bare : textIn(l, { without: other });
      if (t || !parts.length) parts.push(t || (rendered(l) ? '' : oneLine(l.textContent)));
    }
    const names = parts.filter((t) => !isGeneric(t)); // d.vinci: a second label says "Klicken oder Dateien hier ablegen"
    return sayOnce(names.length ? names : parts).join(' ');
  }
  /** "Attach Portfolio", "Upload your resume", "Lebenslauf hochladen": a name, and what to do about it. */
  const DO_IT = /^(?:attach|upload|add|choose|select|browse|enter|joindre|ajouter|subir|adjuntar|cargar|anexar|carregar|caricare?|allegare?)\s+(?:(?:an?|the|your|une?|votre|le|la|l'|su|tu|el|seu|sua|il|uma?)\s+)?|\s+(?:hochladen|anhängen|hinzufügen|uploaden|toevoegen)$/i;
  /** "Address" and "*Address" are one name, and so are "Resume" and "Attach Resume": said once, plainly, with its star. */
  function sayOnce(parts) {
    const out = [], name = (t) => t.replace(STAR, '').trim(), bare = (t) => norm(name(t).replace(DO_IT, '')), verb = (t) => DO_IT.test(name(t));
    for (const p of parts.filter(Boolean)) {
      const i = out.findIndex((s) => s === p || (bare(p) && bare(s) === bare(p))), had = out[i];
      if (i < 0) out.push(p);
      else if (verb(had) !== verb(p)) { const [plain, other] = verb(had) ? [p, had] : [had, p]; out[i] = STAR.test(plain) || !STAR.test(other) ? plain : `${plain} *`; }
      else if (STAR.test(p)) out[i] = p;
    }
    return out;
  }

  const NAMES = ['name', 'id', 'data-automation-id', 'data-qa', 'data-testid', 'data-test', 'data-test-id', 'data-field', 'data-ui', 'data-name', 'formcontrolname', 'ng-model', 'v-model'];
  const namesOf = (el) => NAMES.map((a) => attr(el, a)).filter(Boolean).join(' ');
  /** Workday wraps each control in <div data-automation-id="formField-startDate">: the only hint that "Month" belongs to the start date. */
  function wrapperNames(el) {
    const bits = [];
    for (let n = parentOf(el), i = 0; n && i < 3 && n.localName !== 'body'; n = parentOf(n), i++) for (const a of ['data-automation-id', 'data-qa', 'data-testid', 'id', 'name']) { const v = attr(n, a); if (v && v.length < 80) bits.push(v); }
    return bits.join(' ');
  }

  const SECTIONS = [
    [null, /\bequal (?:employment |opportunit)|\beeoc?\b|\bself identif|\bdemographics?\b|\bdiversity\b|\bvoluntary\b/],
    [null, /\bsignatures?\b/],
    [null, /^(?:prior|previous|past|former) (?:employment|work|experience|jobs?) (?:at|with|for|by|here)\b/], // "… at Acme": have you worked here before?
    ['reference', /\breferences?\b|\breferees?\b/],
    ['emergency', /\bemergency\b/],
    [null, /\bquestions?\b|\bquestionnaire\b/], // "Answer these questions from the employer"
    ['military', /^(?:u ?s )?(?:military|armed forces)(?: (?:service|history|experience|background|record|information|details))*$/],
    ['education', /\b(?:education|educational|academic|school(?:ing)?|universit\w*|college|degrees?|studies|qualifications?)\b/],
    ['experience', /\b(?:(?:work|employment|job|professional|career|relevant)\s+(?:experiences?|history|background)|experiences?|employment|employers?|previous (?:jobs?|positions?|roles?)|positions? held)\b/],
    [null, /\b(?:personal|contact|profile|about you|your (?:details|information)|links?|documents?|attachments?|questions?|additional|preferences|address|skills|summary|(?:your|social|online|web|my) profiles|(?:message|note) (?:to|for) (?:the|our|us))\b/],
    ['certification', /^(?:\w+ )?(?:(?:professional|and|or) |(?:licen[cs]es?|licensures?|certifications?|certificates?|credentials?)(?: |$))+(?:\d+ ?)?$/],
    ['language', /^(?:\w+ )?languages?(?: (?:skills?|proficienc(?:y|ies)|spoken))?(?: \d+)?$/],
  ];
  /** Lists of one line each: only their heading tells, a box called "language" is no such list. */
  const LINES = ['certification', 'language'];
  /** Blocks that may hold a single question: a heading "Skills" ends the search, a heading "Address" may still be the school's. */
  const OF_ONE = /^(?:\w+ )?(?:skills?|languages?|certifications?|certificates?|licen[cs]es?|resume(?: cv)?|cv(?: resume)?|documents?|attachments?|websites?|social (?:network|media|links?|profiles?).*|cover letter|portfolio|links?)(?: section)?$/;
  const PAGE_WIDE = /\b(?:candidate|user|applicant|apply|application|customer|job) (?:experience|education)\b|\bexperience(?: |$)(?:cloud|manager|page|builder)\b|\b(?:employment|job|work|position) (?:application|desired|sought|wanted|preferences?|eligibility|interests?|opportunit(?:y|ies)|type|status)\b|\b(?:desired|preferred) (?:employment|job|work|position)\b|\bapplication for (?:employment|work)\b|\bemployment\b(?=.*\bapplication\b)/g;
  /** [kind] of the section a text names, undefined when it names none. "Education and Experience" is a page, not a section. */
  function sectionIn(text) {
    const t = norm(text).replace(PAGE_WIDE, '');
    if (!t) return undefined;
    const hits = SECTIONS.filter(([, rx]) => rx.test(t));
    return hits[0]?.[0] && hits.some(([k]) => k === 'education') && hits.some(([k]) => k === 'experience') ? undefined : hits[0];
  }

  /** The name a block gives itself: its legend, or what aria-label says. */
  const titleOf = (node) => (node.matches('fieldset, [role="group"], [role="region"], section, [aria-labelledby]') ? groupName(node) : '');
  const levelOf = (h) => Number(/^h([1-6])$/.exec(h.localName)?.[1] ?? attr(h, 'aria-level')) || 2;
  /** "Job 2": a heading that counts the entries of a list. */
  const COUNTED = /\b(?:jobs?|positions?|roles?|employ\w*|compan\w*|schools?|colleges?|universit\w*|institutions?|degrees?|educations?|experiences?|entry|references?|referees?|languages?|certificat\w*|licen[cs]es?)\b(?:.{0,20}\W)?(\d{1,2})\W*$/i;

  /** "Previous Employment 2- Company", "Employer 2", "Position, Row 3": the number of the entry. Not "Address line 2", "Phone 2" or "Experience: 2 years". */
  const NTH = /\b(?:(jobs?|positions?|employ\w+|compan(?:y|ies)|experiences?)|(schools?|colleges?|universit(?:y|ies)|degrees?|educations?)|(references?|referees?)|history|entry|row)\W{0,3}(\d{1,2})\b(?![\d%+]|\W{0,2}(?:years?|yrs|months?|weeks?|days?|hours?)\b|\s*(?:-|–|to|or)\s*\d)/i;
  const nthIn = (label) => { const [, job, school, person, nth] = NTH.exec(label) ?? []; return Number(nth) ? { nth: Number(nth) || null, kind: job ? 'experience' : school ? 'education' : person ? 'reference' : null } : null; };

  /** "Employment 2", "Entry 1 of 10" */
  const numberIn = (t) => Number((/(\d{1,2}) ?(?:of|\/|von|de|sur|di|van|av|z) ?\d{1,2}\W*$/i.exec(oneLine(t)) ?? /(?:^|\D)(\d{1,2})\W*$/.exec(oneLine(t)))?.[1]) || null;

  // ── Titles that are no headings for the browser ──
  // A line in bold or capitals, a separator with words in it, the caption of a table. Labels are often drawn the same way: a title stands
  // alone (the box after it has words of its own) and names a part of an application, or looks like the others here that do.
  const PART_WORDS = 'profiles|social|online|web|hiring|message|team|to|your|my|the|applicants?|candidates?|relevant|previous|prior|past|current|present|former|most|recent|last|other|additional|general|first|second|third|professional|personal|business|company|work|jobs?|employment|employers?|positions?|held|education(?:al)?|academic|school(?:ing|s)?|high|graduate|undergraduate|secondary|trade|vocational|technical|college|universit(?:y|ies)|degrees?|qualifications?|training|military|voluntary|equal|opportunity|eeoc?|emergency|contacts?|in|case|of|digital|electronic|e|signatures?|disclaimer|home|mailing|permanent|street|address|experiences?|history|background|records?|information|info|details?|references?|referees?|self|identification|disclosures?|survey|questionnaire|demographics?|diversity|and|or|for|no|\\d{1,2}';
  const PART_TITLE = new RegExp(`^(?:(?:${PART_WORDS})(?: |$))+$`);
  /** "Employment History", "In case of emergency": a part and nothing else. Not "Employment Type", nor "Direct Experience". */
  const namesPart = (text) => PART_TITLE.test(norm(text)) && !!sectionIn(text) && !LINES.includes(sectionIn(text)[0]);
  /** Small titles inside the block of one job or school. */
  const INNER = /^(?:dates?|duration|period|from|to|start|end|months?|years?|reasons?|duties|responsibilit\w+|supervisors?|managers?|salary|pay|wages?|address|location|phone|description|position|job title|title|name|company|employer|school|degree|major|gpa|more|details?)\b/;
  const TELLS = /[.!;,]$|^(?:please|note|important|if|list|enter|use|attach|check|select|complete|begin|start(?:ing)? with)\b/i;
  /** → { el, text, look, level, sure } or null */
  function titleLine(kid) {
    if (NO_TEXT.has(kid.localName) || kid.textContent.length > 600 || kid.matches(`label, legend, ${SKIP_NEAR}`) || !rendered(kid)) return null;
    let el = kid, path = '', next = kid;
    while (next?.nodeType === Node.ELEMENT_NODE) { el = next; path += ` ${el.localName}`; next = [...childrenOf(el)].find((n) => n.nodeType !== Node.COMMENT_NODE && oneLine(n.textContent)); }
    const text = oneLine(el.textContent);
    if (!/\p{L}{3}/u.test(text) || text.length > 60 || /\?/.test(text) || el.matches('a, button') || textIn(kid).split('\n')[0] !== text) return null;
    const { fontSize, fontWeight } = getComputedStyle(el), bold = fontWeight >= 600, capitals = text === text.toUpperCase() && text !== text.toLowerCase();
    const sure = kid.matches('[role="separator"], caption');
    if (!sure && !bold && !capitals && (oneLine(kid.textContent) !== text || !namesPart(text))) return null;
    return { el, text, sure, look: `${path} ${fontSize} ${bold} ${capitals}`, level: 7 - (parseFloat(fontSize) + (bold ? 0.5 : 0)) / 1000 }; // below every real heading; the bigger one is above the smaller one
  }
  /** Does the line after which `kids` follow stand alone, or is it the label of the next box? */
  function standsAlone(text, kids) {
    const next = kids.find((k) => holds(k) || linesOf(k).some((l) => !NOISE.test(l.text)));
    if (!next || !holds(next)) return !!next;
    const field = latest.find((f) => contains(next, elementsOf(f)[0]));
    return !field || quickName(field) !== norm(text);
  }
  function drawnTitles(box, order) {
    const all = [...order].flatMap(([kid, at]) => { const line = (census.get(kid) ?? 0) > 0 ? null : titleLine(kid); return line ? [{ ...line, at, box, kid }] : []; });
    if (!all.some((l) => l.sure || namesPart(l.text))) return [];
    const kids = [...childrenOf(box)], alone = (l) => l.sure || standsAlone(l.text, kids.slice(kids.indexOf(l.kid) + 1));
    const parts = all.filter((l) => (l.sure || namesPart(l.text)) && alone(l)), looks = new Set(parts.map((l) => l.look));
    const same = all.filter((l) => looks.has(l.look) && !parts.includes(l)), labels = new Set(same.filter((l) => !alone(l)).map((l) => l.look)); // here labels are drawn like this
    return [...parts, ...same.filter((l) => !TELLS.test(l.text) && !INNER.test(norm(l.text)))].filter((l) => l.sure || !labels.has(l.look)).map((l) => ({ ...l, mute: !namesPart(l.text) }));
  }
  /** The drawn titles anywhere in a block. */
  const drawnIn = (node) => (holds(node) ? [...childrenIn(node).heads.filter((h) => h.look).map((h) => h.text), ...[...node.children].flatMap(drawnIn)] : []);

  /** The children of one box: their places, the headings among them (alone, or in a wrapper without any question), and which child every question is in. */
  function childrenIn(box) {
    let out = layouts.get(box);
    if (out) return out;
    const order = new Map([...box.children].map((kid, i) => [kid, i])), heads = [];
    layouts.set(box, out = { order, heads, places: null });
    for (const [kid, at] of order) {
      if ((census.get(kid) ?? 0) > 0) continue;
      const el = kid.matches(HEADING) ? kid : kid.querySelector(HEADING);
      if (!el || el.localName === 'legend' || !rendered(el)) continue; // a legend names the whole fieldset, not the block after it
      if (el !== kid && oneLine(kid.textContent).length > (at === 0 && el.parentElement === kid ? 600 : 160)) continue; // a job advertisement
      const text = wordsOf(el);
      if (text) heads.push({ el, at, text, level: levelOf(el), box });
    }
    const drawn = drawnTitles(box, order).filter((l) => !heads.some((h) => h.at === l.at));
    if (drawn.length) { heads.push(...drawn); heads.sort((a, b) => a.at - b.at); }
    return out;
  }
  /** <div><h2>References</h2>…</div> after <h3>Employment</h3>: a block with a title of its own that is as big and names another part. */
  function opensOther(kid, { level, text }) {
    const own = holds(kid) && kid.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]'), mine = sectionIn(text), other = own && mine && levelOf(own) <= level && sectionIn(wordsOf(own));
    return !!other && other[0] !== mine[0] && !SOME_PLACE.test(norm(wordsOf(own))) && !!(own.compareDocumentPosition(latest.find((f) => contains(kid, f.el)).el) & Node.DOCUMENT_POSITION_FOLLOWING);
  }
  /** A heading's part of the form goes on to the next heading that is as big: { nodes, fields } */
  function below(h) {
    const here = childrenIn(h.box), end = Math.min(here.heads.find((x) => x.at > h.at && x.level <= h.level)?.at ?? Infinity, [...here.order].find(([kid, at]) => at > h.at && opensOther(kid, h))?.[1] ?? Infinity), inside = ([at]) => at > h.at && at < end;
    const childWith = (el) => { for (let n = el; n; n = parentOf(n)) if (n.parentNode === h.box) return here.order.get(n); return -1; };
    here.places ??= latest.map((f) => [childWith(elementsOf(f)[0]), f]);
    return { fields: here.places.filter(inside).map(([, f]) => f), nodes: () => [...here.order].map(([n, at]) => [at, n]).filter(inside).map(([, n]) => n) };
  }
  /** The headings among a block's older neighbours that it still belongs to, the nearest first. */
  function headsOver(node) {
    const box = node.parentNode;
    if (!box?.children) return [];
    const { order, heads } = childrenIn(box), at = order.get(node), out = [];
    let level = 9, counted = false;
    for (let i = heads.length - 1; i >= 0; i--) {
      const h = heads[i], nth = COUNTED.test(h.text);
      if (h.at >= at || h.level >= level || (nth && counted)) continue;
      out.push(h);
      if (nth) counted = true; else level = h.level; // "Work experience", "Job 1", "Job 2" are often written equally big
    }
    return out;
  }

  /** What a box is called, worked out once per look at the page: enough to know what a whole block is about. */
  function quickName(f) {
    if (!names.has(f)) names.set(f, norm(ownLabel(f.el) || attr(f.el, 'aria-label') || (f.members?.length > 1 && f.container ? groupName(f.container) : '') || f.el.placeholder || around(f).text));
    return names.get(f);
  }
  /** A few boxes for a name, a relationship and a phone number: somebody else's data. */
  function aboutSomeoneElse(node, size) {
    if (size < 3 || size > 8 || !/relation/i.test(node.innerHTML)) return false;
    const inside = latest.filter((f) => contains(node, f.el));
    if (inside.some((f) => f.kind === 'file')) return false;
    const names = inside.map(quickName);
    const many = (rx) => names.filter((t) => rx.test(t)).length > 1;
    return names.some((t) => /^(?:your )?relation(?:ship)?(?: (?:to|with) .{0,30})?$/.test(t)) && !many(/\be ?mail\b/) && !many(/\b(?:phone|mobile|telephone)\b/);
  }
  /** "Employment" over boxes for the applicant's own name and e-mail is the title of the whole form: no job, no school is asked for. */
  const OWN_NAME = /^(?:(?:your|legal|applicants?|candidates?) )*(?:first|last|full|middle|given|family) name\b/;
  const OF_A_JOB = /\b(?:company|employer|supervisor|manager|duties|responsibilit\w*|leaving|school|college|university|institution|degree|major|gpa)\b/;
  function titlesForm(fields) {
    const said = fields.slice(0, 12).map(quickName).filter((t) => t.split(' ').length <= 5), some = (rx) => said.some((t) => rx.test(t));
    return (some(OWN_NAME) || (some(/^(?:your )?name$/) && some(/^(?:your )?e ?mail\b/))) && !some(OF_A_JOB);
  }

  /** Which section does this heading open for the questions below it? [kind], [null] for "none of the lists", undefined when it doesn't say. */
  function opens(heading, fields) {
    if (!heading || heading.length > 60 || /\?/.test(heading) || !fields.length) return undefined;
    const alone = fields.length === 1, found = sectionIn(heading), one = OF_ONE.test(norm(heading));
    const repeats = alone && norm(ownLabel(fields[0].el)) === norm(heading); // a frame around one box that only repeats the box's label
    const hit = !alone || !LINES.includes(found?.[0]) ? found : repeats ? undefined : [null];
    if (hit && (hit[0] === 'experience' || hit[0] === 'education') && titlesForm(fields)) return undefined;
    if (hit) return !alone || /\d$/.test(heading) || (!hit[0] && one) ? hit : undefined;
    return one && !repeats ? [null] : undefined;
  }
  /** What the name or the contents of one block say. */
  function blockOf(node) {
    const known = blocks.get(node);
    if (known) return known;
    const out = {};
    blocks.set(node, out);
    const size = census.get(node) ?? 0;
    if (!size) return out;
    if (aboutSomeoneElse(node, size)) { out.hit = ['reference']; return out; }
    const heading = titleOf(node), inside = () => latest.filter((f) => contains(node, f.el));
    if (heading) { out.heading = heading; out.hit = opens(heading, inside()); }
    if (size > 1) {
      const component = node.localName.includes('-') ? node.localName : ''; // <oc-education-edit-form>
      out.mark = sectionIn([...['data-automation-id', 'data-qa', 'data-test', 'data-testid', 'data-test-id', 'data-cy', 'data-ui', 'id', 'name'].map((a) => attr(node, a)), component].join(' '))?.[0];
      out.style = sectionIn(attr(node, 'class').replace(/\S+-id-\d+(?!\S)/g, ''))?.[0]; // "experience-id-2" (Jobylon) says which level the job is for
      if ((out.mark || out.style) && titlesForm(inside())) out.mark = out.style = undefined;
    }
    return out;
  }
  /** "Previous Employer:" names one of a list, perhaps of the references. "Company Address" doesn't say whose: it stays with the job, the school or the referee around it. */
  const ONE_OF = /^(?:(?:current|present|previous|former|last|most|recent|first|second|third|other|name|of|the|your|professional) )*(?:employers?|company|companies|school|college|university|job|position)(?: \d{1,2})?$/;
  const SOME_PLACE = /^(?!.*\b(?:home|your|my|current|present|previous|permanent|mailing|residential|physical|postal|primary|legal|applicants?|candidates?|personal|e ?mail)\b).*\baddress\b/;
  const OF_COMPANY = /\b(?:company|business|organi[sz]ation|firm)\b/, OF_SOMEBODY = /\b(?:relatives?|spouse|partner|parents?|guardian|kin|landlord|physician|doctor|supervisor|manager|friend)\b/;
  const THEIRS = ['reference', 'emergency'];
  /** "My Experience" over jobs, schools, skills and a resume is the title of the page. */
  function titlesPage(nodes, own, kind) {
    const heads = nodes.flatMap((n) => [n, ...n.querySelectorAll(HEADING)]).filter((h) => h.matches(HEADING) && h !== own && rendered(h)).map((h) => wordsOf(h));
    const inner = [...heads, ...nodes.flatMap(drawnIn)].filter((t) => t && t !== own && t.length <= 60 && !/\?/.test(t) && !SOME_PLACE.test(norm(t)) && !(THEIRS.includes(kind) && ONE_OF.test(norm(t)))).map(sectionIn).filter(Boolean);
    return inner.some(([k]) => k && k !== kind) || inner.filter(([k]) => !k).length > 1;
  }
  /** What a heading decides for the questions below it, worked out once: { hit, page } */
  function ruleOf(h) {
    if (!h.rule) { const { fields, nodes } = below(h), hit = h.mute ? undefined : opens(h.text, fields); h.rule = { hit, page: () => h.page ??= titlesPage(nodes(), h.el, hit[0]) }; }
    return h.rule;
  }

  /**
   * The Education / Work experience / References part a control is in: { kind, root, ordinal, heads, title }
   *   root   the block that holds the whole part
   *   heads  headings beside its boxes (not around them) that open the part, the nearest first: two "Employer" boxes under
   *          two of them are two jobs, although both are in the same block
   *   title  the heading that decided
   */
  /** One of several blocks drawn alike, one under the other: class="experience-input-wrapper" twice. */
  const isOneOfMany = (n) => !!n && [n.previousElementSibling, n.nextElementSibling].some((x) => x && x.localName === n.localName && x.className === n.className && census.get(x));
  /** "/candidateEducation/startDate", "experience[0].endDate": the box itself says whose date it is, whatever the blocks around it are called. */
  const OWN_PATH = /(?:^|[/.\]])(?:candidate|applicant)?_?(education|experience)s?[/.\[]/i;
  function sectionOf(el, said = '') {
    const found = sectionByPlace(el, said), path = attr(el, 'name') || el.id || (el.previousElementSibling?.matches('input[type="hidden"][name]') ? el.previousElementSibling.name : ''); // flatpickr draws a box without a name behind the real one
    if (!found.kind && !found.title && !OWN_PATH.test(path)) { const near = sectionByNeighbours(el); if (near) return { ...found, ...near }; }
    const own = found.title || found.heads.length ? null : OWN_PATH.exec(path)?.[1].toLowerCase();
    return own && found.kind !== own && [null, 'experience', 'education'].includes(found.kind) ? { ...found, kind: own, root: null, ordinal: null } : found;
  }
  /** No heading says it, but the boxes around it do: an employer, a title and a start date are one job (Manatal). */
  function sectionByNeighbours(el) {
    for (let n = parentOf(el), i = 0; n && i < 5; n = parentOf(n), i++) {
      const boxes = [...n.querySelectorAll('input:not([type="hidden"]), select, textarea')], find = (rx) => boxes.find((b) => rx.test(attr(b, 'name')));
      if (boxes.length > 14) return null;
      const from = find(/^(?:start|from|began)[a-z_-]*$/i), firm = find(/^(?:employer|company|organi[sz]ation)(?:_?name)?$/i), school = find(/^(?:school|institution|university)(?:_?name)?$/i);
      if (school && firm) return null; // a job and a school in one form
      if (!from || find(/e-?mail|phone/i) || !(school || (firm && find(/^(?:job_?)?(?:title|position)$/i)))) continue;
      let root = school ?? firm;
      while (root !== n && !contains(root, from)) root = parentOf(root);
      return contains(root, el) ? { kind: school ? 'education' : 'experience', root } : null; // the rest of the form stands around it
    }
    return null;
  }
  function sectionByPlace(el, said) {
    const none = { kind: null, root: null, ordinal: null, heads: [], title: '' };
    const heads = [];
    let byName = null, byStyle = null, oneOfMany = null, passed = false, nth = null, inner = null, place = null;
    /** The part this heading puts the box in, or undefined: look further out. */
    const decide = ([kind], title, root, over = []) => {
      const name = norm(title), found = { kind, root, ordinal: numberIn(title) ?? nth, heads: [...heads, ...over], title };
      if (inner) return THEIRS.includes(kind) ? found : inner;
      if (kind && !THEIRS.includes(kind) && ONE_OF.test(name)) { inner = found; return undefined; }
      if (!kind && SOME_PLACE.test(name)) { place ??= { ...none, title, kind: OF_COMPANY.test(name) ? 'experience' : OF_SOMEBODY.test(name) ? 'reference' : null }; return undefined; }
      return kind ? found : place?.kind ? place : byName ?? oneOfMany ?? { ...none, title }; // data-ui="experience" under the page's heading "Profile"
    };
    for (let node = el, depth = 0; node && depth <= 40 && node.localName !== 'body'; node = parentOf(node), depth++) {
      if (node !== el) {
        const block = blockOf(node), { hit, heading = '', mark, style } = block;
        const part = hit && !(hit[0] && passed && heading && (block.page ??= titlesPage([node], heading, hit[0]))) && decide(hit, heading, node);
        if (part) return part;
        if (COUNTED.test(heading)) nth ??= numberIn(heading);
        passed ||= !!heading;
        if (mark) byName ??= { kind: mark, root: node, ordinal: null, heads, title: '' };
        if (style && depth <= 10 && isOneOfMany(node)) oneOfMany ??= { kind: style, root: node, ordinal: null, heads, title: '' };
        if (style && depth <= 10) byStyle ??= { kind: style, root: node, ordinal: null, heads, title: '' };
      }
      for (const h of headsOver(node)) {
        const { hit, page } = ruleOf(h);
        const part = hit && !(hit[0] && passed && page()) && decide(hit, h.text, parentOf(node), [h.el]);
        if (part) return part;
        if (COUNTED.test(h.text)) { nth ??= numberIn(h.text); heads.push(h.el); }
        passed = true;
      }
    }
    if (inner || place) return inner ?? (place.kind ? place : byName ?? none);
    const counted = !byName && nthIn(said)?.kind; // "Employer 2" without any heading
    if (counted) return { ...none, kind: counted };
    // Names like "workHistory[0].title". Some builders spell out the whole question in the name: that is no hint, and neither is a name against a whole question.
    const name = `${attr(el, 'name')} ${attr(el, 'id')}`.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z]+/g, ' ');
    const own = /\b(?:do|does|did|are|is|was|were|have|has|what|which|who|how|why|when|where|if|you|your|will|would|can|could|please)\b/i.test(name) || /linked|website|url/i.test(attr(el, 'name')) || (/\?/.test(said) && said.split(' ').length > 8) ? null : sectionIn(name);
    if (own?.[0] && !LINES.includes(own[0])) return { kind: own[0], root: byName?.root ?? null, ordinal: null, heads: [], title: '' };
    return byName ?? byStyle ?? none;
  }
  /** "How did you hear about this position?" below the references, without a heading in between, is no question about the referee. */
  const TO_ME = /\b(?:you|your)\b.*\?/i, OF_THEM = /\b(?:kn[eo]wn?|relat\w*|contact\w*|call|reach|notify|emergency|references?|referees?|person|individual|together|with|them|they|him|her|he|she)\b/i;

  const SAMPLE = /^(?:e\.?g\b|ex[.:]|example|https?:|www\.|[\w.+-]+@|\+?[\d\s().x_-]+$|mm|dd|yyyy)/i, EXAMPLE = new RegExp(`${SAMPLE.source}|^(?:type|enter|write|start|your answer|add|paste)\\b`, 'i');

  /** aria-label="Qtn 1965 7007" on name="qtn_1965_7007": the box is named after itself. */
  const echoes = (name, el) => { const bare = (s) => norm(s).replace(/ /g, ''); return /\d{2}/.test(name) && [attr(el, 'name'), el.id].some((x) => x && bare(x) === bare(name)); };
  /** The same words twice: once to see, once for screen readers. */
  const once = (t) => sayOnce(String(t).split('\n').map(oneLine)).join('\n');
  /** A required mark at either end of a name: "* First Name", "First Name*". */
  const STAR = /^[*✱∗]\s*(?=[\p{L}¿])|[*✱∗]\s*$/u;
  const MUST_WORDS = '\\(?(?:required|mandatory|erforderlich|pflichtfeld|obligatoire|requis|obligatori[oa]|requerido|obrigatóri[oa]|verplicht|obligatoriskt?|wymagane|必須|必填)\\)?\\.?';
  const MUST_BADGE = new RegExp(`^${MUST_WORDS}$`, 'i');
  /** Said to screen readers in the middle of a label: "Full Name* This field is required. First Name". */
  const MUST = new RegExp(`\\s*\\bthis (?:field|question|item) is (?:required|mandatory)\\b\\.?|(?<=[*✱∗?:.)])\\s*${MUST_WORDS}\\s*$`, 'i');
  /** "Current Position/Title required", for screen readers. Only where the same words also stand there without it. */
  const SPOKEN_MUST = new RegExp(`\\s+${MUST_WORDS}$`, 'i');
  /** "8.Which …?Single choice. ": Microsoft Forms puts the number and the kind of answer into the name of the box. */
  const NUMBERED = /^\s*\d{1,3}\s?[.)]\s*(?=\p{L}{2})/u;
  /** "Position(s), Row 3" */
  const ROW_NUMBER = /,?\s*\(?\brow #?\d{1,2}\)?\s*$/i;
  const KIND_OF_ANSWER = /(?<=\S)(?:(?:Single choice|Multiple choice|Single line text|Multi Line Text|Date|Rating|Ranking|Likert|File upload)\.\s*)+$/;

  /** "State –Select–", "Country United States": buttons often repeat what they show at the end of their name. */
  function withoutShown(name, shows) {
    if (!shows) return name;
    const bare = name.replace(/\s*\b(?:required|erforderlich)$/i, '').trim(), at = bare.length - shows.length;
    if (at < 0 || bare.slice(at).toLowerCase() !== shows.toLowerCase()) return name;
    return at ? bare.slice(0, at).trim() : isPlaceholder({ text: shows }) ? name : ''; // only the chosen answer: that is no question
  }
  const DIAL = /^(?:[A-Z]{2,3}\s*)?\(?\+\d{1,4}\)?(?:\s*[A-Z]{2,3})?$/;
  /** A list of dial codes, or a list showing one: "(+1)", "+1 US". */
  function isDialList(field) {
    const { el, kind } = field;
    if (kind === 'select') { const all = [...el.options].filter((o) => o.value !== '' || /\d/.test(o.textContent)); return all.length > 2 && all.filter((o) => /\+\s?\d{1,4}\b/.test(o.textContent)).length > all.length * 0.7; }
    return (kind === 'listbox' || kind === 'combobox') && DIAL.test(shown(field));
  }

  /** What a small block says before its boxes: "By typing your name below you confirm that…". */
  function introOf(field) {
    const out = [];
    for (let n = anchorOf(field), up = parentOf(n), i = 0; up && up.localName !== 'body' && i < 12; n = up, up = parentOf(up), i++) {
      const kids = [...childrenOf(up)], { heads, order } = childrenIn(up), part = heads.findLast((h) => h.look && h.at < order.get(n))?.kid; // what stands before the title of this part is about another one
      for (const k of kids.slice(part ? kids.indexOf(part) : 0, Math.max(0, kids.indexOf(n)))) if (!holds(k)) out.push(...linesOf(k).map((l) => l.text));
      if (up.matches(LANDMARK) || (census.get(up) ?? 0) > 3) break;
    }
    return out.join('\n');
  }

  /** Everything the question reader wants to know. Raw text: it normalizes itself. */
  const saidAt = new WeakMap();
  /** The files a place got, and what the site asks about them, are often drawn between it and its words: then those of before count. */
  function wordsAt(field) {
    const near = around(field), area = field.spot?.area;
    if (area && near.text && !near.generic && !near.after) saidAt.set(area, near);
    return saidAt.get(area) ?? near;
  }
  /** "Desired pay [ ] per [Hour]": a short list of nothing but periods, right after a text box of the same row, is its unit. → that box */
  const PERIOD = /^(?:(?:per|an?|by the|\/) ?)?(?:hours?|hourly|days?|daily|weeks?|weekly|months?|monthly|years?|yearly|annum|annually|annual)$/;
  function unitOf(field) {
    if (field.kind !== 'select' || field.isUnit) return null;
    const all = [...field.el.options].map((o) => norm(o.textContent)).filter((t, i) => t && !(i === 0 && !PERIOD.test(t))), i = latest.indexOf(latest.find((f) => f.el === field.el)), front = latest[i - 1];
    if (all.length < 2 || !all.every((t) => PERIOD.test(t)) || front?.kind !== 'text') return null;
    let row = parentOf(field.el);
    while (row && !contains(row, front.el)) row = parentOf(row);
    return row && (census.get(row) ?? 0) === 2 && !linesBetween(row, front.el, field.el) ? front : null;
  }
  /** Do words of their own stand between two boxes of a row? */
  function linesBetween(row, a, b) {
    const kids = [...childrenOf(row)], from = kids.findIndex((k) => k === a || contains(k, a)), to = kids.findIndex((k) => k === b || contains(k, b));
    return kids.slice(from + 1, to).some((k) => linesOf(k).some((l) => !NOISE.test(l.text)));
  }
  /** "Expected compensation" over a list of currencies and boxes that only say "Enter amount", "Min", "Max" or nothing: the words of that row. */
  const MONEY = /\b(?:salary|compensation|pay|wages?|remuneration)\b/, JUST_AMOUNT = /^(?:(?:enter|your|the) )*(?:amount|min(?:imum)?|max(?:imum)?)$|^0(?: 00)?$/;
  function moneyRow(field) {
    for (let n = anchorOf(field), up = parentOf(n), i = 0; up && up.localName !== 'body' && i < 8; n = up, up = parentOf(up), i++) {
      const kids = [...childrenOf(up)];
      for (const k of kids.slice(0, Math.max(0, kids.indexOf(n))).reverse()) {
        const lines = linesOf(k).map((l) => l.text).filter((t) => t && !NOISE.test(t)), hit = lines.findLast((t) => MONEY.test(norm(t)) && norm(t).split(' ').length <= 14);
        if (hit) return hit.replace(MUST, ' ').trim();
        if ((census.get(k) ?? 0) > 1 || lines.some((t) => t.length > 25)) return '';
      }
    }
    return '';
  }
  function describe(field) {
    const { el, kind } = field, amount = unitOf(field), explicitly = oneLine(labelNodes(el).map((l) => l.textContent).join(' ')) || oneLine(attr(el, 'aria-label'));
    if (amount && (!explicitly || /^(?:per|period|unit|frequency|type)$/.test(norm(explicitly)))) {
      const of = describe({ ...field, kind: 'select', isUnit: true }), { label } = describe(amount);
      if (label) return { ...of, label: `${label} (unit)`, aria: '' };
    }
    const near = wordsAt(field);
    let label = '', aria = '';
    if (field.members?.length > 1 || kind === 'date' || field.pieces) {
      const box = groupBox(field);
      label = (box && groupName(box)) || sharedName(field);
      if (kind === 'date' && isGeneric(label)) label = dateLabel(field);
      if (field.pieces && isGeneric(label)) label = ownLabel(el);
      if (!label && box?.id) label = [...document.querySelectorAll(`label[for="${CSS.escape(box.id)}"]`)].map((l) => wordsOf(l)).join(' ');
    } else {
      const shows = kind === 'listbox' ? oneLine(textIn(el)) : '';
      label = withoutShown(ownLabel(el) || (kind === 'checkbox' ? optionText(el, field) : ''), shows);
      aria = withoutShown(oneLine(attr(el, 'aria-label')), shows);
      if ((isGeneric(aria) && !(kind !== 'text' && /^(?:currency|wahrung|devise|moneda|valuta)$/.test(norm(aria)))) || echoes(aria, el) || (SAMPLE.test(aria) && aria === oneLine(el.placeholder))) aria = '';
    }
    const explicit = !isGeneric(label) ? label : aria;
    // A list without a label often starts with its name: "Start", "Degree", "Country".
    const first = kind === 'select' && el.options[0]?.value === '' ? oneLine(el.options[0].textContent) : '';
    const typed = (kind === 'listbox' ? '' : oneLine(el.placeholder ?? attr(el, 'placeholder'))) || (explicit ? '' : askedInside(field));
    const placeholder = typed || (isPlaceholder({ text: first }) ? '' : first);
    // No label of its own: the words next to it, unless its placeholder names it better than a far heading does.
    const named = placeholder && !isGeneric(placeholder) && !(typed && EXAMPLE.test(typed));
    const twice = kind === 'date' && explicit && latest.some((f) => f.kind === 'date' && f.el !== el && dateLabel(f) === label); // "Employment dates" over both ends (React Aria)
    const range = twice || (!explicit && (!near.text || near.after || /^(?:to|until|till|bis|au|hasta|tot)$/.test(norm(near.text)))) ? rangeOf(field) : null;
    const shared = !explicit && !near.text && !range ? sharedLabel(field) : null;
    let said = explicit || (range && (!near.text || range.side === 'start') ? range.text : '') || (named && (!near.text || near.generic || near.heading || near.after || near.text.length > 80) ? placeholder : near.generic && label ? label : near.text) || (shared?.mine ? shared.text : '') || label || twinLabel(field);
    if (field.spot && isGeneric(said)) said = field.spot.text;
    if (kind === 'text' && (!said || JUST_AMOUNT.test(norm(said)))) { const row = moneyRow(field); if (row) said = /^max/.test(norm(said)) ? `Maximum of: ${row}` : row; }
    if (!said && (kind === 'combobox' || kind === 'listbox') && /^(?:[$€£₹] ?)?\(?[A-Z]{3}\)?\b|\b(?:dollar|euro|peso|pound|rupee)s?\b/i.test(shown(field)) && !/\b(?:current|present|last)\b/i.test(moneyRow(field) || 'current')) said = 'Salary currency';
    if (kind === 'file' && !explicit && (said.length > 80 || !DOCUMENT.test(norm(said)))) said = openerOf(field) || said;
    if (isDialList(field) && !/\b(?:code|country|prefix|vorwahl|indicatif|prefijo|landnummer)\b/i.test(said)) said = 'Phone country code';
    const hints = refs(el, 'aria-describedby').filter((n) => rendered(n) && !n.matches(SKIP_NEAR)).map((n) => oneLine(textIn(n))).filter((t) => t && !NOISE.test(t) && t !== said);
    const lines = [near.all, typed].join('\n').split('\n'), bare = said.replace(SPOKEN_MUST, '');
    const spoken = bare !== said && lines.some((l) => norm(l) === norm(bare)), must = spoken || MUST.test(said);
    if (must) said = spoken ? bare : said.replace(MUST, ' ');
    const nth = nthIn(said) ?? nthIn(aria);
    said = said.replace(KIND_OF_ANSWER, '').replace(NUMBERED, '').replace(ROW_NUMBER, '');
    aria = aria.replace(ROW_NUMBER, '');
    const part = sectionOf(field.spot?.box ?? el, said), section = (THEIRS.includes(part.kind) && TO_ME.test(said) && !OF_THEM.test(said)) || (kind === 'file' && DOCUMENT.test(norm(said))) ? { heads: [] } : part; // the resume below the schools is none
    const signed = /\bsignatures?\b.*/i.exec(part.title)?.[0];
    return {
      kind, type: el.localName === 'input' ? el.type : '', label: once(said).replace(/^[*✱∗]\s*/, ''), aria: aria === said ? '' : aria, placeholder,
      above: [...new Set([near.all || shared?.all, ...hints].filter(Boolean))].join('\n'), intro: /^(?:text|textarea|date|calendar)$/.test(kind) ? [signed, introOf(field)].filter(Boolean).join('\n') : '', explicit: !!explicit,
      attrs: (kind === 'date' ? namesOf(field.container ?? el) : namesOf(el)) + (range ? ` ${range.side} date` : ''), context: wrapperNames(el), autocomplete: attr(el, 'autocomplete'), code: isCodeBox(el, said),
      section: section.kind ?? null, sectionRoot: section.root ?? null, sectionHeads: near.row ? [near.row, ...section.heads] : section.heads, sectionTitle: section.title ?? '', ordinal: section.ordinal ?? nth?.nth ?? null, beside: beside(field), format: dateFormat(el), hint: kind === 'text' ? hintOf(field, hints) : '', lang: document.documentElement.lang,
      options: optionsOf(field)?.map((o) => o.text) ?? null, present: kind === 'date' ? stillThere(field)?.text ?? '' : '', required: must || !!field.spot?.required || isRequired(field, said) || (near.text.startsWith(said) && isMarked(near.text)) || lines.some((l) => isMarked(l) && norm(l) === norm(said)),
    };
  }
  /** "Upload Resume": the button that opens the chooser of a hidden file box, where it says which document it takes. */
  function openerOf(field) {
    for (let n = parentOf(field.el), i = 0; n && i < 3 && !holdsOthers(n, field); n = parentOf(n), i++) {
      const hit = [...n.querySelectorAll('button, [role="button"], a')].map((b) => oneLine(textIn(b, { max: 60 })) || oneLine(attr(b, 'aria-label'))).find((t) => t.length <= 50 && DOCUMENT.test(norm(t)));
      if (hit) return hit;
    }
    return '';
  }
  /** Small print that belongs to one box: tied to it, in its title, or right below it ("Format: DD/MM/YYYY"). */
  function hintOf(field, described) {
    const out = [...described, oneLine(attr(field.el, 'title'))];
    for (let n = anchorOf(field), up = parentOf(n), i = 0; up && i < 3 && !holdsOthers(up, field); n = up, up = parentOf(up), i++) {
      const kids = [...childrenOf(up)];
      out.push(...kids.slice(kids.indexOf(n) + 1).map((k) => (k.nodeType === Node.TEXT_NODE ? oneLine(k.data) : k.nodeType === Node.ELEMENT_NODE && rendered(k) && !k.matches(SKIP_NEAR) ? oneLine(textIn(k, { max: 160 })) : '')));
    }
    return [...new Set(out)].filter((t) => t && t.length <= 160).join('\n');
  }
  /** Short words in the same row as a text box: its currency or unit ("PLN", "per month", "weeks"). */
  function beside(field) {
    if (field.kind !== 'text') return '';
    for (let n = parentOf(field.el), i = 0; n && i < 3 && !holdsOthers(n, field); n = parentOf(n), i++) {
      const near = [...childrenOf(n)].filter((k) => k.nodeType === Node.TEXT_NODE || (k.nodeType === Node.ELEMENT_NODE && !contains(k, field.el) && k.localName !== 'label' && rendered(k)));
      const money = (k) => { const c = k.nodeType === Node.ELEMENT_NODE ? (k.matches('input') ? k : k.querySelector('input')) : null; return c?.readOnly && /currency/i.test(`${c.name} ${c.id}`) ? c.value : ''; }; // Keka: "INR" in a box of its own nobody can change
      const words = near.map((k) => (k.nodeType === Node.TEXT_NODE ? oneLine(k.data) : money(k) || oneLine(textIn(k, { max: 60 })))).filter((t) => t && t.length <= 16);
      if (words.length) return words.join(' ');
    }
    return '';
  }
  /** The date format a calendar box declares, with M/D/Y as the letters ("MMMM DD, YYYY"). */
  const PICKERS = [[/\bresumator-datepicker\b/, 'YYYY-MM-DD']]; // JazzHR says it only in its scripts
  function dateFormat(el) {
    const said = attr(el, 'data-date-format') || attr(el, 'data-format') || attr(el, 'data-dateformat') || attr(el, 'dateformat');
    if (!said) return PICKERS.find(([rx]) => rx.test(attr(el, 'class')))?.[1] ?? '';
    if (/[DY]/.test(said)) return said; // moment and day.js
    const words = /datepicker/i.test(`${attr(el, 'data-provide')} ${attr(el, 'class')} ${attr(parentOf(el) ?? el, 'class')}`); // bootstrap: MM is the name of the month, mm its number
    return said.replace(/M+|m+|d+|y+/g, (t) => (t[0] === 'M' && words ? (t.length > 1 ? 'MMMM' : 'MMM') : t[0] === 'y' ? 'YYYY' : t.toUpperCase()));
  }
  // ── What the site says about an answer ──

  /** "Please enter a valid phone number", "Es ist ein Fehler aufgetreten": something is wrong or missing. */
  const WRONG = new RegExp(`(?<!\\p{L})(?:${[
    "errors?|went wrong|try again|fail(?:ed|ure)|(?:could|can|did|does|is|was|has|are)(?: ?not|n'?t)(?: be| been)?|cannot|unable to|invalid|incorrect|missing|(?:is|are) required|required (?:fields?|questions?)|needs? your attention|not a robot|captcha",
    'please (?:correct|fix|check|complete|fill|verify|enter|select|choose|pick|provide|specify|answer|review|upload|attach|try|use|tell)|must (?:be|have|contain|not)|too (?:long|short|large|big|many)|at least \\d+',
    'fehler|pflichtfeld(?:er)?|bitte (?:füllen|prüfen|überprüfen|korrigieren|geben|wählen|versuchen|laden)|ungültige?[rsn]?|fehlgeschlagen|konnten? nicht',
    'erreurs?|veuillez|invalides?|obligatoires?|échoué|impossible', 'errores|corrija|corrige|obligatori[oa]s?|inválid[oa]s?|no se (?:pudo|ha podido)|no ha sido posible|inténtel?o|por favor (?:complet|corri|introdu|selec|rev)\\p{L}*',
    'erros?|obrigatóri[oa]s?|não foi possível|tente novamente|por favor (?:preench|corri|insir|selec|verif)\\p{L}*', 'errore|errori|obbligatori[oa]?|non valid[oa]|riprova|si prega di',
    'fout(?:en)?|misgegaan|verplichte?|ongeldige?|probeer (?:het )?opnieuw|vul .{1,30} in', 'fel uppstod|obligatorisk[at]?|ogiltigt?|fejl|ugyldigt?|feil|virhe|pakollinen|błąd|błędy|wymagane|nieprawidłow\\p{L}*|chyba|povinné',
  ].join('|')})(?!\\p{L})|エラー|必須|错误|錯誤|必填|오류|필수`, 'iu');
  const saysNo = (text) => WRONG.test(String(text ?? '').replace(/[’‘]/g, "'"));

  const COMPLAINTS = '[role="alert"], [aria-live="assertive"], [class*="error" i], [class*="invalid" i], [id*="error" i], [data-automation-id*="error" i], [data-testid*="error" i]';
  /** A box around a question, marked as wrong: Bootstrap, Ant Design, Material, Rails, Angular (only once it was used). */
  const WRONG_BOX = /(?:^|\s)(?:(?:\S*[-_])?(?:has|is|with)[-_]?(?:errors?|danger|invalid)|error|invalid|\S+(?:--|__)(?:has-)?(?:error|invalid)|Mui-error|field_with_errors|ng-invalid(?=.*\sng-(?:touched|submitted)))(?=\s|$)/;
  const HELP = '.help-block, [class*="help" i], [class*="message" i], [class*="hint" i], [class*="explain" i], small';
  /** The site's own complaint about this answer, '' when it has none. */
  function complaintOf(field) {
    const els = elementsOf(field);
    const say = (n) => {
      if (!n || els.some((e) => contains(n, e)) || !visible(n) || (n.matches('label, legend') && !(n.matches(COMPLAINTS) && labelNodes(els[0]).every((l) => l !== n))) || n.querySelector('input, select, textarea, label, legend')) return '';
      const t = oneLine(textIn(n, { max: 300 }));
      return /\p{L}{2}/u.test(t) && (saysNo(t) || !els.some((e) => isShownIn(e, n))) ? t : '';
    };
    const pick = (list, only = () => true) => { for (const n of list) { const t = say(n); if (t && only(n, t)) return t; } return ''; };
    const wrong = (n, t) => n.matches(COMPLAINTS) || saysNo(t);
    let marked = [...els, field.container].some((e) => e && attr(e, 'aria-invalid') === 'true');
    let said = pick(els.flatMap((e) => refs(e, 'aria-errormessage'))) || pick(els.flatMap((e) => refs(e, 'aria-describedby')), wrong);
    for (let n = els[0], up = parentOf(n), i = 0; !said && up && up.localName !== 'body' && i < 9; n = up, up = parentOf(up), i++) {
      if (holdsOthers(up, field)) {
        // A flat form: the message stands right after its box, or between the label and the box.
        const kids = [...childrenOf(up)], at = kids.indexOf(n), ends = (k) => k.nodeType === Node.ELEMENT_NODE && ((census.get(k) ?? 0) > 0 || k.matches(`label, ${HEADING}`));
        const next = kids.slice(at + 1), before = kids.slice(0, Math.max(0, at)).reverse(), stop = before.findIndex(ends);
        const near = [...next.slice(0, Math.max(0, next.findIndex(ends)) || (next.some(ends) ? 0 : next.length)), ...(stop >= 0 && before[stop].localName === 'label' ? before.slice(0, stop) : [])];
        said = pick(near.filter((k) => k.nodeType === Node.ELEMENT_NODE).flatMap((k) => [k, ...collect(COMPLAINTS, k)]), (k) => k.matches(COMPLAINTS));
        break;
      }
      said = pick(collect(COMPLAINTS, up));
      if (!said && (WRONG_BOX.test(attr(up, 'class')) || attr(up, 'aria-invalid') === 'true')) { marked = true; said = pick(collect(HELP, up)); }
    }
    return said || (marked ? 'not accepted' : '');
  }
  /** What the page announces at this moment: alerts, toasts, summaries of errors. */
  const NOTICES = '[role="alert"], [role="alertdialog"], [role="status"], [aria-live="assertive"], [aria-live="polite"], .alert, [class*="toast" i], [class*="snackbar" i], [class*="notification" i], [class*="flash" i], [class*="error" i]';
  const notices = () => [...new Set(collect(NOTICES).filter((n) => !closest(n, '[data-hasanify-ignore]') && visible(n) && !n.querySelector('input, select, textarea')).map((n) => oneLine(textIn(n, { max: 300 }))).filter((t) => /\p{L}{2}/u.test(t)))];

  /** The nearest container that belongs to this group alone. */
  function groupBox(field) {
    for (let n = field.container, i = 0; n && i < 5; n = parentOf(n), i++) {
      if (holdsOthers(n, field) || n.matches(LANDMARK)) return field.container;
      if (!isGeneric(groupName(n))) return n;
    }
    return field.container;
  }
  /** The hidden list that a drawn one holds (Choices.js): its name and its star are those of the question. */
  const heldList = ({ el, kind }) => (kind === 'listbox' ? el.querySelector('select') : null);
  /** An editor drawn over a hidden text box: the label still belongs to that box. */
  function twinLabel(field) {
    const held = heldList(field);
    if (held) return ownLabel(held) || oneLine(attr(held, 'aria-label'));
    if (!field.rich) return '';
    for (let n = parentOf(field.el), i = 0; n && i < 4 && !holdsOthers(n, field); n = parentOf(n), i++) {
      const twin = [...n.querySelectorAll('textarea[id], input[type="hidden"][id]')].find((t) => t !== field.el && !rendered(t));
      if (twin) return ownLabel(twin);
    }
    return '';
  }
  function dateLabel(field) {
    const list = Object.values(field.parts).map((f) => ownLabel(f.el) || oneLine(attr(f.el, 'aria-label')));
    const bare = list.map((t) => oneLine(t.replace(/(?<![\p{L}\d])(?:date )?(?:month|day|year|mm|dd|yyyy|tag|monat|jahr|tt|jjjj|jour|mois|année|día|mes|año|giorno|mese|anno|dag|maand|jaar|aaaa)(?![\p{L}\d])/giu, ' ').replace(/[\s–—:-]+$/, ''))).filter((t) => !isGeneric(t));
    return bare[0] ?? '';
  }

  const isMarked = (label) => STAR.test(label) || /[*✱∗]\s*:\s*$/.test(label) || /\(required\)\s*$/i.test(label);
  function isRequired(field, label) {
    const els = [...elementsOf(field), field.container, heldList(field)].filter(Boolean);
    if (els.some((e) => e.required === true || attr(e, 'aria-required') === 'true')) return true;
    if (isMarked(label ?? '')) return true;
    const box = field.members?.length > 1 || field.kind === 'date' ? groupBox(field) : null;
    const names = box ? [box.querySelector('legend'), ...refs(box, 'aria-labelledby')] : [...labelNodes(field.el), ...refs(field.el, 'aria-labelledby')];
    return names.some((n) => n && !holdsOthers(n, field) && (starred(n) || starBeside(n)));
  }
  /** "<label>Degree</label> <span>*</span>:": the star stands behind the name, not in it. */
  function starBeside(name) {
    for (let n = name.nextSibling, i = 0; n && i < 3; n = n.nextSibling, i++) { const t = oneLine(n.textContent ?? ''); if (t) return n.nodeType !== Node.COMMENT_NODE && /^[*✱∗]\s*:?$/.test(t); }
    return false;
  }
  /** A star that only the stylesheet draws, or a mark whose words are for screen readers. */
  function starred(name) {
    return [name, ...[...name.querySelectorAll('*')].slice(0, 24)].some((n) => n.matches('[aria-label^="required" i], [title^="required" i], [aria-label^="mandatory" i]')
      || ['::before', '::after'].some((side) => /[*✱∗]/.test(getComputedStyle(n, side).content)));
  }

  /** "To Present" among the months or years of a date made of lists: { part, text } */
  function stillThere(field) {
    for (const part of Object.values(field.parts)) { const hit = optionsOf(part)?.find((o) => PRESENT.test(norm(o.text))); if (hit) return { part, text: hit.text }; }
    return null;
  }

  /** Choices that can be read without touching the page: [{ text, value, el }] or null. */
  function optionsOf(field) {
    const { el, kind } = field;
    if (kind === 'select') return [...el.options].filter((o) => !o.disabled).map((o) => ({ text: oneLine(o.textContent) || oneLine(o.label), value: o.value, el: o }));
    if (kind === 'radio' || kind === 'checkbox-group') { const texts = textsOf(field); return field.members.map((m, i) => ({ text: texts[i], value: optionValue(m), el: m })); }
    return null;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 5. What does it hold?
  // ═════════════════════════════════════════════════════════════════════════

  const CHOSEN = '.k-multiselect .k-chip-label, .k-dropdownlist .k-input-value-text, [class*="single-value" i], [class*="singlevalue" i], [class*="multi-value" i], [class*="multivalue" i], [class*="selection-item"], [data-automation-id="selectedItem"], .select2-chosen, .select2-selection__rendered, .chosen-single, .vs__selected, .ng-value, .choices__item--selectable:not(.choices__item--choice, .choices__placeholder), .selectize-input > .item, .Select-value';

  /** Tom Select, and Ant Design since version 6. */
  const ANSWER = `${CHOSEN}, .ts-control > .item, [class*="select" i][class*="has-value" i]`;

  /** The drawn box of a dropdown: grows while it holds nothing but this control and doesn't reach its label. */
  function shellOf(field) {
    const { el } = field;
    const labels = [...labelNodes(el), ...refs(el, 'aria-labelledby')].filter((l) => !contains(l, el));
    let box = el;
    // In a step that was left behind nothing has a height, and the questions beside this one are not counted any more.
    const unseen = (n) => !rendered(n) && [...n.querySelectorAll(`label, ${HEADING}, input:not([type="hidden"]), select, textarea`)].some((x) => !contains(box, x));
    for (let n = parentOf(el), i = 0; n && i < 6; n = parentOf(n), i++) {
      if (holdsOthers(n, field) || labels.some((l) => contains(n, l)) || n.matches('label, fieldset, form, li, [role="group"]') || n.getBoundingClientRect().height > 160 || unseen(n)) break;
      box = n;
    }
    return box;
  }

  // "Yes / No", "Gender": what stands in a list until something is chosen. Radix, React Aria, Ark, react-select, Ant Design, Semantic UI and MUI mark it as that.
  const EMPTY_MARK = '[data-placeholder=""], [data-placeholder="true"], [data-placeholder-shown], .default.text';
  const EMPTY_CLASS = /(?<!(?:has|with|no|hide|show)[-_]?)placeholder(?:$|\s|_|-\d)/i; // not Tailwind's "placeholder:text-gray-400", which only says how it would look
  const standsEmpty = (n) => !n.matches('input, select, textarea') && (n.matches(EMPTY_MARK) || EMPTY_CLASS.test(attr(n, 'class')));
  /** → those words, '' when nothing is marked */
  function emptyText(field) {
    const { el, kind } = field;
    if (kind !== 'listbox' && kind !== 'combobox') return '';
    const box = kind === 'listbox' ? el : shellOf(field), inList = (n) => { const list = closest(n, '[role="option"], [role="listbox"], [role="menu"]'); return !!list && !contains(list, el); };
    const unset = standsEmpty(el) || (/MuiSelect-select/.test(attr(el, 'class')) && parentOf(el)?.querySelector('[class*="nativeInput"]')?.value === '');
    const node = unset ? el : [...box.querySelectorAll(`${EMPTY_MARK}, [class*="placeholder" i]`)].find((n) => standsEmpty(n) && !inList(n) && rendered(n));
    return node ? bareWords(textIn(node)) : '';
  }
  const asks = new WeakMap();
  /** "Gender ▾": a drawn list without a label asks its question only as long as nothing is chosen, so it is remembered. */
  function askedInside(field) {
    const t = emptyText(field);
    if (t && !isPlaceholder({ text: t })) asks.set(field.el, t);
    return asks.get(field.el) ?? '';
  }

  const ARROW = '[aria-hidden="true"], [class*="arrow" i], [class*="caret" i], [class*="chevron" i], [class*="icon" i], [class*="indicator" i]';
  const ANNOUNCED = '[aria-live], [role="status"], [role="log"], [role="alert"]';
  /** Semantic UI draws what is chosen in an element that also announces it. Messages beside a list, or for screen readers alone, are something else. */
  const isShownIn = (el, n) => { const box = closest(el, '[role="combobox"], [role="listbox"]'); return !!box && contains(box, n) && canSee(n); };
  /** What a dropdown shows as chosen ('' while it is empty). */
  function shown(field) {
    const { el, kind } = field;
    const skip = (n) => !contains(n, el) && ((n.matches(ARROW) && textIn(n).length <= 2) || (n.matches(ANNOUNCED) && !isShownIn(el, n)) || n.matches('[role="option"], [role="listbox"]:not([aria-expanded]), [role="menu"], [role="dialog"], label, .rw-popup-container, .dropdown-menu, legend'));
    if (closest(el, '.ui.dropdown')?.querySelector(':scope > .default.text')) return ''; // the placeholder of Semantic UI
    // What it shows above its choices, or the choice that is marked (Google Forms).
    if (attr(el, 'role') === 'listbox') { const own = clean(textIn(el, { without: skip }), field), o = own ? null : el.querySelector('[role="option"][aria-selected="true"]'); return own || clean(o ? wordsOf(o) : ''); }
    if (kind === 'listbox') { const own = clean(oneLine(textIn(el, { without: skip })) || el.value || '', field), chosen = own ? null : el.querySelector(CHOSEN); return own || clean(chosen ? wordsOf(chosen) : ''); }
    const shell = shellOf(field);
    const empty = emptyText(field), chosen = [...shell.querySelectorAll(ANSWER)].filter((n) => rendered(n) && !contains(n, el)).map((n) => clean(wordsOf(n))).filter((t) => t && t !== empty);
    if (chosen.length) return [...new Set(chosen)].filter((t, i, all) => !all.some((x, j) => j !== i && x.includes(t) && x !== t)).join(', ');
    if (el.value?.trim()) return clean(el.value);
    const opens = (n) => n.matches('button, [role="button"]') && n.matches('[aria-expanded], [aria-haspopup], [aria-controls]') && !contains(n, el); // the button "Open" beside the box
    return clean(textIn(shell, { without: (n) => skip(n) || opens(n) }).split('\n').filter((l) => !NOISE.test(l)).join(' '), field);
  }
  /** Without arrows and crosses, also those an icon font draws from words ("expand_more"). */
  const bareWords = (text) => oneLine(oneLine(text).replace(/[×✕✖▾▼▿▽⌄⏷🔽˅▴▲↓↑⌵∨]/gu, '').replace(/(?<![\p{L}\d_])(?:expand|arrow|keyboard_arrow|unfold|chevron)_[a-z_]+(?![\p{L}\d_])/gu, ' '));
  const clean = (text, field) => {
    let t = bareWords(text);
    // The drawn box of a list often holds the question as well, even twice: "Race / Ethnicity Select…", "Anrede Anrede". Not "University" of "University of Texas".
    const asked = oneLine(field?.words?.label).replace(STAR, '').trim();
    while (asked && t.toLowerCase().startsWith(asked.toLowerCase()) && !/^(?:[\p{L}\p{N}]|\s*(?:of|at|for|and|in|de|du|des|der|di|del|da|do)\b)/iu.test(t.slice(asked.length))) t = t.slice(asked.length).replace(/^[\s*✱∗:]+/, '');
    if (norm(t).replace(/^(?:your|my|ihre?|deine?|votre|tus?|sus?) /, '') === norm(asked) || (field && t === emptyText(field)) || /^(?:v|[^\p{L}\p{N}\p{Sc}])$/iu.test(t)) return '';
    return isPlaceholder({ text: t }) || /^(?:start typing|search|type (?:to|here)|loading|(?:no|\d+) items? selected|e\. ?g\.?|z\. ?b\.|p\. ?ex\.|p\. ?ej\.)(?![\p{L}\p{N}])/iu.test(t) ? '' : t;
  };

  /** The answer the control holds now, in words. */
  /** At the top of a list this is what it shows before anybody answered: Taleo's "Not specified". */
  const UNSET = /^(?:not (?:specified|selected|set|chosen|indicated|entered)|unspecified|undefined|(?:none|nothing|no (?:choice|option|item|value)) (?:selected|chosen|specified)|no selection|nicht (?:angegeben|ausgewahlt)|non (?:specifie|precise|renseigne)|no especificado|sin especificar|nao especificado|non specificato)$/;
  function read(field) {
    const { el, kind } = field;
    switch (kind) {
      case 'text': case 'textarea': {
        if (field.pieces) return field.pieces.map((e) => e.value.trim()).join('');
        const v = field.rich ? oneLine(field.rich.textContent) : String(el.value ?? '').trim();
        if (!v && !field.rich && isTagBox(field)) return chipsOf(field).join(', ');
        return /^\(?\+\d{0,4}\)?$/.test(v) && (el.type === 'tel' || closest(el, PHONE_WIDGET)) ? '' : v; // a lone "+1" is no number
      }
      case 'select': {
        const picked = [...el.selectedOptions].filter((o) => o.value !== '' || !isPlaceholder({ text: o.textContent })).map((o) => oneLine(o.textContent));
        const t = picked.join(', ');
        const first = el.selectedIndex === 0 && picked.length === 1 && (el.selectedOptions[0].value === '' || UNSET.test(norm(t)));
        return !t || isPlaceholder({ text: t }) || first ? '' : t;
      }
      case 'radio': case 'checkbox-group': { const texts = textsOf(field); return field.members.map((m, i) => (isOn(m) ? texts[i] || optionValue(m) : '')).filter(Boolean).join(', '); }
      case 'checkbox': return isOn(el) ? 'Yes' : '';
      case 'file': return [...(el.files ?? [])].map((f) => f.name).join(', ');
      case 'calendar': { if (field.inline) return globalThis.HasanifyCalendar.chosenIn(el); const t = el.localName === 'input' ? el.value.trim() : oneLine(textIn(el, { max: 80 })); return /\d/.test(t) && !ASKS_DATE.test(t) ? t : ''; }
      case 'date': { const v = ['y', 'm', 'd'].filter((k) => field.parts[k]).map((k) => partValue(field.parts[k])), now = v.find((x) => PRESENT.test(norm(x))); if (now) return now; return v.some((x) => !x) ? '' : v.join('-'); }
      default: return PICKS.test(el.placeholder) ? chipsOf(field).join(', ') : (tagged.has(el) && chipsOf(field).join(', ')) || shown(field);
    }
  }
  function partValue(f) {
    const v = f.kind === 'text' ? (f.el.value ?? (attr(f.el, 'aria-valuenow') || (/\d/.test(f.el.textContent) ? f.el.textContent.trim() : ''))) : read(f);
    return partIn(v) ? '' : v; // "Month", "YYYY"
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 6. Acting like a person
  // ═════════════════════════════════════════════════════════════════════════

  /** True while the applicant is typing somewhere else: their cursor must stay where it is. */
  let handsOff = () => false;
  const setHandsOff = (fn) => { handsOff = fn; };

  // A click of ours must never send the form or leave the page, whatever the button's type or link says.
  let acting = 0;
  addEventListener('submit', (e) => { if (acting && !maySend) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('click', (e) => { if (acting && e.composedPath().some((n) => n.localName === 'a')) e.preventDefault(); });

  /** Focus changes and editing commands of ours make the browser send events of its own, trusted ones: all of them arrive while this runs. */
  const act = (fn) => { acting++; try { return fn(); } finally { acting--; } };
  const fire = (el, event) => act(() => el.dispatchEvent(event));

  /** Thrown inside a fill when the applicant starts to use the page: this question is taken up again later. */
  class Interrupted extends Error {}
  /** → what they pressed or typed in since the fill began, or null */
  let takenOver = () => null;
  const setTakenOver = (fn) => { takenOver = fn; };
  const step = () => { if (takenOver()) throw new Interrupted('The applicant is using the page'); };
  /** Boxes are filled while the applicant uses another one. Not the one they are in. */
  const isTaken = (el) => { const used = takenOver(); return !!used && contains(el, used); };
  const giveWay = (el) => { if (isTaken(el)) throw new Interrupted('The applicant is in this box'); };

  /** Focus the way frameworks notice, also while the browser window is in the background. */
  function enter(el) {
    if (handsOff() && document.activeElement !== el) {
      fire(el, new FocusEvent('focus')); fire(el, new FocusEvent('focusin', { bubbles: true, composed: true }));
      return;
    }
    const had = el.getRootNode().activeElement === el;
    act(() => el.focus({ preventScroll: true }));
    if (!document.hasFocus() && !had) { fire(el, new FocusEvent('focus')); fire(el, new FocusEvent('focusin', { bubbles: true, composed: true })); }
  }
  function leave(el, to = null) {
    if (isTaken(el)) return; // it would take the cursor away from them
    const real = el.getRootNode().activeElement === el && document.hasFocus();
    if (el.getRootNode().activeElement === el) act(() => el.blur());
    if (!real) { fire(el, new FocusEvent('blur', { relatedTarget: to })); fire(el, new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: to })); }
  }

  /** Pointer, mouse and click events of one left click. Stops when the page removes the element halfway (lists that close on mouse down). */
  /** `sends`: a button like "Add another job", for which the page goes to the server and comes back. No other press of ours sends a form. */
  let maySend = false;
  function press(el, { sends = false } = {}) {
    maySend = sends;
    try { pressOn(el); } finally { maySend = false; }
  }
  function pressOn(el) {
    const r = el.getBoundingClientRect();
    const base = { bubbles: true, cancelable: true, composed: true, view: window, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    const pointer = (type, more) => el.isConnected && fire(el, new PointerEvent(type, { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true, ...more }));
    const mouse = (type, more) => el.isConnected && fire(el, new MouseEvent(type, { ...base, ...more }));
    pointer('pointerover'); mouse('mouseover');
    // The mouse also enters what stands around the target. Some lists take the row it is on, not the one that is pressed (Bullhorn).
    const around = [el]; for (let n = parentOf(el); n && around.length < 6; n = parentOf(n)) around.unshift(n);
    for (const n of around) if (n.isConnected) { fire(n, new PointerEvent('pointerenter', { ...base, bubbles: false, pointerId: 1, pointerType: 'mouse', isPrimary: true })); fire(n, new MouseEvent('mouseenter', { ...base, bubbles: false })); }
    pointer('pointermove'); mouse('mousemove');
    pointer('pointerdown', { buttons: 1 }); mouse('mousedown', { buttons: 1, detail: 1 });
    pointer('pointerup'); mouse('mouseup', { detail: 1 }); mouse('click', { detail: 1 });
  }
  /** Deepest element that still holds all the words: some lists only react on the inside of a row. */
  function innermost(el) {
    let node = el;
    for (;;) {
      const words = oneLine(textIn(node));
      const next = words && [...childrenOf(node)].find((c) => c.nodeType === Node.ELEMENT_NODE && !NO_TEXT.has(c.localName) && visible(c) && oneLine(textIn(c)) === words);
      if (!next) return node;
      node = next;
    }
  }

  const KEYS = { Enter: 13, Tab: 9, Escape: 27, ' ': 32, ArrowUp: 38, ArrowDown: 40, Backspace: 8, ',': 188, '-': 189, '.': 190, '/': 191 };
  function keyEvent(type, key) {
    const code = type === 'keypress' ? (key === 'Enter' ? 13 : key.charCodeAt(0)) : KEYS[key] ?? (/^[a-z\d]$/i.test(key) ? key.toUpperCase().charCodeAt(0) : 0); // the number of a full stop as a letter is that of the Delete key
    return new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, key, code: key === ' ' ? 'Space' : key.length === 1 && /[a-z]/i.test(key) ? `Key${key.toUpperCase()}` : key, keyCode: code, which: code, charCode: type === 'keypress' ? code : 0 });
  }
  const tap = (el, key) => { fire(el, keyEvent('keydown', key)); if (el.isConnected) fire(el, keyEvent('keyup', key)); };

  /** Native value setter from the right prototype: frameworks override it on the element to track changes. */
  function setValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  }
  /** Replace the text of a focused box, with the events of typing. */
  /** → did the page take it? A script's paste event only does what the page itself makes of it. */
  function paste(el, text) {
    const before = el.value;
    try { el.setSelectionRange(0, el.value.length); } catch { /* number and e-mail boxes have no selection */ }
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    fire(el, new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true, composed: true }));
    return !!el.value && el.value !== before;
  }
  function type(el, text) {
    // Backspace in an empty box takes the last tag out again (Select2, Choices.js).
    if (!text && el.value === '') { fire(el, new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContentBackward', data: null })); return undefined; }
    const last = text.at(-1) ?? 'Backspace';
    const free = fire(el, keyEvent('keydown', last));
    if (el.isContentEditable && !el.matches('input, textarea')) return typeRich(el, text); // a box in an editable page is still a box
    if (!free && text && paste(el, text)) return undefined; // it blocks the keys and writes by itself
    setValue(el, text);
    fire(el, new InputEvent('input', { bubbles: true, composed: true, inputType: text ? 'insertText' : 'deleteContentBackward', data: text || null }));
    if (el.isConnected) fire(el, keyEvent('keyup', last));
    return undefined;
  }
  /** Editors keep their own model of the text: only real editing commands reach it. */
  function typeRich(body, text) {
    const doc = body.ownerDocument;
    act(() => body.focus({ preventScroll: true }));
    doc.getSelection().selectAllChildren(body);
    if (act(() => doc.execCommand(text ? 'insertText' : 'delete', false, text)) && (!text || body.textContent.trim())) return;
    body.textContent = text;
    fire(body, new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
  }

  /**
   * Where the cursor stands in a box (`place` in an editor), instead of what is selected, or instead of `all` of it.
   * An editing command, so Ctrl+Z brings back what was there.
   */
  function typeAt(el, text, { all = false, place = null } = {}) {
    enter(el);
    const last = text.at(-1) ?? 'Backspace', selection = el.getRootNode().getSelection();
    if (el.matches('input, textarea')) { if (all) el.select(); } else if (all) selection.selectAllChildren(el); else if (place) { selection.removeAllRanges(); selection.addRange(place); }
    fire(el, keyEvent('keydown', last));
    act(() => { try { el.ownerDocument.execCommand('insertText', false, text); } catch { /* not on XHTML pages */ } });
    if (!el.isConnected) return;
    fire(el, keyEvent('keyup', last));
    fire(el, new Event('change', { bubbles: true }));
  }

  /** One key in a small editable part of a date: some listen to the key, some to beforeinput, some to the text that appears. */
  function typeKey(el, ch, first) {
    fire(el, keyEvent('keydown', ch));
    const doc = el.ownerDocument;
    if (first || !el.contains(doc.getSelection().anchorNode)) doc.getSelection().selectAllChildren(el);
    fire(el, new InputEvent('beforeinput', { bubbles: true, cancelable: true, composed: true, inputType: 'insertText', data: ch })) && act(() => doc.execCommand('insertText', false, ch));
    if (el.isConnected) fire(el, keyEvent('keyup', ch));
  }

  /** How many characters fit in. Number and date boxes pay no attention to their maxlength. */
  const roomIn = (el) => (el.maxLength > 0 && !/^(?:number|date|month|week|datetime-local)$/.test(el.type) ? el.maxLength : Infinity);
  /** Cut what the applicant puts in to the length the box takes, at the end of a sentence or word. Answers of the profile come in a form that fits. */
  function fit(text, max) {
    if (!(max > 0) || text.length <= max) return text;
    const cut = text.slice(0, max);
    const at = Math.max(cut.lastIndexOf('. ') + 1, cut.lastIndexOf('\n'));
    return (at > max * 0.6 ? cut.slice(0, at) : cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.8))).trim();
  }

  /**
   * Type into a plain box. `text` may be a function of the element: some boxes
   * turn into another type once they have the focus. → the text it ended up with
   */
  async function fillText(field, text, { stay = false, tab = false } = {}) {
    const el = field.rich ?? field.el;
    giveWay(el);
    enter(el);
    await sleep(0);
    giveWay(el);
    const wanted = fit(typeof text === 'function' ? text(el) : text, roomIn(el));
    type(el, wanted);
    await sleep(12); // a value typed and left in the same instant is lost on some sites
    if (!el.isConnected) return wanted;
    giveWay(el);
    fire(el, new Event('change', { bubbles: true }));
    if (tab) tap(el, 'Tab'); // calendars close on the Tab key, not when the box loses the focus
    if (!stay) leave(el);
    await sleep(0);
    return field.rich ? oneLine(el.textContent) : el.value ?? '';
  }
  /** One answer in several boxes: each gets its part, or all of them keep what they had. */
  async function fillPieces({ pieces }, texts) {
    const had = pieces.map((el) => el.value), put = async (list) => { for (const [i, el] of pieces.entries()) if (el.value !== list[i]) await fillText({ el }, list[i]); };
    await put(texts);
    if (pieces.every((el, i) => el.value === texts[i])) return true;
    await put(had);
    return false;
  }
  /** For boxes that refuse typed keys but understand pasting (ADP's phone box). */
  async function pasteText({ el }, text) {
    giveWay(el);
    enter(el);
    paste(el, text);
    await sleep(40);
    if (el.isConnected) leave(el);
    await sleep(0);
    return el.value ?? '';
  }

  /** Boxes that turn each entry into a tag when Enter is pressed: their class says so, their words do, or they did it before. */
  const TAG_BOX = '[data-scope="tags-input"], [class*="tagsinput" i], [class*="tags-input" i], [class*="taginput" i], [class*="tag-input" i], [class*="token-input" i], [class*="chip-input" i]';
  const isTagBox = ({ el, words }) => el.localName === 'input' && (tagged.has(el) || saysEnter(el.placeholder) || /^\W*add (?:a |new |another )*(?:skill|tag)\b/i.test(el.placeholder) || [words?.label, words?.above, words?.hint].some((t) => saysEnter(t, { each: true })) || !!parentOf(el)?.closest(TAG_BOX));
  const tagged = new WeakMap(); // the entries of ours, by box
  /** "Press Enter after each skill". Without the "each", outside of the box, Enter may be the way to the next question. */
  const saysEnter = (text, { each = false } = {}) => String(text ?? '').split(/[.!?\n]/).map(norm).some((t) => /\b(?:press|hit|use|using|with|by|mit|sur|pulsa\w*|presiona\w*|pressione) (?:the |la touche )?(?:enter|return|entree|intro)\b|\benter (?:key|taste|drucken)\b|\beingabetaste\b/.test(t)
    && (!each || (/\b(?:each|every|add|separated?|one by one|jede\w*|hinzu\w*|chaque|ajouter|cada|anadir|agregar)\b/.test(t) && !/\b(?:continue|next|submit|proceed|weiter|suivant\w*|continuer|continuar|siguiente)\b/.test(t))));
  /** The block of a tag box: its chips stand around the input, and nothing else does. */
  function tagShell(field) {
    let best = parentOf(field.el);
    for (let n = best, i = 0; n && i < 4 && !holdsOthers(n, field); n = parentOf(n), i++) { best = n; if (n.matches('[class*="tag" i], [class*="chip" i], [class*="token" i]')) break; }
    return best;
  }
  const TAG = '[class*="tag" i], [class*="chip" i], [class*="token" i], li, [role="listitem"], [role="option"]';
  /** The little button that takes a tag away again. */
  const isCross = (n) => n.matches('button, a, [role="button"]') && /^(?:[x×✕✖]|(?:remove|delete|clear|entfernen|loschen|supprimer|quitar|eliminar)\b.*)$/.test(norm(attr(n, 'aria-label') || attr(n, 'title')) || oneLine(n.textContent).toLowerCase());
  /** Not in its list: "Press Enter to add SQL" is no tag yet. */
  const OFFERS = '[role="listbox"], [role="option"], [class*="dropdown" i], [class*="results" i]';
  const timesIn = (node, text) => textIn(node, { without: (n) => n !== node && n.matches(OFFERS) }).toLowerCase().split(text.toLowerCase()).length - 1;
  function chipsOf(field) {
    const shell = tagShell(field), crosses = collect('button, a, [role="button"]', shell).filter(isCross);
    const tags = [...new Set([...shell.querySelectorAll(TAG), ...crosses.map(parentOf)])].filter((n) => !contains(n, field.el) && !n.matches('input, button, [class$="input" i]') && rendered(n));
    const texts = tags.filter((n) => !tags.some((o) => o !== n && contains(o, n))).map((n) => clean(wordsOf(n, { without: isCross }).replace(/\s*[×✕✖]$/, ''))).filter((t) => t && t.length <= 80);
    const own = texts.length ? [] : (tagged.get(field.el) ?? []).filter((t) => timesIn(shell, t)); // chips without any sign of it
    return [...new Set([...texts, ...own])];
  }
  /** A key the way the keyboard sends it: some tag boxes only listen to keypress. */
  function stroke(el, key) {
    if (fire(el, keyEvent('keydown', key)) && el.isConnected) fire(el, keyEvent('keypress', key));
    if (el.isConnected) fire(el, keyEvent('keyup', key));
  }
  /** "Up to 5 skills", "(max. 10)", "höchstens 3": how many tags the box takes. "Max. 200 characters" is about something else. */
  function mostOf({ words = {} }) {
    const m = /\b(?:up to|max(?:imum)?(?: of)?|at most|(?:no|not) more than|bis zu|maximal|hochstens|jusqu ?a|hasta|maximo(?: de)?) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\b(?! ?(?:characters?|chars?|letters?|zeichen|caracteres|words?|[kmg]b|years?|jahre)\b)/.exec(norm([words.label, words.above, words.hint, words.placeholder].join(' \n ')));
    return m ? +m[1] || ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(m[1]) + 2 : Infinity;
  }
  /**
   * One tag for each entry. It counts when the box is empty again and the words
   * stand beside it. A comma is tried first: it does no harm in a box that takes
   * plain text. Enter may send a form, so only a box that makes tags gets it, or
   * one that announced a list and shows none.
   * → { made: how many stand there now, odd: what the page made of one }, or null when the box takes plain text
   */
  async function fillTags(field, items) {
    const { el } = field, sure = isTagBox(field) || field.kind === 'combobox', had = chipsOf(field), shell = tagShell(field), own = [];
    let way = '', odd = '';
    /** Did the entry become a tag? Waits longer once the box has taken it. */
    const came = async (item, before, ms) => {
      for (let t = 0; ; t += 20) {
        const fresh = el.value ? [] : chipsOf(field).filter((c) => !had.includes(c) && !own.includes(c));
        if (fresh.length && !fresh.some((c) => norm(item).startsWith(norm(c)))) odd ||= fresh[0];
        if (fresh.length || (!el.value && timesIn(shell, item) > before)) { own.push(...fresh.length ? fresh : [item]); return true; }
        if (t >= (el.value ? ms : 1000)) return false;
        await sleep(20);
      }
    };
    enter(el);
    await sleep(12);
    for (const item of items.filter((t) => t.length <= roomIn(el)).slice(0, mostOf(field))) {
      if (had.some((c) => norm(c) === norm(item))) continue;
      const before = timesIn(shell, item);
      let ok = false;
      for (const key of way ? [way] : [',', ...sure ? ['Enter'] : [], 'typed']) {
        giveWay(el);
        type(el, key === 'typed' ? `${item},` : item);
        await sleep(12);
        giveWay(el);
        if (key !== 'typed') stroke(el, key);
        ok = await came(item, before, key === 'Enter' ? 200 : 60);
        if (!ok && key === 'Enter' && way && el.value) { stroke(el, key); ok = await came(item, before, 200); } // the first one only opened its hint again (Choices.js)
        if (ok) { way = key; break; }
      }
      if (!ok) break;
      tagged.set(el, own);
    }
    if (!own.length && !sure) return null;
    if (el.value) type(el, '');
    leave(el);
    return { made: own.length + had.length, isNew: own.length > 0, odd };
  }

  /** `only`: what else was chosen in a list for several answers goes out. */
  async function fillSelect(field, indexes, { only = false } = {}) {
    const { el } = field;
    const options = optionsOf(field), want = indexes.map((i) => options[i].text);
    enter(el);
    if (el.multiple) for (const [i, o] of options.entries()) { if (indexes.includes(i)) o.el.selected = true; else if (only) o.el.selected = false; }
    else { const o = options[indexes[0]].el; setValue(el, o.value); o.selected = true; }
    fire(el, new Event('input', { bubbles: true, composed: true }));
    fire(el, new Event('change', { bubbles: true }));
    for (const type of ['chosen:updated', 'liszt:updated']) fire(el, new Event(type)); // Chosen, and Chosen before version 1
    leave(el);
    // Some pages take the choice a moment later (and show the old one until then), others put the old one back.
    const took = () => { const now = el.isConnected ? el : renew(field).el, on = [...now.selectedOptions ?? []].map((o) => oneLine(o.textContent) || oneLine(o.label)); return want.every((t) => on.includes(t)); };
    for (let i = 0; i < 14; i++) { await sleep(i ? 40 : 8); if (took()) return true; }
    return false;
  }

  /**
   * Call it before a hidden list is filled. Most lists drawn for one look at it again when it changes. jQuery UI and Nice Select don't: they go on
   * showing the old answer, and the choice has to be made in the drawn list. → null, or { field: the drawn list, follows(), undo() }
   */
  function drawnFor({ el, words }) {
    const box = drawnOver(el);
    if (!box) return null;
    const at = el.selectedIndex, had = [...el.selectedOptions], said = wordsOf(box);
    const follows = () => !box.isConnected || wordsOf(box) !== said || (el.selectedOptions.length === had.length && had.every((o) => o.selected));
    return {
      field: { el: box, kind: 'listbox', words },
      follows: async () => { for (let i = 0; i < 5 && !follows(); i++) await sleep(30); return follows(); },
      undo: () => { if (el.multiple) for (const o of el.options) o.selected = had.includes(o); else el.selectedIndex = at; },
    };
  }

  /** Radios and check boxes are redrawn by some frameworks: find the same choice again. */
  function current(member, field) {
    if (member.isConnected) return member;
    const again = member.id && document.getElementById(member.id);
    if (again) return again;
    const text = field.memberTexts?.get(member);
    const fresh = field.container?.isConnected ? [...field.container.querySelectorAll(`input[type="${member.type || 'radio'}"], ${TOGGLE}, button, [role="button"], ${Object.values(ROWS)}`)] : [];
    return fresh.find((m) => optionText(m, { members: fresh }) === text) ?? member;
  }
  /** Pressed once: a second press may take the choice back. Was it chosen before, and is off now? Then once more. */
  async function chooseSilently(field, member) {
    for (let i = 0; i < 2; i++) {
      const now = current(member, field), told = watchChoice(field, field.members.includes(now) ? now : member);
      step();
      press(innermost(now));
      let on = null;
      for (const ms of [0, 20, 60, 140, 260, 500]) { await sleep(ms); on = isOn(current(member, field)) || told(); if (on != null) break; }
      if (on !== false) return !!on;
    }
    return false;
  }
  /** Tick (or untick) one choice; tries the ways it may listen, one after the other. */
  async function choose(field, member, want = true) {
    field.memberTexts ??= new Map((field.members ?? [member]).map((m) => [m, optionText(m, field)]));
    const state = () => isOn(current(member, field)) === want;
    if (state()) return true;
    if (want && isSilent(field)) return chooseSilently(field, member);
    const native = member.localName === 'input' ? member : member.querySelector('input[type="radio"], input[type="checkbox"]');
    const label = labelNodes(member).find(visible);
    const ways = member.localName === 'input'
      ? [visible(member) || !label ? member : innermost(label), label && innermost(label), member]
      : [innermost(member), member, native, label && innermost(label)];
    const tried = new Set();
    for (const target of ways) {
      const t = target?.isConnected ? target : null;
      if (!t || tried.has(t)) continue;
      tried.add(t);
      step();
      press(t);
      for (const ms of [0, 20, 60, 140, 260]) { await sleep(ms); if (state()) return true; }
    }
    const el = current(member, field);
    if (member.localName !== 'input') { enter(el); tap(el, ' '); await sleep(120); if (state()) return true; }
    if (native?.isConnected && native.localName === 'input') {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked').set.call(native, want);
      for (const e of [new Event('input', { bubbles: true }), new Event('change', { bubbles: true })]) fire(native, e);
      await sleep(40);
    }
    return state();
  }

  // ── Dates in pieces ─────────────────────────────────────────────────────

  /**
   * Fill month, day and year boxes. The focus moves straight from one to the
   * next: Workday keeps the date only if it never leaves the group in between.
   * `pick(field, part)` answers a part that is a dropdown.
   */
  async function fillDate(field, { y, m, d }, pick) {
    const want = { m: String(m).padStart(2, '0'), d: String(d || 1).padStart(2, '0'), y: String(y) };
    const list = Object.entries(field.parts).sort(([, a], [, b]) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let last = null;
    for (const [part, f] of list) {
      if (f.kind !== 'text') { if (last) { leave(last, f.el); last = null; } if (!(await pick(f, part))) return false; continue; }
      const { el } = f;
      if (last) { fire(last, new Event('change', { bubbles: true })); }
      enter(el);
      if (last && last.isConnected && document.activeElement !== el) leave(last, el);
      const value = el.maxLength === 2 && part === 'y' ? want.y.slice(2) : want[part];
      if (el.localName === 'input') type(el, value);
      else for (const [i, ch] of [...value].entries()) { if (el.isContentEditable) typeKey(el, ch, i === 0); else tap(el, ch); await sleep(10); } // drawn number boxes listen to the keys
      last = el;
      await sleep(12);
    }
    if (last?.isConnected) { fire(last, new Event('change', { bubbles: true })); leave(last); }
    await sleep(20);
    return true;
  }

  // ── Files ───────────────────────────────────────────────────────────────

  /** Put a File into an <input type=file> the way the file picker would; drop it when the page only listens for that. */
  function attach(el, file) {
    const dt = new DataTransfer();
    dt.items.add(file);
    el.files = dt.files;
    fire(el, new Event('input', { bubbles: true, composed: true }));
    fire(el, new Event('change', { bubbles: true }));
  }

  const DEVICE = /\b(?:(?:my|your|this|the)? ?(?:device|computer|desktop|laptop)|local (?:files?|drive)|browse|(?:upload|choose|select|attach|pick)(?: (?:a|your|the|from))*(?: (?:files?|document|resume|cv))?|datei|computer|ordinateur|ordenador|dispositivo)\b/i;
  const CLOUD = /google|dropbox|one ?drive|\bbox\b|icloud|linkedin|indeed|\burl\b|\blink\b|camera|photo|webcam|paste|type/i;
  const CONFIRMS = /^\W*(?:upload|attach|add|insert|done|confirm|ok(?:ay)?|save|use|select|choose|hochladen|fertig|übernehmen|valider|subir|aceptar|carica|conferma|uploaden|klaar)(?: \d+| all| selected| this)?(?: (?:files?|documents?|attachments?|resume|cv))?\W*$/i;
  const CLOSES = /^\W*(?:close|cancel|dismiss|x|×|✕|✖|schließen|abbrechen|fermer|annuler|cerrar|cancelar|fechar|chiudi|annulla|sluiten|annuleren)\b.{0,16}$/i;
  const nameOnButton = (b) => oneLine(textIn(b, { max: 80 })) || oneLine(attr(b, 'aria-label')) || oneLine(b.title) || oneLine(b.value);
  /** The words around an upload place: its question, and what was handed in already. */
  function placeText(field) {
    let node = field.el;
    for (let up = parentOf(node); up && up.localName !== 'body' && !holdsOthers(up, field); up = parentOf(up)) node = up;
    return textIn(node, { max: 1500 });
  }
  function dropOn(el, file) {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    for (const type of ['dragenter', 'dragover', 'drop']) fire(el, new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer }));
  }
  /**
   * Hand in a file where there is no file box yet. The button is pressed; what follows is a window with a box, a menu of
   * ways to upload, or a box made on the spot whose file chooser is kept from opening. Else the file is dropped on the place.
   * → 'filled' | 'failed' | 'manual' (there is no way in; a window that opened is closed again)
   */
  async function attachThrough(field, file) {
    if (!isHarmless(field.el)) return 'manual';
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    // The computer's own file chooser can only open right after a real click: wait until that is over.
    for (let i = 0; i < 30 && navigator.userActivation?.isActive; i++) await pause(200);
    const windows = () => collect(DIALOG).filter(visible), WAYS_IN = 'button, [role="button"], [role="menuitem"], [role="option"], li, a, label';
    const known = new Set(collect('input[type="file"]')), open = new Set(windows()), old = new Set(collect(WAYS_IN));
    const arrived = () => placeText(field).includes(file.name);
    let box = null;
    const hold = (e) => { const el = e.composedPath()[0]; if (el?.type === 'file') { e.preventDefault(); box = el; } };
    const find = () => (box ??= collect('input[type="file"]').find((i) => !known.has(i) && !i.webkitdirectory && !i.disabled) ?? null);
    addEventListener('click', hold, true);
    try {
      press(field.el);
      for (let i = 1, steps = 0; i <= 30 && !find(); i++) {
        await pause(60);
        if (i % 8 || steps > 1 || box) continue;
        const way = collect(WAYS_IN).find((b) => !old.has(b) && visible(b) && !b.querySelector(WAYS_IN) && DEVICE.test(nameOnButton(b)) && !CLOUD.test(nameOnButton(b)) && nameOnButton(b).length < 60);
        if (way) { steps++; press(way); }
      }
    } finally { removeEventListener('click', hold, true); }
    let win = windows().find((w) => !open.has(w)) ?? null;
    if (box) attach(box, file); else if (!win) dropOn(field.el, file);
    else { shut(win, field.el); return 'manual'; }
    // "Upload 1 file", "Done": the window wants a confirmation, and goes away when the file is there.
    for (let i = 0, pressed = null; i < 100; i++) {
      await pause(i < 10 ? 60 : 120);
      if (arrived()) return 'filled';
      win = win && visible(win) ? win : windows().find((w) => !open.has(w)) ?? null;
      if (!win) { if (i >= 24) return box ? 'filled' : 'failed'; continue; }
      if (asksMore(win)) return box ? 'filled' : 'manual'; // the application itself: it is filled like any other form, and stays open
      const yes = [...win.querySelectorAll('button, [role="button"], input[type="submit"]')].find((b) => b !== pressed && visible(b) && !b.matches(':disabled, [aria-disabled="true"]') && CONFIRMS.test(nameOnButton(b)) && isHarmless(b));
      if (yes && i > 2) { pressed = yes; press(yes); }
      if (box && !yes && !pressed && i > 40) return 'filled'; // only "Submit" is left to be pressed there
    }
    return 'failed';
  }
  /** Does this window ask for more than a file? */
  const asksMore = (win) => collect('input, textarea, select, [role="combobox"], [role="radio"], [contenteditable="true"]', win).some((n) => !/^(?:hidden|file|button|submit|reset|image|search)$/.test(n.type ?? '') && !closest(n, IGNORED) && canSee(n));
  /** Close a window that is of no use. */
  function shut(win, from) {
    const x = [...win.querySelectorAll('button, [role="button"], a')].find((b) => visible(b) && CLOSES.test(nameOnButton(b)));
    if (x) press(x); else if (!inWindow(from)) tap(document.activeElement ?? document.body, 'Escape'); // it might close the form as well
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 7. Lists that open
  // ═════════════════════════════════════════════════════════════════════════

  const ROW = [
    '[role="option"]', '[role="menuitem"]', '[role="menuitemradio"]', '[role="menuitemcheckbox"]', '[role="treeitem"]',
    '[data-automation-id="promptOption"]', '[data-automation-id="menuItem"]', '[class*="select__option"]',
    '.select2-results__option', '.select2-result-selectable', '.chosen-results > li', '.pac-item', '.dropdown-location', '.ui-menu-item',
    '.tt-suggestion', '.autocomplete-suggestion', '.vs__dropdown-option', '.ng-option', '.ant-select-item-option', '.selectize-dropdown-content .option', '.choices__item--choice', '.novo-select-list > li', 'novo-list-item',
  ].join(', ');
  const EMPTY_ROW = /^(?:no (?:options?|results?|matches|items?|data|records?|locations?|suggestions?)\b.*|nothing found.*|not found.*|0 results.*|(?:start )?typ(?:e|ing) .*|please (?:enter|type) .*|keep typing.*|enter .* characters.*|press enter to .*)$/i;
  const LOADING = /^(?:loading|searching|please wait|fetching)\b.{0,20}$/i;
  const rowEnabled = (r) => attr(r, 'aria-disabled') !== 'true' && !r.matches('.disabled, .select2-disabled, .select2-results__option--disabled');
  const outermost = (rows) => rows.filter((r) => !rows.some((o) => o !== r && contains(o, r)));
  const rowText = (r) => attr(r, 'data-automation-label') || oneLine(textIn(r)) || oneLine(attr(r, 'aria-label')) || oneLine(r.title);
  const rowShown = (r) => { if (!rendered(r)) return false; const b = r.getBoundingClientRect(); return b.height > 2 && b.width > 2; };

  /** What was chosen before, drawn as a list of its own: no choices. */
  const CHIPS = '[data-automation-id="selectedItemList"]';
  /** Rows of the list that was closed last: some fade out, and must not be taken for the next one. */
  let fading = [];
  const roots = () => [document, ...[...shadowRoots].filter((r) => r.host?.isConnected)];

  function rowsIn(box, { loose = false } = {}) {
    const known = collect(ROW, box).filter((r) => rowShown(r) && !closest(r, CHIPS));
    if (known.length || !loose) return outermost(known);
    const items = [...box.querySelectorAll('li, [role="listitem"], [role="row"], [role="gridcell"]')].filter((r) => rowShown(r) && rowText(r));
    if (items.length) return items.filter((r) => !items.some((o) => o !== r && r.contains(o)));
    // No roles at all: the largest run of look-alike siblings with words in them.
    let best = [];
    for (const parent of [box, ...box.querySelectorAll('*')]) {
      const kids = [...parent.children].filter((c) => rowShown(c) && !NO_TEXT.has(c.localName) && !c.matches('input, label') && rowText(c) && rowText(c).length < 160);
      const alike = kids.filter((k) => k.localName === kids[0].localName);
      if (alike.length > Math.max(1, best.length)) best = alike;
    }
    return best;
  }

  /** Is this row ticked? null when it has no tick mark. In a list that takes several answers the selected ones are ticked: another press takes them out. */
  function tickOf(row) {
    const box = row.querySelector('input[type="checkbox"], input[type="radio"]') ?? (row.hasAttribute('aria-checked') ? row : row.querySelector('[aria-checked]'));
    if (box) return box.localName === 'input' ? box.checked : attr(box, 'aria-checked') === 'true';
    if (row.matches('.select2-results__option--selectable')) return row.matches('.select2-results__option--selected'); // here "aria-selected" also stands on the row the mouse is on
    const item = closest(row, '[aria-selected]') ?? row.querySelector('[aria-selected]');
    return item && closest(item, '[aria-multiselectable="true"]') ? attr(item, 'aria-selected') === 'true' || attr(item, 'data-state') === 'checked' : null;
  }
  /** Buttons of a small window with choices or a calendar: keep what was chosen, or leave it as it was. */
  const KEEP = /^\W*(?:ok(?:ay)?|done|apply|set|select|confirm|save|accept|übernehmen|fertig|speichern|valider|appliquer|enregistrer|aceptar|aplicar|guardar|conferma|toepassen)\W*$/i;
  const DROP = /^\W*(?:cancel|close|discard|abbrechen|schließen|annuler|fermer|cancelar|cerrar|annulla|chiudi|annuleren|sluiten)\W*$/i;

  /** Words that may stand on the arrow of a list, in its label or as the name of its icon. */
  const ARROW_WORDS = new Set('open close toggle show hide expand collapse view see display drop down dropdown select choose pick browse all more less the a an your my for of to menu flyout list listbox options option suggestions suggestion choices items item results arrow keyboard unfold caret chevron angle up button icon trigger combobox picker öffnen anzeigen auswählen liste menü ouvrir afficher choisir la le les liste abrir mostrar lista elegir seleccionar opciones apri mostra scegli elenco openen tonen kiezen'.split(' '));
  const LOOKS_LIKE_ARROW = /arrow|caret|chevron|angle|indicator|expand|toggle|trigger|drop-?down|suffix|append/i;
  const CLEARS = /clear(?!fix)|remove|delete|reset|close(?!d)|times|cross|trash|\bx\b|[×✕✖]/i;
  /** The arrow of a list. Another button beside the box ("Remove", "Locate me") is none of our business. */
  function arrowOf(field) {
    const own = new Set(norm([field.words?.label, attr(field.el, 'aria-label'), field.el.placeholder].join(' ')).split(' '));
    return [...shellOf(field).querySelectorAll('button, [role="button"], [class*="indicator" i], [class*="arrow" i], [class*="caret" i], [class*="chevron" i]')].find((n) => {
      if (n === field.el || contains(n, field.el) || !visible(n)) return false;
      const says = saidBy(n), looks = [n, ...n.querySelectorAll('*')].slice(0, 6).map((x) => `${attr(x, 'class')} ${attr(x, 'data-testid')} ${attr(x, 'data-icon')}`).join(' ');
      if (CLEARS.test(says) || CLEARS.test(looks) || n.type === 'submit' && n.hasAttribute('type')) return false;
      if (norm(says).split(' ').some((w) => w && !ARROW_WORDS.has(w) && !own.has(w))) return false;
      return !!norm(says) || /[▼▾⌄˅∨↓]/.test(says) || LOOKS_LIKE_ARROW.test(looks) || n.hasAttribute('aria-haspopup') || n.hasAttribute('aria-controls') || attr(n, 'tabindex') === '-1';
    }) ?? null;
  }
  /** Does this control stand in a window over the page? Escape might close that one. */
  function inWindow(el) {
    if (closest(el, `${DIALOG}, dialog`)) return true;
    for (let n = parentOf(el); n && n.localName !== 'body'; n = parentOf(n)) if (questionsIn(n) > 1 && getComputedStyle(n).position === 'fixed') return true;
    return false;
  }

  /** One opened dropdown. `rows` are the choices to be seen; long lists draw only a part of them. */
  let rowsAt = -1e9; // when the choices of the list we have open came or changed
  class Menu {
    constructor(field) {
      this.field = field;
      this.el = field.el;
      this.had = read(field);
      this.asked = census;    // where questions stood before the list opened
      this.panel = null;      // the box the choices stand in
      this.guessing = true;   // a list without any role may still turn up
      this.stale = new Set(this.known());
      this.fresh = new Set();
      this.typed = new Set();
      this.shown = new Set(); // what stands around the control and could be seen before the list opened
      for (let n = parentOf(this.el); n && n.localName !== 'html'; n = parentOf(n)) for (const c of n.children ?? []) if (!contains(c, this.el) && visible(c)) this.shown.add(c);
      this.boxes = new Set(roots().flatMap((r) => [...r.querySelectorAll('input')]).filter((i) => canSee(i) && !contains(shellOf(field), i))); // and what could be typed in: that is no search box of this list
      this.redrawn = 0; // how often anything outside of the control changed
      this.watch = new MutationObserver((list) => {
        const own = shellOf(this.field);
        for (const m of list) {
          if (!own.contains(m.target)) this.redrawn++;
          if (m.type === 'attributes') this.fresh.add(m.target);
          else for (const n of m.addedNodes) if (n.nodeType === Node.ELEMENT_NODE) this.fresh.add(n);
        }
      });
      const watch = (root) => this.watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'open', 'data-state', 'data-open'] });
      watch(document);
      for (let n = hostOf(this.el); n; n = hostOf(n)) if (shadowOf(n)) watch(shadowOf(n));
    }

    known() {
      return outermost(roots().flatMap((r) => [...r.querySelectorAll(ROW)]).filter((r) => rowShown(r) && !closest(r, IGNORED) && !closest(r, CHIPS)));
    }
    /** Elements this control says it opens. */
    lists() {
      const out = new Set();
      for (let n = this.el, i = 0; n && i < 4; n = parentOf(n), i++) {
        if (n !== this.el && holdsOthers(n, this.field)) break;
        for (const a of ['aria-controls', 'aria-owns']) for (const l of refs(n, a)) if (!contains(l, this.el)) out.add(l);
      }
      if (attr(this.el, 'role') === 'listbox') out.add(this.el);
      return [...out];
    }
    /** Boxes that turned up or were uncovered since the click, without the control itself. A box with several fields is a part of the form, not a list. */
    appeared() {
      const boxes = [...this.fresh].filter((n) => n.isConnected && rendered(n) && n.localName !== 'body' && n.localName !== 'html' && !closest(n, IGNORED) && !closest(n, CHIPS) && !n.querySelector(CHIPS));
      const isForm = (n) => n.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea, select').length > 1;
      const shells = boxes.flatMap((n) => (contains(n, this.el) ? [...n.children].filter((c) => !contains(c, this.el) && !this.shown.has(c) && rendered(c)) : this.shown.has(n) ? [] : [n])).filter((n) => !isForm(n) && !this.isForeign(n));
      return shells.filter((n) => !shells.some((o) => o !== n && o.contains(n)));
    }
    rows() {
      let rows = this.lists().filter(rendered).flatMap((l) => rowsIn(l, { loose: true }));
      if (!rows.length) rows = this.known().filter((r) => !this.stale.has(r) && !this.isForeign(r));
      if (rows.length) return rows;
      // Whatever turns up once a choice was made may be anything: a footer [Cancel] [Apply], a cookie banner.
      const boxes = this.panel && rendered(this.panel) ? [this.panel] : this.guessing ? this.appeared() : this.appeared().filter((b) => this.isLikePanel(b)), each = boxes.flatMap((b) => (b.matches(ROW) ? [b] : rowsIn(b)));
      if (each.length) return each; // also rows that came one by one, without their list
      for (const box of boxes) { rows = rowsIn(box, { loose: true }); if (rows.length > 1) break; }
      return rows;
    }
    /** A part of another question that stood there before: its list opens or fades at this moment, or its box changes colour. */
    isForeign(node) {
      for (let n = node, i = 0; n && i < 11 && n.localName !== 'body' && !contains(n, this.el); n = parentOf(n), i++) if (this.asked.get(n)) return true;
      return false;
    }
    /** The box a row stands in: what turned up around it, or what the control says it opens. */
    panelOf(row) { return this.appeared().find((b) => contains(b, row)) ?? this.lists().find((l) => contains(l, row)) ?? popupOf(row); }
    /** The same box, drawn anew. */
    isLikePanel(b) { const p = this.panel; return !!p && !p.isConnected && b.localName === p.localName && ['class', 'role'].every((a) => attr(b, a) === attr(p, a)) && !!(attr(p, 'class') || attr(p, 'role')); }
    /** What stands above the rows of the opened box: "Search Results (3)", "No matches found". The name of its search box ("Type to filter") says nothing about them. */
    title(row) {
      const list = row && (closest(row, '[role="listbox"], [role="menu"], [role="tree"], ul') ?? parentOf(row)), box = list && parentOf(list);
      return !box || box.localName === 'body' || contains(box, this.el) ? '' : oneLine(textIn(box, { max: 120, without: (n) => n === list || n.localName === 'label' }));
    }
    look() {
      const all = this.rows().map((el) => ({ el, text: rowText(el), value: attr(el, 'data-value') || attr(el, 'value') || '' }));
      const title = this.title(all[0]?.el);
      if (EMPTY_ROW.test(title)) return { rows: [], loading: false, empty: true, sig: `0||${title}` }; // under it the old rows are still shown
      const rows = all.filter((r) => r.text && rowEnabled(r.el) && !LOADING.test(r.text) && !EMPTY_ROW.test(r.text));
      const boxes = rows.length ? [] : [...this.lists(), ...this.appeared()].filter(rendered);
      const says = rows.length ? '' : all.map((r) => r.text).join(' ') || boxes.map((b) => oneLine(textIn(b, { max: 300 }))).filter((t) => t && t.length < 200).join(' ');
      const loading = !rows.length && ((/\b(?:loading|searching|fetching)\b/i.test(says) && !/^no (?:options?|results?|matches)\b/i.test(says)) || boxes.some((b) => attr(b, 'aria-busy') === 'true' || b.querySelector('[aria-busy="true"], [role="progressbar"]')));
      return { rows, loading, empty: !rows.length && !!says && !loading, sig: `${rows.length}|${rows.slice(0, 40).map((r) => r.text).join('|')}|${says || title}` };
    }
    expanded() {
      if (!this.el.isConnected) return false;
      for (let n = this.el, i = 0; n && i < 4; n = parentOf(n), i++) { if (n !== this.el && holdsOthers(n, this.field)) break; if (attr(n, 'aria-expanded') === 'true') return true; if (attr(n, 'aria-expanded') === 'false') return false; }
      return this.lists().some((l) => l !== this.el && rendered(l));
    }

    /**
     * Wait until the list has settled: rows that stay the same for a moment.
     * After typing, rows that haven't changed yet may still be the old ones.
     */
    async settle({ from = null, patience = 1500, longest = 9000, final = 900, until = null, again = false } = {}) {
      let state = this.look(), last = now(), waited = 0, quiet = 0, changed = from == null || state.sig !== from;
      rowsAt = last;
      for (;;) {
        await sleep(40);
        step();
        if (until?.()) return this.look();
        const next = this.look(), at = now(), passed = document.hidden ? Math.min(at - last, 320) : at - last; // behind another tab every timer takes a second, those of the page as well: there the looks count
        last = at; waited += passed; quiet += passed;
        if (next.sig !== state.sig) { quiet = 0; rowsAt = at; if (next.sig !== from) changed = true; }
        if (again && next.empty && this.redrawn) changed = true; // "No matches found", once more
        state = next;
        const only = state.rows.length > 0 && state.rows.every((r) => isPlaceholder(r)); // "Select One" first, the real choices later
        if (state.rows.length && !only && changed && quiet >= 110) return state;
        if (state.loading ? waited > longest : (state.empty || only) && changed ? quiet > Math.min(final, patience) : waited > patience) return state;
      }
    }

    /** Open the list. → its state, or null when nothing reacts. */
    async open() {
      for (let i = 0; i < 20 && fading.some((r) => r.isConnected && this.stale.has(r) && rowShown(r)); i++) await sleep(40);
      this.stale = new Set(this.known());
      const { el } = this;
      const isBox = this.field.kind === 'combobox';
      this.guessing = true;
      this.arrow = arrowOf(this.field); // once the list is open it may say "Close"
      const ways = [
        // The focus alone opens some lists, a few at once and others a moment later. The click that follows would close them again.
        async () => { if (isBox) { const was = this.expanded(); enter(el); await sleep(30); if (!was && this.expanded() && this.look().rows.length) return; } press(isBox ? el : innermost(el)); },
        () => { if (this.searchBox() === el) return false; enter(el); tap(el, 'ArrowDown'); }, // what is typed there opens it anyway
        () => { if (!this.arrow?.isConnected) return false; press(this.arrow); },
        () => { if (isBox) return false; enter(el); tap(el, ' '); }, // Enter may send the form, or go on to the next step
      ];
      for (const way of ways) {
        step();
        if ((await way()) === false) continue;
        for (let i = 0; i < 9 && el.isConnected; i++) { await sleep(40); step(); if (this.look().rows.length || this.expanded()) break; }
        if (!this.look().rows.length && !this.expanded()) continue;
        const state = await this.settle({ patience: 2500 });
        if (state.rows.length) this.panel = this.panelOf(state.rows[0].el);
        if (this.panel) noteSearch(this.panel);
        if (state.rows.length || state.empty || state.loading || this.searchBox()) return state;
      }
      return this.searchBox() ? this.look() : null;
    }
    /** Where a search is typed: the control itself, or a box inside the opened list. */
    searchBox() {
      const { el } = this;
      if (this.field.kind === 'combobox' && !el.readOnly && el.isConnected && el.inputMode !== 'none' && !MANY.test(el.placeholder)) return el;
      const inside = [...this.lists(), ...this.appeared()].flatMap((b) => [...b.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])')]);
      const near = this.lists().flatMap((l) => { const box = closest(l, '[role="dialog"], [class*="menu" i], [class*="popup" i], [class*="dropdown" i], [class*="popover" i]'); return box ? [...box.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])')] : []; });
      return [...inside, ...near].find((i) => rendered(i) && !i.readOnly && TYPED.has(i.type) && !this.boxes.has(i)) ?? null;
    }
    /** Enter is only typed where the list needs it: in a box of the question itself it may send the form, or go on to the next step. */
    async search(text, { patience = 1400 } = {}) {
      const box = this.searchBox();
      if (!box) return null;
      step();
      this.guessing = true;
      const from = this.look().sig;
      const before = read(this.field);
      enter(box);
      type(box, text);
      this.typed.add(norm(text));
      const onEnter = !!closest(box, '[data-uxi-widget-type="multiselect"]'); // Workday looks nothing up before Enter
      if (onEnter) { await sleep(20); this.redrawn = 0; tap(box, 'Enter'); }
      const until = () => this.taken(before);
      let state = await this.settle({ from, until, ...(onEnter ? { patience: 2600, final: 200, again: true } : { patience }) });
      const live = /^(?:list|both)$/.test(attr(box, 'aria-autocomplete')); // says itself that it searches while you type
      const answered = (state.empty && state.sig !== from && !closest(box, '[data-automation-id]')) || live; // "No results" without Enter
      if (state.rows.length) this.panel = this.panelOf(state.rows[0].el);
      if (box !== this.el && !onEnter && text && !state.rows.length && !state.loading && !answered && box.isConnected && !this.taken(before)) { tap(box, 'Enter'); state = await this.settle({ from: state.sig, until, patience: 1600 }); } // some only search on Enter
      return state;
    }
    /** Did the page take an answer by itself (a search with one hit)? What still stands in the search box is only our own typing. */
    taken(before) { const v = read(this.field); return v && v !== before && !(this.typed.has(norm(v)) && norm(this.searchBox()?.value) === norm(v)) ? v : ''; }

    /** All rows of a list that only draws the part in view. */
    async everything(limit = 600, { grows = false } = {}) { // grows: more rows come when the end of the list is reached
      const seen = new Map();
      const first = this.look().rows;
      const box = scrollerOf(first[0]?.el);
      const note = () => { for (const r of this.look().rows) if (!seen.has(r.text)) seen.set(r.text, { ...r, top: box?.scrollTop ?? 0 }); };
      note();
      if (!box || box.scrollHeight <= box.clientHeight + 4) return [...seen.values()];
      const rowHeight = first[0].el.getBoundingClientRect().height || 30;
      if (!grows && box.scrollHeight / rowHeight < first.length * 1.25 && !(Number(attr(first[0].el, 'aria-setsize')) > first.length)) return [...seen.values()];
      for (let top = 0; top < box.scrollHeight && seen.size < limit; top += Math.max(40, box.clientHeight * 0.8)) { box.scrollTop = top; fire(box, new Event('scroll')); await sleep(50); step(); note(); }
      this.scrolled = box;
      return [...seen.values()];
    }

    /** The button of the opened panel that keeps (or drops) what was ticked in it. Outside of it, "Apply" sends the application and "Accept" gives consent. */
    button(says) {
      if (!this.panel || !rendered(this.panel) || contains(this.panel, this.el)) return null;
      return buttons(this.panel).find((b) => visible(b) && says.test(oneLine(textIn(b, { max: 30 })) || attr(b, 'aria-label')) && isHarmless(b)) ?? null;
    }
    keeper() { return this.button(KEEP); }

    /** Click a row and make sure the control took it. A category ("Job Board ›") shows its own rows instead: they are in `deeper` then. */
    async pick(row, { keepOpen = false } = {}) {
      this.deeper = null;
      const others = new Set(this.look().rows.map((r) => r.text));
      const opened = () => { const now = this.look(); return now.rows.length && now.rows.every((r) => !others.has(r.text)) ? now : null; };
      let { el } = row;
      const find = () => this.rows().find((r) => rowText(r) === row.text);
      if (!el.isConnected || !rowShown(el)) { if (this.scrolled && row.top != null) { this.scrolled.scrollTop = row.top; await sleep(60); } el = find() ?? el; }
      const before = read(this.field), was = tickOf(el);
      if (was && keepOpen) return true; // ticked already: a click would take it away
      const isOther = (v) => norm(v) !== norm(row.text) && [...others].some((t) => norm(t) === norm(v)); // their mouse lay over another row
      const took = () => { if (was === false && el.isConnected && tickOf(el)) return true; const v = read(renew(this.field)); return !!v && !isOther(v) && (v !== before || norm(v).includes(norm(row.text)) || norm(row.text).includes(norm(v))); };
      const box = scrollerOf(el);
      if (box) { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) { box.scrollTop += r.top - b.top - 20; await sleep(30); if (!el.isConnected) el = find() ?? el; } }
      step();
      this.panel = this.panelOf(el) ?? this.panel;
      this.guessing = false;
      press(innermost(el));
      for (const ms of [0, 30, 60, 120, 200, 300]) {
        await sleep(ms);
        if (took()) return true;
        step();
        if (ms >= 60 && !keepOpen && opened()) { await sleep(60); if (took()) return true; this.deeper = opened(); if (this.deeper) return false; }
      }
      if (!keepOpen && isOther(read(renew(this.field)))) {
        await this.open();
        const again = find();
        if (again) { press(innermost(again)); await sleep(200); }
        return took();
      }
      if (keepOpen || !el.isConnected || !rowShown(el)) return took();
      // The keyboard, for lists that ignore the mouse.
      const box2 = this.searchBox() ?? this.el, marked = () => el.isConnected && (attr(el, 'aria-selected') === 'true' || !!el.id && attr(box2, 'aria-activedescendant') === el.id);
      for (let i = 0; i < Math.min(60, others.size + 1) && el.isConnected && !marked(); i++) { tap(box2, 'ArrowDown'); await sleep(15); step(); }
      if (marked()) { tap(box2, 'Enter'); await sleep(150); }
      return took();
    }

    /**
     * Close it the way it was opened, or by a press on a place that means nothing. Escape would also close a window
     * around the form, and some lists take the marked entry when their box is left: that comes last. `picked`: an answer
     * was taken. Many boxes now show that answer themselves, so only text of our own search is removed from them.
     */
    async close({ clear = false, picked = false } = {}) {
      if (takenOver()) return this.letGo();
      const { field, el } = this, box = this.searchBox(), text = box?.isConnected ? box.value : '';
      if (picked ? text && this.typed.has(norm(text)) && norm(read(renew(field))) !== norm(text) : clear && text) { type(box, ''); await sleep(20); }
      this.guessing = false;
      const inside = (r) => !this.panel || contains(this.panel, r.el) || !this.panel.isConnected;
      const open = () => el.isConnected && (this.expanded() || this.look().rows.some(inside));
      const escape = (at) => tap(at, 'Escape'), at = document.activeElement;
      for (const [place, how = press] of [
        [() => (picked ? this.keeper() : this.button(DROP))],
        [() => this.arrow],
        [() => innermost(el)],
        [() => (inWindow(el) ? null : this.panel && contains(this.panel, at) ? at : box ?? el), escape],
        [() => this.sheet()],
        [() => { const block = areaOf(field); return closest(block, 'label, a, button') || !isHarmless(block) ? null : block; }],
      ]) {
        const n = open() && place();
        if (!n?.isConnected) continue;
        how(n);
        // Time to fade out. A list that still says it is open after a moment doesn't know this way.
        for (let i = 0; i < 8 && open() && (i < 2 || !this.expanded()); i++) await sleep(40);
      }
      if (el.isConnected) leave(el);
      if (!picked && box) {
        await sleep(40);
        const got = box.isConnected && read(field);
        if (got && got !== this.had) { enter(box); type(box, ''); leave(box); } // nobody chose that
      }
      this.done();
    }
    /** Some lists lay a sheet over the page, behind themselves: a press on it closes them, and nothing else. */
    sheet() {
      const covers = (n) => { const r = n.getBoundingClientRect(); return r.width > innerWidth - 20 && r.height > innerHeight - 20 && !textIn(n); };
      for (let n = this.look().rows[0]?.el ?? this.panel; n && !contains(n, this.el) && !this.shown.has(n); n = parentOf(n)) {
        const hit = [...parentOf(n)?.children ?? []].find((c) => c !== n && !this.shown.has(c) && !contains(c, this.el) && covers(c));
        if (hit) return hit;
      }
      return null;
    }
    done() {
      fading = this.look().rows.map((r) => r.el);
      this.watch.disconnect();
      // Tom Select filters 300 ms after the last letter, and opens its list once more for that.
      const { el } = this, hasFocus = () => el.getRootNode().activeElement === el;
      if (this.typed.size) setTimeout(() => { if (!el.isConnected || hasFocus() || !this.expanded()) return; if (!inWindow(el)) tap(el, 'Escape'); leave(el); }, 360);
    }
    /** The applicant has taken over: nothing is pressed and no focus moved any more. Their own press closes most lists. */
    async letGo() {
      const at = takenOver(), box = this.searchBox(), inside = [shellOf(this.field), ...this.lists(), ...this.appeared()].some((n) => contains(n, at));
      if (!inside) {
        if (box?.isConnected && box.value && this.typed.has(norm(box.value))) { setValue(box, ''); fire(box, new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContentBackward' })); }
        for (let i = 0; i < 10 && this.expanded(); i++) await sleep(40);
        if (this.expanded() && !inWindow(this.el)) tap(this.el, 'Escape');
      }
      this.done();
    }
  }
  /** The box that scrolls the rows of a list. A box with questions in it is a part of the page. Ant Design hides that its lists scroll. */
  function scrollerOf(row) {
    const tall = [];
    for (let n = row && parentOf(row), i = 0; n && i < 8 && n.localName !== 'body' && !questionsIn(n); n = parentOf(n), i++) if (n.scrollHeight > n.clientHeight + 4) tall.push([n, getComputedStyle(n).overflowY]);
    return (tall.find(([, how]) => /auto|scroll|overlay/.test(how)) ?? tall.find(([n, how]) => how === 'hidden' && n.clientHeight > row.offsetHeight * 2))?.[0] ?? null;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 8. Controls that are redrawn
  // ═════════════════════════════════════════════════════════════════════════

  /** The same question after the page replaced its element (same id or name, or same label and place). */
  function renew(field) {
    if (field.el.isConnected) return field;
    const all = scan().filter((f) => f.kind === field.kind);
    const { id } = field.el, name = field.el.name ?? '';
    const hit = (id && all.find((f) => f.el.id === id)) || (name && only(all.filter((f) => f.el.name === name)));
    if (hit) return Object.assign(hit, { words: field.words });
    const label = field.words?.label;
    if (!label) return field;
    const same = all.filter((f) => describe(f).label === label);
    const next = same.length === 1 ? same[0] : same[field.words.nth ?? 0];
    return next ? Object.assign(next, { words: field.words }) : field;
  }
  const only = (list) => (list.length === 1 ? list[0] : null);

  /** A flag by its classes or its picture: "iti__gb", "flag gb", "fi fi-gb", "/flags/gb.svg". Not "flag md": that is a size. */
  const FLAG = /(?:^|[\s_/-])(?:iti__|fi-|flags?(?:-icon)?[\s:-]{1,2}|flag.{0,60}\/)(?!xs|sm|md|lg|xl)([a-z]{2})(?=\s|$|\.(?:svg|png|webp|gif)\b)/i;
  /** The calling code of the country that a flag, a name or a printed "+44" stands for, '' when it says nothing. */
  function dialIn(n) {
    const dialOf = (country) => globalThis.HasanifyPlaces.country(country)?.dial ?? '';
    const printed = n.localName === 'svg' ? n.querySelector('title')?.textContent : [...n.childNodes].map((c) => (c.nodeType === Node.TEXT_NODE ? c.data : '')).join(' ');
    for (const t of [attr(n, 'title'), attr(n, 'aria-label'), attr(n, 'alt'), printed].map(oneLine).filter((t) => t && t.length <= 80)) {
      const emoji = [...t].filter((c) => /[\u{1F1E6}-\u{1F1FF}]/u.test(c)).slice(0, 2).map((c) => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65)).join('');
      const name = t.replace(/\b(?:flag|of|the|selected|change|country)\b|[:,()]/gi, ' ').trim();
      const code = /(?:^|\D)\+\s?(\d{1,4})(?![\d\s-]*\d)/.exec(t)?.[1] ?? (dialOf(emoji) || (name.length > 3 || /^[A-Z]{2,3}$/.test(name) ? dialOf(name) : ''));
      if (code) return code;
    }
    return dialOf(attr(n, 'data-country') || attr(n, 'data-country-code') || (FLAG.exec(`${attr(n, 'class')} ${attr(n, 'src')}`)?.[1] ?? ''));
  }
  /**
   * The country a phone box is set to. It stands in the same row: a flag, a printed "+44", or a <select> that lies over the flag.
   * → { dial: '44' ('' when it shows none), select: its list, button: opens its list, typed: a "+44…" in the number switches it }
   */
  function flagOf(field) {
    const { el } = field, Places = globalThis.HasanifyPlaces, widget = closest(el, PHONE_WIDGET), row = el.getBoundingClientRect();
    const isCountry = (o) => !!Places.country(o.value) || /\+\d/.test(o.text);
    /** Beside the number, and not one of the countries in the list. */
    const beside = (n) => { const r = n.getBoundingClientRect(), list = closest(n, '[role="listbox"], [role="menu"], [role="dialog"], ul, ol, select'); return !contains(n, el) && (!list || contains(list, el)) && (!!widget || (r.height > 0 && r.bottom > row.top && r.top < row.bottom)); };
    for (let n = widget ?? parentOf(el), i = 0; n && i < 5 && !holdsOthers(n, field) && (widget || n.offsetHeight < 260); n = parentOf(n), i++) {
      const select = [...n.querySelectorAll('select')].find((x) => rendered(x) && [...x.options].filter(isCountry).length > x.options.length / 2) ?? null;
      const flag = select?.selectedOptions[0] ?? [...n.querySelectorAll('*')].find((x) => beside(x) && dialIn(x));
      if (!flag && !widget) continue;
      const button = select ? null : flag ? closest(flag, 'button, [role="button"], [role="combobox"], [aria-haspopup]') : n.querySelector('button, [role="button"]');
      return { dial: flag ? (select && Places.country(flag.value)?.dial) || dialIn(flag) : '', select, button: button && !contains(button, el) ? button : null, typed: !!widget };
    }
    return { dial: '', select: null, button: null, typed: false };
  }

  globalThis.HasanifyControls = Object.freeze({
    scan, describe, complaintOf, notices, saysNo, optionsOf, read, isOn, isSilent, looksChosen, watchChoice, optionText, renew, elementsOf, sectionOf, sectionNamed: (text) => sectionIn(text)?.[0] ?? null, shellOf, areaOf, questionsIn, popupOf, isListSearch, isChoice, isChosenRow, flagOf, isTagBox, tagShell, isRequired,
    roomIn, fit, typeAt, fillText, fillPieces, pasteText, fillTags, fillSelect, drawnFor, fillDate, stillThere, choose, attach, attachThrough, placeText, openMenu: (field) => new Menu(field), rowsAge: () => now() - rowsAt, press, tap, type, enter, leave, fire, act, isActing: () => acting > 0, setHandsOff, setTakenOver, takenOver: () => takenOver(), step, Interrupted,
    KEEP, collect, buttons, buttonOf, saidBy, isHarmless, frontWindow, ofSite, closest, contains, parentOf, shadowOf, textIn, oneLine, wordsOf, rendered, visible, canSee, sizeSeen, isCovered, shadowRoots, isGeneric, NOISE,
  });
})();
