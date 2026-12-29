/**
 * Hasanify — start in a frame
 * ---------------------------------------------------------------------------
 * The page itself always gets the engine. Its frames are advertisements, videos and chats most of the time, often dozens of them:
 * there only this small watcher runs, and it calls for the engine when something to fill in turns up.
 */
(() => {
  'use strict';
  if (window === window.top || globalThis.__hasanifyAlive?.()) return;
  const before = globalThis.__hasanifyStarter;
  before?.stop();

  const CONTROL = 'input:not([type="hidden"]), select, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="listbox"], [role="radio"], [role="checkbox"], [role="switch"]';
  /** Something to fill in, or a component that may hide it. */
  const wanted = () => !!document.querySelector(CONTROL) || [...document.getElementsByTagName('*')].some((el) => el.localName.includes('-') || el.shadowRoot);

  let timer = 0, pause = 100;
  const observer = new MutationObserver(() => { timer ||= setTimeout(look, pause); });
  function look() {
    timer = 0;
    pause = Math.min(pause * 1.5, 1500); // an animated advertisement never rests
    if (!wanted()) return;
    stop();
    try { chrome.runtime.sendMessage({ type: 'hasanify:start' }).catch(() => {}); } catch { /* the extension was updated: its new version looks after this frame */ }
  }
  function stop() { observer.disconnect(); clearTimeout(timer); }

  globalThis.__hasanifyStarter = { wanted, stop, at: before?.at ?? performance.now() };
  observer.observe(document, { childList: true, subtree: true });
  look();
})();
