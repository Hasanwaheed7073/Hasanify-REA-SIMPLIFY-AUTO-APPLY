/**
 * Hasanify — Hands (shared)
 * ---------------------------------------------------------------------------
 * What the applicant is doing right now: where their cursor is, whether they
 * type, have a list open or just pressed something. Filling works around it.
 * Knows nothing about questions and answers.
 *
 *   isTheirs(event)       did the applicant do this? Not our own click, and not one of the assistant
 *   cursor()              the text box their cursor is in, or null. One they only clicked into or came to
 *                         with the Tab key counts for some seconds, unless they write there
 *   quiet()               nothing is going on: a control may take the focus
 *   calm({ plain })       wait for that → false when they go on and on. `plain`: the control needs no
 *                         focus, so only a list they have open has to wait
 *   since(time)           what they pressed or typed in after that, or null
 *   scrolled(time)        did they scroll after that?
 *   lend() / giveBack()   a control needs the focus while their cursor stands in a box. The first key they
 *                         press brings it back, and lands where it was meant to
 *   onLeave(fn)           their cursor left a text box
 *   listenIn(root)        documents of editors and closed shadow roots keep their events to themselves
 */
(() => {
  'use strict';
  const C = globalThis.HasanifyControls;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();
  const LONG_AGO = -1e9, RESTS_MS = 4000;

  const isEl = (n) => n?.nodeType === 1; // `instanceof Element` is false for elements of another frame
  const targetOf = (e) => e.composedPath?.()[0] ?? e.target;
  /** A closed shadow root gives its host as the target here. The listener inside it sees the element itself. */
  const seenInside = (e, el) => e.currentTarget !== el.getRootNode() && !el.shadowRoot && listening.has(C.shadowOf(el));
  const isTheirs = (e) => { const el = targetOf(e); return e.isTrusted && !C.isActing() && isEl(el) && !seenInside(e, el) && !C.closest(el, '[data-hasanify-ignore]'); };

  const isTextBox = (el) => el.isContentEditable || el.matches('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]):not([type="range"]):not([type="color"])');
  const isBareKey = (e) => /^(?:Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn)$/.test(e.key);

  let pressedAt = LONG_AGO, keyAt = LONG_AGO, tabAt = LONG_AGO, wheelAt = LONG_AGO, movedAt = LONG_AGO; // movedAt: over the list they have open
  let used = null;    // what they pressed or typed in last
  let box = null;     // { el, typed } the text box with their cursor
  let lent = null;    // { el, range } that box, while a control of ours has the focus
  const leaving = [];

  function onPress(e) {
    if (!isTheirs(e)) return;
    const el = targetOf(e), label = C.closest(el, 'label')?.control;
    pressedAt = now();
    used = el;
    lent = null; // the press moves the focus anyway
    enterBox(isTextBox(el) ? el : label && isTextBox(label) ? label : null);
  }
  function onKey(e) {
    if (!isTheirs(e) || isBareKey(e)) return;
    keyAt = now();
    if (e.key === 'Tab') { tabAt = now(); return; }
    if (lent && !hasFocus(lent.el)) { e.stopImmediatePropagation(); used = lent.el; giveBack(); return; }
    used = targetOf(e);
    if (isTextBox(used)) enterBox(used);
  }
  function onInput(e) { if (isTheirs(e) && box?.el === targetOf(e)) box.typed = true; }
  function onFocus(e) { if (isTheirs(e) && now() - tabAt < 500 && isTextBox(targetOf(e))) enterBox(targetOf(e)); }
  function onBlur(e) { if (isTheirs(e) && box?.el === targetOf(e) && lent?.el !== box.el) enterBox(null); }
  function onMove(e) { if (used && now() - movedAt > 150 && isTheirs(e) && (C.popupOf(targetOf(e), { list: true }) || C.contains(used, targetOf(e)))) movedAt = now(); }

  function onWheel(e) { if (e.isTrusted) wheelAt = now(); onMove(e); }

  /** Their cursor stands in this box now (null: in none). */
  let resting = 0;
  function enterBox(el) {
    if (box?.el === el) return;
    const left = box;
    box = el ? { el, typed: false } : null;
    clearTimeout(resting);
    if (el) resting = setTimeout(rest, RESTS_MS);
    if (left) for (const fn of leaving) fn(left.el);
  }
  /** Their cursor stands in a box and they do nothing: as if it weren't there, until they press a key. */
  function rest() {
    if (!box || box.typed) return;
    const left = RESTS_MS - (now() - Math.max(pressedAt, keyAt));
    if (left > 0) resting = setTimeout(rest, left + 20); else enterBox(null);
  }
  const cursor = () => (box?.el.isConnected ? box.el : null);
  /** They pressed Autofill: a box they only clicked into may be filled too. */
  function release() { if (box && !box.typed) box = null; }

  // ── A list they have open ────────────────────────────────────────────────

  const OPEN = '.select2-container--open, .chosen-with-drop, .ant-select-open, .dropdown-active, .choices.is-open, .vs--open, .ng-select-opened, .bootstrap-select.show, .bootstrap-select.open, .ui-selectmenu-button-open';
  const CALENDARS = '.ui-datepicker, .flatpickr-calendar.open, .react-datepicker-popper, .pika-single:not(.is-hidden), .ant-picker-dropdown:not(.ant-picker-dropdown-hidden), .datepicker-dropdown, .MuiPickersPopper-root';
  /** Does this element say that its list, menu or calendar is open? Headings that fold a section out say something like it. */
  function isOpen(n) {
    if (n.localName === 'select') { try { return n.matches(':open'); } catch { return false; } }
    if (n.matches(OPEN)) return true;
    if (n.getAttribute('aria-expanded') !== 'true') return false;
    return n.matches('input, [role="combobox"], [role="listbox"], [aria-haspopup]:not([aria-haspopup="false"])');
  }
  /** Until they close it, or have done nothing with it for a while: opened and forgotten. */
  function listOpen() {
    const idle = now() - Math.max(pressedAt, keyAt, movedAt);
    if (!used?.isConnected || idle > 30000) return false;
    for (let n = used, i = 0; n && i < 6 && n.localName !== 'body' && C.questionsIn(n) < 2; n = C.parentOf(n), i++) if (isOpen(n) || [...n.querySelectorAll('[aria-expanded="true"], select')].some(isOpen)) return true;
    if (idle > 10000) return false;
    const list = C.popupOf(used, { list: true });
    return list ? C.rendered(list) : isTextBox(used) && [...document.querySelectorAll(CALENDARS)].some(C.rendered);
  }

  const quiet = () => now() - keyAt > (box?.typed ? 1500 : 900) && now() - pressedAt > 1200 && !listOpen();
  async function calm({ plain = false, longest = 20000 } = {}) {
    for (const end = now() + longest; !(plain ? !listOpen() : quiet()); await sleep(100)) if (now() > end) return false;
    return true;
  }
  const since = (time) => (Math.max(pressedAt, keyAt) > time ? used ?? document.body : null);
  const scrolled = (time) => Math.max(pressedAt, keyAt, wheelAt) > time; // the scroll bar is pressed, and keys scroll as well

  // ── Their cursor, borrowed ───────────────────────────────────────────────

  const hasFocus = (el) => el.getRootNode().activeElement === el && (el.ownerDocument === document || document.activeElement === el.ownerDocument.defaultView?.frameElement);
  let working = false;
  /** Before a control of the page takes the focus. */
  function lend() {
    working = true;
    if (lent || !cursor() || !hasFocus(box.el)) return;
    const selection = box.el.isContentEditable ? box.el.ownerDocument.getSelection() : null;
    lent = { el: box.el, range: selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null };
  }
  function giveBack() {
    working = false;
    if (!lent) return;
    const { el, range } = lent;
    lent = null;
    if (!el.isConnected || hasFocus(el)) return;
    C.act(() => {
      el.focus({ preventScroll: true });
      if (range) { const selection = el.ownerDocument.getSelection(); selection.removeAllRanges(); selection.addRange(range); }
    });
  }
  // Plain boxes are filled without the focus while the applicant is using the page.
  C.setHandsOff(() => !working && (!!cursor() || now() - pressedAt < 1200 || listOpen()));

  // ── Listening ────────────────────────────────────────────────────────────

  const LISTENERS = { pointerdown: onPress, keydown: onKey, input: onInput, focusin: onFocus, focusout: onBlur, pointermove: onMove, wheel: onWheel, touchmove: onWheel };
  const listening = new Set();
  /** Safe to call again: the same listener is only added once, and `document.open()` takes them all away. */
  function listenIn(root) {
    listening.add(root);
    for (const [type, fn] of Object.entries(LISTENERS)) root.addEventListener(type, fn, { capture: true, passive: true });
  }
  function stop() { clearTimeout(resting); for (const root of listening) for (const [type, fn] of Object.entries(LISTENERS)) root.removeEventListener(type, fn, { capture: true }); listening.clear(); }
  listenIn(window);

  globalThis.HasanifyHands = Object.freeze({ isTheirs, targetOf, isEl, isTextBox, hasFocus, cursor, release, listOpen, quiet, calm, since, scrolled, lend, giveBack, onLeave: (fn) => leaving.push(fn), listenIn, stop });
})();
