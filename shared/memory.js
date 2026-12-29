/**
 * Hasanify — Memory (shared)
 * ---------------------------------------------------------------------------
 * What happened in ONE application, for as long as its tab is open. Pages are
 * loaded again in the middle of a form (after "Continue", when the site refuses
 * it, when a country is chosen), and a new page knows nothing: without this, an
 * answer the applicant had changed would look like one the site made up.
 *
 *   about([[question, value], …])   → [{ is, review }]   what happened to these questions before?
 *        'changed' · 'emptied'   by the applicant          'held'       emptied with a button of the page
 *        'ours'                  still what was filled in  'returned'   filled in once, and something else stands there now
 *   changed · held · filled · forget · rename              what happens to them now
 *   add · remove · has · all                               lists: 'closed' and 'added' sections, 'unsure' answers nobody has checked, 'loads' questions whose answer loads the page again (of the application), 'sent' files (of the page)
 *   start(…) · turnTo(page)                                the page this is, and what was kept of earlier ones
 *   notes() · isNotes(x)                                   all of it, for the copy of Hasanify that takes over after an update
 *
 * Kept by the background worker in memory, never on disk. Answers aren't kept, only
 * a checksum that tells whether it is still the same one.
 */
(() => {
  'use strict';
  const Address = globalThis.HasanifyAddress;

  const CHANGED = 1, EMPTIED = 0, HELD = 2;       // anything else: [checksum of ours, checksum of what stood there before, review]
  const SAYS = { [CHANGED]: 'changed', [EMPTIED]: 'emptied', [HELD]: 'held' };
  const OF_THE_PAGE = new Set(['sent']);
  const A_MOMENT = 2 * 60 * 1000;                 // the page before this one, most likely
  const SAVE_AFTER_MS = 250;

  let pages = {}, here = '', referrer = '', save = null, timer = 0;
  const blank = () => ({ answers: {}, closed: [], added: [], unsure: [], loads: [], sent: [] });
  const mine = () => (pages[here] ??= { at: 0, notes: blank() }).notes;

  /** FNV-1a */
  function hash(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36);
  }
  /** "110,000" and "110000" are one answer. */
  const sum = (value) => { const said = String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return said && hash(said); };

  /**
   * @param {string} o.page       this page (HasanifyAddress.key)
   * @param {object} o.kept       { [page]: { notes, at } } of this tab
   * @param {string} o.referrer   where the applicant came from
   * @param {(page, notes) => void} o.save
   */
  function start(o) {
    clearTimeout(timer);
    timer = 0;
    pages = {};
    for (const [page, { notes, at }] of Object.entries(o.kept ?? {})) pages[page] = { at, notes: { ...blank(), ...structuredClone(notes) } };
    here = o.page;
    referrer = o.referrer ? Address.key(o.referrer) : '';
    if (o.save) save = o.save;
  }
  /** The next step of the application, or another job, without a page load. */
  function turnTo(page) {
    if (page === here) return;
    flush();
    referrer = here;
    here = page;
  }
  /** Now. → resolves when it is kept */
  function flush() {
    if (!timer) return undefined;
    clearTimeout(timer);
    timer = 0;
    return save?.(here, mine());
  }
  function keep() {
    mine();
    pages[here].at = Date.now();
    timer ||= setTimeout(flush, SAVE_AFTER_MS);
  }

  /** Other pages of this application, the latest one last. */
  function others() {
    const belongs = ([page, { at }]) => {
      if (page === here) return false;
      const same = Address.same(page, here);
      return same || (same === null && new URL(page).host === new URL(here).host && (page === referrer || Date.now() - at < A_MOMENT));
    };
    return Object.entries(pages).filter(belongs).sort(([, a], [, b]) => a.at - b.at).map(([, p]) => p.notes);
  }

  function about(rows) {
    const own = mine().answers, before = Object.assign({}, ...others().map((n) => n.answers));
    const marks = rows.map(([question, value]) => { const k = hash(question); return { own: k in own, mark: own[k] ?? before[k], now: sum(value) }; });
    // On another page the same words may belong to another box. Not when most of what was filled in stands here again: then a form came back.
    const again = marks.filter((m) => !m.own && Array.isArray(m.mark) && m.now), isBack = again.filter((m) => m.now === m.mark[0]).length * 2 > again.length;
    return marks.map(({ own: isOwn, mark, now }) => {
      if (mark === undefined) return { is: '' };
      if (!Array.isArray(mark)) return { is: SAYS[mark] };
      const [ours, preset, review = ''] = mark;
      if (!now || now === preset || (now !== ours && !isOwn && !isBack)) return { is: '' }; // lost, or never touched: filled like any other
      return now === ours ? { is: 'ours', review } : { is: 'returned' };
    });
  }

  function put(question, mark) {
    const { answers } = mine(), k = hash(question);
    if (JSON.stringify(answers[k]) === JSON.stringify(mark)) return;
    if (mark === undefined) delete answers[k]; else answers[k] = mark;
    keep();
  }
  /** By the applicant. */
  const changed = (question, value) => put(question, String(value ?? '').trim() ? CHANGED : EMPTIED);
  const held = (question) => put(question, HELD);
  /** By Hasanify. `before`: what the page had put there. */
  function filled(question, value, { before = '', review = '' } = {}) {
    const mark = [sum(value), sum(before), review];
    while (mark.length > 1 && !mark.at(-1)) mark.pop();
    put(question, mark);
  }

  /** Questions that stand at another place now, or are called something else: [[from, to], …], all at once. */
  function rename(moves) {
    const { answers } = mine(), marks = moves.map(([from]) => answers[hash(from)]);
    for (const [from] of moves) put(from, undefined);
    for (const [i, [, to]] of moves.entries()) if (marks[i] !== undefined) put(to, marks[i]);
  }

  const all = (list) => [...new Set([...others().flatMap((n) => n[list]), ...mine()[list]])];
  const has = (list, item) => (OF_THE_PAGE.has(list) ? mine()[list] : all(list)).includes(item);
  function add(list, ...items) { mine()[list] = [...new Set([...mine()[list], ...items])].slice(-60); keep(); }
  function remove(list, ...items) {
    for (const notes of [mine(), ...(OF_THE_PAGE.has(list) ? [] : others())]) notes[list] = notes[list].filter((x) => !items.includes(x));
    keep();
  }
  /** The application has arrived: what comes next is another one. */
  function clear() { for (const notes of [mine(), ...others()]) Object.assign(notes, blank()); clearTimeout(timer); timer = 0; }

  const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const isNotes = (x) => isObject(x) && Object.values(x).every((p) => isObject(p) && Number.isFinite(p.at) && isObject(p.notes) && isObject(p.notes.answers) && ['closed', 'added', 'sent'].every((l) => Array.isArray(p.notes[l])));

  globalThis.HasanifyMemory = Object.freeze({ start, turnTo, flush, about, changed, held, filled, forget: (question) => put(question, undefined), rename, add, remove, has, all, clear, notes: () => pages, isNotes });
})();
