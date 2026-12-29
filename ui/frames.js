/**
 * Hasanify — one assistant per tab.
 *
 * Application forms often sit in a frame of the company's own page (Greenhouse,
 * Comeet, iCIMS). A frame is as tall as its form: an assistant in there scrolls
 * away with it, and the page around it would show a second one that knows
 * nothing. So the assistant always belongs to the page. A frame with a form
 * tells it what its engine found and did, and does what the assistant asks.
 *
 *   frame → hasanify:toPage  → background → hasanify:fromFrame → page
 *   page  → hasanify:toFrame → background → hasanify:frameCall → frame
 *
 * For the assistant a form in a frame is an engine like the one next to it.
 */
(() => {
  'use strict';
  const EVENTS = ['run-start', 'progress', 'run-end', 'presubmit', 'presubmit-over', 'application-logged', 'application-unlogged', 'uploads-changed', 'learning-changed', 'armed', 'fields-changed'];
  const CALLS = ['fill', 'setArmed', 'attachToUpload', 'saveLearned', 'dismissLearned', 'confirmReview', 'applyMismatch', 'applyAllMismatches', 'dismissMismatch', 'reveal', 'submitAnyway', 'letGo', 'askPlainly', 'diagnostics', 'setPresubmitUI'];
  const FRAMED = window !== window.top;

  const send = async (message) => { try { return await chrome.runtime.sendMessage(message) ?? { ok: false }; } catch { return { ok: false }; } };
  /** What can travel: no elements, no functions. */
  const plain = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v, (k, x) => (x instanceof Node || typeof x === 'function' ? undefined : x))));

  // A file crosses as text: messages between frames hold nothing else.
  const pack = (file) => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done({ name: file.name, type: file.type, data: String(r.result).split(',')[1] ?? '' }); r.onerror = () => fail(r.error); r.readAsDataURL(file); });
  const unpack = ({ name, type, data }) => new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name, { type });

  /**
   * In a frame: hand this engine to the assistant of the page.
   *   isForm(matched)  does what was found make this an application form?
   *   alone()          nobody answers there (the page can't run the extension): the frame needs its own assistant
   *   together()       the page answers after all
   */
  function share(engine, { isForm, alone, together }) {
    const id = [...crypto.getRandomValues(new Uint32Array(3))].join('-'); // randomUUID doesn't exist on http pages
    const WAITS = [300, 700, 1500, 3000, 5000];
    let known = false, tries = 0, timer = 0, matched = 0, later = 0, onItsWay = false;

    async function tell(event = '', detail = null) {
      const res = await send({ type: 'hasanify:toPage', id, event, detail: plain(detail), matched, summary: plain(engine.getSummary()), about: engine.about(), known: engine.isKnownAts() });
      if (res.ok) { tries = 0; engine.setPresubmitUI(!!res.shows); together(); return; }
      // The page may still be loading: its scripts start later than ours.
      clearTimeout(timer);
      if (tries < WAITS.length) timer = setTimeout(() => tell(), WAITS[tries++]); else alone();
    }
    /** How far a run has come: once per question, so only that, and one at a time. A page that was loaded again meanwhile asks for the rest. */
    async function tellProgress(detail) {
      if (onItsWay) return;
      onItsWay = true;
      const res = await send({ type: 'hasanify:toPage', id, event: 'progress', detail: plain(detail) });
      onItsWay = false;
      if (res.anew) tell();
    }
    async function look() {
      const found = await engine.preview().catch(() => null);
      if (!found) return;
      matched = Math.max(matched, found.matched + engine.getSummary().matched);
      if (known || isForm(matched)) { known = true; tell('fields-changed'); }
    }

    for (const name of EVENTS) {
      engine.events.addEventListener(name, (e) => {
        if (name === 'fields-changed') { clearTimeout(later); later = setTimeout(look, 150); return; }
        if (name === 'run-start') known = true; // the toolbar button: something here is being filled
        if (!known) return;
        if (name === 'progress') tellProgress(e.detail); else tell(name, name === 'run-end' ? { uploads: e.detail?.uploads } : e.detail);
      });
    }
    chrome.runtime.onMessage.addListener((msg, _, reply) => {
      if (msg?.type === 'hasanify:pageReady') { tries = 0; if (known) tell(); return false; }
      if (msg?.type !== 'hasanify:frameCall' || msg.id !== id || !CALLS.includes(msg.call)) return false;
      const args = (msg.args ?? []).map((a) => (a?.file ? unpack(a.file) : a));
      Promise.resolve().then(() => engine[msg.call](...args)).then((value) => reply({ ok: true, value: plain(value), summary: plain(engine.getSummary()) }), (err) => reply({ ok: false, error: String(err?.message ?? err) }));
      return true;
    });
    addEventListener('pagehide', () => { if (known) send({ type: 'hasanify:toPage', id, gone: true }); });
    setTimeout(look, 700); // single page applications draw their form first
  }

  /** In the page: the engine of a form in a frame, with the same handles as the one next to the assistant. */
  class FrameEngine {
    #to;
    events = new EventTarget();
    constructor(frameId, id) {
      this.#to = { frameId, id };
      for (const call of CALLS) this[call] ??= (...args) => this.#ask(call, args);
    }
    get id() { return this.#to.id; }
    hear({ matched, summary, about, known }) { Object.assign(this, { matched, summary, known, about: () => about }); }
    getSummary() { return this.summary; }
    isKnownAts() { return this.known; }
    preview() { return Promise.resolve({ matched: this.matched }); }
    async attachToUpload(id, file) { return this.#ask('attachToUpload', [id, file instanceof File ? { file: await pack(file) } : file]); }
    async #ask(call, args) {
      const res = await send({ type: 'hasanify:toFrame', ...this.#to, call, args });
      if (res.summary) this.summary = res.summary;
      else if (res.lost) this.events.dispatchEvent(new CustomEvent('gone'));
      return res.value;
    }
  }

  /**
   * In the page: hear of the forms in its frames.
   *   joined(engine) / left(engine)   a form turned up, or its frame shows something else now
   *   shows()                         will the assistant be on the page? Then it also shows the check before sending
   */
  function gather({ joined, left, shows }) {
    const engines = new Map();
    const drop = (frameId) => { const e = engines.get(frameId); if (e) { engines.delete(frameId); left(e); } };
    chrome.runtime.onMessage.addListener((msg, _, reply) => {
      if (msg?.type !== 'hasanify:fromFrame') return false;
      let engine = engines.get(msg.frameId);
      if (msg.gone) { if (engine?.id === msg.id) drop(msg.frameId); return false; }
      const fresh = engine?.id !== msg.id;
      if (!msg.summary && (fresh || !engine.summary)) { reply({ ok: true, anew: true }); return false; }
      if (fresh) { drop(msg.frameId); engine = new FrameEngine(msg.frameId, msg.id); engines.set(msg.frameId, engine); engine.events.addEventListener('gone', () => { if (engines.get(msg.frameId) === engine) drop(msg.frameId); }); }
      if (msg.summary) engine.hear(msg);
      if (fresh) joined(engine);
      if (msg.event) engine.events.dispatchEvent(new CustomEvent(msg.event, { detail: msg.detail ?? {} }));
      reply({ ok: true, shows: shows() });
      return false;
    });
    send({ type: 'hasanify:pageReady' });
  }

  globalThis.HasanifyFrames = Object.freeze({ FRAMED, share, gather });
})();
