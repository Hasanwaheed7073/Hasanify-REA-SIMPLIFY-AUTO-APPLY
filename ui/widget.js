/**
 * Hasanify — on-page assistant.
 *
 * A small launcher at the edge of application pages that expands into a panel: detect → "Autofill" → live progress →
 * what was filled, what still needs you, attachments, answers that differ from your profile, the check before submit.
 *
 * Isolated in a closed Shadow DOM so site styles can't break it and it can't break the site. Mounted on <html> (not
 * <body>) so forms and mutation-heavy SPAs don't own it. It asks engines (content.js), and knows no element of the page:
 * that is how it can speak for a form in a frame too (ui/frames.js).
 *
 * Its buttons give the applicant's answers away, and a page may want to press them. So no button listens for itself:
 * everything comes in through hear(), and a press counts only when the applicant made it, on a button they could see.
 */
(() => {
  'use strict';
  const engine = globalThis.HasanifyEngine, Frames = globalThis.HasanifyFrames;
  if (!engine) return;
  // One assistant per live engine. After an extension update a fresh content.js
  // creates a NEW engine, so it starts again against that one.
  if (globalThis.__hasanifyWidget === engine) return;
  globalThis.__hasanifyWidget = engine;
  const { computeCompleteness } = globalThis.HasanifySchema, Controls = globalThis.HasanifyControls, Address = globalThis.HasanifyAddress;

  // Remove buttons left on the page by a previous (now disconnected) version.
  for (const old of document.querySelectorAll('hasanify-assistant, [data-hasanify-ignore]')) try { old.remove(); } catch { /* it had the focus, noticed that it is dead, and was faster */ }
  if (!/^(?:text\/html|application\/xhtml\+xml)$/.test(document.contentType)) return; // a picture, a feed

  /** False once the extension was updated/reloaded under this page. */
  const alive = () => { try { return globalThis.__hasanifyWidget === engine && !!chrome.runtime?.id; } catch { return false; } };
  const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

  const POS_KEY = 'hasanify.widget';
  /** What stood there for less than this wasn't meant: the press was already on its way. */
  const A_LOOK = 300, A_MOMENT = 600;
  const MIN_MATCHED_TO_SHOW = 3;
  /** Does what was recognized make this an application form? */
  const isForm = (matched, known) => matched >= MIN_MATCHED_TO_SHOW || (known && matched > 0);

  // ── Icons (inline SVG, 1.75 stroke) ─────────────────────────────────────
  const logo = () =>
    '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="6" fill="#1D1B17"/>' +
    '<path d="M10 8.5v15M21.5 8.5v15M10 16h11.5" stroke="#F3F0E8" stroke-width="3.1" stroke-linecap="square" fill="none"/>' +
    '<rect x="20" y="25.2" width="7" height="2.6" fill="#C2552F"/></svg>';
  const I = {
    bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/></svg>`,
    arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>`,
    idcard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.5 1.8-2.3 3.2-2.3s2.6.8 3.2 2.3M14.5 10h4M14.5 13.5h3"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
    insert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 10 4 15l5 5"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/></svg>`,
    grip: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>`,
  };

  // They go into the style sheet as values. Under the name of a variable a page could take our colours away (CSS.registerProperty).
  const THEME = {
    paper: '#F3F0E8', sheet: '#FBF9F4', ink: '#1D1B17', 'ink-2': '#3F3B33', muted: '#736C60', faint: '#A39B8C',
    line: '#E3DDD0', 'line-2': '#CFC7B6', soft: '#ECE7DC',
    brand: '#A9442A', 'brand-ink': '#8C3720', 'brand-soft': '#F2E2D8',
    ok: '#3E6B48', warn: '#9A6200', 'warn-bg': '#F5EBD2',
  };
  const FONTS = {
    sans: '"Segoe UI Variable Text", "Segoe UI", -apple-system, "Helvetica Neue", Arial, sans-serif',
    serif: '"Iowan Old Style", "Sitka Text", Charter, Cambria, Georgia, serif',
    mono: 'ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace',
  };
  /** Without the fonts the page brings along under the same name: they could make our words say something else. */
  function styles() {
    const bare = (name) => name.replace(/["']/g, '').trim().toLowerCase(), theirs = new Set([...document.fonts].map((f) => bare(f.family)));
    return CSS.replace(/var\(--([\w-]+)\)/g, (_, name) => THEME[name] ?? FONTS[name].split(',').filter((f) => !theirs.has(bare(f))).join());
  }

  const CSS = `
    :host { all: initial; }
    :host::backdrop { display: none !important; }
    * { box-sizing: border-box; }
    .root {
      position: fixed; right: 18px;
      display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      font: 13px/1.45 var(--sans);
      color: var(--ink); -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums;
    }
    svg { width: 100%; height: 100%; display: block; }
    button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; padding: 0; }
    button:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--sheet), 0 0 0 4px rgba(169,68,42,.55); }
    .panel:focus { outline: none; }

    /* Launcher: a plain ink tab on the page edge */
    .launcher {
      position: relative; width: 46px; height: 46px; border-radius: 6px; padding: 0; touch-action: none;
      background: var(--ink); box-shadow: 0 1px 0 rgba(255,255,255,.08) inset, 0 10px 22px -12px rgba(29,27,23,.7);
      transition: transform .2s cubic-bezier(.3,1.4,.5,1), background .15s;
    }
    .launcher:hover { transform: translateX(-3px); }
    .launcher:active { transform: translateX(-1px); }
    .launcher svg { border-radius: 6px; }
    .launcher .count {
      position: absolute; top: -7px; left: -9px; min-width: 20px; height: 18px; padding: 0 5px; border-radius: 3px;
      background: var(--ok); color: #fff; font: 600 11px/18px var(--mono); text-align: center;
      box-shadow: 0 0 0 2px var(--paper);
    }
    .launcher .count.warn { background: var(--brand); }

    /* Panel: a sheet of paper */
    .panel {
      width: min(344px, calc(100vw - 36px)); max-height: min(640px, calc(100vh - 24px)); display: flex; flex-direction: column;
      background: var(--paper); border-radius: 6px; overflow: hidden; border: 1px solid var(--line-2);
      box-shadow: 0 1px 0 rgba(61,47,25,.05), 0 22px 48px -24px rgba(61,47,25,.55);
      animation: pop .26s cubic-bezier(.3,1.25,.5,1);
    }
    @keyframes pop { from { transform: translateX(10px); } }
    .head { display: flex; align-items: center; gap: 9px; padding: 11px 10px 10px 14px; cursor: grab; user-select: none; touch-action: none;
      border-bottom: 2px solid var(--ink); }
    .head:active { cursor: grabbing; }
    .head .logo { width: 24px; height: 24px; flex: none; }
    .head .brand { font: 600 17px var(--serif); letter-spacing: -.01em; }
    .head .spacer { flex: 1; }
    .icon-btn { width: 26px; height: 26px; padding: 6px; border-radius: 3px; color: var(--muted); transition: background .15s, color .15s; }
    .icon-btn:hover { background: var(--soft); color: var(--ink); }

    .body { padding: 0 14px 14px; overflow-y: auto; }
    .job { padding: 12px 0 12px; border-bottom: 1px solid var(--line-2); margin-bottom: 12px; }
    .chip { display: inline-flex; align-items: center; gap: 6px; font: 500 11px var(--mono); color: var(--brand); }
    .chip::before { content: ""; width: 6px; height: 6px; border-radius: 1px; background: currentColor; }
    .job .client { float: right; max-width: 60%; padding: 1px 7px; border-radius: 3px; background: var(--brand-soft); color: var(--brand-ink); font-size: 12px; }
    .job .title { margin-top: 3px; font: 600 16px/1.25 var(--serif); color: var(--ink); }
    .job .meta { margin-top: 2px; color: var(--muted); font-size: 12px; }

    .cta {
      width: 100%; height: 40px; border-radius: 4px; display: flex; align-items: center; justify-content: center; gap: 8px;
      color: #FBF6EF; font-weight: 650; font-size: 14px;
      background: var(--brand); border: 1px solid var(--brand);
      transition: background .15s, transform .1s;
    }
    .cta:hover { background: var(--brand-ink); }
    .cta:active { transform: translateY(1px); }
    .cta:disabled { cursor: default; background: var(--muted); border-color: var(--muted); transform: none; }
    .cta .ico { width: 16px; height: 16px; }

    .progress { margin-top: 12px; }
    .bar { height: 3px; background: var(--line); overflow: hidden; }
    .bar > i { display: block; height: 100%; width: 0; background: var(--ink); transition: width .25s ease; }
    .progress .label { display: flex; justify-content: space-between; gap: 10px; margin-top: 6px; font-size: 12px; color: var(--muted); }
    .progress .label b { color: var(--ink-2); font-weight: 500; max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .progress .label span { font-family: var(--mono); font-size: 11.5px; }

    /* Stats: two numbers in a ruled row */
    .stats { display: grid; grid-template-columns: 1fr 1fr; margin-top: 12px; border-top: 1px solid var(--line-2); border-bottom: 1px solid var(--line-2); }
    .stat { padding: 9px 0 10px; }
    .stat + .stat { border-left: 1px solid var(--line); padding-left: 12px; }
    .stat .n { font: 600 26px/1.1 var(--serif); letter-spacing: -.02em; display: flex; align-items: baseline; gap: 6px; }
    .stat .n .dot { display: none; }
    .stat.ok .n { color: var(--ok); }
    .stat.warn .n { color: var(--brand); }
    .stat .k { color: var(--muted); font: 11.5px var(--mono); }

    .section-title { display: flex; align-items: center; gap: 8px; margin: 16px 0 6px; font: 600 11.5px var(--mono); color: var(--muted); }
    .section-title::after { content: ""; flex: 1; height: 1px; background: var(--line-2); }
    .list { display: flex; flex-direction: column; }
    .item { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 8px 2px 8px 10px;
      border-bottom: 1px solid var(--line); border-left: 2px solid var(--brand); background: transparent; color: var(--ink); transition: background .15s; }
    .item:hover { background: var(--sheet); }
    .item .t { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
    .item .go { width: 15px; height: 15px; flex: none; color: var(--faint); transition: transform .15s, color .15s; }
    .item:hover .go { transform: translateX(2px); color: var(--ink); }

    /* Unfilled-field report */
    .st-count { font: 600 11.5px var(--mono); color: var(--ink); }
    .report-tip { margin: 0 0 6px; font-size: 11.5px; color: var(--muted); }
    .report-tip:empty { display: none; }
    .ritem { display: flex; flex-direction: column; }
    .item .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .item .meta { font-size: 11px; color: var(--muted); font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .item.optional { border-left-color: var(--line-2); color: var(--ink-2); }
    .item.done { border-left-color: var(--ok); color: var(--muted); }
    .item.done .t { text-decoration: line-through; text-decoration-color: var(--faint); }
    .learn { margin: 0; padding: 8px 4px 10px 12px; border-left: 2px solid var(--ink); border-bottom: 1px solid var(--line); background: var(--sheet);
      font-size: 12px; color: var(--ink-2); }
    .learn q { display: block; margin: 3px 0 7px; color: var(--ink); font-family: var(--serif); font-size: 13px; font-style: italic; quotes: "“" "”";
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .learn .acts { display: flex; gap: 6px; }
    .learn button { height: 26px; padding: 0 10px; border-radius: 3px; font-size: 12px; font-weight: 600; transition: background .15s; }
    .learn .save { color: var(--paper); background: var(--ink); }
    .learn .save:hover { background: var(--brand); }
    .learn .skip { color: var(--muted); }
    .learn .skip:hover { background: var(--soft); color: var(--ink); }
    .learn.saved { border-left-color: var(--ok); color: var(--ok); font-weight: 600; }
    .more { margin-top: 4px; height: 28px; padding: 0 2px; color: var(--brand); font-size: 12px; font-weight: 600; text-align: left; }
    .more:hover { text-decoration: underline; text-underline-offset: 3px; }
    /* Page value differs from the profile (Workday resume parsing etc.) */
    .item.differs { border-left-color: #3A5F8C; }
    .diff-vals { display: grid; grid-template-columns: auto 1fr; gap: 1px 8px; padding: 0 4px 8px 12px; border-left: 2px solid #3A5F8C;
      border-bottom: 1px solid var(--line); font-size: 11.5px; color: var(--muted); }
    .diff-vals b { color: var(--ink); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .diff-vals .acts { grid-column: 1 / -1; display: flex; gap: 6px; margin-top: 5px; }
    .diff-vals button { height: 24px; padding: 0 9px; border-radius: 3px; font-size: 11.5px; font-weight: 600; }
    .diff-vals .use { color: var(--paper); background: var(--ink); }
    .diff-vals .use:hover { background: var(--brand); }
    .diff-vals .keep { color: var(--muted); }
    .diff-vals .keep:hover { background: var(--soft); color: var(--ink); }
    .diff-all { margin-top: 6px; height: 28px; padding: 0 10px; border-radius: 3px; border: 1px solid var(--line-2); color: var(--ink); font-size: 12px; font-weight: 600; }
    .diff-all:hover { background: var(--sheet); }
    .all-done { display: flex; align-items: center; gap: 9px; padding: 10px 0; border-bottom: 1px solid var(--line-2);
      color: var(--ok); font-weight: 500; margin-top: 10px; }
    .all-done .ico { width: 16px; height: 16px; flex: none; }

    .profile-card { display: flex; align-items: center; gap: 12px; margin-top: 14px; padding: 11px 12px; border-radius: 4px; border: 1px dashed var(--faint); }
    .ring { width: 34px; height: 34px; flex: none; border-radius: 3px; display: grid; place-items: center; border: 1px solid var(--line-2); font: 600 10.5px var(--mono); }
    .ring::before { content: attr(data-v); }
    .profile-card .txt { flex: 1; font-size: 12px; color: var(--muted); }
    .profile-card .txt b { display: block; color: var(--ink); font-size: 13px; }
    .link { color: var(--brand); font-weight: 600; font-size: 12.5px; }
    .link:hover { text-decoration: underline; text-underline-offset: 3px; }
    .foot-links { display: flex; gap: 12px; align-items: center; }
    .link.muted { color: var(--muted); font-weight: 500; font-size: 11.5px; }

    .foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px;
      border-top: 1px solid var(--line-2); background: var(--sheet); }
    .toggle { display: flex; align-items: center; gap: 9px; cursor: pointer; font-size: 12.5px; color: var(--ink-2); }
    .switch { width: 30px; height: 17px; border-radius: 99px; background: var(--line-2); position: relative; transition: background .2s; flex: none; }
    .switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 13px; height: 13px; border-radius: 50%; background: var(--sheet);
      transition: transform .22s cubic-bezier(.3,1.4,.5,1); }
    .toggle[aria-checked="true"] .switch { background: var(--ink); }
    .toggle[aria-checked="true"] .switch::after { transform: translateX(13px); }
    .hidden { display: none !important; }

    /* Quick access: edge tab under the launcher + header button (open the side panel) */
    .qa-tab { width: 46px; height: 34px; padding: 8px 13px; border-radius: 6px; color: var(--ink-2); background: var(--paper);
      border: 1px solid var(--line-2); box-shadow: 0 10px 22px -14px rgba(29,27,23,.6); transition: transform .2s cubic-bezier(.3,1.4,.5,1), color .15s; }
    .qa-tab:hover { transform: translateX(-3px); color: var(--brand); }
    .qa-btn { display: flex; align-items: center; gap: 5px; height: 26px; padding: 0 8px 0 6px; border-radius: 3px;
      font-size: 12px; font-weight: 600; color: var(--ink-2); border: 1px solid var(--line-2); background: var(--sheet); margin-right: 2px; flex: none; white-space: nowrap; transition: border-color .15s, color .15s; }
    @media (max-width: 350px) { .qa-btn span { display: none; } }
    .qa-btn svg { width: 15px; height: 15px; }
    .qa-btn:hover { border-color: var(--ink-2); color: var(--ink); }

    /* Attachments (resume / cover letter) */
    .uploads { display: flex; flex-direction: column; border-top: 1px solid var(--line-2); }
    .up { padding: 10px 0 11px; border-bottom: 1px solid var(--line); }
    .up-top { display: flex; align-items: center; gap: 10px; }
    .up-ico { width: 28px; height: 34px; border-radius: 2px 7px 2px 2px; flex: none; display: grid; place-items: center;
      background: #fff; border: 1px solid var(--line-2); color: var(--brand); font: 700 9px var(--mono); }
    .up.done .up-ico { color: var(--ok); }
    .up-txt { flex: 1; min-width: 0; }
    .up-txt b { display: block; font-size: 13px; font-weight: 600; }
    .up-txt span { display: block; font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .up.pending .up-txt span { color: var(--brand); }
    .up.done .up-txt span { color: var(--ok); }
    .up-go { width: 24px; height: 24px; padding: 5px; border-radius: 3px; color: var(--faint); flex: none; }
    .up-go:hover { background: var(--soft); color: var(--ink); }
    .up-actions { display: flex; gap: 6px; margin-top: 8px; padding-left: 38px; }
    .up-btn { flex: 1; height: 30px; border-radius: 3px; font-size: 12.5px; font-weight: 600; border: 1px solid var(--line-2);
      background: var(--sheet); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 8px; transition: border-color .15s, background .15s; }
    .up-btn:hover { border-color: var(--ink-2); background: #fff; }
    .up-btn.primary { border-color: var(--ink); color: var(--paper); background: var(--ink); }
    .up-btn.primary:hover { background: var(--brand); border-color: var(--brand); }
    /* "Check this": filled but uncertain */
    .item.review { border-left-color: var(--warn); background: var(--warn-bg); }
    .item.review:hover { background: #F0E2C2; }
    .item.review .meta { color: var(--warn); }
    .looks-right { align-self: flex-end; margin: 4px 0 6px; height: 24px; padding: 0 9px; border-radius: 3px; font-size: 11.5px; font-weight: 600;
      color: var(--warn); border: 1px solid #DCC28A; background: var(--sheet); transition: background .15s; }
    .looks-right:hover { background: var(--warn-bg); }
    .ai-note { margin-top: 10px; font-size: 11.5px; color: var(--warn); border-left: 2px solid var(--warn); padding: 4px 0 4px 9px; }

    /* Check before submit */
    .presubmit { margin-top: 12px; border: 1px solid var(--brand); border-top-width: 3px; border-radius: 4px; padding: 11px 12px 12px; background: var(--sheet); }
    .ps-head { display: flex; align-items: flex-start; gap: 8px; color: var(--brand); font-size: 13.5px; }
    .ps-head b { font: 600 15px/1.3 var(--serif); color: var(--ink); }
    .ps-ico { width: 17px; height: 17px; flex: none; margin-top: 1px; }
    .ps-list { display: flex; flex-direction: column; margin: 10px 0 12px; max-height: 240px; overflow: auto; border-top: 1px solid var(--line); }
    .ps-item { text-align: left; padding: 7px 2px; border-bottom: 1px solid var(--line); font-size: 12.5px; transition: background .15s; }
    .ps-item:hover { background: #fff; }
    .ps-item b { display: block; font-weight: 600; color: var(--ink); }
    .ps-item span { display: block; color: var(--brand); font-size: 11.5px; margin-top: 1px; }
    .ps-item.review span { color: var(--warn); }
    .ps-acts { display: flex; gap: 8px; }
    .ps-acts button { flex: 1; height: 32px; border-radius: 3px; font-size: 13px; font-weight: 600; transition: background .15s, border-color .15s; }
    .ps-acts button:disabled { opacity: .55; cursor: default; }
    .ps-fix { color: #FBF6EF; background: var(--brand); border: 1px solid var(--brand); }
    .ps-fix:hover { background: var(--brand-ink); }
    .ps-go { color: var(--ink-2); background: transparent; border: 1px solid var(--line-2); }
    .ps-go:hover { border-color: var(--ink-2); color: var(--ink); }
    .ready .ps-fix { color: var(--ink-2); background: transparent; border-color: var(--line-2); }
    .ready .ps-go, .ready .ps-go:hover { color: #FBF6EF; background: var(--brand); border-color: var(--brand); }
    .logged { margin-top: 12px; padding: 7px 0 7px 10px; border-left: 2px solid var(--ok); color: var(--ok); font-size: 12.5px; font-weight: 500; }
    .mode-note { margin-top: 6px; font-size: 11.5px; color: var(--muted); }
    .mode-note button { color: var(--brand); font-weight: 600; font-size: 11.5px; }
    .mode-note button:hover { text-decoration: underline; text-underline-offset: 2px; }
    .said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
    @media print { .root { display: none; } }
  `;

  // ── Markup ─────────────────────────────────────────────────────────────
  /** Our markup as nodes, read by a page of its own: pages sent as XHTML would read it as XML, and refuse it. */
  const paper = document.implementation.createHTMLDocument('');
  const markup = (text) => { const t = paper.createElement('template'); t.innerHTML = text; return document.importNode(t.content, true); };

  const HTML = `
    <style></style>
    <div class="root">
      <button class="launcher" data-act="open" title="Hasanify — autofill this application">
        ${logo()}<span class="count hidden"></span>
      </button>
      <button class="qa-tab" data-act="quick-access" title="Quick access — your profile, click to copy (Alt+Shift+C)">${I.idcard}</button>

      <section class="panel hidden" role="dialog" aria-label="Hasanify" tabindex="-1">
        <p class="said" data-ref="said" role="status"></p>
        <header class="head">
          <span class="logo">${logo()}</span>
          <span class="brand">Hasanify</span>
          <span class="spacer"></span>
          <button class="qa-btn" data-act="quick-access" title="Open Quick access side panel (Alt+Shift+C)">${I.idcard}<span>Quick access</span></button>
          <button class="icon-btn" data-act="minimize" title="Minimize">${I.minus}</button>
          <button class="icon-btn" data-act="close" title="Hide on this page">${I.close}</button>
        </header>

        <div class="body" data-view="autofill">
          <div class="presubmit hidden" data-ref="presubmit" role="alertdialog" aria-label="Before you submit">
            <div class="ps-head"><span class="ps-ico">${I.alert}</span><b data-ref="psTitle">Before you submit</b></div>
            <div class="ps-list" data-ref="psList"></div>
            <div class="ps-acts">
              <button class="ps-fix" data-ref="psFix" data-act="ps-fix">Let me fix</button>
              <button class="ps-go" data-ref="psGo" data-act="ps-go">Submit anyway</button>
            </div>
          </div>

          <div class="job">
            <span class="chip" data-ref="ats"></span>
            <b class="client hidden" data-ref="client"></b>
            <div class="title" data-ref="title"></div>
            <div class="meta" data-ref="detected"></div>
          </div>

          <button class="cta" data-act="fill"><span class="ico">${I.bolt}</span><span data-ref="ctaText">Autofill this page</span></button>

          <div class="progress hidden" data-ref="progress">
            <div class="bar"><i data-ref="bar"></i></div>
            <div class="label"><b data-ref="current"></b><span data-ref="count"></span></div>
          </div>

          <div class="stats hidden" data-ref="stats">
            <div class="stat ok"><div class="n"><span class="dot">${I.check}</span><span data-ref="filled">0</span></div><div class="k">fields filled</div></div>
            <div class="stat warn"><div class="n"><span class="dot">${I.alert}</span><span data-ref="todo">0</span></div><div class="k" data-ref="todoWord">need your input</div></div>
          </div>

          <div class="hidden" data-ref="uploadsWrap">
            <div class="section-title"><span>Attachments</span> <span class="st-count" data-ref="uploadCount"></span></div>
            <div class="uploads" data-ref="uploads"></div>
            <div class="mode-note">Resume: <b data-ref="mode"></b> · <button data-act="upload-settings">Change</button></div>
            <input type="file" data-ref="picker" accept=".pdf,.doc,.docx,.txt,.rtf,.odt" hidden />
          </div>

          <div class="logged hidden" data-ref="logged"></div>
          <div class="all-done hidden" data-ref="allDone"><span class="ico">${I.check}</span>Everything in your profile is filled. Read it over, then submit.</div>

          <div class="ai-note hidden" data-ref="aiNote"></div>

          <div class="hidden" data-ref="diffWrap">
            <div class="section-title"><span>Differs from your profile</span> <span class="st-count" data-ref="diffCount"></span></div>
            <div class="report-tip">The site already filled these (often from your resume) with something other than your profile. Blue outlines on the page.</div>
            <div class="list" data-ref="diffs"></div>
            <button class="diff-all hidden" data-ref="diffAll">Use my profile for all</button>
          </div>

          <div class="hidden" data-ref="attentionWrap">
            <div class="section-title"><span data-ref="reportTitle">Unfilled fields</span> <span class="st-count" data-ref="reportCount"></span></div>
            <div class="report-tip" data-ref="reportTip"></div>
            <div class="list" data-ref="attention"></div>
            <button class="more hidden" data-ref="reportMore"></button>
          </div>

          <div class="profile-card hidden" data-ref="profileCard">
            <div class="ring" data-ref="ring" data-v="0%"></div>
            <div class="txt"><b data-ref="profileHeadline">Finish your profile</b><span data-ref="profileMissing"></span></div>
            <button class="link" data-act="profile">Edit</button>
          </div>
        </div>

        <footer class="foot">
          <button class="toggle" role="switch" aria-checked="false" data-act="armed">
            <span class="switch"></span><span>Autofill next steps</span>
          </button>
          <span class="foot-links"><button class="link muted" data-act="diag" title="Copy the structure of this form (no personal values) to send for support">Copy diagnostics</button><button class="link" data-act="profile">Profile</button></span>
        </footer>
      </section>
    </div>`;

  /** The style of our own element. Every property is set, and set as important: the style sheets of the page change nothing here. */
  const FRONT = 'all: initial !important; direction: ltr !important; display: block !important; position: fixed !important; inset: 0 auto auto 0 !important; margin: 0 !important; z-index: 2147483647 !important;';

  /**
   * The assistant. It shows itself when there is a form, and is put together only then: most pages hold no application.
   * It speaks for every form of the page: the one beside it, and those in frames.
   */
  function Assistant() {
    let host = null, shadow, root, launcher, qaTab, panel, picker;
    const $ = (sel) => shadow.querySelector(sel);
    const ref = (name) => shadow.querySelector(`[data-ref="${name}"]`);

    const ui = { open: false, dismissed: false, top: 120, holding: null, showAllMissed: false, progress: null, note: '', notedAt: '' };
    const over = new AbortController(); // ends everything that listens for this assistant

    function build() {
      host = document.createElement('div'); // a name with a hyphen could be defined by the page: that would open our shadow root to it
      host.setAttribute('data-hasanify-ignore', '');
      shadow = host.attachShadow({ mode: 'closed' });
      shadow.append(markup(HTML));
      [root, launcher, qaTab, panel, picker] = ['.root', '.launcher', '.qa-tab', '.panel', '[data-ref="picker"]'].map($);
      picker.addEventListener('change', () => {
        const file = picker.files?.[0], u = pickTarget;
        pickTarget = null;
        if (file && u) u.src.attachToUpload(u.id, file).then(redraw, redraw);
      });
      showParts();
      for (const part of [launcher, qaTab, panel]) watch.observe(part);
    }

    // ── The forms it speaks for ──────────────────────────────────────────────
    /** engine → what happened there: { running, hasRun, detected } */
    const sources = new Map();
    /**
     * The page around a form in a frame often asks something itself (a search box, job alerts). That is no part of the
     * application: next to a form in a frame, the page counts only when it holds a real form too.
     */
    function forms() {
      const all = [...sources].filter(([src, s]) => isForm(s.detected, src.isKnownAts())).map(([src]) => src);
      const framed = all.some((src) => src !== engine);
      const list = framed ? all.filter((src) => src !== engine || sources.get(src).detected >= MIN_MATCHED_TO_SHOW) : all;
      if (list.length) return list;
      const ran = [...sources].filter(([, s]) => s.hasRun).map(([src]) => src);
      return ran.length ? ran : [engine];
    }
    const main = () => forms().reduce((a, b) => (sources.get(b).detected > sources.get(a).detected ? b : a));
    /** Everything the forms report, as one. Every row knows where it comes from. */
    function report() {
      const all = forms().map((src) => ({ src, sum: src.getSummary() ?? {} }));
      const rows = (k) => all.flatMap(({ src, sum }) => (sum[k] ?? []).map((r) => ({ ...r, src })));
      const total = (k) => all.reduce((n, { sum }) => n + (sum[k] ?? 0), 0);
      return {
        filled: total('filled'), todo: total('todo'), report: rows('report'), uploads: rows('uploads'), mismatches: rows('mismatches'),
        armed: all.some(({ sum }) => sum.armed), aiNotice: all.map(({ sum }) => sum.aiNotice).find(Boolean) ?? '', learningMode: engine.getSettings()?.learningMode ?? 'ask',
        running: [...sources.values()].some((s) => s.running), hasRun: forms().some((src) => sources.get(src).hasRun), detected: forms().reduce((n, src) => n + sources.get(src).detected, 0),
      };
    }

    const needs = (n) => `need${n === 1 ? 's' : ''} your input`;
    const title = () => {
      const t = oneLine(engine.about().title || main().about().title || document.querySelector('h1')?.textContent || document.title);
      return t.length > 70 ? `${t.slice(0, 67)}…` : t;
    };

    // ── On the page or not ───────────────────────────────────────────────────
    let here = false, place = null; // place: what our element was put into
    const isShown = () => here && host.isConnected;
    const isOn = () => engine.getSettings()?.showWidget !== false;
    let wasOn = true;
    /** Is there a form for it on the page? */
    const isNeeded = () => [...sources].some(([src, s]) => s.hasRun || isForm(s.detected, src.isKnownAts()));

    /** Switched off in the settings it stays away; only the check before sending needs a place. In a page that is being written it would become part of the text. */
    function mount({ always = false } = {}) {
      wasOn = isOn();
      if (isShown() || ui.dismissed || (!always && !isOn()) || document.designMode === 'on') return;
      if (!host) build();
      listen();
      here = true;
      comeForward();
      render();
    }
    function leave() { here = false; host?.remove(); }
    /** For good: another copy speaks for the page now, or none. */
    function quit() {
      if (over.signal.aborted) return;
      over.abort();
      watch.disconnect();
      windows.disconnect();
      ui.dismissed = true;
      leave();
    }

    // ── Where, and whether it can be seen ────────────────────────────────────
    /**
     * Outside of a native window of the page everything is dead while that is open, and a press outside of its small windows
     * closes them, with the form in it. So then the assistant lives in there.
     */
    function home() {
      const at = document.activeElement;
      const open = Controls.collect('dialog, [popover]').filter((w) => w.matches(':modal') || (w.popover === 'auto' && w.matches(':popover-open') && w.querySelector('input, textarea, select')));
      return open.find((w) => Controls.contains(w, at)) ?? open.at(-1) ?? document.documentElement;
    }
    let covered = false; // something of the page came between: from then on we lie in the browser's top layer, where nothing does
    function comeForward() {
      const at = shadow.activeElement, css = styles(), sheet = $('style');
      place = home();
      if (host.parentNode !== place) place.append(host);
      host.style.cssText = FRONT;
      ui.style = host.style.cssText;
      if (sheet.textContent !== css) sheet.textContent = css;
      if (covered || place !== document.documentElement) {
        host.popover = 'manual';
        if (host.matches(':popover-open')) host.hidePopover();
        host.showPopover();
      }
      applyTop();
      at?.focus({ preventScroll: true });
    }
    /** Windows of the page open and close, and may take us along. A page that threw us out on purpose is left alone. */
    function settle() {
      if (!alive()) quit();
      else if (here && (host.isConnected || place !== document.documentElement) && host.parentNode !== home()) comeForward();
    }
    const windows = new MutationObserver(settle);

    const seen = new Map(); // which part of us can be seen → since when
    /** The browser tells when something lies over us, or makes us see-through, turned or small. */
    const watch = new IntersectionObserver(notice, { trackVisibility: true, delay: 100 });
    function notice(list) {
      for (const { target, isVisible } of list) if (!isVisible) seen.delete(target); else if (!seen.has(target)) seen.set(target, performance.now());
      if (!here || !list.some((r) => !r.isVisible && r.target === (ui.open ? panel : launcher))) return;
      if (!host.isConnected) settle(); else if (!covered) { covered = true; comeForward(); }
    }
    let spot = { at: '', since: 0 };
    function noteSpot() {
      const { right, top } = root.getBoundingClientRect(), at = `${Math.round(right)} ${Math.round(top)}`;
      if (at !== spot.at) spot = { at, since: performance.now() };
    }
    /** Can this part be seen, as we made it? */
    const isSeen = (part) => seen.has(part) && host.style.cssText === ui.style && part.getBoundingClientRect().width > part.offsetWidth * 0.4 && $('style').textContent === styles();
    /** Long enough, and at this place, that a press was meant for it? */
    function wasSeen(part) {
      notice(watch.takeRecords());
      noteSpot();
      return isSeen(part) && performance.now() - Math.max(seen.get(part), spot.since) > A_LOOK;
    }

    // ── Rendering ────────────────────────────────────────────────────────────
    function showParts() {
      panel.classList.toggle('hidden', !ui.open);
      launcher.classList.toggle('hidden', ui.open);
      qaTab.classList.toggle('hidden', ui.open);
    }
    function setOpen(open) {
      const inside = !!shadow.activeElement;
      ui.open = open;
      showParts();
      render();
      if (inside) (open ? panel : launcher).focus({ preventScroll: true });
    }

    function clampTop(top) {
      const h = ui.open ? panel.offsetHeight || 420 : 52;
      return Math.max(12, Math.min(top, innerHeight - h - 12));
    }
    function applyTop() {
      if (!isShown()) return;
      root.style.top = `${clampTop(ui.top)}px`;
      noteSpot();
    }

    function renderProfileCard() {
      const profile = engine.getProfile();
      if (!profile) return;
      const { percent, missing } = computeCompleteness(profile);
      ref('profileCard').classList.toggle('hidden', percent >= 100);
      const ring = ref('ring');
      ring.style.background = `linear-gradient(to top, ${THEME['brand-soft']} ${percent}%, ${THEME.sheet} 0)`;
      ring.dataset.v = `${percent}%`;
      ref('profileHeadline').textContent = percent < 40 ? 'Set up your profile' : 'Finish your profile';
      ref('profileMissing').textContent = `Missing: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}`;
    }

    /** While a button is held down nothing moves under the pointer. Lists are drawn anew: who walks through them with the keyboard stays where they were. */
    function render() {
      if (down && performance.now() - down.at < 1500) { later(); return; }
      const at = shadow.activeElement;
      draw();
      if (at?.dataset.key && !at.isConnected) [...shadow.querySelectorAll('[data-key]')].find((b) => b.dataset.key === at.dataset.key)?.focus({ preventScroll: true });
    }
    function draw() {
      const now = report();
      ref('ats').textContent = main().about().ats || engine.about().ats || 'Job application';
      const client = engine.clientName();
      ref('client').textContent = client ? `For ${client}` : '';
      ref('client').classList.toggle('hidden', !client);
      ref('title').textContent = title();
      ref('detected').textContent = now.detected ? `${now.detected} field${now.detected === 1 ? '' : 's'} recognized on this page` : 'Scanning page…';

      const showResults = now.hasRun && !now.running;
      renderUploads(now.uploads, showResults);
      // The engine decides what "needs you" means; every count shown agrees with it.
      ref('stats').classList.toggle('hidden', !showResults);
      ref('filled').textContent = now.filled;
      ref('todo').textContent = now.todo;
      ref('todoWord').textContent = needs(now.todo);
      renderReport(now, showResults);
      renderDiffs(now.mismatches, showResults);
      renderProgress();
      renderNote();
      ref('allDone').classList.toggle('hidden', !showResults || now.todo > 0 || !now.filled);

      ref('ctaText').textContent = now.running ? 'Filling…' : now.hasRun ? 'Autofill again' : 'Autofill this page';
      $('[data-act="fill"]').disabled = now.running;
      $('[data-act="armed"]').setAttribute('aria-checked', String(now.armed));

      // Badge of the round button: green = filled, amber = still to do.
      const badge = launcher.querySelector('.count'), n = now.todo || now.filled;
      badge.textContent = n;
      badge.classList.toggle('hidden', !now.hasRun || !n);
      badge.classList.toggle('warn', now.todo > 0);
      const says = now.hasRun && n ? `${now.filled} filled${now.todo ? `, ${now.todo} ${needs(now.todo)}` : ''}` : '';
      launcher.setAttribute('aria-label', says ? `Hasanify: ${says}` : launcher.title);
      const said = ref('said'), text = now.running ? 'Filling…' : says;
      if (said.textContent !== text) said.textContent = text; // read out by a screen reader, once

      renderProfileCard();
      applyTop();
    }

    function renderProgress() {
      const p = ui.progress;
      ref('progress').classList.toggle('hidden', !p);
      if (!p) return;
      ref('bar').style.width = `${Math.round((p.done / Math.max(p.total, 1)) * 100)}%`;
      ref('current').textContent = p.label || 'Working…';
      ref('count').textContent = p.total ? `${p.done}/${p.total}` : '';
    }
    /** What became of the application. It belongs to this one. */
    function renderNote() {
      if (Address.same(ui.notedAt, location.href) === false) ui.note = '';
      ref('logged').textContent = ui.note;
      ref('logged').classList.toggle('hidden', !ui.note);
    }

    const make = (tag, className, text = '') => { const el = document.createElement(tag); el.className = className; el.textContent = text; return el; };
    /** What a button does. It hears nothing by itself, see hear(). `key`: which one it is, also when the list is drawn anew. */
    const acts = new WeakMap();
    const onPress = (button, act, key = '') => { acts.set(button, act); if (key) button.dataset.key = key; return button; };
    const go = (row) => row.src.reveal(row.rid).then?.((ok) => ok || render());

    /**
     * Unfilled-field report: every field Hasanify couldn't fill, why, and — when the user answers one on the page —
     * an offer to remember that answer.
     */
    function renderReport({ report: rows, learningMode: mode, aiNotice }, show) {
      const list = ref('attention');
      list.replaceChildren();

      // Rows that need you first, then ones you've already handled; optional
      // questions Hasanify didn't recognise stay folded (they don't count).
      const needs = rows.filter((r) => r.action);
      const handled = rows.filter((r) => !r.action && (r.answered || r.learn));
      const optional = rows.filter((r) => !needs.includes(r) && !handled.includes(r));

      for (const r of ui.showAllMissed ? [...needs, ...handled, ...optional] : [...needs, ...handled]) {
        const wrap = make('div', 'ritem');
        const b = make('button', `item ${r.answered ? 'done' : r.required ? '' : 'optional'}`);
        b.append(markup(`<span class="txt"><span class="t"></span><span class="meta"></span></span><span class="go">${I.arrow}</span>`));
        b.querySelector('.t').textContent = r.label;
        b.querySelector('.meta').textContent = [r.answered ? '✓ Answered by you' : r.required ? 'Required' : 'Optional', r.reason].filter(Boolean).join(' · ');
        b.title = 'Show this field on the page';
        onPress(b, () => go(r), `show ${r.rid}`);
        wrap.append(b);

        if (r.review) {
          // Filled, but Hasanify isn't sure: show what it put in + a one-click confirm.
          b.className = 'item review';
          b.querySelector('.meta').textContent = `Check this · ${r.reason}${r.value ? ` · “${r.value}”` : ''}`;
          const ok = make('button', 'looks-right', 'Looks right');
          ok.title = 'Confirm this answer';
          onPress(ok, () => r.src.confirmReview(r.rid), `right ${r.rid}`);
          wrap.append(ok);
        }

        if (r.learn?.status === 'pending') {
          const learn = make('div', 'learn');
          learn.append(markup('Remember your answer for next time?<q></q><div class="acts"><button class="save">Save answer</button><button class="skip">Not now</button></div>'));
          learn.querySelector('q').textContent = r.learn.answer;
          onPress(learn.querySelector('.save'), () => r.src.saveLearned(r.id), `save ${r.id}`);
          onPress(learn.querySelector('.skip'), () => r.src.dismissLearned(r.id), `skip ${r.id}`);
          wrap.append(learn);
        } else if (r.learn?.status === 'saved') wrap.append(make('div', 'learn saved', '✓ Learned — Hasanify fills this next time'));
        list.append(wrap);
      }

      const more = ref('reportMore');
      more.classList.toggle('hidden', !optional.length);
      more.textContent = ui.showAllMissed ? 'Hide optional questions' : `${optional.length} optional question${optional.length === 1 ? '' : 's'} Hasanify didn’t recognise — show`;
      onPress(more, () => { ui.showAllMissed = !ui.showAllMissed; render(); });

      // Title count = the same "needs you" number as the stat above (uploads have their own card).
      ref('reportCount').textContent = needs.length || (handled.length ? '' : optional.length);
      ref('reportTitle').textContent = needs.length ? (needs.every((r) => r.review) ? 'Please check' : 'Needs you') : handled.length ? 'Handled' : 'Optional questions';
      const aiNote = ref('aiNote');
      aiNote.textContent = aiNotice ? `AI assist: ${aiNotice}` : '';
      aiNote.classList.toggle('hidden', !aiNotice || !show);
      ref('reportTip').textContent = rows.some((r) => r.review) && !rows.some((r) => !r.review && !r.answered)
        ? 'Hasanify filled these but wasn’t sure — the amber fields on the page. Click one to check it.'
        : mode === 'off' ? ''
        : rows.some((r) => !r.answered && r.learnable)
          ? (mode === 'auto' ? 'Answer these on the page — Hasanify learns your answers automatically.' : 'Answer these on the page — Hasanify will offer to remember them.')
          : '';
      ref('attentionWrap').classList.toggle('hidden', !show || !rows.length);
    }

    /** Prefilled values that disagree with the profile: "Use mine" / "Keep". */
    function renderDiffs(rows, show) {
      const list = ref('diffs');
      list.replaceChildren();
      for (const r of rows) {
        const wrap = make('div', 'ritem'), b = make('button', 'item differs');
        b.append(markup(`<span class="txt"><span class="t"></span></span><span class="go">${I.arrow}</span>`));
        b.querySelector('.t').textContent = r.label;
        b.title = 'Show this field on the page';
        onPress(b, () => go(r), `show ${r.rid}`);
        const vals = make('div', 'diff-vals');
        vals.append(markup(`<span>On page</span><b data-v="cur"></b><span>Profile</span><b data-v="mine"></b>
          <div class="acts"><button class="use">Use mine</button><button class="keep">Keep page value</button></div>`));
        for (const [key, value] of [['cur', r.current], ['mine', r.suggested]]) Object.assign(vals.querySelector(`[data-v="${key}"]`), { textContent: value, title: value });
        onPress(vals.querySelector('.use'), async (use) => { use.disabled = true; await r.src.applyMismatch(r.rid); redraw(); }, `use ${r.rid}`);
        onPress(vals.querySelector('.keep'), async () => { await r.src.dismissMismatch(r.rid); redraw(); }, `keep ${r.rid}`);
        wrap.append(b, vals);
        list.append(wrap);
      }
      ref('diffCount').textContent = rows.length || '';
      const all = ref('diffAll');
      all.classList.toggle('hidden', rows.length < 2);
      onPress(all, async () => {
        all.disabled = true;
        all.textContent = 'Updating…';
        for (const src of new Set(rows.map((r) => r.src))) await src.applyAllMismatches();
        all.disabled = false;
        all.textContent = 'Use my profile for all';
        redraw();
      });
      ref('diffWrap').classList.toggle('hidden', !show || !rows.length);
    }

    const RESUME_MODE_LABEL = { auto: 'Attach saved resume', ask: 'Ask me each time', manual: 'I upload it myself' };
    const fileBadge = (u) => {
      const ext = (u.fileName.split('.').pop() || '').toUpperCase();
      if (u.done && ext && ext.length <= 4) return ext;
      return u.kind === 'resume' ? 'CV' : u.kind === 'coverLetter' ? 'CL' : 'FILE';
    };

    /**
     * Attachments: one row per resume / cover letter / other upload, with "Use saved" and "Choose file…" so
     * tailored files go in per application.
     */
    function renderUploads(uploads, show) {
      const mode = engine.getSettings()?.resumeMode ?? 'auto', box = ref('uploads');
      box.replaceChildren();
      let pending = 0;

      for (const u of uploads) {
        if (u.pending) pending++;
        let sub;
        if (u.done) sub = u.isFile ? `✓ ${u.fileName || 'Attached'}` : '✓ Written';
        else if (u.problem) sub = `Not attached: ${u.problem}`;
        else if (u.note) sub = u.note;
        else if (!u.isFile) sub = 'Write your tailored cover letter here';
        else if (u.kind === 'resume') sub = mode === 'manual' ? 'Waiting for your tailored resume' : engine.hasSavedResume() ? 'Use your saved resume or a tailored one' : 'No saved resume — choose a file';
        else if (u.kind === 'coverLetter') sub = 'Attach your tailored cover letter';
        else sub = u.required ? 'Required upload' : 'Optional upload';

        const row = make('div', `up ${u.done ? 'done' : u.pending ? 'pending' : ''}`);
        row.append(markup(`
          <div class="up-top">
            <div class="up-ico"></div>
            <div class="up-txt"><b></b><span></span></div>
            <button class="up-go" title="Show this field on the page">${I.arrow}</button>
          </div>`));
        row.querySelector('.up-ico').textContent = fileBadge(u);
        row.querySelector('b').textContent = u.label;
        row.querySelector('.up-txt span').textContent = sub;
        onPress(row.querySelector('.up-go'), () => go(u), `show ${u.rid}`);

        if (u.isFile && u.there) {
          const actions = make('div', 'up-actions');
          if (u.kind === 'resume' && engine.hasSavedResume() && mode !== 'manual' && !u.done) {
            const saved = make('button', 'up-btn', `Use saved · ${engine.savedResumeName()}`);
            saved.title = `Attach ${engine.savedResumeName()}`;
            onPress(saved, () => { u.src.attachToUpload(u.id, 'saved').then(redraw, redraw); }, `saved ${u.id}`);
            actions.append(saved);
          }
          const choose = make('button', `up-btn${u.done ? '' : ' primary'}`, u.done ? 'Replace…' : u.kind === 'resume' ? 'Choose tailored file…' : 'Choose file…');
          onPress(choose, () => { pickTarget = u; picker.value = ''; picker.click(); }, `choose ${u.id}`); // inside the user's click → the browser allows the file dialog
          actions.append(choose);
          row.append(actions);
        }
        box.append(row);
      }

      ref('uploadsWrap').classList.toggle('hidden', !show || !uploads.length);
      ref('uploadCount').textContent = pending || '';
      ref('mode').textContent = RESUME_MODE_LABEL[mode] ?? mode;
    }

    /** One hidden picker inside the shadow root serves every upload row. */
    let pickTarget = null;

    // ── What happens in a form ───────────────────────────────────────────────
    const redraw = () => { if (isShown()) render(); };
    const later = (() => { let timer = 0; return () => { clearTimeout(timer); timer = setTimeout(redraw, 80); }; })();

    function connect(src) {
      const s = { running: false, hasRun: (src.getSummary()?.seen ?? 0) > 0, detected: src.matched ?? 0 };
      sources.set(src, s);
      const on = (name, fn) => src.events.addEventListener(name, (e) => { if (sources.get(src) === s) fn(e.detail ?? {}); });

      on('run-start', () => {
        s.running = s.hasRun = true;
        ui.progress = { done: 0, total: 0, label: '' };
        mount();
        redraw();
      });
      on('progress', (p) => { if (s.running) ui.progress = p; if (isShown()) renderProgress(); });
      on('run-end', ({ uploads }) => {
        s.running = false;
        setTimeout(() => { if ([...sources.values()].some((x) => x.running)) return; ui.progress = null; if (isShown()) renderProgress(); }, 350);
        // "Ask me each time": pop the panel open once so the tailored-resume choice isn't missed.
        if (engine.getSettings()?.resumeMode === 'ask' && (uploads ?? []).some((u) => u.kind === 'resume' && !u.done) && !ui.openedForUpload && !ui.dismissed) {
          ui.openedForUpload = true;
          mount();
          if (isShown() && !ui.open) setOpen(true);
        }
        redraw();
      });
      on('presubmit', (check) => holdSubmit(src, check));
      on('presubmit-over', () => { if (ui.holding === src) closeCheck(); });
      // Tracker: the final Submit was recorded, or taken back.
      on('application-logged', ({ company }) => note(`Logged in your applications tracker${company ? ` — ${company}` : ''}.`));
      on('application-unlogged', ({ refused }) => note(refused ? 'Not sent yet: the site wants something corrected.' : 'Not sent yet: another step follows.'));
      for (const name of ['uploads-changed', 'learning-changed', 'armed']) on(name, later);
      if (src === engine) {
        let timer = 0;
        on('fields-changed', () => { clearTimeout(timer); timer = setTimeout(lookAtPage, 150); });
        on('settings-changed', onSettings);
        on('retired', quit);
        setTimeout(lookAtPage, 700); // single page applications draw their form first
      } else {
        const found = () => { s.detected = Math.max(s.detected, src.matched ?? 0); if (isForm(s.detected, src.isKnownAts())) mount(); later(); };
        on('fields-changed', found);
        found();
      }
    }
    function disconnect(src) {
      sources.delete(src);
      if (ui.holding === src) closeCheck();
      later();
      // The next step of the form may be on its way in the same frame.
      setTimeout(() => { if (!isNeeded()) leave(); }, 5000);
    }
    function note(text) { Object.assign(ui, { note: text, notedAt: location.href }); redraw(); }

    /** Applies at once. Switched on again it comes back, also where it was closed. */
    function onSettings() {
      const on = isOn(), back = on && !wasOn;
      wasOn = on;
      if (!on && !ui.holding) leave();
      if (back) {
        ui.dismissed = false;
        for (const src of sources.keys()) src.setPresubmitUI(true);
        if (isNeeded()) mount();
      }
      later();
    }

    /** The page's own questions. */
    async function lookAtPage() {
      try {
        const { matched } = await engine.preview(), s = sources.get(engine);
        s.detected = Math.max(s.detected, matched + engine.getSummary().matched);
        if (isForm(s.detected, engine.isKnownAts())) mount();
        settle();
        redraw();
      } catch { /* extension reloaded */ }
    }

    // ── Check before submit: the engine held the submit and lists what looks wrong ──
    /** `again`: the same submit, looked at once more after a run or after something the applicant did. They may be writing: only the words change. */
    function holdSubmit(src, { nr, issues, filling, again }) {
      if (again && ui.holding !== src) return;
      ui.holding = src;
      ui.check = nr;
      mount({ always: true });
      if (!isShown()) { ui.holding = null; src.askPlainly(issues); return; }
      settle();
      if (!again && !ui.open) setOpen(true);
      // Whoever pressed "Submit" twice, or still holds Enter, hasn't read this.
      if (!again || issues.length !== ui.issues) { ref('psGo').disabled = true; clearTimeout(ui.reading); ui.reading = setTimeout(() => { ref('psGo').disabled = false; }, A_MOMENT); }
      ui.issues = issues.length;
      ui.first = issues[0] && (() => goTo(src, issues[0]));
      const n = issues.filter((i) => i.kind === 'required').length, first = filling ? 'Still filling' : 'Before you submit';
      ref('psTitle').textContent = !issues.length ? 'Everything is answered now. Submit?'
        : n ? `${first} — ${n} required field${n === 1 ? ' is' : 's are'} empty`
          : issues.some((i) => i.kind === 'company') ? `${first} — wrong company?` : `${first} — ${issues.length} answer${issues.length === 1 ? '' : 's'} to check`;
      ref('psFix').textContent = issues.length ? 'Let me fix' : 'Not yet';
      ref('psGo').textContent = issues.length ? 'Submit anyway' : 'Submit now';
      ref('presubmit').classList.toggle('ready', !issues.length);
      ref('psList').replaceChildren(...issues.slice(0, 12).map((issue) => {
        const b = make('button', `ps-item ${issue.kind}`);
        b.append(markup('<b></b><span></span>'));
        b.querySelector('b').textContent = issue.label;
        b.querySelector('span').textContent = issue.detail || (issue.kind === 'required' ? 'Required — still empty' : '');
        return onPress(b, () => goTo(src, issue), `check ${issue.rid}`);
      }));
      ref('presubmit').classList.remove('hidden');
      if (again) return;
      panel.querySelector('.body').scrollTop = 0;
      ref('psFix').focus();
      // A question that can't be seen would hold the application back for ever.
      clearTimeout(ui.doubt);
      ui.doubt = setTimeout(() => { if (ui.holding === src && ui.open && !document.hidden && !isSeen(panel)) { closeCheck(); src.askPlainly(issues); } }, 1500);
    }
    /** What they look at now counts as looked at. */
    function goTo(src, issue) { if (issue.kind === 'review') src.confirmReview(issue.rid); src.reveal(issue.rid); }
    function closeCheck() {
      ui.holding = null;
      ref('presubmit').classList.add('hidden');
      if (!isOn()) leave();
    }

    // ── Interactions ─────────────────────────────────────────────────────────
    /**
     * Everything that is done to the assistant passes here first, on the window: before the page hears of it. A window of
     * the page would take a press on us for one outside of it, and close with everything that was written in it.
     */
    function hear(e) {
      if (e.composedPath()[0] !== host) return;
      if (/^(?:pointer|mouse)up$/.test(e.type) && !down) return; // something of the page was dragged to here and let go
      e.stopPropagation();
      if (!alive()) quit(); else if (e.isTrusted) HEARD[e.type]?.(e);
    }
    const TYPES = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'keydown', 'keypress', 'keyup', 'focusin', 'copy'], MOVES = ['wheel', 'touchstart', 'touchmove', 'touchend'];
    /** Safe to call again: pages that write themselves anew take all listeners away. */
    function listen() {
      const { signal } = over;
      for (const type of [...TYPES, ...MOVES]) addEventListener(type, hear, { capture: true, passive: MOVES.includes(type), signal });
      addEventListener('resize', applyTop, { signal });
      document.addEventListener('toggle', settle, { capture: true, signal });
      windows.observe(document, { subtree: true, attributes: true, attributeFilter: ['open'] });
    }

    let down = null; // the press that began on us: { button, seen, at }
    const partOf = (el) => el.closest('.launcher, .qa-tab, .panel');
    const under = (e) => { const el = shadow.elementFromPoint(e.clientX, e.clientY); return el && root.contains(el) ? el : null; };
    const HEARD = {
      pointerdown(e) {
        const el = e.button === 0 ? under(e) : null, button = el?.closest('button') ?? null;
        const mine = down = { button, seen: !!button && wasSeen(partOf(button)), at: performance.now() };
        addEventListener('pointerup', () => setTimeout(() => { if (down === mine) down = null; }, 500), { capture: true, once: true }); // the click follows at once, after a touch a little later
        if (el?.closest('.launcher') || (el?.closest('.head') && !button)) startDrag(e);
      },
      /** With the mouse: down and up on the same button. With the keyboard, or by a screen reader: the one that has the focus. */
      click(e) {
        const byHand = e.detail > 0, button = byHand ? under(e)?.closest('button') : shadow.activeElement?.closest('button'), began = down;
        down = null;
        if (!button || button.disabled || ui.dragged || (byHand && button !== began?.button)) return;
        const part = partOf(button);
        if (wasSeen(part) && (!byHand || began.seen)) (acts.get(button) ?? ACTS[button.dataset.act])?.(button);
        else if (!isSeen(part)) { covered = true; comeForward(); } // now it can be seen: the next press counts
      },
      keydown(e) {
        if (e.repeat && /^(?:Enter| )$/.test(e.key)) e.preventDefault(); // a key that is still held down answers nothing
        if (e.key !== 'Escape' || !ui.open) return;
        e.preventDefault();
        ACTS[ui.holding ? 'ps-fix' : 'minimize']();
      },
    };

    /** http pages have no navigator.clipboard. */
    async function copy(text) {
      if (navigator.clipboard) return navigator.clipboard.writeText(text);
      const box = make('textarea', '');
      box.value = text;
      root.append(box);
      box.select();
      const ok = document.execCommand('copy');
      box.remove();
      if (!ok) throw new Error('not copied');
      return undefined;
    }
    const tell = (type, more) => chrome.runtime.sendMessage({ type, ...more }).catch(() => {});
    const onward = () => { const on = !report().armed; for (const src of forms()) src.setArmed(on); };
    const ACTS = {
      open: () => { setOpen(true); savePos(); },
      'quick-access': () => tell('hasanify:openSidePanel'), // synchronous: the side panel opens only inside this click
      fill: () => { for (const src of forms()) Promise.resolve(src.fill()).then((res) => res?.left && note(`The form from ${res.left} was left alone. If it belongs to your application, please fill it in yourself.`)); },
      minimize: () => { setOpen(false); savePos(); },
      close: () => { ui.dismissed = true; leave(); for (const src of sources.keys()) src.setPresubmitUI(false); },
      'ps-fix': () => { const src = ui.holding; closeCheck(); ui.first?.(); src?.letGo(ui.check); },
      'ps-go': () => {
        const src = ui.holding;
        closeCheck();
        // In a frame the answer takes a moment.
        Promise.resolve(src?.submitAnyway()).then((went) => { if (went === false) { mount({ always: true }); note('The page has changed. Press its Submit button once more: it will go through.'); } });
      },
      armed: onward,
      profile: () => tell('hasanify:openOptions'),
      'upload-settings': () => tell('hasanify:openOptions', { hash: 'documents' }),
      async diag(btn) {
        const text = (await Promise.all(forms().map((src) => src.diagnostics()))).filter(Boolean).join('\n\n──── frame ────\n');
        try {
          await copy(text);
          btn.textContent = 'Copied — paste it to support';
        } catch {
          btn.textContent = 'Copy failed — see console';
          console.log(text);
        }
        setTimeout(() => { btn.textContent = 'Copy diagnostics'; }, 2500);
      },
    };

    // Vertical drag on the header (panel) or the launcher itself.
    function startDrag(e) {
      const startY = e.clientY, startTop = clampTop(ui.top), ends = ['pointerup', 'pointercancel'];
      ui.dragged = false;
      const move = (ev) => {
        if (!ev.buttons) { up(); return; } // let go where we couldn't hear it
        if (Math.abs(ev.clientY - startY) > 3) ui.dragged = true;
        if (!ui.dragged) return;
        ui.top = clampTop(startTop + ev.clientY - startY);
        applyTop();
      };
      const up = () => {
        removeEventListener('pointermove', move, true);
        for (const type of ends) removeEventListener(type, up, true);
        if (ui.dragged) savePos();
        setTimeout(() => { ui.dragged = false; }, 0);
      };
      addEventListener('pointermove', move, true);
      for (const type of ends) addEventListener(type, up, true);
    }

    /** As the applicant left it: that it opened by itself is not remembered. */
    function savePos() { if (alive()) chrome.storage.local.set({ [POS_KEY]: { top: ui.top, open: ui.open } }).catch(() => {}); }

    (async function init() {
      try {
        const { [POS_KEY]: pos } = await chrome.storage.local.get(POS_KEY);
        if (pos?.top) ui.top = pos.top;
        ui.open = !!pos?.open;
      } catch { /* ignore */ }
      connect(engine);
      engine.setPresubmitUI(true);
      if (Frames.FRAMED) return;
      Frames.gather({ joined: (src) => { connect(src); src.matched && later(); }, left: disconnect, shows: () => !ui.dismissed });
    })();

    return { remove: quit };
  }

  // ── Where ──────────────────────────────────────────────────────────────────
  // A form in a frame belongs to the assistant of the page. Only where the page can't run one does the frame get its own.
  if (!Frames.FRAMED) { Assistant(); return; }
  let own = null;
  Frames.share(engine, {
    isForm: (matched) => isForm(matched, engine.isKnownAts()),
    alone: () => { if (innerWidth >= 360) own ??= Assistant(); },
    together: () => { own?.remove(); own = null; },
  });
})();
