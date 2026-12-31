/**
 * Hasanify — Content script: the engine
 * ---------------------------------------------------------------------------
 * One run over a page:
 *
 *   survey()    HasanifyControls finds every question and describes it
 *        │      each question gets a RECORD that outlives the element it was
 *        │      drawn with (frameworks replace elements all the time)
 *        ▼
 *   think()     HasanifyRecall (saved answers) and HasanifyQuestions (profile)
 *        │      decide what the applicant would answer, or why it is left alone
 *        ▼
 *   fillOne()   HasanifyFiller puts it in and reads it back
 *        ▼
 *   verify()    a few seconds later: is it still there?
 *
 * The rules the engine itself is responsible for:
 *   • What the applicant typed, changed, cleared or deleted is theirs. It is
 *     never filled again, also when the page draws the field anew.
 *   • Nothing is ever sent: no submit, no "Next".
 *   • The applicant's cursor stays where it is while they type.
 *   • Whatever isn't filled is listed with the reason.
 *
 * While "armed" (the applicant pressed Autofill, or this is a job board), a
 * MutationObserver starts another run when questions appear: later steps,
 * "Add another", questions that depend on an answer.
 */
(() => {
  'use strict';

  // The script can be injected twice (manifest + scripting.executeScript). A copy
  // left over from before an extension update is DEAD (its chrome.runtime
  // connection is gone) and must not block the fresh one.
  if (globalThis.__hasanifyLoaded && globalThis.__hasanifyAlive?.()) return;
  globalThis.__hasanifyRetire?.();
  globalThis.__hasanifyLoaded = true;
  const runtimeId = chrome.runtime?.id;
  const isAlive = globalThis.__hasanifyAlive = () => {
    try { return !!chrome.runtime?.id && chrome.runtime.id === runtimeId; } catch { return false; }
  };

  const { DEFAULT_PROFILE, DEFAULT_SETTINGS, mergeWithDefaults, hasFile } = globalThis.HasanifySchema;
  const C = globalThis.HasanifyControls;
  const Q = globalThis.HasanifyQuestions;
  const O = globalThis.HasanifyOptions;
  const R = globalThis.HasanifyRecall;
  const Rules = globalThis.HasanifyAiRules;
  const Places = globalThis.HasanifyPlaces;
  const Address = globalThis.HasanifyAddress;
  const Memory = globalThis.HasanifyMemory;
  const Page = globalThis.HasanifyPage;
  const Filler = globalThis.HasanifyFiller;
  const Hands = globalThis.HasanifyHands;
  const { norm } = O;
  const TAKES_OVER = 'hasanify:takes-over', HANDS_OVER = 'hasanify:hands-over'; // from the new copy to the old one, and back

  const CONFIG = Object.freeze({
    MUTATION_DEBOUNCE_MS: 450,
    MAX_DEBOUNCE_MS: 1500,     // never postpone a run longer than this, however busy the page is
    ARMED_POLL_MS: 2500,       // while following an application, look for new questions this often
    BETWEEN_FIELDS_MS: 8,      // breathing room for frameworks that batch state updates
    MAX_RETRIES: 3,            // how often a value the page threw away is put back
    MAX_ROUNDS: 24,            // answers reveal questions, which reveal questions…
    MAX_ENTRIES: 12,           // jobs or schools added to one application
    AI_MAX_BATCH: 20,          // questions per AI request
    DEBUG: false,
  });

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => performance.now();
  const log = (...args) => CONFIG.DEBUG && console.debug('[hasanify]', ...args);
  const send = (message) => { try { return chrome.runtime.sendMessage(state.client ? { client: state.client, ...message } : message); } catch (err) { return Promise.reject(err); } };
  const tell = (message) => send(message).catch(() => {});
  const isGone = (err) => /Extension context invalidated/i.test(String(err));

  const noEntries = () => ({ closed: new Set(), saved: { experience: new Set(), education: new Set(), language: new Set() }, open: null, deleting: {}, saving: {}, keeps: {}, notes: {}, seen: new Set(), next: false, told: '[]' });
  const state = {
    profile: null, formCountry: '',
    settings: null,
    companies: [],               // employers of earlier applications
    client: null, clientName: '', // whose profile it is
    siteNote: null,              // what earlier visits taught about this site
    armed: false,
    asked: '',                   // the page on which the applicant pressed Autofill (or an earlier page of this tab)
    filling: false,
    pendingRun: false,
    records: new Map(),          // element → record
    current: [],                 // the records of the last look at the page, in reading order
    gone: [],                    // records whose element left the page, newest first
    busy: null, busyAt: 0,       // the record being filled at this moment, and since when
    waits: false,                // it has to wait until the applicant pauses
    chosen: null,                // the last choice that was made: { rec, at }
    later: new Set(),            // records that need the focus, put off while the applicant is using the page
    outline: '',                 // the controls of the last look, to tell new questions from a page that redraws a clock
    owner: false,                // the page came with the applicant's name or e-mail in it: its values are theirs
    resumeAt: 0,                 // when a resume was attached: sites start filling things in after that
    readingAt: 0, wheels: 0,     // when the site was last seen reading it, and how many wheels turned on the page before
    refused: new Map(),          // upload box → what the site said about the file
    entries: noEntries(),
    turned: null,                // a promise while the page changes to another job
    job: '',                     // title and employer at the last run
    awake: null,                 // { at, forms, timer } a script has taken over a page that was filled before it came
    halt: false,                 // the application was sent during this run: it ends after the question it is at
    lastStats: null,
    filledEver: new Set(),       // record ids: these survive step changes, for the badge and the statistics
    missedEver: new Set(),
    mismatchEver: new Set(),
    corrected: 0,
    reportedMissed: new Set(),
    lastFocused: null,           // the question the applicant used last: { el, field, label, … }, see section 10
    inserting: null,             // a promise while a value from the side panel goes in
    lastUrl: location.href,
    submitBypassUntil: 0,
    loggedApp: '',
    applying: null,              // the application that was filled in this tab and not sent yet: { url, title, company, ats, resume, host, page }
    sent: null,                  // after the last click: { here, at, known, notices, thanks }, until it is clear that it was the last
    over: null,                  // the questions of an application that has arrived: they aren't filled again
    aiNotice: '', aiAbout: [],   // what happened to the last request, and the questions it was about
    verifyTimers: [],
    pollTimer: null,
    observer: null, waking: null,
    observed: new WeakSet(),
  };

  // ═════════════════════════════════════════════════════════════════════════
  // 1. The applicant: what they touch, type and delete
  // ═════════════════════════════════════════════════════════════════════════
  //
  // An answer the applicant gave, changed or took away is theirs from then on:
  //   onEdit   boxes, native lists and choices say so themselves, with a real event
  //   onUse    lists and calendars drawn by the page say nothing: the question is looked at again after each press
  //   follow   "Clear form", "Same as above", an address they picked: one press that changes other questions as well

  const { isTheirs, targetOf, isEl } = Hands;
  const isOurs = (el) => !!C.closest(el, '[data-hasanify-ignore]');
  const PLAIN = new Set(['text', 'textarea', 'select', 'checkbox', 'radio']);
  const CHOICES = new Set(['radio', 'checkbox', 'checkbox-group']);
  const DRAWN = new Set(['listbox', 'combobox', 'calendar']);

  const owners = new WeakMap();  // element, label, box around a group or a list → record
  const areas = new WeakMap();   // the block that belongs to one question alone → record
  const isLive = (rec) => !!rec && state.records.get(rec.field.el) === rec;
  /** The question at this place of the page. */
  function recordAt(el) {
    for (let n = el, i = 0; n && i < 40; n = C.parentOf(n), i++) {
      const rec = [owners.get(n), areas.get(n)].find((r) => isLive(r) && (r === owners.get(n) || r.area === n));
      if (rec) return rec;
    }
    return null;
  }
  /** Is their cursor in this box? */
  function isWriting(rec) {
    const at = Hands.cursor(), { rich } = rec.field;
    return !!at && (rich ? at === rich || C.contains(rich, at) : C.elementsOf(rec.field).includes(at));
  }

  /** The answer as it stands: a box keeps its value also after the page has put another one in its place. */
  const note = (rec) => { if (rec.field.el.isConnected || PLAIN.has(rec.field.kind)) rec.last = C.read(rec.field); return rec.last; };
  /** Does the page still show what was filled in, perhaps written differently? */
  const isOursStill = (rec, value) => value === rec.ours || (!!value && !!rec.ours && Filler.sameText(value, rec.ours));

  /** The answer to this question is the applicant's: never filled again, also when the page draws the field anew. */
  function claim(rec) {
    const value = note(rec), wrong = !isOursStill(rec, value);
    if (rec.corrected ? !wrong : wrong && rec.status === 'filled') { rec.corrected = wrong; state.corrected += wrong ? 1 : -1; queueSiteStats(3000); }
    if (!rec.edited) rec.origin ??= rec.first;
    Object.assign(rec, { edited: true, editedAt: now(), held: false });
    flag(rec, false);
    if (rec.field.kind !== 'file') Memory.changed(nameOf(rec), value);
    if (BY_COUNTRY.test(rec.plan.key ?? '')) for (const r of connected()) if (RETRY.has(r.status) && BY_COUNTRY.test(r.plan.key ?? '')) r.again = true; // another country has other states
    learnSoon(rec);
    if (state.armed && (PLACE.test(rec.plan.key ?? '') || (rec.field.kind !== 'text' && rec.field.kind !== 'textarea'))) setTimeout(scheduleRun, 900); // a choice may call for other questions, a postal code for its city
  }
  /** Emptied with a button of the page (or `why`). It stays empty until Autofill is pressed again. */
  function hold(rec, why = '') {
    settle(rec, 'left', { why: why || 'Emptied on the page. Press Autofill to fill it again.' });
    Object.assign(rec, { held: true, edited: false });
    if (!why) Memory.held(nameOf(rec));
  }

  const ofAddress = (rec) => !!rec?.plan?.key?.startsWith('address.');
  const PLACE = /^address\.(?:city|state|postalCode|country|cityState|cityStateZip)$/;
  const zipOf = (text) => String(text ?? '').replace(/[^\p{L}\p{N}]/gu, '').toUpperCase().slice(0, 5);
  /** Did they write a postal code, city, state or country that isn't the one in the profile? The rest of its address doesn't belong beside that. */
  function isElsewhere(rec) {
    return ofAddress(rec) && rec.plan.key !== 'address.country' && connected().some((r) => {
      if (r === rec || !r.edited || !PLACE.test(r.plan.key ?? '') || r.plan.status !== 'answer') return false;
      const { current, same, wanted } = Filler.compare(r.field, r.plan, helpFor(r));
      if (!current || same) return false;
      if (r.plan.key === 'address.postalCode') return zipOf(current) !== zipOf(wanted);
      return r.plan.key !== 'address.country' || !Places.state(state.profile.personal.address.state, Places.country(current)?.iso2); // Texas does lie in the country they wrote: only that was wrong in the profile
    });
  }
  /** The site looked up what belongs to the address they wrote: the city for a postal code. */
  const followsTheirs = (rec, value) => !!value && ofAddress(rec) && connected().some((r) => r !== rec && ofAddress(r) && r.editedAt > rec.filledAt);

  /** Used before anything was known about the page's questions: { ref, edited }. */
  const early = [];
  function meet(el, edited) { early.push({ ref: new WeakRef(el), edited }); if (early.length > 60) early.shift(); }
  /** Is this the answer of somebody who was here first? Choices also count when they only confirmed what was chosen. */
  function isEarly(field, value) {
    const area = value && early.length ? C.areaOf(field) : null, silent = !value && early.length && C.isSilent(field);
    return early.some(({ ref, edited }) => {
      const el = ref.deref();
      if (!el) return false;
      if (edited && !DRAWN.has(field.kind) && (C.elementsOf(field).includes(el) || (field.rich && C.contains(field.rich, el)))) return true;
      return (!!area && C.contains(area, el)) || ((!!area || silent) && C.isChoice(field, el));
    });
  }

  /** The question being filled: a list that is open belongs to it. While it waits for the applicant, that list is theirs. */
  const atWork = () => (state.waits ? null : state.busy);
  /** They use this question. What stands in it now, before the page reacts? Then look again, and again: some lists show the choice late. */
  function touch(rec, el, value = C.read(rec.field)) {
    const { touch: earlier } = rec;
    if (earlier && now() - earlier.at < 1500 && value !== earlier.value && rec !== atWork()) claim(rec);
    rec.touch = { at: now(), value, el, same: !!earlier?.same && now() - earlier.at < 1500 };
    rec.looks?.forEach(clearTimeout);
    rec.looks = [60, 350, 1000].map((ms) => setTimeout(look, ms, rec));
  }
  function look(rec) {
    if (!rec.touch || rec === atWork()) return;
    if (!rec.field.el.isConnected && !state.filling) survey(); // drawn anew with every answer
    if (!isLive(rec) || !rec.field.el.isConnected || !stillAsks(rec)) return;
    rec.tell?.();
    const value = C.read(rec.field);
    if (value !== (rec.edited ? rec.last : rec.touch.value) || (rec.touch.same && !rec.edited)) claim(rec);
  }

  let slipped = false;
  let handled = null; // the question they used last: its list often stands at the end of the page
  let lastPress = { at: -1e9, says: '', question: false, ends: false }; // what they pressed last, what it said then, and whether that ends what they typed
  function onUse(e) {
    if (!isTheirs(e) || (e.type === 'keydown' && /^(?:Tab|Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn|F\d+)$/.test(e.key))) return;
    const el = targetOf(e), popup = C.popupOf(el), btn = C.buttonOf(e), ours = atWork();
    const rec = recordAt(el) ?? (!popup ? null : ours && !PLAIN.has(ours.field.kind) ? ours : isLive(handled) ? handled : null);
    const chosen = !!rec && C.isChoice(rec.field, el);
    lastPress = { at: now(), says: btn ? sayOf(btn) : C.oneLine(C.textIn(el, { max: 80 })), question: !!rec, ends: !!btn || (e.key === 'Enter' && el.localName === 'input') };
    if (btn && !popup && !chosen && leadsOn(btn)) { handled = null; return; }
    // A list we opened came up under their mouse just as they pressed. Nobody chooses that fast: the question is filled again.
    if (e.type !== 'click') slipped = e.type === 'pointerdown' && !!popup && !!ours && rec === ours && Math.min(now() - state.busyAt, C.rowsAge()) < 600;
    if (slipped) { ours.touch = null; return; }
    if (rec || e.type !== 'click') handled = rec; // a list that opens on the press lies under the mouse when it is let go: that click is about the whole page
    if (chosen && e.type !== 'click') rec.tell = C.watchChoice(rec.field, rec.field.members?.find((m) => C.contains(m, el)));
    const same = !!rec && DRAWN.has(rec.field.kind) && (e.type !== 'keydown' || e.key === 'Enter' || e.key === ' ') && C.isChosenRow(rec.field, el); // they confirm what a list shows
    if (!rec) { if (!state.records.size) meet(el, false); } else if (rec.field.kind !== 'file') touch(rec, el);
    if (same) rec.touch.same = true;
    if (chosen && e.type === 'click') claim(rec); // also the one that was chosen already: they confirm it
    if (e.type !== 'keydown' || e.key === 'Enter' || e.key === ' ') followFiles(el);
    if (!(btn && !popup && !chosen && isForEntries(btn)) && (e.type !== 'keydown' || e.key === 'Enter' || e.key === ' ')) follow(e, el, rec);
  }
  /** "Next", "Submit": what changes then is no answer. */
  const leadsOn = (btn) => { const said = sayOf(btn); return GO_ON.test(said) || Page.saysSubmit(said); };
  const DELETES = /\b(?:delete|remove|trash|discard|löschen|entfernen|supprimer|eliminar|verwijderen)\b/i;
  const ENTRY_WORDS = /\b(?:add|another|save|edit|update|speichern|hinzufügen|bearbeiten|enregistrer|ajouter|modifier|guardar|añadir|agregar|editar|salva|aggiungi|modifica|opslaan|toevoegen|bewerken)\b/i;
  const isForEntries = (btn) => { const said = `${sayOf(btn)} ${btn.getAttribute('aria-label') ?? ''}`; return isSave(said) || CANCEL.test(said) || ENTRY_WORDS.test(said) || DELETES.test(said); };

  const PRESSABLE = 'button, a, summary, label, input, select, option, [onclick], [tabindex="0"], [role="button"], [role="link"], [role="option"], [role="menuitem"], [role="radio"], [role="checkbox"], [role="switch"], [role="tab"], [role="gridcell"]';
  const isPressable = (el) => !!C.closest(el, PRESSABLE) || getComputedStyle(el).cursor === 'pointer';
  let followedAt = -1e9, resetAt = -1e9;
  /**
   * One press may change more than the question it went to. What a button of the page empties stays empty, and what it fills
   * in is the applicant's. What is emptied because they changed another question ("I still work here") may be filled again.
   */
  function follow(e, el, rec) {
    if (Hands.isTextBox(el) || (e.type !== 'pointerdown' && now() - followedAt < 1500)) return;
    if (!rec && !isPressable(el)) return;
    const at = followedAt = now(), others = connected().filter((r) => r !== rec && r.field.kind !== 'file').map((r) => [r, C.read(r.field)]);
    if (!others.length) return;
    const check = () => {
      let wiped = 0;
      for (const [r, was] of others) {
        if (r.held || r === atWork() || !isLive(r) || !r.field.el.isConnected || r.filledAt > at || r.touch?.at > at) continue;
        const value = C.read(r.field), all = resetAt >= at;
        if (value === was || !isShown(r) || !stillAsks(r) || !isSameForm(el, r)) continue;
        if (!all && !rec && ofAddress(r) && state.filling) continue; // our own answer did that: the states belong to the country
        if (all || (!value && !rec)) { hold(r); wiped++; continue; }
        const isReading = !!state.resumeAt && now() - state.resumeAt < 20000; // the site writes what it reads from the resume
        if (value && !r.edited && (!rec || (ofAddress(rec) && ofAddress(r))) && !isReading && !Filler.sameText(value, was)) claim(r);
      }
      if (wiped > 1 && !rec) forgetFiles();
      if (wiped) emit('learning-changed', {});
    };
    for (const ms of [60, 350, 1000]) setTimeout(check, ms);
  }
  /** A press where a file stands may take it out. */
  function followFiles(el) {
    const files = connected().filter((r) => r.upload?.isFile && isAttached(r));
    for (const r of files) if (r.upload.shown && C.contains(C.areaOf(r.field), el)) r.upload.pressed = true;
    if (files.length) for (const ms of [60, 350, 1000]) setTimeout(() => { if (files.some((r) => r.upload.done && !isAttached(r))) emit('uploads-changed', {}); }, ms);
  }
  const isShown = (rec) => C.rendered(rec.field.el) || C.rendered(C.shellOf(rec.field)); // some lists hide the control they are drawn for
  /** Is the pressed thing a part of the form this question belongs to? A cookie banner is not. */
  function isSameForm(el, rec) { const form = rec.field.el.form ?? C.closest(rec.field.el, 'form, [role="dialog"], dialog, main'); return !form || C.contains(form, el) || C.closest(el, 'button, input')?.form === form; }
  /** The browser empties a form (`<button type="reset">`). */
  function onReset(e) { if (e.isTrusted && now() - followedAt < 1500) resetAt = now(); }

  /** They typed, deleted, pasted or chose something. */
  function onEdit(e) {
    if (!isTheirs(e)) return;
    const el = targetOf(e), rec = recordAt(el);
    const byScript = () => (el.type === 'checkbox' || el.type === 'radio') && !Hands.since(now() - 1500);
    if (!rec) { if (!byScript()) meet(el, true); return; }
    const { field } = rec, used = now() - (rec.touch?.at ?? -1e9) < 1500;
    if (field.kind === 'file') return; // see onFile
    const own = C.elementsOf(field).includes(el) || (!!field.rich && C.contains(field.rich, el));
    if (!own || DRAWN.has(field.kind)) { if (!used) touch(rec, el, rec.last ?? rec.ours ?? rec.seen ?? ''); return; } // typed to search a list: no answer yet
    if (CHOICES.has(field.kind) && !used) return; // a script of the page pressed it
    claim(rec);
  }

  /**
   * Some controls only work with the focus, and the page's lists close when something else is pressed: wait until the applicant
   * pauses. They may go on for long: then this question is put off, and so is every other one that would have to wait.
   */
  async function calm({ plain = false } = {}) {
    state.waits = true;
    const calmed = await Hands.calm({ plain, longest: state.later.size ? 0 : 8000 }).finally(() => { state.waits = false; });
    if (!calmed) throw Object.assign(new C.Interrupted('The applicant is using the page'), { putOff: true });
    if (state.busy?.edited) throw new C.Interrupted('The applicant has answered it meanwhile');
    if (!plain) Hands.lend();
    state.busyAt = now();
  }
  C.setTakenOver(() => (state.busy ? Hands.since(state.busyAt) : null));
  /** What was put off goes on when they pause. */
  let waiting = false;
  async function goOnLater() {
    if (waiting) return;
    waiting = true;
    await Hands.calm({ longest: Infinity });
    waiting = false;
    state.later.clear();
    scheduleRun();
  }
  // A box with their cursor in it isn't filled. When they leave it as it was, it is; and the name of a job says what belongs beside it.
  Hands.onLeave((el) => { const rec = recordAt(el); if (state.armed && rec && (rec.edited ? rec.part && isNaming(rec) : !rec.status || hasNews(rec))) scheduleRun(); });

  /**
   * The applicant deleted a job or a school. The section is theirs now: no more
   * entries are added, and what is left of it isn't filled again. The same when
   * they press "+ Add" themselves: that entry is filled, but none is added to it.
   */
  function onEntryClick(e) {
    if (!isTheirs(e)) return;
    const btn = C.buttonOf(e);
    if (!btn) return;
    const said = sayOf(btn), at = entryNear(btn), { saving, deleting } = state.entries, keeps = saves(btn) || KEEPS.test(norm(said)), adds = ADD.test(said);
    if (at && (keeps || adds)) { saving[at.kind] = { entry: at.entry, at: now() }; delete deleting[at.kind]; }
    if (adds) { const kind = sectionOfButton(btn)?.kind; if (ENTRY_KINDS.includes(kind) && !keeps) closeSection(kind, { forGood: false }); }
    if (adds || keeps) return;
    const label = `${C.oneLine(C.textIn(btn, { max: 80 }))} ${btn.getAttribute('aria-label') ?? ''} ${btn.title ?? ''} ${btn.getAttribute('data-automation-id') ?? ''}`;
    if (label.length > 160 || !DELETES.test(label)) {
      if (leadsOn(btn)) state.entries.deleting = {};
      else if (at) { delete saving[at.kind]; deleting[at.kind] = { at: now(), had: new Set([at.entry]), unsure: true }; } // "×", "Cancel", an icon without a name: whether it deletes shows in a moment
      return;
    }
    const near = recordsNear(btn);
    const kind = near?.kind ?? sectionOfButton(btn)?.kind;
    if (!ENTRY_KINDS.includes(kind)) return;
    const had = connected().filter((r) => r.words.section === kind).map((r) => r.entry).filter((n) => n >= 0), earlier = deleting[kind];
    deleting[kind] = { at: earlier?.at ?? now(), had: new Set([...(earlier?.had ?? []), ...had]) };
    leaveSection(kind);
  }
  function leaveSection(kind) {
    closeSection(kind);
    delete state.entries.notes[kind];
    if (state.lastStats) for (const rec of connected()) if (rec.words.section === kind) rec.edited = true;
    log(`the applicant removes a ${kind} entry: leaving that section alone`);
  }
  /** The job that was there before the applicant pressed Delete and is gone now is never written into another entry. */
  function noteDeleted(list) {
    for (const [kind, d] of Object.entries(state.entries.deleting)) {
      if (now() - d.at > 20000) delete state.entries.deleting[kind]; // they were asked whether they are sure, and thought about it
      for (const rec of state.gone) {
        if (rec.words.section !== kind || rec.goneAt < d.at || !d.had.has(rec.entry) || list.some((r) => r.words.section === kind && r.entry === rec.entry)) continue;
        if (d.unsure) { if (!addButton(kind)) continue; delete d.unsure; leaveSection(kind); } // the whole section is gone: another step, and nothing was deleted
        rec.finished = true; // what was typed there doesn't move into a new entry either
        if (!wasDeleted(kind, rec.entry)) { Memory.add('closed', `${kind}#${rec.entry}`); log(`deleted: ${kind} ${rec.entry + 1}`); }
      }
    }
  }
  const wasDeleted = (kind, entry) => Memory.has('closed', `${kind}#${entry}`);
  /** "+ Add job" stands beside the list of jobs. A "Save" in the same box is for the whole page. */
  const holdsAdd = (box, save) => C.buttons(box).some((b) => b !== save && !isOurs(b) && C.visible(b) && ADD.test(sayOf(b)) && !ADD_OTHER.test(sayOf(b)) && !saves(b));
  /** The job a "Save" button is for: the only one with questions in the block around it. */
  function entryNear(btn) {
    for (let n = C.parentOf(btn), i = 0; n && i < 12 && n !== document.body; n = C.parentOf(n), i++) {
      const rows = connected().filter((r) => ENTRY_KINDS.includes(r.words.section) && C.contains(n, r.field.el));
      if (rows.length) return rows.every((r) => r.entry === rows[0].entry && r.words.section === rows[0].words.section) && rows[0].entry >= 0 && !holdsAdd(n, btn) ? { kind: rows[0].words.section, entry: rows[0].entry } : null;
    }
    return null;
  }
  /** The applicant saved a job, and its form is gone or empty again: what comes next is another job. */
  function noteSaved(list) {
    for (const [kind, s] of Object.entries(state.entries.saving)) {
      if (now() - s.at > 60000) { delete state.entries.saving[kind]; continue; }
      const its = (r) => r.words.section === kind && r.entry === s.entry, rows = connected().filter(its), typed = list.filter((r) => its(r) && FAMILY[r.field.kind] === 'box');
      const had = typed.filter((r) => r.ours || r.last || r.seen);
      if (list.some(its) && (!had.length || had.some((r) => C.read(r.field)))) continue; // still open, or refused
      state.entries.saved[kind].add(s.entry);
      for (const g of state.gone) if (g.words.section === kind && g.entry === s.entry && g.goneAt >= s.at) g.finished = true;
      for (const r of rows) {
        Memory.forget(nameOf(r));
        Object.assign(r, { entry: null, status: '', ours: null, before: '', first: '', seen: '', last: undefined, touch: null, edited: false, held: false, returned: false, mismatch: null, kept: false, retries: 0 });
      }
      delete state.entries.saving[kind];
      delete state.entries.notes[kind];
      state.entries.next = true;
      log(`saved: ${kind} ${s.entry + 1}`);
    }
  }
  /** The entry a button belongs to: the smallest block around it that holds questions. */
  function recordsNear(btn) {
    for (let n = C.parentOf(btn), i = 0; n && i < 10 && n !== document.body; n = C.parentOf(n), i++) {
      const inside = connected().filter((r) => C.contains(n, r.field.el));
      if (inside.length) { const kinds = new Set(inside.map((r) => r.words.section)); return kinds.size === 1 ? { kind: [...kinds][0], inside, root: n } : null; }
    }
    return null;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 2. Records: one per question
  // ═════════════════════════════════════════════════════════════════════════

  let recordSeq = 0;
  const connected = () => [...state.records.values()].filter((r) => r.field.el.isConnected);

  const pageKey = () => Address.key(location.href);

  const FAMILY = { text: 'box', textarea: 'box', combobox: 'box', date: 'box', select: 'list', listbox: 'list' };
  const identOf = (w) => `${FAMILY[w.kind] ?? w.kind}|${w.section ?? ''}|${norm(w.label || w.placeholder || w.attrs)}`;
  /** A question, by its words and its place. In a list of jobs or schools the place is the one in the profile: the boxes for one job may be used for the next one. */
  const nameOf = (rec) => `${rec.ident}|${rec.words.section && Number.isInteger(rec.entry) && rec.entry >= 0 ? `e${rec.entry}` : rec.nth}`;
  /** Cheap: has anything about this control or the words right around it changed since it was described? */
  function signOf({ el, kind, members, parts, spot }) {
    const near = C.parentOf(spot?.box ?? el)?.parentElement ?? C.parentOf(el);
    return [kind, el.name, el.id, el.type, el.placeholder, el.getAttribute('aria-label'), el.getAttribute('aria-labelledby'), members?.length ?? Object.keys(parts ?? {}).length,
      ...[...(el.labels ?? [])].map((l) => l.textContent), kind === 'radio' || kind === 'checkbox-group' ? '' : (near?.textContent ?? '').slice(0, 240)].join('¦');
  }

  /**
   * The same control with other words beside it: an error message, "Saved", another language.
   * Or is it used for the next question now? Then it is empty, or shows something else.
   */
  function isSameQuestion(rec, words, field) {
    if (identOf(words) === rec.ident || saysItsAnswer(rec.words, rec.last || rec.seen)) return true;
    const family = (w) => FAMILY[w.kind] ?? w.kind, a = norm(rec.words.label || rec.words.placeholder), b = norm(words.label || words.placeholder);
    if (family(words) !== family(rec.words)) return false;
    if (a && b && (` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `))) return true;
    const value = C.read(field);
    return !!value && [rec.last, rec.ours, rec.touch?.value, rec.seen].includes(value);
  }
  /** A list without a label has its question in the empty box ("Country"). Once it is answered, the answer is all it says, or nothing. */
  const saysItsAnswer = (words, value) => !!value && (words.kind === 'combobox' || words.kind === 'listbox') && (!(words.label || words.placeholder) || Filler.sameText(words.label || words.placeholder, value));
  /** Many lists draw what was chosen in front of their box, where the question could stand as well. The answer is no new question. */
  const namedByAnswer = (rec, { label }, field) => (field.kind === 'combobox' || field.kind === 'listbox') && !!norm(label) && !!norm(rec.words.label) && norm(label) !== norm(rec.words.label)
    && ` ${norm(C.read({ ...field, words: rec.words }))} `.includes(` ${norm(label)} `);
  /** What a control asks. Where only its answer can be read, it asks what it asked before: `was`, the record of this place in the form. */
  function wordsOf(field, was) {
    const words = C.describe(field);
    return was?.words.kind === words.kind && (saysItsAnswer(words, C.read(field)) || namedByAnswer(was, words, field)) ? { ...words, label: was.words.label, aria: was.words.aria, placeholder: was.words.placeholder } : words;
  }
  /** Is this record still about the question its control asks? */
  const stillAsks = (rec) => signOf(rec.field) === rec.sign || isSameQuestion(rec, C.describe(rec.field), rec.field);

  /** The record of a question whose element was replaced: same words, same place. */
  function adopt({ field, ident, nth, words }) {
    const page = pageKey(), { id } = field.el, name = field.el.name ?? '';
    // An editor for one job closes and opens again for the next one: the same boxes, another entry.
    const again = (g) => !words.section || now() - g.goneAt < 2000 || (!!(g.last ?? g.seen) && C.read(field) === (g.last ?? g.seen));
    const saved = (g) => state.entries.saving[words.section]?.entry === g.entry && g.entry != null && !C.read(field); // the form for the next job, not this one again
    const pool = state.gone.filter((g) => g.ident === ident && g.page === page && !g.finished && again(g) && !saved(g));
    // "workExperience-4--title" is gone and "workExperience-7--title" is new: another entry, not the same one drawn again.
    const counter = (s) => (/[a-z]{3}.*\d|\d.*[a-z]{3}/i.test(s ?? '') ? s : '');
    const otherEntry = (g) => ENTRY_KINDS.includes(words.section) && counter(g.elId) && counter(id) && g.elId !== id && g.elId.replace(/\d+/g, '#') === id.replace(/\d+/g, '#');
    const hit = pool.find((g) => id && g.elId === id) ?? pool.find((g) => name && g.elName === name && g.nth === nth) ?? pool.find((g) => g.nth === nth && (!otherEntry(g) || (g.edited && g.last && g.last === C.read(field))))
      ?? ((id || name) && state.gone.find((g) => g.page === page && !g.finished && now() - g.goneAt < 5000 && (id ? g.elId === id : g.elName === name) && isSameQuestion(g, words, field))); // other words as well: the page speaks another language now
    if (!hit) return null;
    state.gone.splice(state.gone.indexOf(hit), 1);
    hit.again = true; // what failed on the old element may work on the new one
    if (now() - hit.goneAt > 2500) hit.retries = 0; // back on an earlier step, not a page fighting with us
    return hit;
  }

  function create({ field }) {
    const first = field.kind === 'file' ? '' : C.read(field);
    return {
      id: ++recordSeq, status: '', key: '', plan: null, entry: null, turn: 0,
      first, seen: first, origin: null, ours: null, before: '', filledAt: 0, retries: 0, review: '', reviewed: false, mismatch: null, kept: false,
      edited: isEarly(field, first), held: false, returned: false, touch: null,
      learn: null, upload: null, name: '',
    };
  }

  /** New questions, or ones from before the page was loaded again? Then what the applicant did to them still counts. */
  function remind(created) {
    const list = created.filter((r) => r.field.kind !== 'file');
    for (const [i, { is, review }] of (list.length ? Memory.about(list.map((r) => [r.name, r.first])) : []).entries()) {
      const rec = list[i];
      if (rec.edited) Memory.changed(rec.name, rec.first); // answered before the first look
      else if (is === 'changed' && !rec.first && !C.looksChosen(rec.field)) hold(rec, 'You changed this before the page was loaded again. Press Autofill to fill it.');
      else if (is === 'held' && !rec.first) hold(rec);
      else if (is === 'changed' || is === 'emptied') rec.edited = true;
      else if (is === 'ours') Object.assign(rec, { ours: rec.first, review });
      else if (is === 'returned') rec.returned = true;
    }
  }

  /** This question is no longer on the page, or the box is used for another one now. */
  function drop(el, rec) {
    state.records.delete(el);
    rec.goneAt = now();
    if (rec.edited && PLAIN.has(rec.field.kind) && !rec.field.rich) note(rec);
    state.gone.unshift(rec);
  }

  /** Bring the records up to date with the page. → all of them, in reading order */
  function survey({ fresh = false } = {}) {
    const page = pageKey(), fields = C.scan();
    /** The record that stood at this place of the form, when its element has just been replaced. */
    const before = (i) => { const rec = fields.length === state.current.length ? state.current[i] : null; return rec && rec.page === page && !rec.field.el.isConnected ? rec : null; };
    const rows = fields.map((field, i) => {
      const known = state.records.get(field.el), sign = signOf(field);
      const words = known && known.sign === sign && !fresh ? known.words : wordsOf(field, known ?? before(i));
      // The same element asking something else is another question (single page applications reuse them).
      return { field, sign, words, known: known && isSameQuestion(known, words, field) ? known : null };
    });
    const count = new Map();
    for (const r of rows) { r.ident = identOf(r.words); r.nth = count.get(r.ident) ?? 0; count.set(r.ident, r.nth + 1); r.words.nth = r.nth; r.field.words = r.words; }
    for (const [el, rec] of state.records) {
      if (el.isConnected && !rows.some((r) => r.field.el === el && !r.known)) continue;
      drop(el, rec);
    }
    if (state.gone.length > 400) state.gone.length = 400;
    const created = [];
    const list = rows.map((r) => {
      let rec = r.known ?? adopt(r);
      if (!rec) created.push(rec = create(r));
      const { el } = r.field;
      if (r.words.kind === 'select') r.words.options = C.optionsOf(r.field).map((o) => o.text); // lists that depend on another answer
      Object.assign(rec, { field: r.field, words: r.words, sign: r.sign, ident: r.ident, nth: r.nth, page, elId: el.id, elName: el.name ?? '' });
      state.records.set(el, rec);
      const isList = r.field.kind === 'combobox' || r.field.kind === 'listbox';
      rec.box = isList ? C.shellOf(r.field) : r.field.members ? r.field.container : r.field.kind === 'text' && C.isTagBox(r.field) ? C.tagShell(r.field) : r.field.spot?.box ?? null;
      for (const n of [...C.elementsOf(r.field), ...C.elementsOf(r.field).flatMap((e) => [...(e.labels ?? [])]), rec.box, r.field.rich]) if (n) owners.set(n, rec);
      rec.area = C.areaOf(r.field);
      areas.set(rec.area, rec);
      if (r.field.rich && r.field.rich.ownerDocument !== document) { owners.set(r.field.rich.ownerDocument.documentElement, rec); listenIn(r.field.rich.ownerDocument); }
      return rec;
    });
    state.formCountry = Q.countryOfForm(list.map((rec) => rec.words.label || rec.words.aria));
    for (const [i, rec] of list.entries()) { rec.above = answerAbove(list, i); rec.under = questionAbove(list, i); rec.plan = think(rec); if (i) secondLine(rec, list[i - 1]); }
    noteDeleted(list);
    noteSaved(list);
    sortEntries(list);
    for (const rec of list) adapt(rec, list);
    const moves = list.map((rec) => { const { name } = rec; rec.name = nameOf(rec); return [name, rec.name]; }).filter(([from, to]) => from && from !== to);
    if (moves.length) Memory.rename(moves);
    if (created.length) remind(created);
    for (const root of C.shadowRoots) if (root.host?.isConnected) { observeRoot(root); listenIn(root); }
    state.outline = outline(rows.map((r) => r.field));
    state.current = list;
    return list;
  }

  const labelOf = (rec) => cleanLabel(rec.words.label || rec.words.aria || rec.words.placeholder);
  const cleanLabel = (s) => String(s ?? '').replace(/\s*[*✱∗]\s*$/, '').replace(/\s+/g, ' ').trim();
  const isEmpty = (rec) => (rec.field.kind === 'file' ? !rec.field.el.files?.length && !rec.upload?.done : !C.read(rec.field));

  // ═════════════════════════════════════════════════════════════════════════
  // 3. Thinking: what would the applicant answer?
  // ═════════════════════════════════════════════════════════════════════════

  /** Never answered from memory, whatever was saved. */
  const NEVER = new Set(['private', 'technical', 'someone else', 'consent']);
  const ASSUMED = ['Yes', 'No'], ASSUMED_YEARS = ["Moins d'un an", ...Array.from({ length: 40 }, (_, i) => `${i + 1} ans d'expérience`)];

  const SEVERAL = /\b(?:all (?:that|which) appl(?:y|ies)|all applicable|one or more|as many as|(?:select|choose|pick) (?:multiple|several)|hold (?:down )?(?:the )?(?:ctrl|control|cmd|command))\b|\bmehrfach|\bmehrere\b|\bplusieurs\b|\bvari(?:as|os)\b|\bmeerdere\b/i;
  function byRules(rec, options = rec.words.options ?? rec.choices) {
    const w = rec.words, { company } = Page.info(), job = Page.job();
    const question = w.label || w.aria || w.placeholder;
    const isList = w.kind === 'select' || w.kind === 'listbox' || w.kind === 'combobox';
    const field = { ...w, section: w.section ?? rec.within, kind: w.kind === 'date' || w.kind === 'calendar' ? 'text' : w.kind, options, sectionIndex: rec.entry, many: isList && (SEVERAL.test(question) || Filler.takesMany(rec.field)) };
    const ctx = { profile: state.profile, company, now: new Date(), job: { country: job.country || state.formCountry, place: job.place, remote: job.remote === 'remote', title: job.title }, before: rec.above, index: () => rec.turn };
    let plan = Q.plan(field, ctx);
    // A closed list: what if the choices are Yes and No? (The real ones are read once it is open.)
    if (!options && (w.kind === 'listbox' || w.kind === 'combobox') && (plan.status === 'unknown' || plan.reason === 'unclear')) {
      const guess = Q.plan({ ...field, options: ASSUMED }, ctx);
      if (guess.status === 'answer' && guess.answer.type === 'bool') plan = { ...guess, assumed: true };
      else if (/\b(?:experience|expérience|erfahrung|experiencia|esperienza)\b/i.test(question) && question.length < 30) { const years = Q.plan({ ...field, options: ASSUMED_YEARS }, ctx); if (years.status === 'answer' && years.key === 'experience.totalYears') plan = { ...years, assumed: true }; }
    }
    if (w.kind === 'file' || !question || plan.reason === 'private' || plan.reason === 'technical') return plan;

    const saved = (...only) => R.find(question, state.profile.customAnswers, { company, job, under: rec.under, only });
    const use = (hit) => {
      const side = w.kind === 'checkbox' && O.polarity(hit.answer);
      if (w.kind === 'checkbox' && !side) return null;
      const review = hit.how === 'similar' ? 'Answer from a similar question' : hit.how === 'same' && (plan.reason === 'essay' || hit.answer.length > 240) ? 'Your answer from an earlier application' : '';
      return { status: 'answer', key: `custom:${hit.entry.question}`, answer: side ? O.make.bool(side === 'yes') : R.toAnswer(hit.answer, { options }), how: hit.how, why: '', review, names: /\{company\}/i.test(hit.entry.answer) ? company : '' };
    };
    const phrase = saved('phrase');
    if (phrase) return use(phrase) ?? plan;
    if (NEVER.has(plan.reason) || w.section || plan.key === 'today' || plan.key?.startsWith('documents.')) return plan;
    const same = saved('same');
    if (same) return use(same) ?? plan;
    if (plan.status === 'answer' || (plan.status === 'leave' && !['unclear', 'applicant', 'specific', 'several questions'].includes(plan.reason))) return plan;
    const similar = saved('similar');
    return (similar && use(similar)) ?? plan;
  }
  /** The rules come first. What the AI said counts where they have no answer, or none that is among the choices. */
  function think(rec, options) {
    const plan = byRules(rec, options), { ai } = rec;
    return ai && (plan.status !== 'answer' || plan.key === ai.instead) && ai.ask === askOf(rec) ? ai.plan : plan;
  }

  /** What "If yes, …" refers to: the answer to the nearest question above that is no follow-up itself. */
  function answerAbove(list, i) {
    const follows = (r) => Q.followsUp(r.words.label || r.words.aria);
    if (!follows(list[i])) return '';
    let j = i - 1;
    while (j >= 0 && follows(list[j])) j--;
    return j >= 0 && list[j].field.kind !== 'file' ? C.read(list[j].field) : '';
  }
  const ABOUT_THEM = /^(?:personal|address|links|documents)\./;
  /** "Details" and "If yes, please explain" mean something only under another question: that one, with its answer. null when there is none, or none to be remembered. */
  function questionAbove(list, i) {
    const { company } = Page.info(), isBare = (r) => R.isBare(labelOf(r), company);
    if (!isBare(list[i])) return null;
    const above = list.slice(0, i).findLast((r) => !isBare(r) && !Q.followsUp(labelOf(r)));
    return above && isLearnable(above) && !ABOUT_THEM.test(above.plan.key ?? '') && isSameForm(above.field.el, list[i]) ? { question: R.templatize(labelOf(above), company), answer: C.read(above.field) } : null;
  }

  /** "Address" twice, one below the other: the second box is for the apartment. */
  function secondLine(rec, above) {
    const isSame = rec.plan.key === 'address.line1' && /^address\.line[12]$/.test(above.plan.key ?? '') && rec.field.kind === above.field.kind && norm(rec.words.label) === norm(above.words.label);
    if (!isSame) return;
    const answer = above.plan.key === 'address.line1' ? Q.valueOf('address.line2', { profile: state.profile, company: '', now: new Date(), job: {} }) : null;
    rec.plan = answer ? { ...rec.plan, key: 'address.line2', answer } : { status: 'leave', reason: 'optional', key: 'address.line2' };
  }

  const A_RESUME = /\b(?:resumes?|cvs?|curriculum|curriculo|lebenslauf)\b/;
  /** "Document type" beside the resume that went in: concludis takes every file in one place, and asks for its kind afterwards. */
  function kindOfPaper({ field, words: w }) {
    const { fileName = '' } = state.profile.documents?.resume ?? {}, stem = fileName.replace(/\.\w+$/, '').slice(0, 20);
    if (stem.length < 4 || !/^(?:select|listbox|combobox)$/.test(field.kind) || !(w.options?.some((o) => A_RESUME.test(norm(o))) || /\b(?:document|file|attachment)s? (?:type|category)\b|\bdokument\w* ?(?:typ|art)\b/.test(norm(w.label || w.placeholder)))) return null;
    return C.textIn(C.areaOf(field), { max: 600 }).includes(stem) ? { status: 'answer', key: 'documents.type', answer: O.make.text(['Resume', 'CV', 'Resume/CV', 'Curriculum vitae', 'Lebenslauf', 'Currículum']) } : null;
  }

  /** What only the whole form can tell: a missing second address line, a missing city box, a unit beside a number. */
  function adapt(rec, list) {
    const { plan, words: w } = rec, a = state.profile.personal?.address ?? {};
    if (plan.status === 'unknown') rec.plan = kindOfPaper(rec) ?? plan;
    // One place for all documents takes the resume, unless that has a place of its own (or this is the second one of its kind).
    if (plan.papers && list.some((r, i) => r !== rec && r.field.kind === 'file' && r.plan?.key === 'documents.resume' && (r.plan.papers ? i < list.indexOf(rec) : !(r.plan.reads > 1)))) rec.plan = { status: 'leave', reason: 'file', key: '' };
    if (plan.reads) {
      // "Autofill from resume": the site reads the file and writes its own answers over the form. With a box for the resume itself
      // on the page this one is nobody's business. Without one it is used once, before anything else, and not over answers of the applicant.
      const rest = list.filter((r) => r !== rec && r.plan?.reason !== 'technical');
      if (rest.some((r) => r.field.kind === 'file' && r.plan?.key === 'documents.resume' && (r.plan.reads ?? 0) < plan.reads)) rec.plan = { status: 'leave', reason: 'technical', key: '' };
      else if (plan.reads > 1 && !rec.upload && (Memory.has('sent', boxOf(rec)) || rest.some((r) => r.edited || (OWN_WORK.test(r.plan?.key ?? '') && C.read(r.field))))) rec.plan = { status: 'leave', reason: 'file', key: '' };
    }
    // A job that goes on has no end. Where a site insists on one, the applicant has to say what it wants, unless it can be ticked.
    if (w.required && plan.reason === 'not applicable' && /\.endDate$/.test(plan.key ?? '') && !list.some((r) => r.part === rec.part && r.plan.key?.endsWith('.current'))) {
      rec.plan = { ...plan, why: plan.key.startsWith('exp') ? 'Your present job has no end date. What does this site want here?' : 'Your profile has no end date for this school. What does this site want here?' };
    }
    if (rec.plan.status !== 'answer' || plan.how) return;
    const has = (...keys) => list.some((r) => r !== rec && keys.includes(r.plan?.key));
    const other = (key) => { const answer = Q.valueOf(key, { profile: state.profile, company: '', now: new Date(), job: {} }); if (answer) rec.plan = { ...plan, answer }; };
    // Taleo calls the title "Job Function". Beside a real title it asks for something else.
    if (plan.key === 'experience.function' && list.some((r) => r.words.section === w.section && r.entry === rec.entry && r.plan?.key === 'experience.title')) { rec.plan = { status: 'leave', reason: 'unclear', key: plan.key }; return; }
    // "Position", and no box for an employer beside it: that is the one they apply for.
    if (plan.key === 'experience.title' && !w.section && /^(?:position|role)s?$/.test(norm(cleanLabel(w.label))) && !list.some((r) => !r.words.section && r.plan?.key === 'experience.company')) { rec.plan = { status: 'leave', reason: 'specific', key: 'job.title', why: 'Say which one you are applying for' }; return; }
    if (plan.key === 'address.line1' && FAMILY[w.kind] === 'box') {
      const line = /\b(?:street|line 1|strasse|straße|rue|calle|via|straat)\b/i.test(w.label);
      if (!line && !has('address.city', 'address.postalCode', 'address.cityState', 'address.cityStateZip')) other('address.full');
      else if (a.line2 && !has('address.line2')) rec.plan = { ...plan, answer: O.make.street(a, [`${a.line1}, ${a.line2}`, a.line1]) };
    }
    // "2" here and "weeks" in the list beside it.
    const amount = plan.key === 'prefs.notice' && FAMILY[w.kind] === 'box' && has('prefs.noticeUnit') && /\d+/.exec(plan.answer.text ?? '')?.[0];
    if (amount) rec.plan = { ...plan, answer: O.make.number(+amount) };
    if (plan.key === 'prefs.notice' && w.type === 'number' && plan.answer.days != null && !has('prefs.noticeUnit') && !/\b(?:day|week|month|tag|woche|monat|jour|semaine|mois)/i.test(`${w.label} ${w.placeholder} ${w.above}`)) {
      rec.plan = { ...plan, answer: O.make.number(plan.answer.days), review: 'In days — check what the page expects' };
    }
  }

  function phoneFacts(rec) {
    const p = state.profile.personal ?? {}, home = Places.country(p.address?.country);
    const near = connected().filter((r) => r !== rec && r.words.section === rec.words.section);
    const american = state.current.some((r) => /\bzip\b/i.test(r.words.label) || r.plan?.key === 'diversity.veteran'); // only asked there
    return {
      ...Q.phoneOf({ phone: p.phone, phoneCountryCode: p.phoneCountryCode || home?.dial }), country: p.address?.country, there: Places.byIso(Page.job().country || state.formCountry || (american ? 'US' : ''))?.dial ?? '',
      codeBox: near.some((r) => r.plan?.key === 'personal.phoneCountryCode'), areaBox: near.some((r) => r.plan?.key === 'personal.phoneAreaCode'),
    };
  }
  const helpFor = (rec) => ({ calm, anew: rec.renew || rec.unfinished, phone: phoneFacts(rec), replan: (options) => { rec.offered = options; return think(rec, options); } });

  // ═════════════════════════════════════════════════════════════════════════
  // 4. Jobs, schools, certificates, languages: which entry is this?
  // ═════════════════════════════════════════════════════════════════════════

  const ENTRY_KINDS = ['experience', 'education', 'language']; // these are added, as many as there are in the profile
  const NOUNS = { experience: ['job', 'jobs'], education: ['school', 'schools'], language: ['language', 'languages'] };
  const LISTS = {
    experience: { all: (p) => p.experience ?? [], name: (e) => e.company, strong: ['experience.company', 'experience.title'], more: (e) => [e.title], says: (e, key) => (key === 'experience.title' ? e.title : e.company) },
    education: { all: (p) => p.education ?? [], name: (e) => e.school, strong: ['education.school', 'education.degree'], more: (e) => [e.degree, e.fieldOfStudy], says: (e, key) => (key === 'education.degree' ? e.degree : e.school) },
    certification: { all: (p) => p.skills?.certifications ?? [], name: (e) => e, strong: ['certification.name'], says: (e) => e },
    language: { all: (p) => (p.skills?.spokenLanguages ?? []).filter((l) => l?.language), name: (e) => e.language, strong: ['language.name'], more: (e) => [e.proficiency], says: (e) => e.language },
  };
  const entriesOf = (kind) => LISTS[kind].all(state.profile);
  const isNaming = ({ plan }) => Object.values(LISTS).some(({ strong }) => strong.includes(plan.key));

  const HIGH = /\b(?:high|secondary|grammar|middle|elementary) school\b/, NOT_HIGH = /\b(?:college|universit\w*)\b/;
  const isHigh = (e) => HIGH.test(norm(`${e.school} ${e.degree}`));
  /** "High school name", "Name and Location of High School": the box for a school. Not "High School GPA", nor "Did you graduate from high school?" */
  const HIGH_NAME = /^(?:(?:name|location|address|city|state|of|and|the|your|last|attended|high|secondary|grammar|middle|elementary|school)(?: |$))+$/;
  /** In a block for the high school, or the box for its name: no place for the applicant's university. */
  const asksHigh = ({ words: w, field }) => w.section === 'education' && [w.sectionTitle, FAMILY[field.kind] === 'box' && HIGH_NAME.test(norm(w.label)) ? w.label : ''].some((t) => HIGH.test(norm(t)) && !NOT_HIGH.test(norm(t)));

  /** A question without the number of its entry: "Previous Employment 2- Company" */
  const bare = ({ label, ordinal }) => norm(ordinal == null ? label : label.replace(new RegExp(`\\b${ordinal}\\b`), ''));
  /** Rows of one section, split into entries: a repeated question starts the next one, and so does another number. */
  function groupsOf(kind, rows) {
    const { strong } = LISTS[kind];
    const token = (r) => `${r.plan.key ?? ''}|${bare(r.words)}|${FAMILY[r.field.kind] ?? r.field.kind}`;
    /** Two blocks beside each other, or two headings ("Job 1", "Job 2") in one block. A smaller heading inside a part ("Dates") starts nothing new. */
    const apart = (a, b) => {
      if (a.sectionRoot && b.sectionRoot && a.sectionRoot !== b.sectionRoot && !C.contains(a.sectionRoot, b.sectionRoot) && !C.contains(b.sectionRoot, a.sectionRoot)) return true;
      const [x] = a.sectionHeads ?? [], [y] = b.sectionHeads ?? [];
      return !!x && !!y && !a.sectionHeads.includes(y) && !b.sectionHeads.includes(x);
    };
    const isStrong = (r) => strong.includes(r.plan.key);
    const groups = [];
    let cur = null;
    rows.forEach((r, i) => {
      const t = token(r), nth = r.words.ordinal, high = asksHigh(r);
      const back = nth != null && cur?.ordinal !== nth && groups.find((g) => g.ordinal === nth && !g.tokens.has(t) && !apart(r.words, g.first)); // "Employer 1", "Employer 2", "Position 1", "Position 2"
      if (back) cur = back;
      let next = !cur || (apart(r.words, cur.first) && (cur.names || rows.slice(i).some(isStrong))) || (nth != null && nth !== cur.ordinal)
        || (cur.school && (high || r.plan.key === strong[0]) && high !== cur.high); // "High school name", then "College name"
      if (!next && cur.tokens.has(t) && (isStrong(r) || cur.opening.has(t))) {
        // "Company" twice is two jobs, and so is the box that stood above "Company". "Month" twice below it is the start and the end of one job.
        const name = rows.slice(i).find(isStrong);
        next = !!name && cur.tokens.has(token(name));
      }
      if (next) { cur = { first: r.words, root: r.words.sectionRoot, ordinal: nth, tokens: new Set(), opening: new Set(), names: false, school: false, high: false, rows: [] }; groups.push(cur); }
      cur.tokens.add(t);
      if (!cur.names) cur.opening.add(t);
      cur.names ||= isStrong(r) || high;
      cur.school ||= r.plan.key === strong[0] || high;
      cur.high ||= high;
      cur.rows.push(r);
    });
    // "Have you worked for us before?" in a block of its own is no job when others have a box for the employer. Behind one of them ("Dates of employment") it tells more about that job.
    if (!groups.some((g) => g.names)) return groups;
    return groups.filter((g, i) => {
      const owner = !g.names && groups.slice(0, i).findLast((x) => x.names);
      if (owner && (g.ordinal == null || g.ordinal === owner.ordinal)) owner.rows.push(...g.rows);
      return g.names || (g.ordinal != null && g.ordinal !== owner?.ordinal);
    });
  }

  /** Printed around the list, not in one of its entries: it keeps the entry it had. */
  const outside = (r, g, strong) => !strong.includes(r.plan.key) && !!g.root && !!r.words.sectionRoot && r.words.sectionRoot !== g.root && C.contains(r.words.sectionRoot, g.root);

  const sameName = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || (x.length > 3 && ` ${y} `.includes(` ${x} `)) || (y.length > 3 && ` ${x} `.includes(` ${y} `))); };

  /** What the words of a question say about the job or school that is meant ("Employer 2", "Previous job title"), see Q.entriesNamed; null when they say nothing. */
  const wordsName = (text, key, loose) => Q.entriesNamed(text, key ?? '', { profile: state.profile, now: new Date() }, loose);
  const namedIn = (r, loose = false) => wordsName(r.words.label || r.words.aria || r.words.placeholder, r.plan.key, loose);
  const idOf = (named) => (named.nth ? `#${named.nth}` : named.places.join());
  const partOf = (r, more) => ({ first: r.words, root: r.words.sectionRoot, ordinal: null, named: null, keys: new Set(), rows: [], ...more });
  const joins = (part, r) => { part.keys.add(r.plan.key); part.rows.push(r); };

  /**
   * Some pages tell their jobs apart by words alone: "Employer 1", "Employer 2" · "Current employer", "Previous employer" · "Undergraduate school", "Graduate school".
   * Each of them is a part of its own. A question that says nothing belongs to the one above it.
   */
  function byWords(kind, groups) {
    const { strong } = LISTS[kind], rows = groups.flatMap((g) => g.rows), starts = new Map(groups.map((g) => [g.rows[0], g]));
    const isName = (r) => strong.includes(r.plan.key), words = new Map(rows.map((r) => [r, namedIn(r)])), counted = rows.some((r) => isName(r) && words.get(r)?.nth);
    // "Current or last employer" in every block tells nothing apart.
    const everywhere = (r) => kind === 'experience' && rows.filter((x) => x.plan.key === r.plan.key && words.get(x)?.again).length > 1;
    /** Beside a name only a number counts: the "last day at work" is one of any job. */
    const says = (r) => {
      const w = words.get(r), number = w?.nth ? w : counted ? namedIn(r, true) : null;
      return number?.nth ? number : isName(r) && w && !w.open && !(w.again && everywhere(r)) ? w : null;
    };
    /** The heading of a block: "Previous employer", "Graduate school". That of a whole list ("Previous employment", "High school and above") says nothing about the first one. */
    const overIt = (g) => {
      const [head] = g.first.sectionHeads ?? [], text = head ? C.wordsOf(head) : '';
      const isOne = kind === 'experience' ? /\b(?:employer|job|position|company)$/i.test(text) : text.length < 40 && !/\b(?:above|higher|beyond|history|background)\b/i.test(text);
      return isOne && !g.rows.some((r) => isName(r) && words.get(r)) ? wordsName(text, strong[0]) : null;
    };
    if (!rows.some(says) && !groups.some(overIt)) return groups;
    const parts = [];
    let cur = null;
    for (const r of rows) {
      const { key } = r.plan, block = starts.get(r), named = says(r), heading = !named && block ? overIt(block) : null, lacks = (p) => !p.keys.has(key);
      let part = cur;
      if (heading) parts.push(part = cur = partOf(r, { named: heading }));
      else if (named) {
        part = parts.find((p) => p.named && idOf(p.named) === idOf(named) && (named.nth || !isName(r) || lacks(p)));
        if (!part && cur && !cur.named && !block && isName(r) && lacks(cur)) part = Object.assign(cur, { named }); // "Job title", and below it "Previous employer"
        if (!part) parts.push(part = partOf(r, { named }));
        if (isName(r)) cur = part;
      } else {
        const goesOn = !!cur?.named && lacks(cur) && key !== strong[0] && cur.root === r.words.sectionRoot && cur.first.sectionHeads?.[0] === r.words.sectionHeads?.[0];
        if (!cur || (block && !goesOn) || (cur.named && key === strong[0] && !lacks(cur))) parts.push(cur = partOf(r, { ordinal: block?.ordinal ?? null }));
        part = cur;
      }
      joins(part, r);
    }
    return parts;
  }

  const LOOSE = /^(?:experience\.(?:company|title|startDate|endDate|location|description)|education\.(?:school|degree|fieldOfStudy|startDate|endDate|graduation|gpa))$/;
  /** The same for questions outside of any list. Those that say nothing go by their turn: the second "Employer" asks for the second one. */
  function looseParts(kind, list) {
    const { strong } = LISTS[kind], named = [], byTurn = [], turns = new Map();
    let above = null; // the part right above
    /** "Start date" and "End date" below an employer are those of the job, not the day the applicant could begin. */
    const asEntry = (r) => (r && !r.words.section && (!r.plan.key || r.plan.key === 'prefs.earliestStart') ? think({ ...r, within: kind }).key : '');
    const isPart = (r, next) => (above.keys.has(`${kind}.startDate`) ? /\.(?:endDate|description)$/.test(asEntry(r)) : asEntry(r) === `${kind}.startDate` && asEntry(next) === `${kind}.endDate`);
    for (const [i, r] of list.entries()) {
      if (above && !r.within && isPart(r, list[i + 1])) { r.within = kind; r.plan = think(r); }
      const key = r.plan.key ?? '', isIts = !r.words.section && key.startsWith(`${kind}.`);
      if (!isIts || !LOOSE.test(key)) { if (key || r.words.section) above = isIts ? above : null; continue; }
      const says = namedIn(r), isName = strong.includes(key);
      let part = above?.named && !above.keys.has(key) ? above : null;
      if (says) {
        part = named.find((p) => idOf(p.named) === idOf(says) && (says.again || says.nth || !isName || !p.keys.has(key)));
        if (!part && isName) named.push(part = partOf(r, { named: says }));
        if (!part) continue; // its words are enough
      } else if (!part) {
        const what = `${key}|${norm(r.words.label)}`, nth = turns.get(what) ?? 0;
        turns.set(what, nth + 1);
        part = byTurn[nth] ??= partOf(r, { ordinal: nth + 1 });
      }
      joins(above = part, r);
    }
    return [named, byTurn];
  }

  /**
   * Is the applicant writing the name of this job or school, or about to? Nothing in it is decided before they are done:
   * "Contoso" may become "Contoso Health Group".
   */
  function isBeingNamed({ part }) {
    const at = Hands.cursor() && part?.rows.find(isWriting), [name, title] = at ? LISTS[(at.plan.key ?? '').split('.')[0]]?.strong ?? [] : [];
    return !!name && (at.edited || at.ours == null) && (at.plan.key === name || (at.plan.key === title && !part.rows.some((r) => r.plan.key === name && C.read(r.field))));
  }

  /** Give the entries of one list their places in the profile (-1: a job or school that isn't in there), and plan their questions again. `finished`: those the page only shows as text. */
  function placeEntries(kind, groups, finished = () => []) {
    const { strong, says } = LISTS[kind], mine = entriesOf(kind), used = new Set(), now = new Set(); // `now`: only called the current one
    const isName = (r) => strong.includes(r.plan.key), settled = (g, entry) => { g.entry = entry; if (entry >= 0) used.add(entry); };
    /** The places whose name (or title) this is: the whole of it before a part of it, and a part only when it can't be two of them. */
    const fit = (list, key, value) => {
      const at = (i) => norm(says(mine[i], key)), whole = list.filter((i) => at(i) === norm(value)), part = whole.length ? whole : list.filter((i) => sameName(at(i), value));
      return new Set(part.map(at)).size > 1 ? [] : part;
    };
    /** Whose job is written there? The employer or school decides; among several jobs of one employer the title. A title the applicant wrote has to fit as well. */
    const owner = ({ names, typed }) => {
      const [name, title] = strong.map((key) => names.find((x) => x.key === key)), free = mine.map((e, i) => i).filter((i) => !used.has(i));
      const by = name ? fit(free, strong[0], name.value) : free, right = !title ? by : fit(by, strong[1], title.value).filter((i) => name || kind !== 'experience' || by.length < 2 || ` ${norm(says(mine[i], strong[1]))} `.includes(` ${norm(title.value)} `)); // "Lead Data Analyst" alone doesn't mean the old job as "Data Analyst"
      if (!name && new Set(right.map((i) => norm(says(mine[i], strong[0])))).size > 1) return typed ? -1 : right[0]; // the same title at two employers
      return right[0] ?? (typed && title ? -1 : name && by[0]) ?? -1;
    };
    for (const g of groups) g.high = g.rows.some(asksHigh);
    const schoolToo = groups.some((g) => g.high);
    for (const g of groups) {
      const names = g.rows.filter(isName), said = names.map((r) => ({ key: r.plan.key, value: C.read(r.field), rec: r })).filter((x) => x.value);
      // The employer or school decides. A question after the list ("Reason for leaving") is no proof that the newest entry is an old one.
      const known = (names.length ? names : g.rows).find((r) => r.entry != null)?.entry;
      const typed = said.filter(({ key, rec }) => (rec.edited || isWriting(rec)) && (key === strong[0] || !rec.everFilled)); // a title of ours that they corrected is still the title of that job
      g.waits = isBeingNamed({ part: g });
      const beside = typed.length && !typed.some((x) => x.key === strong[0]) ? said.filter((x) => x.key === strong[0] && x.rec.entry == null) : []; // the employer already stood there when the page came: it says more than their title
      if (!g.waits && typed.length) Object.assign(g, { names: [...beside, ...typed], typed: true }); else if (known != null && !used.has(known)) settled(g, known); else Object.assign(g, { names: said });
    }
    for (const g of groups) if (g.entry == null && !g.waits && g.names.length) { settled(g, owner(g)); if (wasDeleted(kind, g.entry)) Memory.remove('closed', `${kind}#${g.entry}`); } // it is there again
    for (const n of finished(used)) used.add(n);
    // "Undergraduate school" can only be one of them: it comes before "College", which may be two. The numbers count from the top.
    const rank = ({ named: { nth, places } }) => (nth ? 99 + nth : places.length);
    for (const g of groups.filter((g) => g.entry == null && !g.waits && g.named).sort((a, b) => rank(a) - rank(b))) {
      const { places, nth, again, past } = g.named, inList = !!g.first.section;
      const at = places.find((n) => !used.has(n) && !(inList && wasDeleted(kind, n)) && !((!nth || past) && now.has(n))) ?? (again && !inList ? places[0] : undefined) ?? -1;
      g.entry = at;
      (again ? now : used).add(at);
    }
    for (const g of groups) {
      if (g.entry == null && !g.waits) {
        const taken = (n) => used.has(n) || now.has(n) || (!!g.first.section && wasDeleted(kind, n)) || (schoolToo && !!mine[n] && isHigh(mine[n]) !== g.high), wish = g.ordinal ? g.ordinal - 1 : null;
        let free = 0;
        while (taken(free)) free++;
        settled(g, g.high && !mine[free] ? -1 : wish == null || taken(wish) ? free : wish);
      }
      const shows = (key, e) => { const r = g.rows.find((x) => x.plan.key === key); return !!r && norm(C.read(r.field)) === norm(says(e, key)); };
      g.twice = g.entry === -1 && mine.some((e, i) => used.has(i) && strong.every((key) => says(e, key) && shows(key, e)));
      for (const r of g.rows) {
        r.part = g;
        if (g.waits || r.entry === g.entry || (r.entry != null && outside(r, g, strong))) continue;
        // The entry they are writing is another job than it looked like at first: what was filled in beside its name goes again. In one of ours that they corrected it stays.
        if (r.entry != null && r.status === 'filled' && !r.edited && g.rows.some((x) => isName(x) && x.edited && !x.everFilled)) r.follows = true;
        r.entry = g.entry;
        r.plan = think(r);
      }
    }
  }

  /** Every entry on the page gets its place in the profile. */
  function sortEntries(list) {
    for (const kind of Object.keys(LISTS)) {
      const rows = list.filter((r) => r.words.section === kind && !/\bhighest\b/i.test(r.words.label)), groups = rows.length ? byWords(kind, groupsOf(kind, rows)) : []; // "Highest Degree Institution" is about one of them, wherever it stands
      const sorted = new Set(groups.flatMap((g) => g.rows));
      for (const r of rows) if (!sorted.has(r) && r.entry != null) { r.entry = null; r.plan = think(r); }
      if (rows.length) placeEntries(kind, groups, ENTRY_KINDS.includes(kind) ? (open) => savedEntries(kind, rows[0].words.sectionRoot, open) : undefined);
      if (ENTRY_KINDS.includes(kind)) for (const parts of looseParts(kind, list)) placeEntries(kind, parts);
    }
    // Repeated questions for a website: first, second, …, whatever they are called.
    let sites = 0;
    for (const r of list) if (r.plan.key === 'links.website' && r.turn !== sites++) { r.turn = sites - 1; r.plan = think(r); }
  }

  // ── The site reads the resume, and adds the jobs it finds by itself ─────

  const READS = /\b(?:reading|parsing|processing|analy[sz]ing|extracting|importing|scanning|uploading|auto-?filling|one moment|please wait|wird (?:gerade )?(?:gelesen|ausgelesen|verarbeitet|analysiert|hochgeladen)|bitte warten|lecture|analyse en cours|traitement|veuillez patienter|leyendo|analizando|procesando|espere|lendo|processando|aguarde|lettura|elaborazione|attendere)\b/i;
  /** Jobs that are filled in or added now would stand there twice. Without a sign that it reads, nothing waits. */
  function isReading() {
    if (!state.resumeAt || now() - state.resumeAt > 20000) return false;
    const said = connected().concat(state.gone).filter((r) => r.upload?.kind === 'resume' && r.area?.isConnected).some(({ area, upload }) => READS.test(C.textIn(area, { max: 1500 })) && !READS.test(upload.empty ?? ''));
    if (said || wheels() > state.wheels || C.notices().some((t) => READS.test(t))) state.readingAt = now();
    return now() - state.readingAt < 700;
  }

  // ── "+ Add" ─────────────────────────────────────────────────────────────

  const sectionKey = (kind) => `${pageKey()}|${kind}`;
  const isClosed = (kind) => state.entries.closed.has(sectionKey(kind)) || Memory.has('closed', kind);
  /** No more entries are added here; for good (also after a reload) when the applicant deleted one. */
  function closeSection(kind, { forGood = true } = {}) {
    state.entries.closed.add(sectionKey(kind));
    if (forGood) Memory.add('closed', kind);
  }

  const sayOf = (btn) => C.oneLine(C.textIn(btn, { max: 80 })) || C.oneLine(btn.value ?? '') || C.oneLine(btn.getAttribute('aria-label') ?? '');
  const ADD = /^\W*(?:add|new|hinzufügen|ajouter|añadir|agregar|adicionar|aggiungi|toevoegen|\+)(?:\W|$)|\bhinzufügen$/i;
  const ADD_OTHER = /\b(?:file|attachment|document|photo|link|url|website|resume|cv|cover letter|note|comment|skill|certificat\w*|licen[cs]e|reference|phone|e-?mail|address|location|alert|account|to (?:cart|calendar|favou?rites))\b/i;
  const HEADINGS = 'h1, h2, h3, h4, h5, h6, legend, [role="heading"]';

  /** Which section is this "+ Add" for? → { kind, root } or null. An empty section has no questions, only its heading. */
  function sectionOfButton(btn) {
    const said = `${sayOf(btn)} ${btn.getAttribute('aria-label') ?? ''}`;
    const own = C.sectionNamed(said.replace(ADD, ' ').replace(/\b(?:another|more|new|an?|entry|item)\b/gi, ' '));
    // Among the questions of a section that has some. An empty one ("Education", only a heading) is found by its heading, which then is the nearer one.
    const at = own ? null : C.sectionOf(btn), among = at?.kind && at.root ? { kind: at.kind, root: at.root } : null;
    let root = null;
    for (let node = C.parentOf(btn), i = 0; node && i < 9 && node !== document.body; node = C.parentOf(node), i++) {
      if (among && among.root !== node && C.contains(node, among.root)) return among;
      const name = C.oneLine(node.getAttribute?.('aria-label') ?? '') || (node.getAttribute?.('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => C.oneLine(document.getElementById(id)?.textContent)).join(' ');
      // "Education [+ Add]": the name stands right before the button, and is no heading (hiBob, Kula)
      const row = i < 3 && !node.querySelector('input:not([type="hidden"]), textarea, select') && node.querySelectorAll('button, [role="button"]').length <= 1 ? C.oneLine(node.textContent).replace(ADD, ' ').replace(/[*+]/g, ' ').trim() : '';
      if (row && row.length <= 40 && !own && C.sectionNamed(row)) return { kind: C.sectionNamed(row), root: node.parentElement ?? node };
      const heads = [name, ...[...node.querySelectorAll(HEADINGS)].filter((h) => C.rendered(h) && h.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING).map((h) => C.wordsOf(h))].filter((t) => t && t.length <= 60);
      const kinds = heads.map((t) => C.sectionNamed(t)).filter(Boolean);
      if (own) { root = node; if (kinds.includes(own) || i >= 3) return { kind: own, root }; continue; }
      if (kinds.length) return { kind: kinds.at(-1), root: node };
      if (heads.length && i > 1 && heads.some((t) => t.length > 3)) return among ?? sectionUnder(btn); // under a heading of something else
    }
    if (among) return among;
    return own ? { kind: own, root: root ?? C.parentOf(btn) } : sectionUnder(btn);
  }
  function sectionUnder(btn) {
    // No heading at all, but the list it stands under is known: every question around it is about a job (TalentLyft).
    for (let node = C.parentOf(btn), i = 0; node && i < 5; node = C.parentOf(node), i++) {
      const rows = connected().filter((r) => C.contains(node, r.field.el)), kind = rows[0]?.words.section;
      if (rows.length) return ENTRY_KINDS.includes(kind) && rows.every((r) => r.words.section === kind) ? { kind, root: node } : null;
    }
    return null;
  }

  function addButton(kind) {
    const over = C.frontWindow();
    for (const btn of C.buttons()) {
      if (isOurs(btn) || btn.disabled || btn.getAttribute('aria-disabled') === 'true' || (over && !C.contains(over, btn))) continue;
      const said = sayOf(btn);
      if (!said || said.length > 45 || !(ADD.test(said) || KEEPS.test(norm(said))) || ADD_OTHER.test(said) || !C.visible(btn)) continue;
      const at = sectionOfButton(btn);
      if (at?.kind === kind) return { btn, ...at };
    }
    return null;
  }

  const ONGOING = /\b(?:present|current|now|today|ongoing|heute|aktuell|actuel|actualidad|actual|presente|heden)\b/;
  const openEntries = (kind) => new Set(connected().filter((r) => r.words.section === kind && r.entry != null && !(OF_ALL.test(r.plan.key ?? '') || (r.part && r.part.rows.some((x) => OF_ALL.test(x.plan.key ?? '')) && !r.part.rows.some(isNaming)))).map((r) => r.entry));
  const OF_ALL = /^experience\.totalYears$/; // "Experience: 8 years 2 months" above the list is no job in it
  /**
   * Entries that are finished: the page only shows them as text. A name alone proves nothing: it may stand in a help text, or belong to another job at the
   * same employer. The title or the dates stand in the same block, or a button to edit it. What is `open` (in boxes) may repeat its name in a heading.
   */
  function savedEntries(kind, root, open = openEntries(kind)) {
    const saved = state.entries.saved[kind], mine = entriesOf(kind), { name, more } = LISTS[kind];
    if (!root?.isConnected) return saved;
    const boxes = connected().filter((r) => r.words.section === kind).flatMap((r) => [r.field.el, r.box]).filter(Boolean), has = (text, words) => norm(words).length > 2 && ` ${text} `.includes(` ${norm(words)} `);
    /** One job with buttons of its own to edit or delete it: not a list of them, nor the box with "+ Add" in it. */
    const isItem = (n) => {
      const said = n === root ? [] : C.buttons(n).filter(C.visible).map((b) => `${sayOf(b)} ${b.getAttribute('aria-label') ?? ''}`.trim());
      return said.some((t) => !t || ENTRY_WORDS.test(t) || DELETES.test(t)) && !said.some((t, i) => ADD.test(t) || (t && said.indexOf(t) < i));
    };
    /** How much of this entry stands there, besides its name? */
    const fits = (e, lines) => {
      const text = norm(lines), [from, to] = [e.startDate, e.endDate].map((d) => (d ?? '').slice(0, 4)), level = kind === 'education' ? O.degreeLevel(e.degree) : null;
      const said = Math.max(0, ...more(e).filter((x) => has(text, x)).map((x) => 10 + x.length)) || (level != null && lines.split('\n').some((l) => O.degreeLevel(l) === level) ? 5 : 0);
      return said + (from && has(text, from) && (to ? has(text, to) : ONGOING.test(text)) ? 5 : 0);
    };
    const found = [];
    for (const el of C.collect('*', root)) {
      const own = norm([...el.childNodes].map((n) => (n.nodeType === Node.TEXT_NODE ? n.data : ' ')).join('')), named = own ? mine.flatMap((e, i) => (has(own, name(e)) ? [i] : [])) : [];
      if (!named.length || !C.rendered(el) || C.closest(el, 'select, [role="listbox"]') || [...boxes, ...found].some((b) => C.contains(b, el))) continue;
      for (let n = el, i = 0; n && i < 8 && !boxes.some((b) => C.contains(n, b)); n = n === root ? null : C.parentOf(n), i++) {
        const lines = C.textIn(n, { max: 3000 }), [best] = named.map((at) => ({ at, score: fits(mine[at], lines) })).filter((x) => x.score).sort((a, b) => b.score - a.score || saved.has(a.at) - saved.has(b.at));
        const at = best?.at ?? (isItem(n) ? named.find((x) => !saved.has(x)) ?? named[0] : null);
        if (at == null) continue;
        if (!open.has(at)) saved.add(at);
        found.push(n);
        break;
      }
    }
    return saved;
  }
  /** Entries this section already has: open ones and finished ones. */
  function entriesShown(kind, root) {
    return new Set([...savedEntries(kind, root), ...openEntries(kind)]);
  }

  /** The jobs of the profile that are neither in this section nor deleted from it. */
  function missing(kind, root = connected().find((r) => r.words.section === kind)?.words.sectionRoot) {
    const shown = entriesShown(kind, root);
    return entriesOf(kind).slice(0, CONFIG.MAX_ENTRIES).map((e, i) => i).filter((i) => !shown.has(i) && !wasDeleted(kind, i));
  }
  /** The jobs whose boxes can be seen now. The emptied boxes of a saved one may still be in the page. */
  const partsOf = (kind) => [...new Set(state.current.filter((r) => r.words.section === kind && r.part && isOpenStill(r)).map((r) => r.part))];
  const isBlank = (part) => part.rows.every((r) => !C.read(r.field));
  /** An empty form for one more job, where the site adds each of them to a list: nothing in it is missing. */
  const isSpare = ({ part, words: w }) => !!state.entries.keeps[w.section] && part?.entry >= entriesOf(w.section).length && isBlank(part);
  /** Rows that came with the page and are still empty, or a table that nobody could read ("Shift, Row 1", "Shift, Row 2"): "+ Add" would only bring more of them. */
  function hasEmptyRows(kind) {
    if (partsOf(kind).some((p) => p.rows.some(isNaming) && isBlank(p))) return true;
    const rows = state.current.filter((r) => r.words.section === kind && FAMILY[r.field.kind] === 'box' && isOpenStill(r)), asked = rows.filter((r) => !C.read(r.field)).map((r) => norm(r.words.label).replace(/\d+/g, '#'));
    return !rows.some(isNaming) && new Set(asked).size < asked.length;
  }

  /** A job the applicant opened and still has to save: opening the next one now would lose it. */
  const unsaved = (kind) => C.buttons().some((b) => !isOurs(b) && C.visible(b) && saves(b) && !KEEPS.test(norm(sayOf(b))) && entryNear(b)?.kind === kind);

  /** "+ Add" was pressed for this entry, the page loaded again, and the entry still isn't there: more presses would only load it again and again. */
  function addedInVain(tag) {
    const times = Memory.all('added').filter((t) => t.startsWith(tag)).map((t) => Number(t.slice(tag.length)));
    const startedOver = performance.getEntriesByType('navigation')[0]?.type === 'reload'; // by the applicant
    return times.length > 2 || (!startedOver && times.some((t) => Date.now() - t < 60000));
  }

  const WORKING = /\b(?:saving|adding|loading|processing|please wait|wird (?:gespeichert|geladen|hinzugefügt)|enregistrement|chargement|guardando|cargando|salvando|carregando|salvataggio)\b/i;
  const WHEEL = '[role="progressbar"], [aria-busy="true"], [class*="spinner" i], [class*="loading" i], [class*="loader" i]';
  const wheels = () => C.collect(WHEEL).filter((n) => !isOurs(n) && C.rendered(n)).length;
  /** Press a button, and wait for what comes of it: a moment, or up to 15 s while the site shows that it is still at it. → what `came` says */
  async function pressAndWait(btn, came) {
    const turning = wheels(), from = now();
    C.press(btn, { sends: !Page.saysSubmit(sayOf(btn)) });
    for (let until = from + 2500; now() < until;) {
      await sleep(100);
      const out = came();
      if (out) return out;
      const isBusy = btn.isConnected && (btn.disabled || btn.getAttribute('aria-disabled') === 'true' || btn.getAttribute('aria-busy') === 'true' || WORKING.test(sayOf(btn)));
      if (isBusy || wheels() > turning) until = Math.min(from + 15000, now() + 1500);
    }
    return null;
  }
  /** The site took what stood in these boxes: they are gone, or empty again for the next one. */
  const isOpenStill = (r) => r.field.el.isConnected && C.rendered(r.field.el);
  const isTaken = (rows) => rows.length > 0 && (!rows.some(isOpenStill) || rows.every((r) => !C.read(r.field)));
  const boxesWith = (rows) => rows.filter((r) => FAMILY[r.field.kind] === 'box' && C.read(r.field));
  /** This job is on the site's list. Some sites use the same boxes again for the next one: they start as new questions then. */
  function wasKept(kind, rows) {
    const entry = rows.find((r) => r.entry != null)?.entry;
    for (const r of rows) { Memory.forget(nameOf(r)); r.finished = true; if (state.records.get(r.field.el) === r) drop(r.field.el, r); }
    if (entry != null) state.entries.saved[kind]?.add(entry);
    delete state.entries.notes[kind];
    return true;
  }
  /** What only the applicant can fill in. The end of a job that goes on is no gap, where that can be said. */
  const hasGaps = (rows) => rows.some((r) => r.words.required && isEmpty(r) && !(r.plan.reason === 'not applicable' && rows.some((x) => /\.current$/.test(x.plan.key ?? ''))));

  /** "Next" or "Save and continue" takes the open job along. */
  const isTakenAlong = (rows) => C.buttons(rows[0].field.el.form ?? document).some((b) => { const said = sayOf(b); return !isOurs(b) && C.visible(b) && GO_ON.test(said) && !Page.saysSubmit(said); });
  const blockOf = (rows) => { let box = rows[0].field.el; while (box && !rows.every((r) => C.contains(box, r.field.el))) box = C.parentOf(box); return box; };

  /** Press "+ Add" for the next job or school of the profile. → true when a new entry opened, or the open one was put on the site's list */
  async function openNextEntry() {
    const { keeps, notes } = state.entries;
    for (const kind of ENTRY_KINDS) {
      if (isClosed(kind) || !entriesOf(kind).length) continue;
      const parts = partsOf(kind), at = addButton(kind), root = at?.root ?? parts[0]?.root;
      if (parts.some((p) => p.waits)) continue;
      // Some sites want five levels for each language: one more only where the first is complete.
      if (kind === 'language' && !(parts.length && parts.every((p) => !hasGaps(p.rows) && p.rows.some((r) => isNaming(r) && C.read(r.field))))) continue;
      if (unsaved(kind)) { notes[kind] = { is: 'save', left: missing(kind, root).length }; continue; }
      const shown = entriesShown(kind, root), full = () => { notes[kind] = { is: 'full', left: missing(kind, root).length, have: shown.size }; };
      if (!at) { if (state.entries.added === kind && parts.length && missing(kind, root).length) full(); continue; } // the button was there before the last one
      const says = parts.filter((p) => p.named && !p.named.nth && !(p.named.again && kind === 'experience'));
      let left = missing(kind, root);
      if (says.length && says.length === parts.length) left = left.filter((i) => says.some((p) => p.named.places.includes(i))); // "Previous employer" in every entry: not the present one
      // One form for all jobs: its "Add" puts the job on a list above. The last one has to get there as well.
      const said = sayOf(at.btn), mine = parts.length === 1 && parts[0].entry >= 0 && parts[0].entry < entriesOf(kind).length ? boxesWith(parts[0].rows) : [];
      const isOneForAll = mine.length > 0 && (keeps[kind] || (KEEPS.test(norm(said)) && (left.length > 0 || !ANOTHER.test(norm(said)) || !isTakenAlong(mine))));
      if (isOneForAll && hasGaps(parts[0].rows)) { notes[kind] = { is: 'save', left: left.length, say: said }; continue; }
      if (!isOneForAll && ([...shown].some((n) => n < 0) || !left.length)) {
        if (mine.length && shown.size === 1 && !said.includes('+') && !ANOTHER.test(norm(said)) && blockOf(parts[0].rows) !== root && C.contains(blockOf(parts[0].rows), at.btn)) notes[kind] = { is: 'add', say: said };
        log(`no more ${kind} entries: ${[...shown]} are there`);
        closeSection(kind, { forGood: false });
        continue;
      }
      if (!isOneForAll && hasEmptyRows(kind)) continue;
      const tag = `${kind}#${shown.size}@`;
      if (addedInVain(tag)) { log(`no more ${kind} entries can be added here`); closeSection(kind, { forGood: false }); continue; }
      Memory.add('added', tag + Date.now());
      await Memory.flush(); // some sites load the page again now
      const before = new Set(C.scan().map((f) => f.el)), isNew = () => C.scan().filter((f) => !before.has(f.el));
      log(`adding ${kind} entry ${shown.size + 1}`);
      const came = await pressAndWait(at.btn, () => (isTaken(mine) && mine.every(isOpenStill) ? 'kept' : isNew().length && 'opened'));
      if (came === 'kept') { keeps[kind] = true; return wasKept(kind, parts[0].rows); }
      if (!came) {
        if (mine.length && C.complaintOf(mine[0].field)) notes[kind] = { is: 'save', left: left.length, say: said }; else full();
        closeSection(kind, { forGood: false });
        continue;
      }
      let fresh = isNew();
      for (let n = -1; n !== fresh.length;) { n = fresh.length; await sleep(120); fresh = isNew(); } // all of it
      state.entries.open = { kind, before };
      state.entries.added = kind;
      // What opened must be one more entry of this section. Anything else: one try was enough.
      const opened = survey().some((r) => r.words.section === kind && !before.has(r.field.el));
      if (!opened) state.entries.open = null;
      if (!opened || entriesShown(kind, at.root).size <= shown.size) closeSection(kind, { forGood: false });
      return true;
    }
    return false;
  }

  /** What is to be done about jobs and schools, and only the applicant can do: rows for the list. */
  function entryNotes() {
    const rows = [], { notes, seen } = state.entries;
    const row = (rid, label, reason, more) => ({ id: null, rid, label, reason, review: true, value: '', required: false, answered: false, learn: null, learnable: false, problem: false, ...more });
    for (const [kind, { is, left, have, say }] of Object.entries(notes)) {
      const rid = `more:${kind}:${is}`, [one, many] = NOUNS[kind], more = `${left} more ${left === 1 ? one : many}`, how = say ? `Finish the open ${one} and press “${say}”.` : `Save the open ${one}.`;
      if (seen.has(rid) || !partsOf(kind).length) continue;
      if (is === 'save') rows.push(row(rid, left ? `${more} to add` : `This ${one} isn’t saved yet`, left ? `${how} Then the next one is added.` : how));
      else if (is === 'full') rows.push(row(rid, `${more} in your profile`, have ? `This page takes no more than ${have}.` : `Press “Add” on the page. What opens is filled in.`));
      else rows.push(row(rid, `Is your ${one} on the list?`, `This page may want you to press “${say}” first.`));
    }
    for (const kind of ENTRY_KINDS) {
      for (const part of partsOf(kind)) {
        const name = part.twice && part.rows.find((r) => r.plan.key === LISTS[kind].strong[0]);
        if (name && !name.reviewed && !name.edited) rows.push(row(name.id, C.read(name.field), `This ${NOUNS[kind][0]} is here twice. Delete one of the two.`));
      }
    }
    return rows;
  }
  /** They changed without anything being filled: the list is drawn again. */
  function tellNotes() {
    const said = JSON.stringify(entryNotes());
    if (said === state.entries.told) return;
    state.entries.told = said;
    emit('learning-changed', {});
  }

  const SAVE = /^\W*(?:save|update|done|ok|add|speichern|enregistrer|guardar|salva|opslaan)\W*$/i;
  const CANCEL = /^\W*(?:cancel|discard|close|abbrechen|verwerfen|annuler|cancelar|annulla|annuleren)\W*$/i;
  const VERB_FIRST = /^(?:save|update|add|enregistrer|ajouter|guardar|anadir|agregar|salvar?|adicionar|aggiungi) (?:(?:this|the|la|le|cette|cet|ce|el|est[ae]|questa?|quest[oe]|a|o) )*(.+)$/, VERB_LAST = /^(?:(?:diese[nrs]?|die|den|das|deze|dit|de|het) )?(.+) (?:speichern|hinzufugen|opslaan|toevoegen)$/;
  const ONE_ENTRY = /^(?:entry|item|changes|job|position|role|employer|school|degree|experience|education|eintrag|anderungen|tatigkeit|beschaftigung|stelle|station|berufserfahrung|arbeitgeber|ausbildung|schule|studium|abschluss|l?entree|modifications|poste|l?emploi|l?experience(?: professionnelle)?|formation|diplome|entrada|cambios|experiencia(?: \w+)?|trabajo|puesto|empleo|educacion|formacion|estudios|esperienza(?: \w+)?|lavoro|istruzione|formazione|emprego|educacao|formacao|werkervaring|functie|opleiding)$/;
  /** Words of a button that keeps one entry: "Save", "Save Work Experience", "Tätigkeit speichern". "Save my work" and "Save application" keep the whole page. */
  function isSave(said) {
    const t = norm(said), what = (VERB_FIRST.exec(t) ?? VERB_LAST.exec(t))?.[1] ?? '';
    return SAVE.test(said) || ONE_ENTRY.test(what) || (!ADD.test(said) && what.split(' ').length <= 3 && !/\b(?:my|your|all|and|application|profile|draft|progress)\b/.test(what) && ENTRY_KINDS.includes(C.sectionNamed(what)));
  }
  const ANOTHER = /\b(?:another|more|new|row|line|weitere[nrs]?|neue[nrs]?|autre|nouve\w+|otr[oa]|mas|nuev[oa]|altr[oa]|nuov[oa]|nieuwe?|nog)\b/;
  /** Puts the open job on a list, and empties the boxes for the next one: "Add to list", "Save and add another". */
  const KEEPS = /^(?:add (?:to|this)\b|save (?:\w+ )?(?:and )?add (?:another|more|new|one more)\b)|^(?:speichern (?:und )?(?:weitere|neue)|enregistrer (?:et )?(?:en )?ajouter|guardar (?:y )?(?:anadir|agregar))\b|\bzur liste hinzufugen$/;
  /** Does this button keep the open job? "Add education" mostly opens one more: it keeps one only beside a "Cancel", and where nothing says "Save". */
  function saves(btn) {
    const said = sayOf(btn);
    if (!isSave(said) || !ADD.test(said)) return isSave(said);
    for (let n = C.parentOf(btn), i = 0; n && i < 4 && n !== document.body; n = C.parentOf(n), i++) {
      const others = C.buttons(n).filter((b) => b !== btn && C.visible(b)).map(sayOf);
      if (others.some((t) => isSave(t) && !ADD.test(t))) return false;
      if (others.some((t) => CANCEL.test(t))) return true;
    }
    return false;
  }
  /** Some sites only keep an entry once its own "Save" or "Update" is pressed. → true when one was closed */
  async function saveOpenEntry() {
    const { open, saving, deleting } = state.entries;
    state.entries.open = null;
    if (!open) return false;
    const here = state.current.filter((r) => r.field.el.isConnected); // not the emptied form of the last section, which is still in the page
    const mine = here.filter((r) => !open.before.has(r.field.el)), { kind } = open;
    if (!mine.length) return false;
    let box = blockOf(mine), btn = null;
    for (let i = 0; box && i < 5 && !btn && box !== document.body; box = C.parentOf(box), i++) {
      if (here.some((r) => !mine.includes(r) && C.contains(box, r.field.el)) || holdsAdd(box)) break;
      btn = C.buttons(box).find((b) => !isOurs(b) && C.visible(b) && saves(b) && !b.disabled && b.getAttribute('aria-disabled') !== 'true') ?? null;
      if (box.localName === 'form' && C.buttons(box).some((b) => !isOurs(b) && C.visible(b))) break; // what stands outside of it belongs to something else
    }
    if (!btn) return false;
    if (hasGaps(mine)) return false; // the applicant has to finish it
    delete deleting[kind];
    if (await pressAndWait(btn, () => isTaken(boxesWith(mine).length ? boxesWith(mine) : mine))) return wasKept(kind, mine);
    // It stayed open: something is missing or wrong, or the site takes very long. noteSaved() sees when it is done.
    const entry = mine.find((r) => r.entry != null)?.entry;
    if (entry >= 0) saving[kind] = { entry, at: now() };
    return false;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 5. Filling
  // ═════════════════════════════════════════════════════════════════════════

  const FRAMED = window !== window.top;
  /** Nobody on the way could have changed what this page is. */
  const isSafe = () => isSecureContext && origin.startsWith('https:');
  /** Whose page this is. A frame that was written by a script belongs to the page around it. What came without encryption is remembered apart. */
  function siteHere() { const site = Page.siteOf(location.hostname ? location.href : origin); return site && !isSafe() ? `http://${site}` : site; }
  const here = () => ({ site: siteHere(), page: pageKey(), around: Page.siteOf([...location.ancestorOrigins ?? []].at(-1) ?? '') });
  /**
   * What every frame of every page asks when it starts. The profile isn't part of it: most frames never fill anything.
   * → { armed: this site was filled in this tab within the hour, recent: the tab filled something in the last ~20 minutes }
   */
  async function startPage() {
    const res = await send({ type: 'hasanify:pageStart', ...here(), since: performance.timeOrigin });
    if (!res?.ok) throw new Error(res?.error ?? 'Hasanify did not answer');
    takeContext(res);
    Memory.start({ page: pageKey(), kept: { ...res.notes, ...handedOver() }, referrer: document.referrer, save: (page, notes) => tell({ type: 'hasanify:tabNotes', page, notes }) });
    state.applying = res.applying && Page.siteOf(res.applying.host) === Page.siteOf(location.hostname) ? res.applying : null;
    if (res.sent) watchSent({ here: false }); else if (state.applying) awaitThanks();
    return { armed: !!res.armed, around: !!res.around, recent: !!res.recent };
  }
  /**
   * With an update of the extension Chrome deletes what the background worker kept of this tab. The old copy on this
   * page still knows what the applicant changed. Only a copy that is cut off answers; what it says holds no answers.
   */
  function handedOver() {
    let notes = {};
    const hear = (e) => { try { notes = JSON.parse(e.detail) ?? {}; } catch { /* not ours */ } };
    document.addEventListener(HANDS_OVER, hear);
    document.dispatchEvent(new CustomEvent(TAKES_OVER));
    document.removeEventListener(HANDS_OVER, hear);
    return Memory.isNotes(notes) ? notes : {};
  }
  /** The profile and everything else that filling needs. */
  async function loadContext() {
    const res = await send({ type: 'hasanify:getContext', ...here(), ...(state.armed && state.client && { held: state.client }) });
    if (!res?.ok) throw new Error(res?.error ?? 'Failed to load profile');
    const profile = mergeWithDefaults(DEFAULT_PROFILE, res.profile);
    state.client = res.client; // whose profile this is: what comes from this page is stored with them
    state.clientName = res.clientName ?? '';
    state.profile = { ...profile, experience: Q.newestFirst(profile.experience), education: Q.newestFirst(profile.education) }; // the order every form asks for
    state.companies = res.companies ?? [];
    takeContext(res);
  }
  function takeContext({ settings, siteNote }) {
    state.settings = mergeWithDefaults(DEFAULT_SETTINGS, settings);
    state.siteNote = siteNote ?? null;
  }
  /** Before the first look at the questions of a page. */
  const ready = async () => { if (!state.profile) await loadContext(); };
  /** The file itself comes at the moment it is attached, and isn't kept. */
  async function savedFile(kind) {
    try { return Filler.fileFrom((await send({ type: 'hasanify:getFile', kind })).file); } catch { return null; }
  }
  /** For the next visit: what was found out about this site. */
  function noteSite(note) {
    state.siteNote = { ...state.siteNote, ...note };
    tell({ type: 'hasanify:siteNote', site: siteHere(), note });
  }

  const PERSON = /^personal\.(?:firstName|lastName|fullName|email)$/;
  const OWN_WORK = /^(?:personal\.(?!phoneCountryCode$|location$|timeZone$)|links\.|experience\.(?!current$)|education\.(?!current$|completed$)|prefs\.salary$|documents\.coverLetterText$)/;
  /**
   * The page came with something in this box that only the applicant can know: a draft, a page that was sent back.
   * Then all its values are theirs. Jobs and schools may also have been read from the resume that was attached one page earlier.
   */
  const isOwners = (rec) => !rec.edited && !!rec.first && /[1-9\p{L}]/u.test(rec.first) && (PERSON.test(rec.plan.key ?? '') || (!Memory.all('sent').length && (OWN_WORK.test(rec.plan.key ?? '') || !!rec.plan.how)));
  const RETRY = new Set(['no-option', 'failed']);
  const WAITING = new Set(['unmatched', 'no-value', 'left']);

  /**
   * Chosen from a list, and later the site wrote other words over it (a resume it has read by now): the box
   * still looks right, but the choice behind it is gone. Chosen once more, once.
   */
  const overwritten = (rec, value) => !!rec.pickedAt && !rec.renew && !!value && value !== rec.ours && now() - rec.pickedAt > 1200 && !followsTheirs(rec, value);
  const READ_FROM_RESUME = /^(?:personal|address|links|experience|education|skills|certification|language)\./;
  const BY_COUNTRY = /^(?:address\.|personal\.phoneCountryCode$|prefs\.salaryCurrency$)/;
  /**
   * The page shows something else than what was filled in. Who did that?
   * 'theirs': the applicant used this question since · 'again': it was lost, or the site guessed: ours goes in again ·
   * 'ours': the site only added to it ("Austin" → "Austin, TX, USA") ·
   * 'page': the site has its reasons (a corrected address, an answer of theirs from another page): it stays, and is listed as different
   */
  function whose(rec, value) {
    const { touch: used } = rec, key = rec.plan.key ?? '', a = norm(rec.ours), b = norm(value);
    const since = used && used.at > rec.filledAt ? now() - used.at : Infinity;
    if (value !== used?.value && since < (value ? Infinity : 8000)) return 'theirs';
    if (followsTheirs(rec, value)) return 'theirs';
    if (!value || value === rec.before || (state.resumeAt && now() - state.resumeAt < 25000 && READ_FROM_RESUME.test(key))) return 'again';
    if (a.length > 2 && ` ${b} `.includes(` ${a} `)) return 'ours';
    return a.includes(b) || BY_COUNTRY.test(key) ? 'again' : 'page';
  }
  /** The page shows ours, perhaps written its own way. */
  function stillOurs(rec, value) {
    rec.ours = rec.seen = value;
    Memory.filled(nameOf(rec), value, { before: rec.before, review: rec.reviewed ? '' : rec.review });
  }
  /** Something else stands there now. → true when ours goes in again */
  function isLost(rec, value) {
    const by = whose(rec, value);
    if (by === 'theirs') claim(rec); else if (by === 'page') keepTheirs(rec, value); else if (by === 'ours') stillOurs(rec, value);
    return by === 'again';
  }
  /** What the page shows stays, and is listed beside what the profile says. */
  const keepTheirs = (rec, value) => settle(rec, 'skipped-user', { mismatch: value && rec.ours ? { current: value, suggested: rec.ours } : null });
  /** Sent with this question in it, and the site doesn't ask for it again. A form that is emptied after it was taken stays empty. */
  const wasSent = (rec) => !!state.over?.has(rec.ident) || (!!state.sent?.here && now() - state.sent.at < 15000 && state.sent.known.has(rec.ident) && !Hands.since(state.sent.at + 300) && !C.complaintOf(rec.field));
  /** This text names the employer of the last job: title and heading of the page came late. */
  const namesAnother = ({ names }) => !!names && ![names, ''].includes(Page.info().company) && !saidAbove(state.current).includes(norm(names));
  const wasUsed = ({ touch: used, edited, filledAt }) => !!used && !edited && now() - used.at < 8000 && used.at > filledAt;
  /** Is there something to do for this question in this pass? */
  function needsWork(rec) {
    if (wasSent(rec)) return false;
    if (wasUsed(rec) && C.read(rec.field) !== rec.touch.value) claim(rec); // faster than the look after their press
    if (rec.edited) { if (rec.status !== 'filled' || rec.ours !== C.read(rec.field)) settle(rec, 'skipped-user'); return false; }
    if (rec.held || isWriting(rec) || isBeingNamed(rec)) return false;
    if (!rec.status || rec.follows) return true;
    if (rec.field.kind === 'file') return fileWasLost(rec);
    if (rec.status === 'filled') {
      const value = C.read(rec.field);
      if (overwritten(rec, value)) { rec.renew = true; state.lost = true; return true; }
      if (isOursStill(rec, value)) { rec.follows = namesAnother(rec); if (!rec.follows) stillOurs(rec, value); return rec.follows; }
      if (rec.plan.status !== 'answer') return false;
      if (value && Filler.compare(rec.field, rec.plan, helpFor(rec)).same) { stillOurs(rec, value); return false; }
      if (!isLost(rec, value)) return false;
      if (++rec.retries > CONFIG.MAX_RETRIES) { if (value) keepTheirs(rec, value); else settle(rec, 'failed'); return false; }
      state.lost = true;
      return true;
    }
    const options = (rec.words.options ?? []).join('|');
    if (RETRY.has(rec.status)) { if (options === rec.optionsTried && !rec.again) return false; rec.again = false; return ++rec.retries <= CONFIG.MAX_RETRIES; }
    if (WAITING.has(rec.status)) return rec.plan.status === 'answer' && !rec.kept;
    return false;
  }

  /** What a site puts into a box nobody has answered. */
  const NOT_YET = /^(?:unknown|not available|not specified|not set|0)$/;
  /** May a value that is already there be replaced? Not when it is the applicant's; yes when the site only guessed. */
  function mayReplace(rec) {
    if (rec.returned) return false;         // filled before the page was loaded again, and changed since
    if (rec.plan.how === 'ai') return rec.ours != null; // a guess never takes the place of anything else
    if (rec.ours != null || state.settings.overwriteExisting) return true;
    if (rec.plan.how === 'similar') return false;
    if (NOT_YET.test(norm(C.read(rec.field))) && !rec.touch && (CHOICE.has(rec.field.kind) || /^prefs\.(?:salary|notice)$/.test(rec.plan.key ?? ''))) return true;
    const { el } = rec.field;               // a list without "Select…" shows its first row: nobody chose that
    if (rec.field.kind === 'select' && !el.multiple && el.selectedIndex === 0 && !el.options[0]?.defaultSelected && !el.disabled) return true;
    if (!rec.first) return true;            // it turned up after the resume: read from it, less exactly than the profile
    return !state.owner && !state.late;     // a preset country, a pre-ticked "Yes"
  }

  function settle(rec, status, more = {}) {
    Object.assign(rec, { status, review: '', reviewed: false, mismatch: null, why: '', ...more });
    rec.key = rec.plan?.key ?? '';
    if (status === 'filled') {
      rec.everFilled = true;
      rec.names = rec.plan.names ?? '';
      rec.usedEl = rec.field.el;
      state.filledEver.add(rec.id);
      if (rec.field.kind !== 'file') stillOurs(rec, rec.ours ?? '');
    }
    if (rec.mismatch) state.mismatchEver.add(rec.id);
    flag(rec, status === 'filled' && !!rec.review);
    if (status === 'filled') mark(rec, rec.review ? 'review' : 'filled');
    else if (RETRY.has(status)) mark(rec, status);
    else if (rec.mismatch) mark(rec, 'differs');
    else if (rec.review) mark(rec, 'review');
    else unmark(rec);
  }

  async function fillOne(rec) {
    const { plan, field } = rec;
    rec.optionsTried = (rec.words.options ?? []).join('|');
    if (plan.reason === 'technical') return leave(rec, '');
    if (field.kind === 'file' || plan.key === 'documents.coverLetterText') trackUpload(rec);
    if (field.kind === 'file') return fillUpload(rec);
    const current = C.read(field);
    if (plan.key === 'documents.coverLetterText' && state.settings.coverLetterMode === 'manual') return settle(rec, 'manual');
    if (rec.follows && plan.status !== 'answer') return takeBack(rec);
    rec.follows = false;
    if (plan.status !== 'answer') return leave(rec, current);
    if (!current && isElsewhere(rec)) return settle(rec, 'left', { why: 'The address you wrote here is not the one in your profile.' });

    if (!current && (state.owner || state.late) && C.looksChosen(field)) return settle(rec, 'left', { why: 'It looks as if this was answered already. Please check.', kept: true });
    const help = helpFor(rec), seen = Filler.compare(field, plan, help), { review } = rec;
    if (seen.current && seen.same && !rec.renew && !rec.unfinished) return rec.ours === current ? settle(rec, 'filled', { review }) : settle(rec, 'skipped-user'); // ours, from before the page was loaded again
    if (Memory.has('loads', nameOf(rec))) return settle(rec, current ? 'skipped-user' : 'left', { why: LOADS_AGAIN, kept: true });
    if (seen.current && !mayReplace(rec)) return settle(rec, 'skipped-user', { mismatch: seen.wanted && plan.how !== 'ai' ? { current: seen.current, suggested: seen.wanted } : null });
    return put(rec, plan, help);
  }

  /** The law, a record, health, consent, money, the right to work: nobody else may answer that, and a wrong answer weighs a lot. */
  const ONLY_THEIRS = new Set(['applicant', 'private', 'consent', 'elsewhere', 'other currency']);
  const WEIGHTY = /\b(?:arrest|convict|felon|crim|misdemean|guilty|parole|offen[cs]e|law ?suit|litigation|sued|judge?ments?|bankrupt|garnish|debts?|child support|claims?|disab|medical|health|injur|illness|drugs?|alcohol|vaccin|pregnan|authori[sz]|eligib|legal|citizen|visa|sponsor|permit|consent|agree|certif|salary|wages?|compensation|terminat|dismiss|discharg|fired)\w*/;
  const weighs = ({ plan, words: w }) => ONLY_THEIRS.has(plan.reason) || /^(?:workAuth|diversity|prefs\.salary)/.test(plan.key ?? '') || WEIGHTY.test(norm(w.label || w.aria));
  const CHOICE = new Set(['select', 'listbox', 'combobox', 'radio', 'checkbox', 'checkbox-group']);
  const LOADS_AGAIN = 'Choosing this loads the page again, so it is left for you.';
  /**
   * The page goes away, and no hand of the applicant has moved. A list that was answered a moment ago did it: a server that draws the
   * form anew, or a menu that opens another page. When the choice is lost over it, making it again would never come to an end.
   */
  function onGoing(e) {
    if (e.destination.sameDocument || e.userInitiated) return;
    const rec = state.busy && CHOICE.has(state.busy.field.kind) ? state.busy : state.chosen && now() - state.chosen.at < 2000 ? state.chosen.rec : null;
    if (rec) { Memory.add('loads', nameOf(rec)); Memory.flush(); }
  }

  /** Nothing to fill in: not understood, not in the profile, or not ours to answer. */
  function leave(rec, current) {
    const { status, reason, why } = rec.plan;
    if (current && current === rec.ours && rec.review) return settle(rec, 'filled', { review: rec.review }); // of the AI, from before the page was loaded again: still to be checked
    // Some sites tick an answer in advance. Where it weighs something, the applicant has to see it.
    const isTheirs = rec.ours != null || rec.returned || state.owner || state.late;
    settle(rec, current ? 'skipped-user' : { unknown: 'unmatched', leave: 'left' }[status] ?? 'no-value', { why: status === 'leave' ? why || LEFT[reason] : '', review: current && !isTheirs && weighs(rec) ? 'The site chose this answer' : '' });
  }

  /** It was filled in for another job than the one the applicant means: the box is empty again. */
  async function takeBack(rec) {
    const isOurs = isOursStill(rec, C.read(rec.field)), out = isOurs ? await working(rec, () => Filler.empty(rec.field, helpFor(rec))) : {};
    if (isUndone(out.status)) return out.status;
    rec.follows = false;
    if (out.status === 'failed') return settle(rec, 'filled', { review: 'This was filled in for another entry. Please check.' });
    Memory.forget(nameOf(rec));
    if (isOurs) Object.assign(rec, { ours: null, seen: '', before: '' });
    return leave(rec, C.read(rec.field));
  }

  /** They used the page while this was being filled ('interrupted': once more in a moment), or all the time ('later'). */
  const isUndone = (status) => status === 'later' || status === 'interrupted';
  /** Fill one record with this plan, whatever is in it. → 'later' or 'interrupted' when the applicant is using the page */
  /** Some pages attach the calendar a moment after the box is there. What was typed before that, the calendar can't read (Manatal). */
  async function calendarSoon({ field }) {
    const { el } = field;
    if (field.kind !== 'text' || !/date-?(?:time-?)?(?:picker|field)|flatpickr/i.test(el.className)) return;
    const attached = () => /\b(?:flatpickr-input|hasDatepicker)\b/.test(el.className);
    for (let i = 0; i < 10 && el.isConnected && !attached(); i++) await sleep(60);
    if (attached() && el.readOnly) field.kind = 'calendar';
  }
  async function put(rec, plan, help = helpFor(rec)) {
    await calendarSoon(rec);
    const before = C.read(rec.field), out = await working(rec, () => Filler.fill(rec.field, plan, help));
    log(out.status, plan.key, `${rec.words.label} ← ${plan.answer?.text ?? plan.answer?.type}`);
    if (isUndone(out.status)) { rec.unfinished = true; look(rec); return out.status; }
    rec.unfinished = false;
    rec.behind = document.hidden && (!!out.loose || RETRY.has(out.status));
    const redrawn = !!out.field?.el.isConnected && out.field.el !== rec.field.el;
    if (redrawn) { state.records.delete(rec.field.el); rec.field = Object.assign(out.field, { words: rec.words }); state.records.set(out.field.el, rec); owners.set(out.field.el, rec); rec.sign = signOf(rec.field); }
    if (rec.edited) return settle(rec, 'skipped-user'); // the applicant was faster
    if (redrawn && out.status === 'filled' && !out.value) { out.status = 'failed'; rec.again = true; } // drawn anew while it was filled: once more
    // The site's resume reader answered just as the box was left: its words stand there now, not ours (Zwayam).
    if (out.status === 'filled' && rec.field.kind === 'text' && out.value && plan.answer?.text && state.resumeAt && now() - state.resumeAt < 25000 && READ_FROM_RESUME.test(plan.key ?? '') && plan.answer.type === 'place' && !norm(plan.answer.text).split(' ').some((w) => ` ${norm(out.value)} `.includes(` ${w} `)) && !rec.takenOver) { rec.takenOver = true; out.status = 'failed'; rec.again = true; }
    const used = rec.plan = out.plan ?? plan; // the choices of a list may have changed what is asked
    if (out.status === 'left') { rec.choices = rec.offered; return leave(rec, C.read(rec.field)); }
    if (out.status === 'filled' && CHOICE.has(rec.field.kind)) state.chosen = { rec, at: now() };
    if (out.status === 'filled') Object.assign(rec, { ours: out.value ?? '', seen: out.value ?? '', before, filledAt: now(), pickedAt: out.picked ? now() : 0, touch: null });
    rec.nothingOffered = !!out.empty;
    return settle(rec, out.status === 'as-is' ? 'skipped-user' : out.status, { review: out.status === 'filled' ? used.review || out.review || '' : '', why: out.why ?? '' });
  }
  /** For what doesn't come back by itself (an answer of the AI, "Use mine"): wait for their pause, and once more. */
  async function putSoon(rec, plan, help) {
    for (let i = 0; i < 4 && !rec.edited && rec.field.el.isConnected && isUndone(await put(rec, plan, help)); i++) await Hands.calm({ longest: 60000 });
  }
  /** Lists scroll the page when they open, and when they give the focus back. The function this returns puts it back to where the applicant was reading, unless they scrolled. */
  function keepView(rec) {
    const at = now(), y = scrollY, { area } = rec, top = () => area.getBoundingClientRect().top, was = area?.isConnected ? top() : 0, boxes = [];
    for (let n = C.parentOf(rec.field.el); n && n !== document.body; n = C.parentOf(n)) if (n.scrollHeight > n.clientHeight) boxes.push([n, n.scrollTop]);
    return () => {
      if (Hands.scrolled(at - 700)) return; // the page rolls on for a moment
      for (const [n, before] of boxes) if (n.scrollTop !== before) n.scrollTo({ top: before, behavior: 'instant' });
      if (scrollY !== y) scrollBy({ top: area?.isConnected ? top() - was : y - scrollY, behavior: 'instant' }); // not where a new question above has moved everything
    };
  }
  let view = null; // the last one: some lists give the focus back late

  /** Work on one control. The applicant's cursor is where it was afterwards, and the page as well. */
  async function working(rec, fill) {
    await state.inserting?.catch(() => {}); // one list open at a time
    view?.();
    const back = view = keepView(rec);
    state.busy = rec;
    state.busyAt = now();
    try { return await fill(); } catch (err) {
      if (isGone(err)) throw err;
      if (slipped && err instanceof C.Interrupted) { slipped = false; state.busy = null; await C.openMenu(rec.field).close().catch(() => {}); } // or their next press lands in it as well
      if (err instanceof C.Interrupted) return { status: err.putOff ? 'later' : 'interrupted' };
      log('fill error', rec.words.label, err);
      return { status: 'failed' };
    } finally { state.busy = null; Hands.giveBack(); back(); setTimeout(() => { if (view === back) { back(); view = null; } }, 400); }
  }

  /**
   * One run: answers what can be answered, then looks again, because answers
   * bring up new questions. Safe to call at any time.
   */
  async function runAutofill({ force = false } = {}) {
    checkAddress();
    if (state.turned) await state.turned;
    if (state.filling) { state.pendingRun = true; state.pendingForce ||= force; return state.lastStats; }
    state.filling = true;
    const stats = { filled: 0, matched: 0, total: 0, unmatched: [] };
    const worked = new Set();
    const tried = new Map(); // record → which element, how often in this run
    const tries = (rec) => (tried.get(rec)?.el === rec.field.el ? tried.get(rec).n : 0);
    let interruptions = 0;
    /** Fill one. What needs the focus while the applicant is using the page has to wait, and wasn't tried. */
    const one = async (rec, total, n = 1) => {
      if (state.armed && !told && rec.plan.status === 'answer') { told = true; followOn(); } // now: the page may go away over the first answer
      const { el } = rec.field, times = tries(rec) + n, out = await fillOne(rec);
      if (out === 'interrupted' && ++interruptions < 8) return; // the next round waits for their pause
      if (isUndone(out)) { state.later.add(rec); return; }
      tried.set(rec, { el, n: times });
      worked.add(rec);
      emit('progress', { done: ++done, total: Math.max(done, total), status: rec.status, label: labelOf(rec) });
    };
    let started = false, done = 0, wait = false, told = false;
    const start = (total) => { if (!started) { started = true; emit('run-start', { total }); } };
    try {
      if (!state.profile || force) await loadContext();
      if (force) { state.entries.closed.clear(); Memory.remove('added', ...Memory.all('added')); state.later.clear(); state.over = null; } // pressed again: jobs may be added again, unless the applicant deleted one
      ensureStyles();
      let list = survey({ fresh: force });
      if (!welcome(list)) return state.lastStats ?? stats;
      state.job = jobHere();
      if (force) for (const rec of list) if (isOpenAgain(rec)) Object.assign(rec, { status: '', retries: 0, kept: false, held: false, asked: '' });
      if (force) start(list.length);
      if (!state.resumeAt) for (const rec of list) if (!rec.status && rec.field.kind !== 'file') rec.first = C.read(rec.field); // it may have changed since the page was first looked at
      if (!state.lastStats) state.owner = list.some(isOwners);

      for (let round = 0, steps = 0; round < CONFIG.MAX_ROUNDS && !state.halt; round++) {
        const reading = isReading(), todo = list.filter((r) => tries(r) < 2 && !state.later.has(r) && !(reading && LISTS[r.words.section]) && needsWork(r));
        if (!todo.length) {
          if (reading) { state.entries.next = true; setTimeout(scheduleRun, 1000); break; }
          if (!state.asked && !worked.size && !state.entries.next) break;
          if (list.some(isBeingNamed)) break; // it goes on when they leave the box
          if (state.later.size || !Hands.quiet()) { wait = true; break; } // jobs are saved and added when the applicant pauses
          if (!(await saveOpenEntry() || await openNextEntry())) { state.entries.next = false; break; }
          list = survey();
          if (++steps < 6 * CONFIG.MAX_ENTRIES) round = -1; // one more job saved or opened is progress: only rounds that change nothing are limited
          continue;
        }
        start(todo.length);
        // The resume first: many sites fill in, or rebuild, half of the form when they get it. Last where a button has to be pressed for it.
        const upload = todo.filter((r) => r.field.kind === 'file' && (!r.field.opener || r.plan.reads || todo.every((x) => x.field.opener)));
        const attached = state.resumeAt;
        for (const rec of upload) if (!state.halt) await one(rec, done + 1 + todo.length, 2);
        if (state.resumeAt !== attached) { await waitForQuiet(350, 2600); list = survey(); continue; }

        for (const rec of inOrder(todo)) {
          if (state.turned || state.halt) break;
          if (rec.field.kind === 'file') continue;
          if (!rec.field.el.isConnected || rec.edited || rec.held || isWriting(rec) || isBeingNamed(rec)) continue; // drawn anew: the next round finds it
          await one(rec, todo.length);
          // The address boxes and the states belong to the country. Phenom forgets it when the next answer comes before it has taken it.
          if (rec.plan.key === 'address.country' && rec.status === 'filled') await waitForQuiet(400, 2500);
          await sleep(CONFIG.BETWEEN_FIELDS_MS);
        }
        await sleep(60);
        if (state.turned) { if (started) emit('run-end', safeSummary()); return stats; } // another job now
        list = survey();
      }
      if (!state.halt && (state.later.size || wait)) goOnLater();
      tellNotes();
      const questions = state.halt ? [] : await gatherForAi(force);
      if (questions.length) askAi(questions).catch((err) => log('AI', err)); // nobody waits for it
      if (!started) return state.lastStats ?? stats;

      finish([...worked], stats);
      return stats;
    } catch (err) {
      if (isGone(err)) teardown(); else log('run failed', err);
      if (started) emit('run-end', safeSummary());
      return { ok: false, error: String(err?.message ?? err) };
    } finally {
      state.filling = state.halt = false;
      state.busy = null;
      if (started) checkLater();
      checkHeld();
      if (state.pendingRun) { const again = state.pendingForce; state.pendingRun = state.pendingForce = false; if (again) setTimeout(() => runAutofill({ force: true }), 50); else lookSoon(); }
    }
  }
  /** Autofill was pressed again: what is still open gets another try. A file only when none is there, and nobody took one out. */
  function isOpenAgain(rec) {
    if (rec.edited || rec.status === 'filled') return false;
    if (rec.field.kind !== 'file' || rec.held || !rec.upload) return true;
    Memory.remove('sent', `${boxOf(rec)}+`);
    return !rec.upload.out && !rec.upload.problem && !isAttached(rec);
  }
  /** While the applicant is using the page, what can be filled without the focus comes first. */
  const needsFocus = ({ field, plan }) => !PLAIN.has(field.kind) || !!field.rich || plan.answer?.type === 'date' || !!plan.answer?.suggest;
  const inOrder = (todo) => (Hands.quiet() ? todo : [...todo.filter((r) => !needsFocus(r)), ...todo.filter(needsFocus)]);
  const safeSummary = () => { try { return getSummary(); } catch { return {}; } };

  /** After a run: numbers for the badge, the report, questions for the dashboard. */
  function finish(worked, stats) {
    for (const rec of worked) {
      if (rec.status !== 'unmatched') stats.matched++; else if (labelOf(rec)) stats.unmatched.push(labelOf(rec).slice(0, 120));
      if (rec.status === 'filled') stats.filled++;
      if ((RETRY.has(rec.status) || (isMissed(rec) && rec.words.required)) && rec.field.el.isConnected && isEmpty(rec)) state.missedEver.add(rec.id);
    }
    stats.total = worked.length;
    state.lastStats = stats;
    recordMissed(worked.filter((rec) => !rec.asking));
    if (stats.filled) noteCompany();
    if (stats.filled && judgePage() !== 'other') noteApplying();
    const summary = getSummary();
    stats.todo = summary.todo; // the same "needs you" count the assistant shows
    emit('run-end', summary);
    checkSent();
    queueSiteStats();
    tell({ type: 'hasanify:report', stats: numbers(summary) });
    if (stats.filled && state.armed) followOn(); // the hour starts anew
  }

  /** Look again later: slow pages wipe or overwrite values seconds after they were typed. */
  function checkLater() {
    state.verifyTimers.forEach(clearTimeout);
    state.verifyTimers = (state.siteNote?.slow ? [1500, 4000, 9000, 15000] : [1500, 4000, 9000]).map((ms) => setTimeout(verify, ms));
  }
  /** Did the page keep what was filled? */
  function verify() {
    if (state.filling) return;
    refreshBaselines();
    state.lost = false;
    let kept = false;
    const again = connected().filter((rec) => {
      if (rec.status !== 'filled' || rec.edited || rec.field.kind === 'file' || rec.field.kind === 'checkbox' || !stillAsks(rec) || wasSent(rec)) return false;
      const value = C.read(rec.field);
      if (isOursStill(rec, value)) return false;
      if (wasUsed(rec) && value !== rec.touch.value) { claim(rec); return false; }
      if (overwritten(rec, value)) return true;
      const lost = isLost(rec, value) && rec.retries < CONFIG.MAX_RETRIES;
      kept ||= !lost;
      return lost;
    });
    if (kept) emit('learning-changed', {}); // a difference to show
    // Lists that offered nothing yet when they were opened: their choices come from a server.
    const later = connected().filter((rec) => rec.status === 'no-option' && rec.nothingOffered && !rec.edited && rec.retries < CONFIG.MAX_RETRIES);
    for (const rec of later) rec.again = true;
    const wrong = connected().filter((rec) => rec.status === 'filled' && !rec.edited && namesAnother(rec));
    if (!again.length && !later.length && !wrong.length) return;
    log(`${again.length} field(s) were changed by the page, ${later.length} list(s) were empty, ${wrong.length} text(s) name another employer`);
    if (again.length && !state.siteNote?.slow) noteSite({ slow: true });
    scheduleRun();
  }

  /**
   * A page that was sent by the server comes alive when its script arrives, and that may be after it was filled. React leaves what
   * stands in the boxes then, but the site never hears of it: all looks right, and is sent empty. It shows: for every box the value
   * it began with is written down once more, unchanged, although something else stands there now.
   */
  function onAwake(mutations) {
    const late = mutations.map((m) => ({ el: m.target, was: m.oldValue ?? '' })).filter(({ el, was }) => el.localName === 'input' && el.defaultValue === was && el.value !== was);
    if (!late.length || !state.filledEver.size) return;
    clearTimeout(state.awake?.timer);
    state.awake = { at: now(), forms: new Set([...(state.awake?.forms ?? []), ...late.map(({ el }) => el.form)]), timer: setTimeout(() => requestIdleCallback(sayAgain, { timeout: 2000 }), 300) }; // idle: it has finished
  }
  /** Everything it may not have heard of is said once more, at the same place: nobody sees an empty box, and their cursor stays where it is. */
  function sayAgain() {
    if (!state.awake) return;
    const { at, forms } = state.awake, busy = state.busy ? C.elementsOf(state.busy.field) : [];
    const isNews = (el) => (Hands.isTextBox(el) ? !!el.value && el.value !== el.defaultValue : el.type === 'file' ? el.files.length > 0 && state.resumeAt < at : el.checked && !el.defaultChecked);
    const isOld = (el) => { const rec = state.records.get(el) ?? owners.get(el); return Math.max(rec?.filledAt ?? 0, rec?.touch?.at ?? 0) < at; };
    state.awake = null;
    Filler.repeat(C.collect('input, textarea').filter((el) => forms.has(el.form) && !busy.includes(el) && isNews(el) && isOld(el)));
    for (const rec of connected()) if (RETRY.has(rec.status)) rec.again = true; // lists that didn't open before
    checkLater();
    scheduleRun();
  }

  /** Behind another tab a page draws its lists late, or not at all. What was given up there is tried again in front. */
  function tryAgainInFront() {
    const missed = connected().filter((rec) => rec.behind && !rec.edited && !rec.held);
    for (const rec of missed) Object.assign(rec, { status: '', retries: 0, renew: true, behind: false });
    if (missed.length) scheduleRun();
  }

  /** The assistant came, went or moved: that isn't the page. */
  const isOurChange = (m) => (m.type === 'childList' ? [...m.addedNodes, ...m.removedNodes] : [m.target]).every((n) => n.matches?.('[data-hasanify-ignore]'));
  /** Resolve once the page has been quiet for `quietMs` (or after `maxMs`). */
  function waitForQuiet(quietMs = 800, maxMs = 6000) {
    return new Promise((resolve) => {
      let timer = setTimeout(done, quietMs);
      const cap = setTimeout(done, maxMs);
      const mo = new MutationObserver((all) => { if (all.every(isOurChange)) return; clearTimeout(timer); timer = setTimeout(done, quietMs); });
      mo.observe(document, { childList: true, subtree: true, attributes: true });
      function done() { mo.disconnect(); clearTimeout(timer); clearTimeout(cap); resolve(); }
    });
  }

  // ── Is this an application at all? ──────────────────────────────────────

  /** May this page be filled? Always where the button was pressed; on later pages unless it is something else; by itself only in an application. */
  function welcome(list) {
    if (state.asked === pageKey()) return true;
    const verdict = judgePage(list);
    return verdict === 'application' || (!!state.asked && verdict === 'unclear');
  }

  const GO_ON = /^\W*(?:next(?: step)?|continue|proceed|review(?: (?:your |my )?application)?|submit(?: (?:your |my )?application)?|apply(?: now)?|send(?: application)?|save (?:and|&) (?:continue|next)|weiter|bewerben|absenden|suivant|continuer|postuler|siguiente|continuar|enviar|avanti|volgende)\W*$/i;
  const SEEKS = /^\W*(?:search(?: jobs?)?|find (?:jobs?|work)|show (?:results|jobs)|(?:apply|clear|reset|all) (?:all )?filters?|filters?|view jobs|see jobs)\W*$/i;
  const SIGN_IN = /\b(?:sign[- ]?in|log[- ]?(?:in|on)|anmelden|einloggen|se connecter|connexion|iniciar sesion|accedi|inloggen)\b/;
  const MAILING = /\b(?:(?:job|e ?mail) alerts?|newsletter|subscribe|notify me|keep me (?:posted|updated|informed)|stay (?:in touch|connected)|talent (?:network|community|pool))\b/;
  /** Forms that ask for a name and an address too, and have nothing to do with a job. */
  const NO_JOB = /\b(?:contact (?:us|form|support)|get in touch|check ?out|shopping (?:cart|bag)|(?:billing|shipping) (?:address|details|information)|kontaktformular|kontaktieren sie uns|contactez nous|nous contacter|contactanos|fale conosco|contattaci|neem contact op)\b/;
  /** … and those that sell, also the software behind the job boards. */
  const SALES = /\b(?:(?:request|book|schedule|get|see|watch|start)(?: an?| the| your| my| our)?(?: \w+)? (?:demo|quote|trial|consultation|callback)|free trial|(?:contact|talk to) sales)\b/;
  const OF_A_JOB = /\b(?:appl(?:y|ying|ications?|icants?)|candidat\w*|careers?|jobs?|positions?|vacanc(?:y|ies)|recruit\w*|hiring|resume|cv|bewerb\w*|karriere|stellen?\w*|emplois?|postul\w*|empleos?|vagas?|sollicit\w*|vacatures?)\b/;
  const ACCOUNT = /\b(?:account settings|(?:change|update) (?:your |my )?(?:password|e ?mail(?: address)?)|(?:notification|privacy|email) (?:settings|preferences))\b/;
  /** Title and headings in front of the first question. */
  function saidAbove(list) {
    const first = list[0]?.field.el;
    return norm([document.title, ...[...document.querySelectorAll('h1, h2, h3, [role="heading"]')].filter((h) => C.rendered(h) && (!first || h.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING)).map((h) => h.textContent)].join(' | '));
  }
  /** The words around a lone e-mail box: up to the block that also holds its button. */
  function around(el) {
    let node = C.parentOf(el);
    for (let i = 0; i < 6 && node?.parentElement && node !== document.body && !C.buttons(node).length; i++) node = C.parentOf(node);
    return node ? norm(C.textIn(node, { max: 1200 })) : '';
  }
  /** 'application' · 'unclear' · 'other': a job board is also its search page, its sign-in page and its settings. */
  function judgePage(list = survey()) {
    const answers = list.filter((r) => r.plan.status === 'answer' && !r.plan.how), said = saidAbove(list);
    if (list.some((r) => r.plan.key === 'documents.resume')) return 'application';
    const ofAJob = OF_A_JOB.test(`${said} ${norm(location.pathname)}`);
    if (ACCOUNT.test(said) || SALES.test(said) || (NO_JOB.test(said) && !ofAJob)) return 'other';
    if (list.some((r) => r.field.kind === 'file') && answers.length) return 'application';
    // A name and an address are asked everywhere. It takes a word about work to make an application of them.
    if (new Set(answers.filter((r) => /^(?:personal\.(?!location|timeZone)|links\.|experience\.|education\.)/.test(r.plan.key)).map((r) => r.plan.key)).size >= 2) {
      const isAbout = (r) => /^(?:workAuth|prefs\.(?!source)|diversity|education|experience|skills|certification)\b/.test(r.plan.key ?? '') || OF_A_JOB.test(norm(r.words.label));
      return ofAJob || Page.hosted() || list.some(isAbout) ? 'application' : 'unclear';
    }
    // Only an e-mail address is asked. On a job board that is the door to the application or to the account for it; anywhere else it is a sign-in page.
    const gate = answers.filter((r) => r.plan.key === 'personal.email');
    if (gate.length && Page.hosted() && gate.some((r) => !MAILING.test(around(r.field.el)))) return 'application';
    if (gate.length && answers.length === gate.length && gate.every((r) => MAILING.test(around(r.field.el)))) return 'other';
    if (answers.every((r) => gate.includes(r)) && !Page.hosted() && (C.collect('input[type="password"]').length || SIGN_IN.test(said))) return 'other';
    const buttons = C.collect('button, [role="button"], input[type="submit"]').filter((b) => !isOurs(b) && !C.ofSite(b)).map(sayOf).filter((t) => t && t.length < 40);
    if (buttons.some((t) => SEEKS.test(t))) return 'other';
    const about = answers.some((r) => /^(?:workAuth|prefs|diversity|education|experience|skills|certification|language|address|documents)\./.test(r.plan.key));
    return about && buttons.some((t) => GO_ON.test(t)) ? 'application' : 'unclear';
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 6. Uploads
  // ═════════════════════════════════════════════════════════════════════════
  //
  // An upload box says little: most sites empty it as soon as they have the file. What counts is what the page shows in its
  // place: the name of a file, until somebody takes it out. Every upload place is listed in the assistant, so a tailored file
  // can be attached per application, and people who attach by hand see what is still missing.
  //
  // For the time after the page was loaded again (Memory, 'sent'): '<box>' our file went in, '<box>+' a second time, '<box>*' theirs did.

  let uploadSeq = 0;
  const boxOf = (rec) => `${rec.ident}|${rec.nth}`;
  const given = []; // files the applicant gave before their upload box was known: { ref: where, name }
  function trackUpload(rec) {
    if (rec.upload) return rec.upload;
    const isFile = rec.field.kind === 'file', key = rec.plan.key ?? '', area = isFile && given.length ? C.areaOf(rec.field) : null;
    const kind = key === 'documents.resume' ? 'resume' : key.startsWith('documents.coverLetter') ? 'coverLetter' : 'other';
    const theirs = area && given.find(({ ref }) => { const el = ref.deref(); return el && C.contains(area, el); });
    if (theirs) Memory.add('sent', `${boxOf(rec)}*`);
    rec.upload = {
      id: ++uploadSeq, kind, isFile, required: rec.words.required, fileName: isFile ? rec.field.el.files?.[0]?.name ?? theirs?.name ?? '' : '',
      label: kind === 'resume' ? 'Resume / CV' : kind === 'coverLetter' ? (isFile ? 'Cover letter' : 'Cover letter (text box)') : (C.isGeneric(labelOf(rec)) ? '' : labelOf(rec).slice(0, 40)) || 'File upload',
      done: isFile ? rec.field.el.files?.length > 0 || !!theirs : !!C.read(rec.field),
    };
    return rec.upload;
  }

  /** "Jordan_CV.pdf", not the ".pdf, .docx" of a hint. */
  const A_FILE = /(?<![^\s"'“”„«(\[:>])(?!(?:pdf|docx?|rtf|txt|odt|pages)\b)[\p{L}\p{N}_][^\s\\/:*?"<>|,;()]{0,80}\.(?:pdf|docx?|rtf|txt|odt|pages)\b/iu;
  const AN_EXAMPLE = /(?:\be\. ?g\b|\bz\. ?b\b|example|sample|template|such as|\bnamed?\b|format|download|\baccept|\ballowed\b|\bsupport(?:ed|s)\b|\bpermitted\b|\btypes?\b|beispiel|erlaubt|zulässig|exemple|ejemplo|esempio|voorbeeld|\bacept|\badmit|\bautoris|toegestaan)[^\n]{0,30}$/i;
  const TAKES_OUT = /\b(?:remove|delete|replace|change|discard|clear|undo|löschen|entfernen|ersetzen|ändern|supprimer|retirer|remplacer|eliminar|quitar|reemplazar|cambiar|rimuovi|elimina|sostituisci|remover|excluir|substituir|verwijder(?:en)?|vervang(?:en)?)\b|^\W*[x×✕✖🗑]\W*$/iu;
  /** The name of the file that the page shows in this place: ours, theirs, or one the site has kept. '' when there is none */
  function fileNamedIn(place, names = []) {
    const said = C.textIn(place, { max: 1500 }), known = names.find((name) => name && said.includes(name));
    if (known) return known;
    const at = A_FILE.exec(said);
    if (!at) return '';
    const canGo = C.buttons(place).some((b) => { const name = `${sayOf(b)} ${b.getAttribute('aria-label') ?? ''} ${b.title ?? ''}`.trim(); return !name || TAKES_OUT.test(name); });
    const isLink = () => [...place.querySelectorAll('a[href]')].some((a) => a.textContent.includes(at[0]));
    return canGo || !(AN_EXAMPLE.test(said.slice(0, at.index)) || isLink()) ? at[0] : '';
  }
  const fileShown = ({ field, upload }) => fileNamedIn(C.areaOf(field), [upload?.fileName, field.el.files?.[0]?.name]);
  const saidAt = (rec) => C.textIn(C.areaOf(rec.field), { max: 1500 });
  /** Before a file goes in: what does the page say while there is none? */
  const noteEmpty = (rec) => { state.wheels = wheels(); if (rec.upload && !rec.upload.done && rec.field.el.isConnected) rec.upload.empty = saidAt(rec); };
  /**
   * Is a file in there now? A box that nobody sees may still hold the last one after the page has let go of it: then the page is right.
   * A name that is gone means nothing by itself ("Uploading Jordan.pdf …", "✓ Resume uploaded"): they pressed something there, or the
   * place looks as it did without a file.
   */
  function isAttached(rec) {
    const { field, upload: u } = rec, inBox = field.el.files?.[0]?.name ?? '';
    const name = u.problem || !field.el.isConnected || !C.rendered(C.areaOf(field)) ? '' : fileShown(rec);
    if (inBox && (C.canSee(field.el) || !(name || u.shown || u.out))) { Object.assign(u, { fileName: inBox, out: false }); return u.done = true; }
    if (name) Object.assign(u, { done: true, shown: true, out: false, fileName: u.fileName && /…|\.\.\./.test(name) ? u.fileName : name });
    else if (u.done && u.shown && field.el.isConnected && !u.problem && (u.pressed || saidAt(rec) === u.empty)) { // it was taken out
      Object.assign(u, { done: false, shown: false, pressed: false, out: true, fileName: '' });
      if (rec.status) settle(rec, 'manual');
    }
    return u.done;
  }

  /** The site has this very file already ("Jordan_Testwell_Resume.pdf, uploaded Dec 2"): LinkedIn and Indeed keep the last one, and select it. */
  function alreadyThere(rec, fileName) {
    const { el } = rec.field, box = C.closest(el, '[role="dialog"], dialog, form, fieldset, main') ?? document.body;
    return !!fileName && C.textIn(box, { max: 20000 }).includes(fileName);
  }
  /** Is this file named anywhere in the page, seen or unseen? */
  const mentions = (fileName) => !!fileName && (document.body.textContent.includes(fileName) || C.textIn(document.body, { max: 40000 }).includes(fileName));
  const YOURS_AGAIN = 'The page was loaded again and doesn’t show your file. Attach it once more if it is missing.';
  /** The saved resume goes in once. It never takes the place of a file of the applicant, or of one they took out. */
  async function fillUpload(rec) {
    const { plan, upload } = rec, key = boxOf(rec), no = state.refused.get(key);
    if (no) { Object.assign(upload, { done: false, problem: no }); return settle(rec, 'failed', { why: no }); }
    if (isAttached(rec)) { emit('uploads-changed', {}); return settle(rec, 'skipped-user'); }
    if (upload.out || plan.key !== 'documents.resume' || plan.status !== 'answer') return settle(rec, 'manual');
    const { fileName } = plan.answer.file;
    if (alreadyThere(rec, fileName)) { Object.assign(upload, { done: true, fileName }); emit('uploads-changed', {}); return settle(rec, 'skipped-user'); }
    if (state.settings.resumeMode !== 'auto') return settle(rec, 'manual');
    // The page was loaded again, and shows no file. Ours goes in once more, but not for ever: some sites load the page again after every file.
    const twice = Memory.has('sent', key);
    if (Memory.has('sent', `${key}*`) || (twice && Memory.has('sent', `${key}+`))) { upload.note = YOURS_AGAIN; return settle(rec, 'manual'); }
    const file = await savedFile('resume');
    if (!file) return settle(rec, 'failed', { why: 'Your saved resume can’t be read. Upload it again in your profile.' });
    if (isAttached(rec)) return settle(rec, 'skipped-user'); // the applicant was faster
    noteEmpty(rec);
    const before = C.complaintOf(rec.field), notices = C.notices(), out = await working(rec, async () => { if (rec.field.opener) await calm(); return Filler.fill(rec.field, { ...plan, answer: { ...plan.answer, file } }); });
    if (isUndone(out.status)) return out.status;
    if (out.status === 'filled') { state.resumeAt = now(); Memory.add('sent', twice ? `${key}+` : key); Object.assign(upload, { done: true, fileName, problem: '' }); emit('uploads-changed', {}); watchUpload(rec, before, notices); }
    return settle(rec, out.status, { why: out.why ?? '' });
  }
  /**
   * A page that was built anew (scripts that arrive late) has lost the file as well: then the names typed before
   * are gone, and nothing on the page mentions it.
   */
  function fileWasLost(rec) {
    if (rec.status !== 'filled' || rec.lost || !rec.upload?.done || rec.field.el === rec.usedEl || rec.field.el.files?.length) return false;
    const wiped = connected().filter((r) => r.field.kind === 'text' && r.status === 'filled' && !r.edited && r.field.el !== r.usedEl && !C.read(r.field));
    if (wiped.length < 2 || mentions(rec.upload.fileName)) return false;
    rec.lost = true; // once
    rec.upload.done = false;
    Memory.remove('sent', boxOf(rec));
    return true;
  }
  /** "Clear form" took the files as well, unless the page still names them. */
  function forgetFiles() {
    for (const rec of connected()) {
      if (rec.field.kind !== 'file' || !(rec.upload?.done || rec.upload?.out) || rec.field.el.files?.length || mentions(rec.upload.fileName)) continue;
      Object.assign(rec.upload, { done: false, shown: false, out: false, fileName: '' });
      Object.assign(rec, { status: 'manual', held: true });
      Memory.remove('sent', boxOf(rec), `${boxOf(rec)}+`, `${boxOf(rec)}*`);
      emit('uploads-changed', {});
    }
  }

  const OF_A_FILE = /\b(?:files?|upload\w*|attach\w*|resume|cv|size|format|type|[km]b|pdf|docx?|datei\w*|größe|fichier|taille|archivo|tamaño|bestand|allegat\w*|arquivo)\b/i;
  /**
   * Sites answer an upload seconds later, next to the box or in a corner of the page: "Failed to upload file".
   * Then nothing is attached, and nothing is sent again.
   */
  function watchUpload(rec, before = '', notices = C.notices()) {
    const { ident, nth, upload: { fileName } } = rec, key = boxOf(rec), t0 = now();
    const look = () => {
      const live = rec.field.el.isConnected ? rec : connected().find((r) => r.ident === ident && r.nth === nth); // uploaders draw a new box after every file
      if (!live?.upload || state.refused.has(key)) return;
      if (live.upload.done && !isAttached(live)) emit('uploads-changed', {}); // also notes that the page shows it now
      if (live.upload.fileName !== fileName) return;
      let said = C.complaintOf(live.field);
      if (!said || said === before || !(C.saysNo(said) || said.includes(fileName))) said = now() - t0 > 12000 || fileShown(live) ? '' : C.notices().find((t) => !notices.includes(t) && C.saysNo(t) && OF_A_FILE.test(t)) ?? '';
      if (!said) return;
      const problem = C.saysNo(said.replaceAll(fileName, ' ')) ? said.slice(0, 200) : 'The site marks this file as not accepted';
      state.refused.set(key, problem);
      Object.assign(live.upload, { done: false, problem });
      settle(live, 'failed', { why: problem });
      emit('uploads-changed', {});
    };
    [250, 700, 1500, 3000, 6000, 10000, 20000].forEach((ms) => setTimeout(look, ms));
  }

  /** A file goes in: one of the applicant (chosen, or dropped on the page), or ours. */
  function onFile(e) {
    const el = targetOf(e), file = e.type === 'drop' ? e.dataTransfer?.files?.[0] : el.type === 'file' ? el.files?.[0] : null;
    if (!file) return;
    const theirs = isTheirs(e), boxes = connected().filter((r) => r.field.kind === 'file');
    const rec = boxes.find((r) => r.field.el === el) ?? (e.type !== 'drop' ? null : boxes.find((r) => C.contains(C.areaOf(r.field), el)) ?? (boxes.length === 1 ? boxes[0] : null));
    if (!rec) { if (theirs) given.push({ ref: new WeakRef(el), name: file.name }); return; }
    trackUpload(rec);
    noteEmpty(rec);
    Object.assign(rec.upload, { done: true, fileName: file.name, problem: '', out: false, pressed: false });
    emit('uploads-changed', {});
    if (!theirs) return;
    const key = boxOf(rec);
    Memory.add('sent', `${key}*`);
    state.refused.delete(key);
    setTimeout(watchUpload, 0, rec, C.complaintOf(rec.field), C.notices());
    state.resumeAt = now(); // the site reads the new file and may write over what is filled
    checkLater();
  }

  /** Attach a file the applicant chose, or the saved resume ('saved'), to an upload box. */
  async function attachToUpload(id, file) {
    const rec = connected().find((r) => r.upload?.id === id);
    if (!rec?.upload.isFile) return false;
    const given = file === 'saved' ? await savedFile('resume') : file, before = C.complaintOf(rec.field), notices = C.notices(), key = boxOf(rec);
    if (!given) return false;
    noteEmpty(rec);
    const out = await working(rec, async () => { if (rec.field.opener) { Hands.lend(); return { status: await C.attachThrough(rec.field, given) }; } C.attach(rec.field.el, given); return { status: 'filled' }; }), ok = out.status === 'filled';
    state.refused.delete(key);
    Object.assign(rec.upload, ok ? { done: true, fileName: given.name, problem: '', out: false, shown: false, pressed: false } : { problem: 'Please use the button on the page' });
    if (ok) { Memory.add('sent', file === 'saved' ? key : `${key}*`); watchUpload(rec, before, notices); }
    emit('uploads-changed', {});
    return ok;
  }

  /** Every upload place. `pending`: it waits for the applicant; an optional cover letter does so only for people who write each one themselves. */
  function getUploads() {
    const here = connected().filter((r) => r.upload), isSameFile = (r) => here.some((h) => h.upload.isFile && h.upload.kind === r.upload.kind && isAttached(h) && (h.upload.fileName === r.upload.fileName || h.field.el.files?.[0]?.name === r.upload.fileName)); // the box was drawn anew with the file in it
    return [...here, ...state.gone.filter((r) => r.upload?.done && r.page === pageKey() && !isSameFile(r))].filter((r) => r.upload).map((r) => {
      const there = r.field.el.isConnected, done = !there ? r.upload.done : r.upload.isFile ? isAttached(r) : !!C.read(r.field), u = r.upload;
      return { ...u, rid: r.id, there, done, pending: !done && (u.required || u.kind === 'resume' || (u.kind === 'coverLetter' && state.settings?.coverLetterMode === 'manual')) };
    });
  }

  // ── Highlights ──────────────────────────────────────────────────────────

  function ensureStyles() {
    if (document.getElementById('hasanify-style')) return;
    const style = document.createElement('style');
    style.id = 'hasanify-style';
    style.textContent = `
      [data-hasanify="filled"] { box-shadow: 0 0 0 2px rgba(62,107,72,.6) !important; transition: box-shadow .2s; }
      [data-hasanify="differs"] { box-shadow: 0 0 0 2px rgba(58,95,140,.55) !important; }
      [data-hasanify="no-option"], [data-hasanify="failed"] { box-shadow: 0 0 0 2px rgba(169,68,42,.6) !important; }
      [data-hasanify="review"] { box-shadow: 0 0 0 2px rgba(154,98,0,.85), 0 0 0 5px rgba(154,98,0,.14) !important; background-color: rgba(245,235,210,.45) !important; }
      @keyframes hasanify-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(169,68,42,0) } 40% { box-shadow: 0 0 0 5px rgba(169,68,42,.35) } }
      .hasanify-pulse { animation: hasanify-pulse .9s ease-in-out 2 !important; border-radius: 6px; }
    `;
    (document.head ?? document.documentElement).appendChild(style);
  }
  /** The part of a question that is outlined and scrolled to. */
  const outlineOf = (rec) => (rec.box?.isConnected ? rec.box : rec.field.kind === 'date' ? rec.field.container ?? rec.field.el : rec.field.el);
  function mark(rec, status) {
    if (!state.settings?.highlightFields) return;
    const el = outlineOf(rec);
    if (el?.isConnected && C.visible(el)) el.setAttribute('data-hasanify', status);
  }
  const unmark = (rec) => outlineOf(rec)?.removeAttribute?.('data-hasanify');
  function focusTarget(rec) {
    const el = outlineOf(rec);
    return C.visible(el) ? el : rec.field.el.labels?.[0] ?? C.parentOf(el) ?? el;
  }

  function pulse(el) {
    el.classList.remove('hasanify-pulse');
    void el.offsetWidth; // restarts the animation
    el.classList.add('hasanify-pulse');
    setTimeout(() => el.classList.remove('hasanify-pulse'), 2000);
  }
  /** Bring a question into view, with the cursor in it. */
  const WRITES = 'input:not([type="hidden"]), textarea, select, button, [contenteditable=""], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
  function reveal(rid) {
    const rec = connected().find((r) => r.id === rid) ?? connected().findLast((r) => r.words.section === String(rid).split(':')[1]), el = rec && focusTarget(rec);
    if (!el) return false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    pulse(el);
    (el.matches(WRITES) ? el : el.querySelector(WRITES))?.focus({ preventScroll: true });
    return true;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 7. AI (opt-in): what the rules couldn't resolve
  // ═════════════════════════════════════════════════════════════════════════
  //
  // Questions nobody here understood, and lists without a fitting choice, go to the applicant's own AI (shared/ai.js, in
  // the worker: the key never reaches a page). Nothing waits for it: the run ends, the next step comes, the form can be
  // sent. What it answers is filled in by a later run like an answer from the profile, into an empty box only, and is
  // marked "please check".
  //
  // What only the applicant can answer never goes there (shared/ai-rules.js), nor what is missing in the profile, nor what
  // is no part of the application: a menu, a search, job alerts, a chat.

  const AI_KINDS = new Set(['select', 'radio', 'checkbox-group', 'combobox', 'listbox', 'text']);
  /** When the profile's own answer isn't among the choices, the nearest one is wrong: another state, another school, another job title. */
  const TO_THE_LETTER = /^(?:address|personal|links|diversity|workAuth|military|documents|certification|language)\.|^education\.(?:school|schoolType|gpa)$|^experience\.(?:company|title)$|^prefs\.(?:source$|\w*salary)/i;
  /** Not understood, or not to be found among the choices. Never what the profile has no answer for: an AI would make it up. */
  const isPuzzling = ({ status, plan }) => status === 'unmatched' || (status === 'no-option' && !TO_THE_LETTER.test(plan.key ?? '')) || (status === 'left' && (plan.reason === 'unclear' || plan.reason === 'several questions'));

  const levelOf = (h) => Number(/^h([1-6])$/.exec(h.localName)?.[1] ?? h.getAttribute('aria-level')) || (h.localName === 'legend' ? 7 : 2);
  const WHOLE = 'form, main, dialog, body, [role="dialog"], [role="main"], [role="form"]';
  /** The headings this question stands under, the nearest first: "Level" means nothing without the "Java" over it. */
  function headsOver({ area }, own) {
    const out = [];
    let level = 9;
    const take = (text, l) => { if (l < level && text && text.length <= 200 && norm(text) !== own) { out.push(text); level = l; } };
    const heads = (node) => [...(node.matches(HEADINGS) ? [node] : []), ...C.collect(HEADINGS, node)].filter(C.rendered).reverse();
    for (const h of heads(area)) take(C.wordsOf(h), levelOf(h));
    for (let n = area, i = 0; n && i < 8 && out.length < 2 && !n.matches(WHOLE); n = C.parentOf(n), i++) {
      for (let k = n.previousElementSibling; k; k = k.previousElementSibling) if (!C.questionsIn(k)) for (const h of heads(k)) take(C.wordsOf(h), levelOf(h));
      if (C.parentOf(n)?.matches('[role="group"], [role="region"], fieldset, section')) take(C.oneLine(C.parentOf(n).getAttribute('aria-label')), 8);
    }
    return out.slice(0, 2);
  }
  const NOT_SAID = 'button, [role="button"], [role="alert"], [role="status"], [role="tooltip"], [role="listbox"], [role="option"], [aria-live], [class*="error" i], [class*="invalid" i]';
  /** What the page says about this question besides its label. */
  function wordsAround(rec) {
    const { field, words: w, area, box } = rec, label = labelOf(rec), heads = headsOver(rec, norm(label)), isList = field.kind === 'combobox' || field.kind === 'listbox';
    const inside = C.textIn(area, { max: 1500, without: (n) => n.matches(NOT_SAID) || (isList && n === box) || C.isChoice(field, n) });
    const known = new Set([label, w.placeholder, ...heads, ...(w.options ?? [])].map(norm)), lines = new Map([w.above, inside, w.hint].join('\n').split('\n').map(C.oneLine).map((t) => [norm(t), t]));
    return { heading: heads.reverse().join(' › '), help: [...lines].filter(([n, t]) => n && !known.has(n) && !C.NOISE.test(t)).map(([, t]) => t).join('\n') };
  }
  /** A question as it is asked: with other words over it or other choices it is another one. */
  const askOf = (rec) => [rec.ident, ...headsOver(rec, norm(labelOf(rec))), ...(rec.words.options ?? [])].join('|');

  const SITE_PARTS = 'header, footer, nav, search, [role="banner"], [role="contentinfo"], [role="navigation"], [role="search"]';
  const NAMES_THEM = /^personal\.(?:firstName|lastName|fullName)$|^documents\.resume$/;
  const formOf = (el) => el.form ?? C.closest(el, 'form, [role="form"], [role="dialog"], dialog');
  /** Does this question belong to the application? It stands with the box for the name or the resume (`home`), where the page has one. */
  function inApplication({ field: { el } }, home) {
    const part = C.closest(el, SITE_PARTS), form = formOf(el);
    if (part && !home.some((h) => C.contains(part, h))) return false;
    if (!home.length || (form && home.some((h) => formOf(h) === form))) return true;
    if (form && C.buttons(form).some(C.visible)) return false; // another form of the page
    let block = C.parentOf(el);
    while (block && !home.some((h) => C.contains(block, h))) block = C.parentOf(block);
    return !!block && block !== document.body && !C.collect(SITE_PARTS, block).length;
  }

  /** The questions for the AI, with all their words. Some lists have to be opened for their choices: that is done before the run ends, and only when somebody will answer. */
  async function gatherForAi(pressed) {
    if (!state.settings?.aiAssist) return [];
    const home = connected().filter((r) => NAMES_THEM.test(r.plan?.key ?? '')).map((r) => r.field.el);
    const open = state.current.filter((rec) => {
      const { field, words: w } = rec;
      if (!isPuzzling(rec) || rec.asking || rec.edited || rec.held || w.section || !AI_KINDS.has(field.kind) || (field.kind === 'text' && !/^(?:text|number|)$/.test(w.type)) || !field.el.isConnected || !isEmpty(rec) || !isLearnable(rec) || wasSent(rec)) return false;
      const ask = askOf(rec);
      if (rec.asked === ask) return false; // once is enough, also when it has no answer
      rec.asked = ask;
      rec.around = wordsAround(rec);
      return inApplication(rec, home) && !Rules.refuses({ ...w, options: w.options ?? rec.choices, above: `${rec.around.heading}\n${rec.around.help}` }, { unasked: true });
    });
    if (!open.length) return [];
    const ready = await send({ type: 'hasanify:aiReady', page: location.href, pressed }).catch(() => null), items = [];
    if (!ready?.ok) { sayOfAi(ready?.error, open); return []; }
    for (const rec of open) {
      const { field, words: w } = rec, choices = field.kind === 'text' ? [] : await readOptions(rec);
      if (state.halt || state.turned) return [];
      if (!choices) { rec.asked = ''; continue; }
      if (field.kind !== 'text' && !choices.length) continue;
      const several = field.kind === 'checkbox-group' || (field.kind !== 'text' && field.kind !== 'radio' && (SEVERAL.test(labelOf(rec)) || Filler.takesMany(field)));
      items.push({ rec, id: items.length, question: labelOf(rec), ...rec.around, placeholder: w.placeholder, kind: field.kind, type: w.type, choices, several, longest: Math.max(0, field.el.maxLength ?? 0) });
    }
    if (open.some((rec) => !rec.asked)) goOnLater();
    return items;
  }

  async function askAi(items) {
    const asker = pageId, page = location.href, { title, company } = Page.info(), job = { ...Page.job(), title, company };
    for (const { rec } of items) rec.asking = true;
    emit('learning-changed', {});
    let failed = false;
    for (let i = 0; i < items.length; i += CONFIG.AI_MAX_BATCH) {
      const batch = items.slice(i, i + CONFIG.AI_MAX_BATCH), records = batch.map((q) => q.rec);
      const res = failed ? null : await send({ type: 'hasanify:aiResolve', page, job, language: document.documentElement.lang, items: batch.map(({ rec, ...q }) => q) }).catch(() => null);
      if (pageId !== asker) return; // another job by now
      for (const rec of records) rec.asking = false;
      for (const { id, answer } of res?.answers ?? []) takeAnswer(batch.find((q) => q.id === id), answer);
      if (!failed) sayOfAi(res?.ok ? res.notice : res?.error, res?.ok ? records : items.slice(i).map((q) => q.rec));
      failed ||= !res?.ok;
      recordMissed(records.filter((rec) => !rec.ai));
      if (state.armed && records.some(hasNews)) runAutofill();
      emit('learning-changed', {});
    }
  }
  /** Only what the form itself offers. */
  function takeAnswer(item, answer) {
    const picks = [answer].flat(), { rec, choices = [] } = item ?? {};
    if (!rec || !picks.length || rec.edited || (choices.length && !picks.every((p) => choices.includes(p)))) return;
    const said = O.make.text(picks), plan = { status: 'answer', key: `ai:${questionKey(item.question)}`, answer: picks.length > 1 ? { ...said, items: picks.map((p) => O.make.text(p)) } : said, review: 'AI suggestion — please check', how: 'ai' };
    Object.assign(rec, { ai: { ask: rec.asked, instead: rec.status === 'no-option' ? rec.plan.key : '', plan }, again: true, retries: 0 });
  }
  /** An answer that has come and isn't filled in yet. */
  const hasNews = (rec) => !!rec.ai && !rec.edited && !rec.held && (WAITING.has(rec.status) || (rec.status === 'no-option' && rec.again)) && think(rec) === rec.ai.plan;

  function sayOfAi(words, about) { state.aiNotice = words ?? ''; state.aiAbout = words ? about : []; }
  /** For the assistant: what the AI is doing, or what went wrong as long as one of its questions still waits. */
  function aiNotice() {
    const asked = connected().filter((r) => r.asking).length;
    if (asked) return `Working on ${asked} more question${asked === 1 ? '' : 's'}…`;
    return state.aiAbout.some((r) => isLive(r) && r.field.el.isConnected && !r.edited && isEmpty(r)) ? state.aiNotice : '';
  }

  /** The choices of any control. Lists drawn by the page are opened briefly and closed again. null: not now, the applicant is using the page */
  async function readOptions(rec) {
    const ready = C.optionsOf(rec.field);
    const clean = (list) => [...new Set(list.map((o) => C.oneLine(o.text)).filter((t) => t && !O.isPlaceholder({ text: t })))];
    if (ready) return clean(ready);
    if (!Hands.quiet()) return null;
    const seen = await working(rec, async () => {
      await calm();
      const menu = C.openMenu(rec.field);
      try { const opened = await menu.open(); return opened?.rows.length ? clean(await menu.everything(250)) : []; } finally { await menu.close({ clear: true }); }
    });
    return Array.isArray(seen) ? seen : isUndone(seen.status) ? null : [];
  }

  // ── For the chat in the side panel ──────────────────────────────────────

  /** Not read for the chat: menus, and whatever shows what was typed or chosen. */
  const UNREAD = 'nav, footer, [role="navigation"], [role="contentinfo"], [role="search"], [role="textbox"], [role="combobox"], [role="listbox"], [role="option"], [role="menu"], [aria-haspopup="listbox"], [data-hasanify-ignore]';
  function pageText(list) {
    const answers = new Set(list.flatMap(({ field, box }) => [field.rich, ...(DRAWN.has(field.kind) || C.isTagBox(field) ? [field.el, box] : [])]));
    return Page.text((n) => answers.has(n) || n.matches(UNREAD) || n.isContentEditable);
  }
  const JOB_PART = /^(?:(?:key |your |main |core )?(?:responsibilities|requirements|qualifications|duties|tasks|benefits|perks)\b|what (?:you|we)\b|about (?:the|this|your) (?:role|job|position|team)\b|who (?:you|we) are|nice to have|(?:minimum|preferred|basic|required|desired) (?:qualifications|requirements|skills|experience)|job (?:description|summary)|how to apply|(?:deine|ihre) (?:aufgaben|qualifikation)|(?:dein|ihr|votre) profil|(?:vos|tes) missions|wir bieten|responsabilidades|requisitos|funciones)/;
  /** Is this page about a job? Any other one is only read when the applicant says so: it may be their mail. */
  function isAboutJob(list) {
    if (isKnownAts() || Page.posting()) return true;
    const address = norm(`${location.hostname} ${location.pathname}`);
    if (OF_A_JOB.test(address) || /\b(?:viewjob|openings?|opportunit(?:y|ies))\b/.test(address)) {
      if (Page.info().ats || new Set([...document.querySelectorAll('h1, h2, h3, h4, [role="heading"], strong, b')].map((h) => norm(h.textContent)).filter((t) => JOB_PART.test(t))).size > 1) return true;
    }
    return list.length > 0 && OF_A_JOB.test(`${address} ${saidAbove(list)}`) && judgePage(list) === 'application';
  }
  /** The question the applicant clicked last: its words, never what stands in the box. null: none, or none of an application */
  function clickedQuestion() {
    const el = state.lastFocused?.el, rec = el?.isConnected ? recordAt(el) : null;
    if (!rec || ![...C.elementsOf(rec.field), rec.box, rec.field.rich].some((n) => n && C.contains(n, el))) return null;
    const { field, words: w } = rec, choices = w.options ?? rec.choices ?? [], around = wordsAround(rec), label = labelOf(rec);
    const refused = Rules.refuses({ ...w, options: choices, above: `${around.heading}\n${around.help}` });
    if (!label || refused === 'technical') return null;
    return refused ? { label, refused } : { label, ...around, placeholder: w.placeholder, choices, several: field.kind === 'checkbox-group' || SEVERAL.test(label), longest: Math.max(0, field.el.maxLength ?? 0) };
  }
  /** What this page is about. `read`: its words as well, without anything typed or chosen */
  async function forChat({ read = false } = {}) {
    if (C.scan().length) await ready().catch(() => {});
    const list = state.profile ? survey() : [], { title, company, url } = Page.info(), about = { title, company, url, job: isAboutJob(list), form: list.some((r) => r.plan.reason !== 'technical'), asked: clickedQuestion() };
    if (!read) return about;
    const questions = list.filter((r) => Rules.refuses({ ...r.words, options: r.words.options ?? null }) !== 'technical').map(labelOf);
    return { ...about, questions: [...new Set(questions)].slice(0, 100), text: pageText(list) };
  }

  /** Remember which employer this application is for (for the wrong-company check on later ones). */
  let notedCompany = '';
  function noteCompany() {
    const { company } = Page.info();
    if (!company || company === notedCompany || !isName(company)) return;
    notedCompany = company;
    tell({ type: 'hasanify:noteCompany', company });
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 8. Check before submit
  // ═════════════════════════════════════════════════════════════════════════
  //
  // When the applicant presses the FINAL submit button of a form Hasanify worked
  // on: required questions still empty, answers it wasn't sure about and nobody
  // checked, and texts or files that name another employer. If anything turns
  // up, the submit is held and the assistant asks "Fix" or "Submit anyway".

  /** "Done" ends a survey, and closes a calendar: only a form's own submit button counts there. */
  const sends = (btn) => !!btn && !isOurs(btn) && (Page.saysSubmit(sayOf(btn)) || (/^done$/i.test(sayOf(btn)) && btn.type === 'submit' && !!btn.form));
  /** "Apply to job" above the questions, while a button below them sends them: it only leads down to the form. */
  function leadsDown(btn) {
    if (!Page.saysApply(sayOf(btn))) return false;
    const boxes = connected().map((r) => r.field.el), all = C.collect('*'), at = all.indexOf(btn), first = all.findIndex((n) => boxes.includes(n));
    if (at < 0 || at > first || (btn.form && boxes.some((el) => el.form === btn.form))) return false;
    return all.slice(first).some((b) => b.matches('button, [role="button"], a, input[type="submit"]') && (sends(b) || GO_ON.test(sayOf(b))) && C.visible(b));
  }

  const ONLY_SENDS = /^\P{L}*(?:send|(?:ab)?senden|envoyer|enviar|invia|verstuur|versturen|verzenden|skicka)\P{L}*$/iu;
  // "Message to the hiring manager" is a question of a form.
  const MESSAGE = /(?<!\p{L})(?:messages?|reply|ask (?:a|me|us)|nachricht|antworten?|réponse|mensaje|respuesta|mensagem|resposta|messaggio|risposta|bericht|antwoord)(?!\p{L}| (?:to|for|an|für|à|aux?|pour|al?|para|per|aan|voor)(?!\p{L}))/iu;
  /** "Send" beside the box of a chat: what goes out is a message, no application. */
  function isChat(btn) {
    const calls = (el) => ['aria-label', 'title', 'placeholder'].map((name) => el.getAttribute(name) ?? '').join('. ');
    if (MESSAGE.test(calls(btn))) return true;
    if (!ONLY_SENDS.test(sayOf(btn))) return false;
    const boxes = (root) => C.collect('textarea, input:not([type]), input[type="text"], [contenteditable="true"]', root).filter(C.visible);
    let near = C.parentOf(btn);
    for (let i = 0; near && i < 4 && !boxes(near).length; i++) near = C.parentOf(near);
    const [box, second] = near ? boxes(near) : [], form = btn.closest('form') ?? near;
    return !!box && !second && MESSAGE.test(calls(box)) && !connected().some((r) => C.contains(form, r.field.el) && !C.elementsOf(r.field).includes(box));
  }
  const isFinalSubmit = (btn) => sends(btn) && !isChat(btn) && !leadsDown(btn);

  function uploadLooksDone(rec) {
    const u = trackUpload(rec);
    if (isAttached(rec) || u.problem || u.out) return u.done;
    // The name may stand further away than what belongs to this question alone.
    const box = rec.field.el.closest('[class*="upload" i], [class*="drop" i], [data-automation-id*="file"], fieldset, .field, li') ?? C.parentOf(rec.field.el);
    return !!box && !!fileNamedIn(box);
  }

  /** Words that make no name by themselves: of an address (older versions took them for an employer), of a kind of work, of any sentence. */
  const ORDINARY = new RegExp(`^(?:${[
    'embed|jobs?|careers?|apply|applications?|boards?|search|posts?|postings?|positions?|openings?|view|public|candidates?|home|main|external|internal|recruiting|recruitment|talent|company|welcome|login|en|us',
    'machine|learning|data|science|analy(?:tics|sts?|sis)|ai|software|hardware|engineer(?:s|ing)?|develop(?:ers?|ment)|design(?:ers?)?|products?|projects?|programs?|manage(?:rs?|ment)|business|sales|marketing|customers?|clients?|services?|support|success|human|resources|people|financ(?:e|ial)|accounting',
    'operations|administrat(?:ion|ive)|office|legal|security|information|technolog(?:y|ies)|research|education|teach(?:ers?|ing)|training|health|healthcare|care|medical|nurs(?:es?|ing)|retail|warehouse|logistics|supply|chain|manufacturing|construction|hospitality|food|communications?|media|social|digital|cloud|web|it|hr',
    'skilled|trades|full|part|time|remote|hourly|interns?|internships?|students?|graduates?|professionals?|leadership|executive|corporate|senior|junior|lead|head|assistants?|associates?|specialists?|coordinators?|directors?|officers?|consult(?:ants?|ing)|technicians?|drivers?|team|work|working|experience|skills?|years?|passion',
    'vertrieb|verkauf|pflege|kundenservice|verwaltung|buchhaltung|ausbildung|stellen(?:angebote)?|karriere|emplois?|empleos?|vacatures',
    'an?|and|or|the|i|am|is|are|we|you|he|she|they|it|this|that|these|those|my|our|your|their|in|on|at|of|to|for|from|with|by|as|but|not?|yes|all|also|more|most|new|other|one|indeed|however|here|there|now|who|what|why|how|when|where',
    'und|oder|der|die|das|ich|bin|wir|ist|mit|fur|et|ou|les?|la|des?|je|suis|nous|avec|pour|y|el|los|las|yo|soy|con|para|e|il|io|sono|per|het|een|ik|ben|van|met|voor',
  ].join('|')})$`);
  /** Can an employer be called this? "Machine Learning Jobs" is the title of a page, "Austin" a place. */
  const isName = (c) => Places.fold(c).split(' ').some((w) => !ORDINARY.test(w)) && !Places.find(c).some((p) => p.key === Places.fold(c));
  const standsIn = (names) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.map((c) => c.trim().split(/\s+/).map(O.escapeRx).join('\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  const AS_A_NAME = /^(?!\p{Ll})(?!.*\s\p{Ll}{4})/su; // "Bank of America", not "Blue apron"
  /** The name of another employer in this text, as a name: "Embed" is one, "to embed charts" is not. */
  function otherCompanyIn(text, { anyCase = false } = {}) {
    const { company, title } = Page.info(), current = norm(company), holds = (a, b) => ` ${a} `.includes(` ${b} `);
    const { personal = {}, experience = [], education = [], skills = {} } = state.profile ?? {};
    const own = [...experience.map((e) => norm(e.company)), ...education.map((e) => norm(e.school))].filter(Boolean);
    // What they are called and what they can do is about themselves, whoever else has that name.
    const theirs = [personal.firstName, personal.middleName, personal.lastName, personal.preferredName, ...(skills.technical ?? []), ...(skills.certifications ?? [])].filter((w) => norm(w)).sort((a, b) => b.length - a.length);
    const rest = theirs.length ? text.replace(standsIn(theirs), ' ') : text;
    for (const c of state.companies) {
      const n = norm(c);
      if (n.length < 3 || (current && (current.includes(n) || n.includes(current))) || holds(norm(title), n) || own.some((o) => holds(o, n) || holds(n, o))) continue;
      if ([...rest.matchAll(standsIn([c]))].some(([said]) => anyCase || said === c || AS_A_NAME.test(said)) && isName(c)) return c;
    }
    return null;
  }

  /** An answer that wasn't checked is named before the form is sent, also on a later step or after another page has come. */
  function flag(rec, on) {
    const known = rec.review === 'Not picked from the list' && /^(?:experience|education)\./.test(rec.plan?.key ?? ''); // most employers are on no list
    const item = on && !known ? `${labelOf(rec) || 'Unlabeled field'}\n${rec.review}` : '';
    if (item === (rec.flagged ?? '')) return;
    if (rec.flagged) Memory.remove('unsure', rec.flagged);
    if (item) Memory.add('unsure', item);
    rec.flagged = item;
  }
  function collectSubmitIssues(scope) {
    const issues = [], list = survey(), here = new Set(list.map((rec) => rec.flagged));
    for (const rec of list) {
      if (scope && scope !== document && !C.contains(scope, rec.field.el)) continue;
      const label = labelOf(rec) || 'Unlabeled field', rid = rec.id;
      if (rec.field.kind === 'file') {
        if (rec.words.required && !rec.field.el.files?.length && !uploadLooksDone(rec)) issues.push({ kind: 'required', label, detail: rec.upload?.problem || '', rid });
        const name = rec.field.el.files?.[0]?.name ?? rec.upload?.fileName ?? '';
        const other = name && otherCompanyIn(name.replace(/[_.-]+/g, ' '), { anyCase: true });
        if (other) issues.push({ kind: 'company', label, detail: `File “${name}” looks like it was made for ${other}`, rid });
        continue;
      }
      const value = C.read(rec.field);
      if (isSpare(rec)) continue;
      if (rec.words.required && !value) { if (!C.looksChosen(rec.field) && !(rec.edited && C.isSilent(rec.field))) issues.push({ kind: 'required', label, rid }); continue; }
      if (rec.review && !rec.reviewed && !rec.edited) issues.push({ kind: 'review', label, detail: rec.status === 'filled' ? rec.review : `${rec.review}: “${value.slice(0, 80)}”`, rid });
      if (rec.field.kind === 'text' || rec.field.kind === 'textarea') {
        if (/\{company\}/i.test(value)) issues.push({ kind: 'company', label, detail: 'Still contains the {company} placeholder', rid });
        else if (value.length >= 12 && !/^experience\./.test(rec.plan.key ?? '')) {
          const other = otherCompanyIn(value);
          if (other) issues.push({ kind: 'company', label, detail: `Mentions ${other} — this application is for ${Page.info().company || 'another company'}`, rid });
        }
      }
    }
    for (const { rid, label, reason } of entryNotes()) if (!String(rid).endsWith(':full')) issues.push({ kind: 'review', label, detail: reason, rid });
    for (const item of Memory.all('unsure')) if (!here.has(item)) issues.push({ kind: 'review', label: item.split('\n')[0], detail: 'On an earlier step: Hasanify wasn’t sure. Go back to check it.', rid: item });
    const order = { required: 0, company: 1, review: 2 };
    return issues.sort((a, b) => order[a.kind] - order[b.kind]);
  }

  let presubmitUI = false; // the assistant sets this when it can show the check
  let held = null;         // the submit that waits for the applicant's answer: { nr, type, form, btn, words }
  let checks = 0;
  /** Runs before the page's own handlers. */
  function onPossibleSubmit(e) {
    if (!isAlive()) { retire(); return; }
    const worked = !!(state.lastStats || state.filling) && state.records.size > 0 && (connected().length || survey().length) > 0;
    if (!worked && !state.applying) return; // only on forms Hasanify worked on, and on what follows them
    const bypass = Date.now() < state.submitBypassUntil; // "Submit anyway": our own click isn't trusted
    if (!bypass && (!e.isTrusted || C.isActing() || (state.busy && !Hands.since(now() - 1500)))) return; // ours, while an answer is filled in
    let btn = null, form = null;
    if (e.type === 'click') {
      btn = C.buttonOf(e);
      if (!btn || isOurs(btn)) return;
      form = btn.form ?? btn.closest('form');
      if (!isFinalSubmit(btn) || (!worked && !sumsUp(btn, form))) { if (state.applying) awaitThanks({ here: true }); return; }
    } else {
      form = e.target;
      btn = e.submitter;
      const theirs = now() - lastPress.at < 2000;
      if (theirs && lastPress.ends) harvestAnswers({ sent: true }); // Enter leaves the cursor in the box
      if (!bypass && !(theirs && (Page.saysSubmit(lastPress.says) || (btn && !lastPress.question)))) return; // a script of the page sent it: to keep a draft, as a rule
      if (btn ? !isFinalSubmit(btn) : ![...form.querySelectorAll('button, input[type="submit"]')].some(isFinalSubmit)) return;
      if (!connected().some((r) => C.contains(form, r.field.el))) return; // another form on the page
    }
    let issues = [];
    try { if (!bypass && worked && state.settings?.preSubmitCheck) issues = collectSubmitIssues(form ?? document); } catch (err) { log('submit check failed', err); }
    if (!issues.length) { letGo(); logSubmitted(form); return; }

    e.preventDefault();
    e.stopImmediatePropagation();
    held = { nr: ++checks, type: e.type, form, btn, words: btn ? norm(sayOf(btn)) : '' };
    askAbout(issues);
  }

  /** The applicant decides about the held submit. While a run is going on the answer is still changing: asked again when it has ended. */
  function askAbout(issues, again = false) {
    if (presubmitUI) emit('presubmit', { nr: held.nr, issues, again, filling: state.filling }); else if (!state.filling) askPlainly(issues);
  }
  /** No assistant that can be seen: a plain question still prevents the mistake. */
  function askPlainly(issues) {
    const lines = issues.slice(0, 8).map((i) => `• ${i.label}${i.detail ? ` — ${i.detail}` : i.kind === 'required' ? ' — required, empty' : ''}`), at = now();
    const yes = confirm(lines.length ? `Hasanify: before you submit\n\n${lines.join('\n')}\n\nSubmit anyway?` : 'Hasanify: everything is answered now. Submit?');
    // "No" within a moment comes from the browser: a frame that may not ask, or a page that was told to stop asking. Then the press counts, or it would be held back for ever.
    if (yes || now() - at < 5) submitAnyway(); else held = null;
  }
  let heldTimer = 0;
  /** What the check says after the run, or after something the applicant did about it. */
  function checkHeld() {
    clearTimeout(heldTimer);
    if (!held || state.filling) return;
    if (!buttonOf(held)) { letGo(); return; } // another step by now
    try { askAbout(collectSubmitIssues(held.form?.isConnected ? held.form : document), true); } catch (err) { log('submit check failed', err); }
  }
  const checkHeldSoon = () => { clearTimeout(heldTimer); heldTimer = setTimeout(checkHeld, 400); };
  /** Answered, or no longer to be answered. An answer can take a while to get into a frame, and Submit may have been pressed again by then: that one (`nr`) stays. */
  function letGo(nr = held?.nr) { if (held && held.nr === nr) { held = null; emit('presubmit-over', {}); } }

  /** The button that was pressed. Pages that draw their form anew have another one with the same words by now. */
  function buttonOf({ btn, form, words }) {
    if (btn?.isConnected) return btn;
    const all = C.collect('button, [role="button"], a, input[type="submit"], input[type="button"]').filter((b) => !isOurs(b) && C.visible(b) && isFinalSubmit(b));
    return all.find((b) => words && norm(sayOf(b)) === words && (!form?.isConnected || C.contains(form, b) || b.form === form)) ?? all.find((b) => words && norm(sayOf(b)) === words) ?? (all.length === 1 ? all[0] : null);
  }
  /** → false when there is nothing left to press: the applicant's own next press goes through. */
  function submitAnyway() {
    const was = held;
    letGo();
    if (!was) return false;
    const btn = buttonOf(was), form = was.form?.isConnected ? was.form : btn?.form;
    state.submitBypassUntil = Date.now() + (btn || (was.type === 'submit' && form) ? 5000 : 60000);
    if (was.type === 'submit' && form) form.requestSubmit(btn?.form === form && btn.type === 'submit' ? btn : undefined); else if (btn) btn.click(); else return false;
    return true;
  }

  /** The last page often has no questions, it only sums the application up. "Apply now" on such a page begins one. */
  const sumsUp = (btn, form) => !Page.saysApply(sayOf(btn)) && !C.scan().some(({ el }) => (el.form ?? el.closest('form')) === form);

  /** What is known of the application at hand. Later pages often don't say any more which job it is: then the ones that were filled before them know. */
  function application() {
    const info = Page.info(), was = state.applying, ups = getUploads().filter((u) => u.isFile && u.done && u.fileName);
    const resume = (ups.find((u) => u.kind === 'resume') ?? ups.find((u) => /resume|cv/i.test(u.label + u.fileName)))?.fileName;
    return {
      url: was && Address.same(was.url, info.url) === null && !Address.namesJob(info.url) ? was.url : info.url, title: was?.title || info.title, company: was?.company || info.company, ats: was?.ats || info.ats,
      resume: resume || was?.resume || '', host: location.hostname, page: was && !state.filledEver.size ? was.page : pageId,
    };
  }
  function noteApplying() { state.applying = application(); tell({ type: 'hasanify:applying', app: state.applying }); }

  /** The final submit went through: record the application (once per job; not when the browser is about to refuse the form). */
  function logSubmitted(form) {
    try { if (form && !form.noValidate && typeof form.checkValidity === 'function' && !form.checkValidity()) { awaitThanks({ here: true }); return; } } catch { /* detached form */ }
    state.halt = state.filling;
    const { url } = Page.info();
    if (!url || state.loggedApp === url) return;
    record();
    watchSent({ here: true });
  }
  function record({ arrived = false } = {}) {
    const app = application();
    state.loggedApp = Page.info().url;
    state.applying = null;
    submittedHere = true;
    sendSiteStats();
    send({ type: 'hasanify:logApplication', app, arrived }).then((res) => res?.ok && emit('application-logged', { company: app.company, created: res.created })).catch(() => {});
  }

  /**
   * Which button is the last one can't always be told: "Speichern", a picture, "Apply" on a page that only sums up. When the site
   * says thank you after the press, or on the next page, it was the one. Not when it asks for more in the same breath.
   */
  let thanksTimers = [];
  function awaitThanks({ here = false } = {}) {
    const before = here ? Page.thanks() : [], known = new Set(here ? connected().map((r) => r.ident) : []);
    thanksTimers.forEach(clearTimeout);
    thanksTimers = [700, 1500, 3000, 6000, 12000, 20000].map((ms) => setTimeout(async () => {
      if (!state.applying || !Page.thanks({ sure: true }).some((t) => !before.includes(t))) return;
      if (C.scan().length) {
        try { await ready(); } catch { return; }
        const more = survey().filter((r) => !known.has(r.ident));
        if (!state.applying || (more.length && goesOn(more))) return;
      }
      state.over = known;
      Memory.clear();
      record({ arrived: true });
    }, ms));
  }

  // "Submit" isn't always the end: iCIMS calls the button of every step that, and a site may refuse the form. The
  // application is recorded at once (the page may be gone a moment later) and taken back when the site asks for more.
  function watchSent({ here }) {
    state.sent?.timers.forEach(clearTimeout);
    state.sent = {
      here, at: now(), known: new Set(here ? connected().map((r) => r.ident) : []), notices: new Set(here ? C.notices() : []), thanks: new Set(here ? Page.thanks() : []),
      timers: [700, 1500, 2500, 4000, 6000, 9000, 13000, 20000].map((ms) => setTimeout(checkSent, ms)),
    };
  }
  async function checkSent() {
    if (!state.sent || state.filling || (!state.profile && !C.scan().length)) return; // asked again at the end of the run
    try { await ready(); } catch { return; }
    const { sent } = state;
    if (!sent || state.filling) return;
    const forget = () => { sent.timers.forEach(clearTimeout); state.sent = null; };
    const thanked = Page.thanks().some((t) => !sent.thanks.has(t));
    const taken = () => { state.over = sent.known; Memory.clear(); tell({ type: 'hasanify:arrived' }); };
    if (thanked) taken();
    if (thanked || now() - sent.at > 60000) { forget(); return; }
    if (now() - sent.at < 600) return;
    const list = survey();
    if (!list.length) return; // still on its way, or a page without questions
    const ours = list.filter((r) => sent.known.has(r.ident) && r.status === 'filled' && r.field.kind !== 'file');
    if (sent.here && ours.length > 1 && ours.every((r) => !C.read(r.field) && !C.complaintOf(r.field))) { taken(); forget(); return; } // emptied for the next one
    const refused = sent.here && (list.some((r) => sent.known.has(r.ident) && C.complaintOf(r.field)) || C.notices().some((t) => !sent.notices.has(t) && C.saysNo(t)));
    const more = list.filter((r) => !sent.known.has(r.ident));
    if (!refused && !(more.length && goesOn(more))) return;
    forget();
    state.loggedApp = '';
    submittedHere = false;
    const { url, title, company } = Page.info();
    send({ type: 'hasanify:notSent', here: sent.here, app: { url, title, company } }).then((res) => {
      if (res?.applying) { state.applying = res.applying; noteApplying(); }
      if (res?.undone) emit('application-unlogged', { refused });
    }).catch(() => {});
  }
  /** New questions, with a button that sends them or leads on: the application goes on. */
  function goesOn(list) {
    const kind = judgePage(list);
    if (kind !== 'unclear') return kind === 'application';
    return list.some((r) => r.words.required || r.plan.status === 'answer') && C.collect('button, [role="button"], input[type="submit"]').some((b) => !isOurs(b) && C.visible(b) && (isFinalSubmit(b) || GO_ON.test(sayOf(b))));
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 9. The report, and learning from the applicant
  // ═════════════════════════════════════════════════════════════════════════
  //
  // Every question that wasn't filled is reported with a reason. Those, and the
  // ones that were filled, are then watched: when the applicant answers one, or
  // corrects an answer, through real (trusted) input, it can be saved and is
  // used next time.

  const MISSED = new Set(['unmatched', 'no-value', 'no-option', 'failed']);
  const REASONS = { unmatched: 'Not recognized', 'no-value': 'Not in your profile yet', 'no-option': 'No matching option', failed: 'Couldn’t fill' };
  /** Why a question was understood and still left to the applicant. */
  const LEFT = {
    private: 'Private: only you should enter this', consent: 'Your consent or signature', 'someone else': 'About somebody else', essay: 'Needs your own words',
    'follow-up': 'Only if it applies to you', optional: 'Optional', 'several questions': 'Asks several things at once', unclear: 'Not clear enough to answer for you', applicant: 'Only you know this',
    elsewhere: 'About another country', 'other currency': 'Asks for another currency', file: 'Choose a file', 'not applicable': 'Leave it if it doesn’t apply', specific: 'Depends on this job', technical: '',
  };
  /** Left questions a saved answer could settle next time. */
  const ASK = new Set(['applicant', 'unclear', 'specific', 'several questions', 'essay', 'elsewhere', 'other currency']);
  const reasonOf = (rec) => (rec.asking ? 'Asking your AI…' : '') || rec.why || (rec.status === 'left' ? LEFT[rec.plan.reason] || 'Left for you' : REASONS[rec.status] ?? '');

  const templatize = (text) => R.templatize(text, Page.info().company);
  const questionKey = (question) => R.questionKey(question, Page.info().company);

  /** Files, tick boxes, jobs and schools, consents and secrets are never remembered. */
  function isLearnable(rec, answer) {
    const { kind } = rec.field;
    if (kind === 'file' || kind === 'checkbox' || rec.upload || rec.words.section || rec.plan.key === 'today') return false;
    if (rec.plan.status === 'leave' && NEVER.has(rec.plan.reason)) return false;
    return R.learnable(labelOf(rec), answer);
  }
  /** What this answer says something about: its own question, or for "Details" the one above. */
  const askedIn = (rec, answer = '') => (R.isBare(labelOf(rec), Page.info().company) ? rec.under : { question: labelOf(rec), answer });
  /** Could it be used in another application? */
  function isUseful(rec, answer) {
    const job = Page.job(), asked = askedIn(rec, answer);
    const nobodys = !job.employer && job.shared && !!asked && R.ofEmployer(asked.question, { answer: asked.answer }); // "Have you worked for us?", and nobody knows who that is
    return !!asked && !nobodys && isLearnable(rec, answer) && !isAside();
  }
  let aside = { at: -1e9, is: false };
  const isAside = () => (now() - aside.at > 3000 ? aside = { at: now(), is: isForeign() } : aside).is;
  /** A chat or an advertisement: a frame of another site that doesn't speak of an application. */
  function isForeign() {
    const around = location.ancestorOrigins, top = around.length ? around[around.length - 1] : '';
    if (!/^http/.test(top) || !location.hostname || Page.hosted() || Page.siteOf(new URL(top).hostname) === Page.siteOf(location.hostname)) return false;
    const said = [document.title, location.pathname, ...C.collect('h1, h2, h3, [role="heading"], button, [role="button"], input[type="submit"]').map((n) => n.textContent || n.value)].join(' | ');
    return !OF_A_JOB.test(norm(said)) && judgePage(state.current) !== 'application';
  }

  let learnSeq = 0;
  const learnStateOf = (rec) => (rec.learn ??= { id: ++learnSeq, status: 'idle', answer: '', baseline: null, touched: false, kept: false });
  /** Our own answers must not look like corrections: note them once they have settled. */
  function refreshBaselines() {
    for (const rec of connected()) if (rec.status === 'filled' && !rec.learn?.touched) learnStateOf(rec).baseline = C.read(rec.field);
  }

  let harvestTimer = 0;
  /** What they answered themselves can be kept for next time. */
  function learnSoon(rec) {
    if (state.settings?.learningMode === 'off') return;
    learnStateOf(rec).touched = true;
    clearTimeout(harvestTimer);
    harvestTimer = setTimeout(harvestAnswers, 600);
  }

  /** The cursor is in this box, also while they look something up in another window. */
  function isAt(rec) {
    const { rich } = rec.field, frame = rich && rich.ownerDocument !== document ? rich.ownerDocument.defaultView?.frameElement : null;
    const inside = (el) => el.getRootNode().activeElement === el && (el !== rich || !frame || document.activeElement === frame);
    return isWriting(rec) || (FAMILY[rec.field.kind] === 'box' && [...C.elementsOf(rec.field), rich].some((el) => el && inside(el)));
  }
  /** What stands there is no answer of theirs: Hasanify's, the one from before they came, or none at all. (A page that empties its form afterwards changes nothing.) */
  const isBack = (rec, value) => (value ? (rec.everFilled ? value === rec.learn.baseline || value === rec.ours : value === rec.origin) : !rec.last);

  /**
   * Collect what the applicant answered; save it (auto) or offer to (ask). By itself it is saved when they are done with the box: when
   * they leave it, or send the form (`sent`). Put back as it was, there was nothing to learn: an offer goes, and so does what was saved.
   */
  function harvestAnswers({ sent = false, leaving = false } = {}) {
    if (state.filling && !sent && !leaving) { clearTimeout(harvestTimer); harvestTimer = setTimeout(harvestAnswers, 600); return; }
    if (!state.lastStats || !state.settings) return;
    const auto = state.settings.learningMode === 'auto';
    let changed = false;
    for (const rec of [...connected(), ...(auto ? state.gone : [])]) { // the last answer of a step is saved when the next one is there already
      const { learn } = rec;
      if (!learn?.touched || !rec.edited || (auto && !sent && rec.field.el.isConnected && isAt(rec))) continue;
      const answer = rec.field.el.isConnected ? C.read(rec.field) : rec.last ?? '';
      if (isBack(rec, answer)) {
        if (learn.status === 'idle') continue;
        if (learn.kept) tell({ type: 'hasanify:unlearnAnswer', draft: draftOf(rec) });
        Object.assign(learn, { status: 'idle', answer: '', kept: false });
        changed = true;
        continue;
      }
      if (!answer || answer === learn.answer || !isUseful(rec, answer)) continue;
      learn.answer = answer;
      changed = true;
      if (auto) saveLearned(learn.id); else learn.status = 'pending';
    }
    if (changed) emit('learning-changed', {});
  }
  const byLearnId = (id) => [...connected(), ...state.gone].find((r) => r.learn?.id === id);
  const draftOf = (rec) => `${pageId}#${rec.learn.id}`;

  async function saveLearned(id) {
    const rec = byLearnId(id);
    if (!rec?.learn.answer) return false;
    const { learn } = rec, { answer } = learn, label = labelOf(rec), asked = askedIn(rec, answer);
    Object.assign(learn, { status: 'saved', kept: true });
    emit('learning-changed', {});
    const { company } = Page.info(), { site, employer, seniority, remote, country } = Page.job();
    const res = await send({
      type: 'hasanify:learnAnswer', draft: draftOf(rec), kind: ['text', 'textarea'].includes(rec.field.kind) ? 'text' : 'choice', host: location.hostname,
      question: R.ofEmployer(label, { company, answer }) ? label : templatize(label), answer: R.templatizeAnswer(answer, asked?.question ?? label, company),
      under: asked?.question === label ? null : asked, ctx: { site, employer, seniority, remote, country }, // which job this answer was given for
    }).catch(() => null);
    if (res?.ok || learn.answer !== answer) return !!res?.ok;
    Object.assign(learn, { status: 'pending', kept: false });
    emit('learning-changed', {});
    return false;
  }
  function dismissLearned(id) {
    const rec = byLearnId(id);
    if (rec) { rec.learn.status = 'dismissed'; emit('learning-changed', {}); }
  }

  /** Still open, for a reason that an answer in the dashboard would settle. */
  const isMissed = (rec) => MISSED.has(rec.status) || (rec.status === 'left' && ASK.has(rec.plan.reason));
  /** Send newly missed questions to the dashboard's list (once per page). */
  function recordMissed(records) {
    const items = records.filter((rec) => isMissed(rec) && isLearnable(rec)).map((rec) => ({ key: questionKey(labelOf(rec)), question: templatize(labelOf(rec)), reason: reasonOf(rec), required: rec.words.required }));
    const fresh = items.filter((i) => i.key && !state.reportedMissed.has(i.key));
    if (!fresh.length) return;
    fresh.forEach((i) => state.reportedMissed.add(i.key));
    tell({ type: 'hasanify:recordMissed', items: fresh, host: location.hostname });
  }

  /** The applicant looked at or edited a flagged answer: it no longer needs checking. And what they wrote is complete once they leave the box. */
  function onChecked(e) {
    if (!isTheirs(e)) return;
    const rec = recordAt(targetOf(e));
    if (rec?.review && !rec.reviewed) confirmReview(rec.id);
    if (rec?.edited) learnSoon(rec);
  }
  /** "Looks right": the applicant confirmed a flagged answer. */
  function confirmReview(id) {
    const rec = connected().find((r) => r.id === id);
    if (!rec) state.entries.seen.add(id);
    if (rec) { rec.reviewed = true; flag(rec, false); if (rec.status === 'filled') { mark(rec, 'filled'); stillOurs(rec, C.read(rec.field)); } else if (rec.review) { claim(rec); unmark(rec); } }
    else if (typeof id === 'string') Memory.remove('unsure', id); // of an earlier step: they have seen its name in the check
    emit('learning-changed', {});
    if (held) checkHeldSoon();
  }

  // ── The page says one thing, the profile another ────────────────────────

  /** Differences still worth showing: not edited, kept or fixed by the applicant since. */
  function getMismatches() {
    const rows = [];
    for (const rec of connected()) {
      const m = rec.mismatch;
      if (!m || rec.kept) continue;
      if (rec.edited || C.read(rec.field) !== m.current) { rec.mismatch = null; unmark(rec); continue; }
      rows.push({ rid: rec.id, label: labelOf(rec) || 'Unlabeled field', current: m.current.slice(0, 90), suggested: String(m.suggested).slice(0, 90) });
    }
    return rows;
  }
  /** "Use mine": replace the page's value with the profile's. */
  async function applyMismatch(rid, { quiet = false } = {}) {
    const rec = connected().find((r) => r.id === rid && r.mismatch);
    if (!rec) return false;
    const keep = rec.mismatch;
    await putSoon(rec, rec.plan);
    if (rec.status !== 'filled') rec.mismatch = keep;
    if (!quiet) { emit('learning-changed', {}); queueSiteStats(); }
    return rec.status === 'filled';
  }
  async function applyAllMismatches() {
    let n = 0;
    for (const r of getMismatches()) { if (await applyMismatch(r.rid, { quiet: true })) n++; await sleep(CONFIG.BETWEEN_FIELDS_MS); }
    emit('learning-changed', {});
    queueSiteStats();
    return n;
  }
  /** "Keep": the page's value is right. */
  function dismissMismatch(rid) {
    const rec = connected().find((r) => r.id === rid);
    if (rec) { rec.kept = true; unmark(rec); }
    emit('learning-changed', {});
  }

  // ── Statistics per site (dashboard → Site reliability) ──────────────────

  const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let pageId = newId(), siteStatsTimer = 0, submittedHere = false;
  function sendSiteStats() {
    clearTimeout(siteStatsTimer);
    const filled = state.filledEver.size, missed = [...state.missedEver].filter((id) => !state.filledEver.has(id)).length;
    if (!filled && !missed) return; // not an application we worked on
    tell({ type: 'hasanify:siteStats', snap: { id: pageId, host: location.hostname, ats: Page.info().ats, at: Date.now(), filled, corrected: state.corrected, missed, differed: state.mismatchEver.size, submitted: submittedHere } });
  }
  function queueSiteStats(ms = 1500) { clearTimeout(siteStatsTimer); siteStatsTimer = setTimeout(sendSiteStats, ms); }

  // ── What the assistant shows ────────────────────────────────────────────

  /** Every question that wants a look, with what was learned about it. */
  function getReport() {
    const rows = [];
    for (const rec of connected()) {
      if (rec.upload || !rec.status || isSpare(rec)) continue;
      const learn = rec.learn?.status !== 'idle' ? rec.learn : null;
      const missed = MISSED.has(rec.status) || rec.status === 'left' || (rec.edited && !rec.everFilled && !!learn);
      const corrected = rec.everFilled && !!learn;
      const review = (rec.status === 'filled' || rec.status === 'skipped-user') && rec.review && !rec.reviewed && !rec.edited && !corrected;
      if (!missed && !corrected && !review) continue;
      const label = labelOf(rec), answered = !review && !isEmpty(rec);
      if (missed && !label) continue;
      if (rec.status === 'left' && (rec.plan.reason === 'technical' || (!rec.words.required && ['optional', 'not applicable', 'follow-up'].includes(rec.plan.reason)))) continue;
      rows.push({
        id: rec.learn?.id ?? null, rid: rec.id, label: label || 'Unlabeled field',
        reason: corrected ? 'You changed this' : review ? rec.review : reasonOf(rec), review: !!review, value: review ? C.read(rec.field).slice(0, 80) : '',
        required: rec.words.required || rec.plan.key === 'prefs.contract', answered, learn: learn ? { status: learn.status, answer: learn.answer } : null, learnable: isUseful(rec), problem: RETRY.has(rec.status),
      });
    }
    rows.push(...entryNotes());
    // ONE definition of "needs you" for the number, the title of the list and the badge: an empty required question,
    // an answer to check, one that couldn't be filled, or an answer that could be saved.
    for (const r of rows) r.action = (!r.answered && (r.review || r.required || r.problem)) || r.learn?.status === 'pending';
    const rank = (r) => (r.required && !r.answered && !r.review ? 0 : r.review ? 1 : r.learn?.status === 'pending' ? 2 : 3);
    return rows.sort((a, b) => rank(a) - rank(b));
  }

  function getSummary() {
    const list = connected().filter((r) => r.status);
    const attention = list.filter((r) => !r.upload && !r.edited && !isSpare(r) && (RETRY.has(r.status) || ((WAITING.has(r.status) || r.status === 'skipped-user') && r.words.required)) && isEmpty(r))
      .map((r) => ({ rid: r.id, label: labelOf(r) || 'Unlabeled field', status: r.status }));
    const report = getReport(), uploads = getUploads();
    const todo = report.filter((r) => r.action).length + uploads.filter((u) => u.pending).length;
    return {
      filled: list.filter((r) => r.status === 'filled').length, matched: list.filter((r) => r.status !== 'unmatched').length, seen: list.length,
      attention, report, uploads, todo, armed: state.armed, mismatches: getMismatches(), review: report.filter((r) => r.review).length,
      aiNotice: state.settings?.aiAssist ? aiNotice() : '', learningMode: state.settings?.learningMode ?? 'ask',
    };
  }

  /** Without filling: how many questions here could be answered? */
  async function preview() {
    if (!C.scan().length) return { matched: 0, total: 0 };
    await ready();
    const open = survey().filter((r) => !r.status);
    return { matched: open.filter((r) => r.plan.status !== 'unknown' && r.plan.reason !== 'technical').length, total: open.length };
  }

  /**
   * For support: the STRUCTURE of the form and what Hasanify made of each
   * control. Labels and the site's own ids, never the values in the fields, nor
   * whose application it is.
   */
  function diagnostics() {
    const lines = [], aid = (el) => el.getAttribute('data-automation-id') || el.closest('[data-automation-id]')?.getAttribute('data-automation-id') || '';
    const head = C.oneLine(document.querySelector('h2, [data-automation-id*="pageHeader"], [data-automation-id="progressBarActiveStep"]')?.textContent).slice(0, 80);
    lines.push(`Hasanify ${chrome.runtime.getManifest().version} diagnostics`);
    const address = location.pathname.replace(/[^/]*(?:(?=[a-z]*\d)[a-z\d]{20,}|[\da-f]{8}-[\da-f-]{27})[^/]*/gi, '…'); // the key of their session, not the way of the page
    lines.push(`page: ${location.hostname}${address}  (${FRAMED ? 'iframe' : 'top'})`);
    lines.push(`step: ${head || '?'} · armed: ${state.armed} · profile loaded: ${!!state.profile}`);
    const list = state.profile ? survey() : [], used = new Set(list.flatMap((r) => C.elementsOf(r.field)));
    const kindOf = (el) => `${el.localName}${el.type ? `[${el.type}]` : ''}${el.getAttribute('role') ? `{${el.getAttribute('role')}}` : ''}`;
    lines.push(`questions: ${list.length}`);
    for (const rec of list.slice(0, 160)) {
      const { el, kind } = rec.field, { plan, words: w } = rec;
      lines.push([
        kindOf(el), `kind=${kind}`, aid(el) ? `aid=${aid(el)}` : '', el.name ? `name=${el.name}` : '', el.id ? `id=${el.id.slice(0, 50)}` : '', `label="${labelOf(rec).slice(0, 70)}"`,
        `→ ${plan.how === 'ai' ? 'ai' : plan.how ? 'custom-answer' : plan.key || (plan.status === 'leave' ? `left: ${plan.reason}` : 'unmatched')}`, w.section ? `section=${w.section}#${rec.entry}` : '',
        rec.status ? `status=${rec.status}` : '', rec.edited ? 'edited' : '', `has-value=${!isEmpty(rec)}`,
      ].filter(Boolean).join('  '));
    }
    const rest = C.collect('input:not([type="hidden"]), textarea, select, [role="combobox"], [role="listbox"]').filter((el) => !used.has(el) && !isOurs(el)).slice(0, 40);
    if (rest.length) lines.push(`not used: ${rest.map((el) => `${kindOf(el)}${el.id || el.name ? `#${el.id || el.name}` : ''}${el.disabled ? ' (disabled)' : !C.canSee(el) ? ' (not to be seen)' : C.isCovered(el) ? ' (covered)' : C.ofSite(el) ? ' (of the site)' : ''}`).join(' | ')}`);
    // The button of a list shows what was chosen, and those beside it may, too
    const theirs = list.flatMap((r) => [...C.elementsOf(r.field), r.box]).filter(Boolean);
    const buttons = C.collect('button, [role="button"]').filter((b) => C.visible(b) && !isOurs(b) && !theirs.some((n) => C.contains(n, b))).map((b) => `${sayOf(b).slice(0, 30)}${aid(b) ? ` [${aid(b)}]` : ''}`).filter((t) => t.trim()).slice(0, 40);
    lines.push(`buttons: ${buttons.join(' | ')}`);
    return Rules.crossOut(lines.join('\n'), state.profile, { name: true }).replace(/[^\s@/"]+(?:@|%40)[^\s@/"]+/g, '…');
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 10. Quick access: the side panel puts a value where the applicant was last
  // ═════════════════════════════════════════════════════════════════════════

  const EDITABLE = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]), textarea, select';
  const isEditable = (el) => el.matches(EDITABLE) || el.isContentEditable;
  /**
   * What they press or type in is where "Insert" goes: a box, a list, a choice. The focus alone says nothing: the script
   * of an advert can put it into a box of its own. Another button of the page is no such place; plain words change nothing.
   */
  function onAim(e) {
    const el = targetOf(e), t = state.lastFocused;
    if (!isTheirs(e) || (e.type === 'focusin' && !Hands.since(now() - 1000)) || (e.type === 'keyup' ? e.key !== 'Tab' : e.key === 'Tab')) return; // "keyup": the Tab key led into this frame
    if (t && (t.from === el || C.contains(t.el, el))) { t.at = Date.now(); if (e.type !== 'keydown') announce(); return; }
    if (!isEditable(el) && !isPressable(el)) return;
    const field = questionAt(el);
    if (field && field.kind !== 'file') aimAt(field, el);
    else if (isEditable(el) ? C.isListSearch(el) || C.popupOf(el, { list: true }) : C.popupOf(el)) return; // the list or the calendar of the question they are at
    else if (isEditable(el)) { if (C.canSee(el)) aimAt(boxAt(el), el); }
    else if (t && e.type === 'click' && !Hands.hasFocus(t.el)) dropTarget();
  }
  /** The question this belongs to: the box itself, one of its choices, or the button, label or picture beside it that stands for it. */
  function questionAt(el) {
    const fields = C.scan(), isPart = (f) => C.elementsOf(f).some((x) => C.contains(x, el)) || (!!f.rich && C.contains(f.rich, el)) || C.isChoice(f, el);
    const own = fields.find(isPart);
    if (own || isEditable(el)) return own;
    for (let n = C.parentOf(el), i = 0; n && i < 8; n = C.parentOf(n), i++) {
      const inside = fields.filter((f) => C.contains(n, f.el));
      if (inside.length) return inside.length === 1 && n.getBoundingClientRect().height < 400 ? inside[0] : null;
    }
    return null;
  }
  /** A box that is no question of the form: a chat, the search of the site, the page inside an editor. */
  function boxAt(el) {
    if (el.matches(EDITABLE)) return { el, kind: { select: 'select', textarea: 'textarea' }[el.localName] ?? 'text' };
    while (el.parentElement?.isContentEditable && el !== el.ownerDocument.body) el = el.parentElement;
    if (el === el.ownerDocument.documentElement) el = el.ownerDocument.body;
    return { el, kind: 'textarea', rich: el };
  }
  function aimAt(field, from) {
    const el = field.rich ?? field.el, t = state.lastFocused;
    if (t?.el === el) Object.assign(t, { field, from, at: Date.now() }); // another choice of the same question
    else state.lastFocused = { el, field, from, label: nameFor(field), at: Date.now(), place: null, told: 0 };
    announce();
  }
  /** The side panel says "Insert into …". Once a second is enough. */
  function announce() {
    const t = state.lastFocused;
    if (Date.now() - t.told < 1000) return;
    t.told = Date.now();
    tell({ type: 'hasanify:focusTarget', label: t.label, site: siteOfFrame(), at: t.at });
  }
  /** An editor with a page of its own has its name on the page around it. */
  function nameFor(field) {
    const said = (f) => { try { const w = f.words ??= C.describe(f); return cleanLabel(w.label || w.aria || w.placeholder); } catch { return ''; } }; // an element the reader doesn't know
    const frame = document.body?.isContentEditable && window.frameElement;
    return ((frame && said({ el: frame, kind: 'textarea', rich: field.el })) || said(field) || field.el.name || 'this field').slice(0, 300);
  }
  /** Of a frame that shows another site than the page around it, like the form of a job board, or an advert. */
  function siteOfFrame() {
    const site = (origin) => { try { return Page.siteOf(new URL(origin).hostname); } catch { return ''; } }, own = site(self.origin) || Page.siteOf(location.hostname);
    return window === window.top || site([...location.ancestorOrigins].at(-1)) === own ? '' : own;
  }
  const isThere = (t) => t.field.el.isConnected && t.el.isConnected;
  function dropTarget() {
    if (!state.lastFocused) return;
    state.lastFocused = null;
    tell({ type: 'hasanify:focusTarget', gone: true });
  }
  /** The page may have drawn the question anew since, or gone on to its next step. */
  function findTarget() {
    const t = state.lastFocused;
    if (!t || isThere(t)) return t;
    const field = C.renew(t.field);
    if (field.el.isConnected) aimAt(field, field.el); else dropTarget();
    return state.lastFocused;
  }
  /** An editor forgets where the cursor was as soon as something else on the page is pressed. */
  function onAway(e) { const t = state.lastFocused; if (t?.field.rich && C.contains(t.el, targetOf(e))) t.place = placeIn(t.el) ?? t.place; }
  function placeIn(el) {
    const selection = el.getRootNode().getSelection();
    return selection.rangeCount && C.contains(el, selection.getRangeAt(0).commonAncestorContainer) ? selection.getRangeAt(0).cloneRange() : null;
  }
  function getFocusTarget() {
    const t = findTarget();
    return t && Date.now() - t.at < 15 * 60 * 1000 ? { label: t.label } : null;
  }

  // ── What the row says, and what the box takes ───────────────────────────

  const quoted = (text) => `“${text.length > 60 ? `${text.slice(0, 59).trimEnd()}…` : text}”`;
  /** A row of the side panel as an answer, with all its other names: "Texas" is "TX" in some lists. */
  function answerFor(text, { key = '', date = '' }, { words }) {
    if (date) return O.make.date(Q.parseDate(date));
    const [group] = key.split('.'), ctx = { profile: state.profile, company: '', now: new Date(), job: {} };
    const own = !key || !state.profile ? [] : ENTRY_KINDS.includes(group) ? state.profile[group].map((_, index) => Q.valueOf(key, ctx, { index, field: words })) : [Q.valueOf(key, ctx, { field: words })];
    return own.find((a) => a && (own.length === 1 || a.text === text)) ?? R.toAnswer(text, { options: words.options });
  }
  const TAKES = { number: 'a number', range: 'a number', date: 'a date', month: 'a month', week: 'a week', time: 'a time', 'datetime-local': 'a date with a time', color: 'a color' };
  /** Nothing can be added to what stands in there. */
  const ONE_VALUE = new Set([...Object.keys(TAKES), 'email', 'url', 'tel']);
  /** "$110,000" → "110000" */
  const bareNumber = (text) => /^\s*(?:[$€£₹]|[A-Z]{3})?\s*(-?\d+(?:\.\d+)?)\s*(?:[$€£₹]|[A-Z]{3})?\s*$/.exec(text.replace(/(?<=\d),(?=\d{3}(?!\d))/g, ''))?.[1] ?? '';
  /** The text for this box: a date the way it is asked for, one line where there is only one. '' when the box can't hold it. */
  function wordingFor({ el, rich, kind, words }, text, answer) {
    if (rich || kind === 'textarea') return text;
    const { type } = el, line = answer.type === 'date' ? Q.textFor(answer, { ...words, type }) : answer.type === 'duration' ? Q.textFor(answer, { ...words, type: '' }) : text.replace(/\s*\n\s*/g, ' ');
    if (type === 'url' && /^[\w-]+(?:\.[\w-]+)+(?:[/?#:]|$)/.test(line)) return `https://${line}`;
    if (!TAKES[type]) return line;
    const value = TAKES[type] === 'a number' ? bareNumber(line) || (Number.isFinite(answer.value) ? String(answer.value) : '') : line;
    const trial = Object.assign(document.createElement('input'), { type, min: el.min ?? '', max: el.max ?? '', step: el.step ?? '', value });
    return value && (trial.value === value || Number(trial.value) === Number(value)) ? value : '';
  }
  /** Where their cursor stands, and what is selected. Once they pressed something else on the page, nothing is. */
  function cursorIn({ el, field, place }) {
    const here = Hands.hasFocus(el);
    if (field.rich) {
      const own = (here && placeIn(el)) || (place && C.contains(el, place.startContainer) ? place.cloneRange() : null), at = own ?? el.ownerDocument.createRange();
      if (!own) at.selectNodeContents(el);
      if (!own || !here) at.collapse(false);
      return { place: at, picked: C.oneLine(at.toString()) };
    }
    const to = el.selectionEnd, from = here ? el.selectionStart : to; // null in boxes for numbers and e-mail addresses
    return { from, to, picked: from != null ? el.value.slice(from, to) : here ? el.getRootNode().getSelection().toString() : '' };
  }

  // ── Insert ──────────────────────────────────────────────────────────────

  /** One value after the other, and not while a question is being filled. → { ok, note: what the applicant should know about it } */
  function insertText(text, row = {}) {
    const before = state.inserting, mine = state.inserting = (async () => {
      await before?.catch(() => {});
      for (let i = 0; state.busy && i < 100; i++) await sleep(50);
      return insertNow(text.replace(/\r\n?/g, '\n'), row);
    })();
    const done = () => { if (state.inserting === mine) state.inserting = null; };
    mine.then(done, done);
    return mine;
  }
  async function insertNow(text, row) {
    const t = findTarget();
    if (!t) return { ok: false, note: 'Click into the field on the page first.' };
    const rec = recordAt(t.el), field = rec?.field ?? t.field;
    field.words ??= C.describe(field);
    if (row.key) await ready().catch(() => {}); // its other names are in the profile
    const answer = answerFor(text, row, field), isBox = (field.kind === 'text' || field.kind === 'textarea') && (field.rich || !C.isTagBox(field));
    // Autofill has to leave it alone meanwhile. What they chose is theirs, but only once it is there.
    const was = rec && { edited: rec.edited, status: rec.status }, ours = rec?.ours != null && !rec.edited && isOursStill(rec, C.read(field));
    if (rec) rec.edited = true;
    const out = isBox ? await write(t, field, ours, text, answer, row) : await choose(field, text, answer, row);
    if (!out.ok) { if (rec) Object.assign(rec, was); return out; }
    if (rec && !rec.field.el.isConnected && !state.filling) survey();
    if (rec) claim(rec); else meet(t.el, true);
    ensureStyles();
    pulse(rec ? outlineOf(rec) : t.el);
    emit('learning-changed', {});
    if (held) checkHeldSoon();
    return out;
  }

  const inserted = new WeakMap(); // box → all that stands in it, when "Insert" put it there: the next one may replace it
  /**
   * Into a box or an editor: where the cursor is, or instead of what is selected. All of it is only replaced when nothing of
   * theirs is lost: it is empty, selected as a whole, the beginning of what comes now, or exactly what Hasanify wrote.
   */
  async function write(t, field, ours, text, answer, row) {
    const { el } = t, { rich } = field, type = rich ? '' : el.type, no = (note) => ({ ok: false, note });
    if (el.readOnly) return no('This box can’t be changed.');
    const value = () => (rich ? C.oneLine(el.textContent) : el.value), before = value(), has = before.trim(), { from, to, picked, place } = cursorIn(t), wanted = wordingFor(field, text, answer);
    if (!wanted) return no(!text.trim() ? 'There is nothing to insert.' : `This box only takes ${type === 'range' ? `a number from ${el.min || 0} to ${el.max || 100}` : TAKES[type]}.`);
    const all = !has || type === 'range' || /^https?:\/\/$/i.test(has) || picked.trim() === has || (!picked && (ours || inserted.get(el) === before || wanted.toLowerCase().startsWith(has.toLowerCase())));
    if (!all && ONE_VALUE.has(type)) return no(`This box already has ${quoted(has)}. Select it or clear it first.`);
    if (all && answer.type === 'date' && field.kind === 'text' && !rich) return choose(field, text, answer, row); // a calendar may belong to it
    const room = el.maxLength > 0 ? el.maxLength - (all ? 0 : before.length - picked.length) : Infinity, fits = room > 0 ? C.fit(wanted, room) : '';
    if (fits !== wanted && (!/[.!?\n]\s/.test(wanted) || fits.length < 40)) return no(all ? `This box takes only ${room} characters.` : `There is only room for ${Math.max(0, room)} more characters.`);

    const whole = rich || all ? fits : before.slice(0, from) + fits + before.slice(to), bare = (s) => s.replace(/\s+/g, '');
    const isIn = () => (rich ? bare(value()).includes(bare(fits)) : value() === whole || Filler.sameText(value(), whole));
    const ways = [() => C.typeAt(el, fits, { all, place })]; // the others are for boxes that take nothing that way
    if (all || !rich) ways.push(() => C.fillText(field, whole, { stay: true }));
    if (all && !rich) ways.push(() => C.pasteText(field, fits));
    Hands.lend();
    try {
      for (const way of ways) {
        await way();
        for (const ms of [20, 120]) { await sleep(ms); if (!isIn()) break; }
        if (isIn() || value() !== before) break;
      }
      const now = value();
      if (isIn()) {
        if (all) inserted.set(el, now);
        return { ok: true, note: fits !== wanted ? `This box takes only ${el.maxLength} characters, so the end is missing.` : whole.length > 100 && now.length < whole.length * 0.95 ? `The page kept only the first ${now.length} characters.` : '' };
      }
      if (now !== before) { if (rich) C.act(() => el.ownerDocument.execCommand('undo')); else await C.fillText(field, before, { stay: true }); }
      return no(`The page didn’t take ${quoted(fits)}.${value().trim() ? ` It shows ${quoted(value().trim())}.` : ''}`);
    } finally { Hands.giveBack(); }
  }

  /** A list, a choice, a date, a box for tags: the way Autofill does it, with this answer. */
  async function choose(field, text, answer, { key = '' }) {
    const { kind } = field, before = C.read(field), shown = () => C.read(C.renew(field));
    if ((kind === 'calendar' || kind === 'date') && answer.type !== 'date') return { ok: false, note: 'This box only takes a date.' };
    if (kind === 'text' && answer.type !== 'date' && !/^skills\./.test(key)) answer = { ...answer, items: [answer] }; // one tag
    const put = async (plan) => { Hands.lend(); try { return await Filler.fill(field, plan, { anew: true }); } finally { Hands.giveBack(); } };
    const { status, why } = await put({ status: 'answer', key, answer }), now = shown();
    if (status === 'filled' || status === 'as-is') return { ok: true, note: kind === 'checkbox' || answer.type === 'date' || Filler.sameText(now, text) ? '' : now ? `The page shows ${quoted(now)}.` : 'Please check it on the page.' };
    if (before && now !== before) await (kind === 'text' ? C.fillText(field, before) : put({ status: 'answer', key: '', answer: R.toAnswer(before) }));
    const said = why ? `${why}.` : status !== 'no-option' ? `The page didn’t take ${quoted(text)}.` : CHOICES.has(kind) ? `${quoted(text)} isn’t one of these choices.` : `${quoted(text)} isn’t in this list.`;
    return { ok: false, note: shown() ? `${said} It still shows ${quoted(shown())}.` : said };
  }

  // ═════════════════════════════════════════════════════════════════════════
  // 11. Engine API for the assistant in the page (ui/widget.js)
  // ═════════════════════════════════════════════════════════════════════════
  // Lives in the content script's isolated world: page scripts can't reach it.

  const events = new EventTarget();
  function emit(type, detail) { events.dispatchEvent(new CustomEvent(type, { detail })); }

  /** The button of the assistant. It speaks for every form it knows of, and not all of them belong to the application. */
  async function pressed() {
    const frame = await aboutFrame();
    return frame.mine ? begin() : { left: frame.site };
  }
  /** The button was pressed, wherever it stands: this page is filled, and so are the steps and pages that follow. */
  function begin() {
    state.asked = pageKey();
    Hands.release();
    // What an employer's own page is built from says that a job board runs it. That can be imitated, so filling only starts by itself there once the applicant has pressed the button on that site.
    if (Page.hosted() && !Page.isApplicationHost(location.href) && !state.siteNote?.pressed) noteSite({ pressed: true });
    setArmed(true);
    return runAutofill({ force: true });
  }
  /** Totals of the page, not of one run: applications in steps take many. */
  const numbers = (sum = getSummary()) => ({ filled: state.filledEver.size, matched: sum.matched, total: sum.seen, todo: sum.todo });
  /** The toolbar's button. The background has chosen this frame. */
  async function pressHere() {
    const isOn = state.filling, res = await begin();
    if (isOn) do await sleep(100); while (state.filling); // a run that was going on already, and ours after it
    return res?.ok === false ? { error: res.error } : numbers();
  }
  /** The worker may ask twice about one press (`id`), when another frame keeps it waiting. */
  const latest = { press: null, work: null };
  const press = (id) => (id != null && id === latest.press ? latest.work : Object.assign(latest, { press: id, work: pressHere() }).work);
  /** As it is now, not as it was remembered: the popup and the side panel ask when something may have changed. */
  async function status() {
    checkAddress();
    await state.turned;
    Page.forget();
    return { ...numbers(), armed: state.armed, known: isKnownAts(), ...Page.info() };
  }
  globalThis.HasanifyEngine = Object.freeze({
    events,
    fill: () => pressed(),
    press,
    look: lookAround,
    status,
    preview,
    getSummary,
    getSettings: () => state.settings,
    getProfile: () => state.profile,
    clientName: () => state.clientName,
    isKnownAts,
    setArmed: async (v) => { if (v && !(await aboutFrame()).mine) return; if (v) state.asked = pageKey(); setArmed(v); followOn(); if (v) scheduleRun(); emit('armed', { armed: state.armed }); },
    attachToUpload,
    hasSavedResume: () => hasFile(state.profile?.documents?.resume),
    savedResumeName: () => state.profile?.documents?.resume?.fileName ?? '',
    saveLearned,
    dismissLearned,
    confirmReview,
    applyMismatch,
    applyAllMismatches,
    dismissMismatch,
    reveal,
    submitAnyway,
    letGo,
    askPlainly,
    about: () => { const { title, company, ats } = Page.info(); return { title, company, ats }; },
    getFocusTarget,
    insertText,
    diagnostics,
    forChat,
    setPresubmitUI: (v) => { presubmitUI = !!v; },
  });

  // ═════════════════════════════════════════════════════════════════════════
  // 12. When to run
  // ═════════════════════════════════════════════════════════════════════════

  /**
   * Debounced, with a MAXIMUM wait: a plain debounce never fires on pages that
   * change all the time (spinners, counters, focus classes).
   */
  function scheduleRun() {
    clearTimeout(state.debounceTimer);
    state.firstRequestAt ??= now();
    const wait = Math.max(0, Math.min(CONFIG.MUTATION_DEBOUNCE_MS, state.firstRequestAt + CONFIG.MAX_DEBOUNCE_MS - now()));
    state.debounceTimer = setTimeout(() => { state.firstRequestAt = null; runAutofill(); }, wait);
  }

  /** Safety net while armed: questions that appear without a change we can see (style sheets, `<details>`, closed shadow roots). */
  function startArmedPoll() {
    if (state.pollTimer) return;
    state.pollTimer = setInterval(() => {
      if (!isAlive()) { retire(); return; }
      if (!state.armed || state.filling || document.hidden || !state.profile || state.firstRequestAt != null) return;
      if (Object.keys(state.entries.saving).length || C.scan().some(isOpen)) scheduleRun();
    }, CONFIG.ARMED_POLL_MS);
  }

  const CONTROL = 'input, textarea, select, option, iframe, [contenteditable], [role="combobox"], [role="listbox"], [role="radio"], [role="checkbox"], [role="spinbutton"], [aria-haspopup]';
  /** Does this batch of changes bring up, or uncover, questions or choices? */
  function bringsFields(mutations) {
    for (const m of mutations) {
      if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType !== Node.ELEMENT_NODE || n.id === 'hasanify-style') continue;
          if (n.matches(CONTROL) || n.querySelector(CONTROL) || n.shadowRoot || n.localName.includes('-')) return true;
        }
      } else {
        // Steps shown by a class, accordions, questions that depend on another one.
        const t = m.target;
        if (t.nodeType !== Node.ELEMENT_NODE || t.closest?.('[data-hasanify-ignore]')) continue;
        if (t.matches(CONTROL)) { if (m.attributeName !== 'class' && m.attributeName !== 'style') return true; } else if (t.querySelector(CONTROL)) return true;
      }
    }
    return false;
  }
  /** A new address without a new page can't be hooked from here; looking at it whenever the page changes is as good. */
  function checkAddress() {
    const { lastUrl } = state;
    if (location.href === lastUrl) return;
    state.lastUrl = location.href;
    Page.forget();
    Memory.turnTo(pageKey());
    if (Address.same(lastUrl, location.href) === false) startOver();
  }
  /** The job this page is about, as far as it says so. */
  const jobHere = () => { const { title, company } = Page.info(); return `${title}|${company}`; };
  /** The form comes first, title and heading a moment later: until then the page still names the last employer. */
  async function untilNamed(was, end) { for (Page.forget(); was && jobHere() === was && now() < end; Page.forget()) await sleep(150); }
  /** Another job without a page load: nothing of the last application counts any more. */
  function startOver() {
    log('another job: starting over');
    const { job } = state, end = now() + 2500;
    dropTarget();
    sendSiteStats();
    for (const rec of connected()) unmark(rec);
    for (const all of [state.records, state.refused, state.later, state.filledEver, state.missedEver, state.mismatchEver, state.reportedMissed]) all.clear();
    state.verifyTimers.forEach(clearTimeout);
    clearTimeout(state.awake?.timer);
    state.sent?.timers.forEach(clearTimeout);
    thanksTimers.forEach(clearTimeout);
    state.applying = null;
    letGo();
    Object.assign(state, { gone: [], current: [], outline: '', entries: noEntries(), awake: null, job: '', owner: false, late: false, resumeAt: 0, readingAt: 0, lastStats: null, corrected: 0, loggedApp: '', sent: null, over: null, aiNotice: '', aiAbout: [] });
    if (state.asked) state.asked = 'earlier';
    early.length = given.length = 0;
    handled = null;
    submittedHere = false;
    pageId = newId();
    emit('learning-changed', {});
    // The old form may still stand there for a moment.
    const turned = state.turned = waitForQuiet(500, 3000).then(() => untilNamed(job, end)).then(() => {
      if (state.turned !== turned) return; // to another one meanwhile
      state.turned = null;
      emit('fields-changed', {});
      if (state.armed) scheduleRun();
    });
  }
  function onMutations(mutations) {
    if (!isAlive()) { retire(); return; }
    checkAddress();
    if (mutations.some((m) => m.target === document && m.type === 'childList')) { listenIn(document); Hands.listenIn(window); } // written anew by a script: that takes all listeners away
    if (bringsFields(mutations)) lookSoon();
    if (state.lastFocused && !isThere(state.lastFocused)) setTimeout(findTarget, 800); // drawn anew, or gone with its step
  }

  /** Every control, by itself and with its number of choices. A page that only redraws a clock or a banner keeps its outline. */
  const numberOf = new WeakMap();
  let numbered = 0;
  function outline(fields) {
    return fields.map((f) => { if (!numberOf.has(f.el)) numberOf.set(f.el, ++numbered); return `${numberOf.get(f.el)}${f.kind}${f.members?.length ?? f.el.options?.length ?? ''}`; }).join();
  }
  /** A question that still waits for its answer, and may get one now. */
  function isOpen(field) { const rec = state.records.get(field.el); return !rec || ((!rec.status || hasNews(rec)) && !state.later.has(rec) && !isWriting(rec) && !isBeingNamed(rec)); }
  /** Ours isn't in there any more. */
  const isChanged = (rec) => rec.status === 'filled' && !rec.edited && rec.plan.status === 'answer' && rec.field.kind !== 'file' && rec.field.kind !== 'checkbox' && (namesAnother(rec) || !isOursStill(rec, C.read(rec.field)));

  let lookTimer = 0, firstLookAt = null;
  /** Debounced, with a maximum wait like the run itself. */
  function lookSoon() {
    clearTimeout(lookTimer);
    firstLookAt ??= now();
    lookTimer = setTimeout(lookAgain, Math.max(0, Math.min(CONFIG.MUTATION_DEBOUNCE_MS, firstLookAt + CONFIG.MAX_DEBOUNCE_MS - now())));
  }
  /** Something on the page changed. New questions, or something to do for the ones that are known? */
  function lookAgain() {
    firstLookAt = null;
    if (state.filling || state.turned) { state.pendingRun = true; return; }
    const fields = C.scan(), seen = outline(fields), news = seen !== state.outline;
    state.outline = seen;
    if (news) emit('fields-changed', {}); // lets the assistant appear on pages that draw the form late
    if (state.armed && (news || fields.some(isOpen) || connected().some(isChanged))) runAutofill();
  }
  function observeRoot(root) {
    if (!state.observer || state.observed.has(root)) return;
    state.observed.add(root);
    state.observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'disabled', 'open'] });
  }
  function startObserver() {
    state.observer = new MutationObserver(onMutations);
    observeRoot(document); // the document, not <html>: some pages replace that element while starting
    state.waking = new MutationObserver(onAwake);
    state.waking.observe(document, { subtree: true, attributeFilter: ['value'], attributeOldValue: true });
    addEventListener('load', () => { if (state.filledEver.size) checkLater(); }, { once: true }); // a script that came last may have emptied the boxes
    addEventListener('popstate', () => { checkAddress(); if (state.armed) scheduleRun(); });
    addEventListener('pageshow', (e) => { // back/forward cache
      if (!e.persisted) return;
      if (state.filledEver.size) tell({ type: 'hasanify:report', stats: numbers() });
      if (state.armed) scheduleRun();
    });
  }
  /** Steps that change nothing we can observe: after a REAL click on a button or link, look again twice. */
  function onPageButton(e) {
    if (!isTheirs(e) || !state.armed || !C.closest(targetOf(e), 'button, a, [role="button"], input[type="submit"], input[type="button"]')) return;
    setTimeout(scheduleRun, 900);
    setTimeout(scheduleRun, 2500);
  }
  function teardown() {
    state.observer?.disconnect();
    state.waking?.disconnect();
    state.armed = false;
    clearTimeout(state.debounceTimer);
    clearInterval(state.pollTimer);
    state.verifyTimers.forEach(clearTimeout);
    state.pollTimer = null;
  }

  /** Fill by itself on this page. */
  function setArmed(armed) {
    const changed = state.armed !== !!armed;
    state.armed = !!armed;
    if (state.armed) startArmedPoll();
    if (changed) emit('armed', { armed: state.armed });
  }
  /** … and on the pages of this site that the tab opens within the hour. Said when an application is really being filled. */
  const followOn = () => tell({ type: 'hasanify:setTabArmed', site: siteHere(), armed: state.armed });
  const listed = () => { const host = location.hostname; return Page.isApplicationHost(location.href) || (state.settings?.knownAtsHosts ?? []).some((h) => host === h || host.endsWith(`.${h}`)); };
  /** A job board, or a career page that one runs for an employer. */
  function isKnownAts() { return listed() || Page.hosted(); }
  /** May filling start here without a press? On the address of a board, or where the applicant has pressed the button before and a board runs the page. */
  const isTrusted = () => isSafe() && (listed() || (!!state.siteNote?.pressed && Page.hosted()));

  // ── Frames ──────────────────────────────────────────────────────────────
  // Any page can hold a frame of any site: the form of a board, a chat, an advert, or something nobody is meant to see.

  /** Which frame of which frame is this? → [2, 0], [] for the page itself, null when it stands in a shadow root: nobody counts those */
  function wayHere() {
    const way = [];
    for (let w = window; w !== window.top; w = w.parent) {
      const i = Array.from({ length: w.parent.length }, (_, k) => w.parent[k]).indexOf(w);
      if (i < 0) return null;
      way.unshift(i);
    }
    return way;
  }
  /** How much can be seen of every frame in this page, in the order in which Chrome counts them. */
  function framesHere() {
    const all = window.length ? C.collect('iframe, frame, object') : [];
    return Array.from({ length: window.length }, (_, i) => { const el = all.find((f) => f.contentWindow === window[i]); return el && !C.isCovered(el) ? C.sizeSeen(el) : [0, 0]; });
  }
  /** For the background, which chooses the frames that are filled when the button is pressed. */
  async function lookAround() {
    const way = wayHere(), found = C.scan().length > 0;
    if (found) await ready();
    const work = found && survey().some((r) => r.plan.status === 'answer' && /^(?:links|experience|education|workAuth|skills)\./.test(r.plan.key)); // more than who they are
    const size = way ? null : await Promise.race([inFront().then(() => [innerWidth, innerHeight]), sleep(300).then(() => [0, 0])]);
    return { site: Page.siteOf(location.hostname ? location.href : origin), known: isSafe() && listed(), armed: state.armed, verdict: found ? judgePage() : '', job: OF_A_JOB.test(norm(`${location.pathname} ${document.title}`)) || !!Page.posting(), work, way, size, frames: framesHere() };
  }
  /** What the background makes of this frame. → { seen, mine: it may be filled, site: whose it is } */
  const aboutFrame = async () => (FRAMED ? (await send({ type: 'hasanify:frame' }).catch(() => null)) ?? {} : { seen: true, mine: true });
  /** When this frame is really in front of the applicant: drawn, nothing over it, large enough to be read. A cookie window may have to go first. */
  const inFront = () => new Promise((resolve) => {
    let eye = null;
    const watch = () => {
      eye?.disconnect();
      eye = new IntersectionObserver((seen) => {
        if (!seen.at(-1).isVisible || innerWidth < 250 || innerHeight < 150) return;
        eye.disconnect();
        removeEventListener('resize', watch);
        resolve();
      }, { trackVisibility: true, delay: 100 });
      eye.observe(document.documentElement);
    };
    addEventListener('resize', watch);
    watch();
  });

  // ═════════════════════════════════════════════════════════════════════════
  // 13. Messages, listeners, start
  // ═════════════════════════════════════════════════════════════════════════

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    const type = msg?.type;
    if (type === 'hasanify:changed') { // in the dashboard, or an answer was learned on another page: applies at once
      if (msg.settings) { state.settings = mergeWithDefaults(DEFAULT_SETTINGS, msg.settings); emit('settings-changed', {}); }
      if (msg.profile) for (const rec of state.records.values()) if (rec.status !== 'filled') rec.ai = null; // it was made from the old profile
      if (msg.profile && state.profile) loadContext().then(() => emit('settings-changed', {}), () => {});
      return false;
    }
    if (type === 'hasanify:insertText') { // sent to the frame of the last used field
      insertText(String(msg.text ?? ''), msg).then(sendResponse, () => sendResponse({ ok: false }));
      return true;
    }
    if (type === 'hasanify:getPageInfo' && !FRAMED) sendResponse({ ok: true, info: Page.info() });
    return false;
  });

  const LISTENERS = {
    pointerdown: [onUse, onAim], keydown: [onUse, onAim], keyup: [onAim], click: [onUse, onAim, onEntryClick, onChecked, onPageButton],
    input: [onEdit], change: [onEdit, onFile, onChecked], paste: [onEdit], cut: [onEdit], drop: [onEdit, onFile],
    focusin: [onAim], focusout: [onChecked, onAway], reset: [onReset],
  };
  const heard = new WeakSet(), hearing = new Set();
  /** One event may pass several of our listeners: "change" stays inside a shadow root, "input" comes out of it. */
  function onEvent(e) {
    if (!isAlive()) { retire(); return; }
    if (heard.has(e) || !isEl(targetOf(e))) return;
    if (e.isTrusted ? isTheirs(e) || C.isActing() : true) heard.add(e);
    for (const fn of LISTENERS[e.type]) fn(e);
    if (held && isTheirs(e)) checkHeldSoon();
  }
  /** Safe to call again. Editors with a page of their own and closed shadow roots keep their events to themselves. */
  function listenIn(root) {
    hearing.add(root);
    for (const type of Object.keys(LISTENERS)) root.addEventListener(type, onEvent, true);
    if (root !== document) Hands.listenIn(root);
  }
  listenIn(document);
  /** They clicked into an editor with a page of its own, which was written after the last look at the form. */
  addEventListener('blur', () => setTimeout(() => {
    const at = document.activeElement;
    if (at?.localName !== 'iframe' || !isAlive() || C.isActing() || state.filling) return;
    const field = C.scan().find((f) => f.rich && f.rich.ownerDocument.defaultView?.frameElement === at);
    if (!field) return;
    listenIn(field.rich.ownerDocument);
    if (!C.contains(field.rich, state.lastFocused?.el)) aimAt(field, field.rich);
  }));
  addEventListener('click', onPossibleSubmit, true);
  addEventListener('submit', onPossibleSubmit, true);
  const onLeaving = () => { harvestAnswers({ leaving: true }); sendSiteStats(); Memory.flush(); };
  addEventListener('pagehide', onLeaving);
  globalThis.navigation?.addEventListener('navigate', onGoing);
  const onHidden = () => (document.hidden ? sendSiteStats() : tryAgainInFront());
  document.addEventListener('visibilitychange', onHidden);

  /** The extension was updated, reloaded or switched off: this copy can't do anything any more, and must not be in the way. */
  function retire() {
    teardown();
    Hands.stop();
    for (const root of hearing) for (const type of Object.keys(LISTENERS)) root.removeEventListener(type, onEvent, true);
    removeEventListener('click', onPossibleSubmit, true);
    removeEventListener('submit', onPossibleSubmit, true);
    removeEventListener('pagehide', onLeaving);
    globalThis.navigation?.removeEventListener('navigate', onGoing);
    document.removeEventListener('visibilitychange', onHidden);
    held = null;
    document.getElementById('hasanify-style')?.remove();
    for (const el of C.collect('[data-hasanify]')) el.removeAttribute('data-hasanify');
    emit('retired', {}); // to the assistant of this copy
  }
  document.addEventListener(TAKES_OVER, function handOver() {
    if (isAlive()) return;
    document.removeEventListener(TAKES_OVER, handOver);
    retire();
    document.dispatchEvent(new CustomEvent(HANDS_OVER, { detail: JSON.stringify(Memory.notes()) }));
  });
  globalThis.__hasanifyRetire = retire;

  (async function init() {
    // Injected long after the page was loaded (fresh install, first use on this tab): what is in the form may be the applicant's work.
    const nav = performance.getEntriesByType('navigation')[0], cameAt = globalThis.__hasanifyStarter?.at ?? now(); // in a frame it is called for when the form turns up
    state.late = document.readyState === 'complete' && !!nav?.loadEventEnd && cameAt - nav.loadEventEnd > 4000;
    let tab;
    try { tab = await startPage(); } catch { return; } // the extension was reloaded; pressing Autofill injects a fresh copy
    if (FRAMED && !tab.armed) tab.armed = await ready().then(aboutFrame).then((f) => !!f.mine && (tab.around || !!f.asked), () => false); // the form turned up after the button was pressed on the page around it
    startObserver();
    const trusted = isTrusted(), starts = tab.armed || (trusted && state.settings.autoFillOnKnownATS);
    if (!starts && FRAMED && !C.scan().length) { // a component of the page that draws its form later
      for (let i = 0; i < 60 && isAlive() && !state.armed && !C.scan().length; i++) await sleep(500);
      if (!isAlive() || state.armed || !C.scan().length) return;
      const frame = await aboutFrame();
      if (frame.mine && frame.asked) tab.armed = true;
    }
    if (!tab.armed && !starts && !(trusted && tab.recent)) return; // on any other site the assistant waits for the button
    // Where the button was pressed earlier it is enough that the page around it shows the frame.
    if (FRAMED) await Promise.race([inFront(), ...(tab.armed ? [aboutFrame().then((f) => f.seen || new Promise(() => {}))] : [])]);
    if (starts || tab.armed) {
      if (state.armed) return; // the applicant pressed Autofill meanwhile
      if (tab.armed) state.asked = 'earlier'; // pressed on an earlier page of this application
      setArmed(true);
      await (state.siteNote?.slow ? waitForQuiet(1500, 10000) : waitForQuiet()); // let the page finish building itself
      scheduleRun();
    } else {
      await waitForQuiet();
      for (const delay of [0, 2500, 6000]) { // forms often turn up late
        await sleep(delay);
        if (state.armed) return;
        if (C.scan().length && await ready().then(() => judgePage() === 'application', () => false)) { log('following the application to', location.hostname); setArmed(true); scheduleRun(); return; }
      }
    }
  })();
})();
