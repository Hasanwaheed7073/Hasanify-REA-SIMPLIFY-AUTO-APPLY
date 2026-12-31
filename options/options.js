/**
 * Hasanify — Dashboard
 * ---------------------------------------------------------------------------
 * The form of the profile, its files, the settings, backup and restore.
 *
 * Other places change the profile while this page is open: an application page
 * learns an answer, the AI builder imports, a second dashboard is open. So what
 * is changed here is sent together with the profile it was changed from, the
 * background worker changes only that, and what comes from elsewhere appears
 * here without touching what is being typed.
 *
 * The other scripts of this page (tracker, learning, AI, sites) run after this
 * one and share what is defined here.
 */
'use strict';

const { DEFAULT_PROFILE, DEFAULT_SETTINGS, mergeWithDefaults, mergeChanges, computeCompleteness, keyOf } = globalThis.HasanifySchema;
const { bindText, bindDate, finish, inWords, today } = globalThis.HasanifyBoxes;
const ICONS = globalThis.HasanifyIcons;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NO_ANSWER = { ok: false, error: 'That didn’t work. Try again in a moment.' };
/** A message to the background worker. It never throws: `{ ok: false, error }` instead. */
const send = (type, extra = {}) => chrome.runtime.sendMessage({ type, ...(CLIENT && { client: CLIENT }), ...extra }).then((res) => res ?? NO_ANSWER, () => NO_ANSWER);
let CLIENT = null; // whose profile this page shows: known when `booted`
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let profile = structuredClone(DEFAULT_PROFILE); // what is shown here
let settings = { ...DEFAULT_SETTINGS };

// ── Path helpers ─────────────────────────────────────────────────────────
const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] ??= {}), obj);
  target[last] = value;
}

// ── Saving, and hearing of changes from elsewhere ────────────────────────
let known = profile; // what is stored, as far as this page has heard
let base = profile;  // that, with what is on its way to the worker
let saveTimer = 0, sends = 0, waiting = 0, stale = false;

/** Everything on this page that shows something of the profile, or of the settings. */
const painters = [], settingPainters = [];
const repaint = () => { for (const paint of painters) paint(); updateCompleteness(); document.dispatchEvent(new Event('hasanify:profile')); };

function setSaveState(kind, text) {
  const el = $('#saveState');
  el.className = `save-state ${kind}`;
  el.querySelector('span').textContent = text;
}

/** Something was changed here. */
function scheduleSave() {
  setSaveState('saving', 'Saving…');
  updateCompleteness();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}

/** The message leaves at once, before anything is waited for: this also runs in the last moment of the page. → is it stored? */
async function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  const mine = structuredClone(profile), from = base;
  if (same(mine, from)) { if (!waiting) setSaveState('', 'All changes saved'); return true; }
  base = mine;
  const n = ++sends;
  waiting++;
  const res = await send('hasanify:saveProfile', { profile: mine, base: from });
  waiting--;
  if (!res.ok) base = known; // everything that isn't stored yet goes along with the next attempt
  if (n !== sends) return res.ok; // what was changed since is on its way, and will be answered
  if (!res.ok) {
    setSaveState('error', 'Not saved');
    toast('This isn’t saved yet. Hasanify tries again with your next change.', true);
  } else {
    adopt(res.profile);
    if (!saveTimer && same(profile, base)) setSaveState('', 'All changes saved');
    else if (!saveTimer) scheduleSave(); // an earlier attempt had failed
  }
  if (stale) refresh();
  return res.ok;
}

/** This is stored now. What was changed here since it was sent stays on top. */
function adopt(stored) {
  profile = structuredClone(mergeChanges(base, profile, stored));
  known = base = stored;
  repaint();
}

/** Changed elsewhere. While something of ours is on its way, its answer comes first. */
async function refresh() {
  stale = waiting > 0;
  if (stale) return;
  const n = sends, res = await send('hasanify:getProfile');
  if (n !== sends || waiting) { stale = true; if (!waiting) refresh(); return; }
  if (res.ok) adopt(res.profile);
}

/**
 * A short message at the bottom. `undo` takes back what it tells of: the keyboard is on that button at once, and
 * goes `back` to where it was needed when the time is over or the message is left.
 */
function toast(text, isError = false, { undo, back } = {}) {
  endToast();
  const t = $('#toast');
  t.className = `toast show${isError ? ' error' : ''}`;
  t.innerHTML = isError ? '' : ICONS.check;
  t.append(text);
  toast.timer = setTimeout(endToast, undo ? 8000 : isError ? 5000 : 2600);
  toast.back = back;
  if (!undo) return;
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Undo' });
  button.addEventListener('click', () => { toast.back = null; endToast(); undo(); });
  button.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key === 'Escape') { e.preventDefault(); endToast(); } });
  t.append(button);
  button.focus({ preventScroll: true });
}
function endToast() {
  const t = $('#toast'), button = $('button', t), had = button && button === document.activeElement;
  clearTimeout(toast.timer);
  t.classList.remove('show');
  button?.remove();
  if (had) toast.back?.();
}

const CONTROLS = 'input, select, textarea, button, a[href]';
/** Where is the cursor in `el`? → puts it at the same place in what is drawn instead of `el`. */
function cursorIn(el) {
  const at = document.activeElement;
  if (!el?.contains(at)) return () => {};
  const n = $$(CONTROLS, el).indexOf(at), from = at.selectionStart, to = at.selectionEnd, typed = at.value;
  return (next) => {
    const back = next && $$(CONTROLS, next)[n];
    if (!back || next.contains(document.activeElement)) return;
    back.focus({ preventScroll: true });
    if (back.value !== typed && back.value === typed?.trim()) back.value = typed; // the blank before the next word
    if (from != null) try { back.setSelectionRange(from, to); } catch { /* a date has no cursor position */ }
  };
}

/**
 * Rows of a list that also changes by itself. A row whose content is the same stays as it is, with the cursor in it,
 * an open note, a half-written answer.
 */
const ROWS = new WeakMap();
function rows(box, items, keyOf, make) {
  const old = ROWS.get(box) ?? new Map(), now = new Map(), cursors = [];
  for (const item of items) {
    const key = keyOf(item), is = JSON.stringify(item), had = old.get(key);
    if (had?.is === is) { now.set(key, had); continue; }
    const el = make(item), put = cursorIn(had?.el);
    now.set(key, { is, el });
    cursors.push(() => put(el));
  }
  ROWS.set(box, now);
  const els = [...now.values()].map((r) => r.el), stay = new Set(els), at = document.activeElement;
  for (const el of [...box.children]) if (!stay.has(el)) el.remove();
  els.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null); });
  for (const put of cursors) put();
  if (at !== document.activeElement && box.contains(at)) at.focus({ preventScroll: true }); // its row was put in another place
}

// ── Completeness ring ────────────────────────────────────────────────────
function updateCompleteness() {
  const { percent, missing } = computeCompleteness(profile);
  const ring = $('#ring');
  ring.style.setProperty('--p', percent);
  ring.dataset.v = `${percent}%`;
  $('#completenessTitle').textContent = percent === 100 ? 'Profile complete' : percent >= 70 ? 'Almost there' : 'Profile strength';
  $('#completenessHint').textContent = missing.length ? `Add ${missing.slice(0, 2).join(' & ').toLowerCase()} to fill more fields` : 'Ready to autofill everything';
  const name = profile.personal.firstName;
  $('#greeting').textContent = name ? `${name}’s application profile` : 'Your application profile';
}

// ── Simple bound inputs: [data-path] ─────────────────────────────────────

function bindSimpleFields() {
  // "Full-time|month=per month": what is stored stands before the "=" when the words are others
  for (const sel of $$('select[data-options]')) sel.replaceChildren(...sel.dataset.options.split('|').map((o) => { const [, kept, words] = /^(\w*)=(.+)$/.exec(o) ?? [null, o, o]; return new Option(words, kept); }));
  const boxes = $$('[data-path]').map((el) => {
    const path = el.dataset.path;
    return (el.type === 'date' ? bindDate : bindText)(el, { kind: path, about: () => profile, read: () => getPath(profile, path) ?? '', write: (v) => { setPath(profile, path, v); scheduleSave(); } });
  });
  painters.push(...boxes);
  // Some hints depend on another box: the phone on its country code, a salary on its period.
  for (const el of $$('[data-path]')) el.addEventListener('change', () => { for (const paint of boxes) paint(); });
}

// ── Yes / No / Not set: [data-bool]. Around it, [data-none] names the third button and [data-answers] says which there are ──
function bindBooleans() {
  for (const seg of $$('[data-bool]')) {
    const path = seg.dataset.bool, row = seg.closest('.qa-row');
    const words = { true: 'Yes', false: 'No', null: seg.closest('[data-none]')?.dataset.none ?? 'Not set' };
    const answers = (seg.closest('[data-answers]')?.dataset.answers ?? 'true|false|null').split('|');
    seg.replaceChildren(...answers.map((v) => Object.assign(document.createElement('button'), { type: 'button', textContent: words[v] })));
    [...seg.children].forEach((b, i) => { b.dataset.v = answers[i]; });
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', row.querySelector('span').textContent.trim());
    const more = $$(`[data-when="${path}"]`);
    const paint = () => {
      const kept = String(getPath(profile, path) ?? null), cur = answers.includes(kept) ? kept : 'null';
      for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.v === cur));
      for (const el of more) el.hidden = cur !== 'true'; // what only matters after a yes
    };
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      setPath(profile, path, JSON.parse(b.dataset.v));
      paint();
      scheduleSave();
    });
    painters.push(paint);
  }
}

// ── Chips: [data-chips] ──────────────────────────────────────────────────
const commitChips = []; // a word that was typed without Enter counts, too
function bindChips() {
  for (const box of $$('[data-chips]')) {
    const path = box.dataset.chips, list = () => getPath(profile, path) ?? [];
    const input = Object.assign(document.createElement('input'), { placeholder: box.dataset.placeholder ?? '', ariaLabel: box.previousElementSibling.textContent.trim() });
    box.append(input);
    let shown;
    const paint = () => {
      if (shown === JSON.stringify(list())) return;
      shown = JSON.stringify(list());
      for (const chip of $$('.chip', box)) chip.remove(); // the input never moves: it would lose the cursor
      input.before(...list().map((value, i) => {
        const chip = Object.assign(document.createElement('span'), { className: 'chip', textContent: value });
        const x = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', title: `Remove ${value}`, ariaLabel: `Remove ${value}` });
        x.addEventListener('click', (e) => { e.stopPropagation(); write(list().filter((_, j) => j !== i)); input.focus({ preventScroll: true }); });
        chip.append(x);
        return chip;
      }));
    };
    const write = (next) => { setPath(profile, path, next); paint(); scheduleSave(); };
    const add = (words) => {
      const next = [...list()];
      for (const w of words.split(/[,;\n\t•]/).map((s) => s.trim()).filter(Boolean)) if (!next.some((x) => x.toLowerCase() === w.toLowerCase())) next.push(w);
      if (next.length > list().length) write(next);
    };
    const commit = () => { const words = input.value; input.value = ''; if (words.trim()) add(words); };
    commitChips.push(commit);

    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); }
      if (e.key === 'Backspace' && !e.repeat && !input.value && list().length) write(list().slice(0, -1)); // held to delete a word, it stops there
    });
    input.addEventListener('paste', (e) => { // a whole list from a resume
      const words = e.clipboardData.getData('text');
      if (!/[,;\n\t•]/.test(words)) return;
      e.preventDefault();
      add(input.value + words);
      input.value = '';
    });
    input.addEventListener('blur', commit);
    box.addEventListener('click', () => input.focus());
    painters.push(paint);
  }
}

// ── Repeatable lists: [data-list] ────────────────────────────────────────
const between = (from, to) => [inWords(from), to].filter(Boolean).join(' – ');
const LISTS = {
  experience: {
    path: 'experience', called: 'Job', empty: 'No experience yet — add your most recent role.', newestFirst: true,
    blank: () => ({ company: '', title: '', location: '', employmentType: '', startDate: '', endDate: '', current: false, description: '' }),
    title: (e) => e.title || 'New role', subtitle: (e) => [e.company, between(e.startDate, e.current ? 'Present' : inWords(e.endDate) || (e.startDate && '…'))], initial: (e) => e.company,
  },
  education: {
    path: 'education', called: 'School', empty: 'No education yet.', newestFirst: true,
    blank: () => ({ school: '', degree: '', fieldOfStudy: '', minor: '', gpa: '', location: '', startDate: '', endDate: '', current: false }),
    title: (e) => e.school || 'New school', initial: (e) => e.school,
    subtitle: (e) => [[e.degree, e.fieldOfStudy].filter(Boolean).join(', '), between(e.startDate, inWords(e.endDate) ? `${inWords(e.endDate)}${e.endDate > today() ? ' (expected)' : ''}` : e.current ? 'Present' : e.startDate && '…')],
  },
  languages: { path: 'skills.spokenLanguages', called: 'Language', empty: 'No languages added.', blank: () => ({ language: '', proficiency: '' }) },
  links: { path: 'links.other', called: 'Link', empty: 'No other links.', blank: () => ({ label: '', url: '' }) },
  customAnswers: { path: 'customAnswers', called: 'Answer', empty: 'No custom answers yet.', blank: () => ({ question: '', answer: '', isRegex: false }) },
};
const itemsOf = (name) => getPath(profile, LISTS[name].path) ?? [];
/** Another entry, one less, another order. */
function changeList(name, fn) {
  const items = [...itemsOf(name)];
  fn(items);
  setPath(profile, LISTS[name].path, items);
  renderList(name);
  scheduleSave();
}
/** The keyboard goes on in entry `i`, or the last one there is, on the first of these buttons that can be pressed; without entries on “Add”. */
function goOn(name, i, selectors, options) {
  const cards = $(`[data-list="${name}"]`).children, card = cards[Math.min(i, cards.length - 1)];
  (card ? selectors.map((sel) => $(`${sel}:enabled`, card)).find(Boolean) : $(`[data-add="${name}"]`))?.focus(options);
}

const shownList = {}, drawn = {}; // what the entries on the page say, and how often they were drawn
function renderList(name) {
  const cfg = LISTS[name], container = $(`[data-list="${name}"]`), turn = drawn[name] = (drawn[name] ?? 0) + 1;
  const noted = () => { shownList[name] = JSON.stringify(itemsOf(name)); };
  noted();
  container.dataset.empty = cfg.empty;
  container.replaceChildren(...itemsOf(name).map((_, i, all) => {
    const node = $(`#tpl-${name}`).content.firstElementChild.cloneNode(true), item = () => itemsOf(name)[i]; // looked up each time: the profile may be another object by now
    Object.assign(node, { role: 'group', ariaLabel: `${cfg.called} ${i + 1}` }); // which “Remove” is it?

    if (item().source === 'learned') { // from a form: used when the same is asked again, however long the question is
      const from = item().learnedFrom, above = item().under?.question, badge = $('[data-badge]', node);
      badge.hidden = false;
      badge.textContent = `Learned${from && from !== 'dashboard' ? ` · ${from.replace(/^www\./, '')}` : ''}`;
      $('[data-when]', node).textContent = above ? `When the question is like this, and stands under “${above}”` : 'When the question is like…';
      $('[data-field="isRegex"]', node).closest('label').remove();
    }

    const boxes = [];
    const paint = () => {
      if (turn !== drawn[name]) return; // a card on its way out still reports that the cursor leaves it, and another entry may be in its place
      for (const paintBox of boxes) paintBox();
      if (!cfg.title) return;
      $('[data-title]', node).textContent = cfg.title(item());
      $('[data-subtitle]', node).textContent = cfg.subtitle(item()).filter(Boolean).join(' · ') || 'Fill in the details below';
      $('[data-initial]', node).textContent = (cfg.initial(item()) || '?').trim().charAt(0).toUpperCase();
      if (name === 'experience') $('[data-field="endDate"]', node).disabled = !!item().current; // somebody who studies has a date they expect to finish
    };
    for (const input of $$('[data-field]', node)) {
      const f = input.dataset.field, write = (v) => { if (turn === drawn[name]) { item()[f] = v; noted(); paint(); scheduleSave(); } };
      if (input.type === 'checkbox') {
        input.addEventListener('change', () => write(input.checked));
        boxes.push(() => { input.checked = !!item()[f]; });
      } else boxes.push((input.type === 'month' ? bindDate : bindText)(input, { kind: `${name}.${f}`, about: item, read: () => item()[f] ?? '', write }));
      input.addEventListener('change', paint);
    }

    $('[data-remove]', node).addEventListener('click', () => {
      const gone = item(), here = ['[data-remove]'];
      changeList(name, (items) => items.splice(i, 1));
      toast(`${cfg.called} removed`, false, {
        undo: () => { changeList(name, (items) => items.splice(i, 0, gone)); goOn(name, i, here); },
        back: () => goOn(name, i, here, { preventScroll: true }),
      });
    });
    for (const btn of $$('[data-move]', node)) {
      const j = i + Number(btn.dataset.move);
      btn.disabled = j < 0 || j >= all.length;
      btn.addEventListener('click', (e) => {
        changeList(name, (items) => { [items[i], items[j]] = [items[j], items[i]]; });
        goOn(name, j, [`[data-move="${btn.dataset.move}"]`, '[data-move]'], { preventScroll: e.detail > 0 }); // the page follows the keyboard, but never runs away under the mouse
      });
    }
    paint();
    return node;
  }));
}
/** Changed elsewhere: drawn anew, with the cursor where it was. */
function paintList(name) {
  if (shownList[name] === JSON.stringify(itemsOf(name))) return;
  const container = $(`[data-list="${name}"]`), i = [...container.children].findIndex((n) => n.contains(document.activeElement)), put = cursorIn(container.children[i]);
  renderList(name);
  put(container.children[i]);
}

function bindLists() {
  for (const name of Object.keys(LISTS)) painters.push(() => paintList(name));
  for (const btn of $$('[data-add]')) {
    const name = btn.dataset.add, cfg = LISTS[name];
    btn.addEventListener('click', () => {
      const at = cfg.newestFirst ? 0 : itemsOf(name).length;
      changeList(name, (items) => items.splice(at, 0, cfg.blank()));
      const card = $(`[data-list="${name}"]`).children[at];
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('input, textarea', card).focus({ preventScroll: true });
    });
  }
}

// ── Files: [data-file] ───────────────────────────────────────────────────
const RESUME_CAPTION = {
  auto: 'attached to upload fields automatically',
  ask: 'offered in the Hasanify panel on each application',
  manual: 'saved — you upload resumes yourself',
};
/** Windows without Word gives a .docx no type, and a site that checks it would refuse the file. */
const MIME = {
  pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  rtf: 'application/rtf', txt: 'text/plain',
};
/** How a file of this kind begins. One that was only renamed can't be opened by the employer. */
const BEGINS = { pdf: ['PDF', /%PDF-/], docx: ['Word', /^PK/] };
const endingOf = (name) => String(name).split('.').pop().toLowerCase();
const sizeOf = (bytes) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);
const dataUrlOf = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

function bindFiles() {
  for (const zone of $$('[data-file]')) {
    const kind = zone.dataset.file, input = $('input[type=file]', zone);
    const paint = () => {
      const file = profile.documents[kind];
      zone.classList.toggle('has-file', !!file);
      zone.tabIndex = file ? -1 : 0; // with a file in it, its buttons are what can be pressed
      zone.role = file ? 'group' : 'button';
      zone.ariaLabel = file ? 'Saved resume' : null;
      if (!file) return;
      $('[data-name]', zone).textContent = file.fileName;
      $('[data-size]', zone).textContent = `${sizeOf(file.size)} · ${RESUME_CAPTION[settings.resumeMode] ?? RESUME_CAPTION.auto}`;
      $('.file-badge', zone).textContent = endingOf(file.fileName).slice(0, 4).toUpperCase();
    };
    const keep = async (file) => { const res = await send('hasanify:saveFile', { kind, file }); if (res.ok) await refresh(); else toast(res.error, true); return res.ok; };
    const store = async (file) => {
      if (!file) return;
      const ending = endingOf(file.name);
      if (!MIME[ending]) { toast('Choose a PDF or Word file', true); return; }
      if (file.size > 10e6) { toast('Files must be under 10 MB. Most job sites take even less.', true); return; }
      if (!file.size) { toast(`${file.name} is empty`, true); return; }
      let dataUrl;
      try { dataUrl = await dataUrlOf(file); } catch { toast(`${file.name} can’t be read. Choose the file once more.`, true); return; } // a folder, or it was moved meanwhile
      if (!(await keep({ fileName: file.name, mimeType: file.type || MIME[ending], dataUrl }))) return;
      const [kindOf, begins] = BEGINS[ending] ?? [], from = dataUrl.indexOf(',') + 1;
      if (!begins || begins.test(atob(dataUrl.slice(from, from + 1400)))) toast(`${file.name} saved`);
      else toast(`${file.name} is saved, but it doesn’t look like a ${kindOf} file. Open it to check, or choose another one.`, true);
    };
    zone.addEventListener('click', (e) => { if (!zone.classList.contains('has-file') || e.target.closest('[data-replace]')) input.click(); });
    zone.addEventListener('keydown', (e) => { if (e.target === zone && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); input.click(); } });
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('change', () => { const [file] = input.files; store(file); input.value = ''; }); // the same file can be chosen again
    for (const t of ['dragenter', 'dragover']) zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.add('over'); });
    for (const t of ['dragleave', 'drop']) zone.addEventListener(t, () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => { e.preventDefault(); store(e.dataTransfer.files[0]); });
    const forget = $('[data-forget]', zone);
    forget.addEventListener('click', async (e) => {
      e.stopPropagation();
      const { file } = await send('hasanify:getFile', { kind });
      if (!(await keep(null))) return;
      toast(`${file?.fileName ?? 'File'} removed`, false, file && { undo: async () => { await keep(file); forget.focus(); }, back: () => zone.focus({ preventScroll: true }) });
    });
    painters.push(paint);
    settingPainters.push(paint);
  }
  // A file dropped beside the box would replace this page.
  for (const t of ['dragover', 'drop']) addEventListener(t, (e) => e.preventDefault());
}

// ── Settings ─────────────────────────────────────────────────────────────
async function changeSetting(key, value, words) {
  const res = await send('hasanify:changeSettings', { patch: { [key]: value } });
  if (res.ok) settings = res.settings;
  settingPainters.forEach((paint) => paint());
  toast(res.ok ? words : res.error, !res.ok);
}
function bindSettings() {
  // Radio choice cards: [data-choice="settingName"] containing radios named after it.
  for (const group of $$('[data-choice]')) {
    const key = group.dataset.choice, radios = $$('input[type=radio]', group);
    for (const radio of radios) radio.addEventListener('change', () => { if (radio.checked) changeSetting(key, radio.value, 'Preference saved'); });
    settingPainters.push(() => { for (const radio of radios) radio.checked = settings[key] === radio.value; });
  }
  for (const input of $$('[data-setting]')) {
    const key = input.dataset.setting, [name, about] = $('div', input.closest('.switch-row')).children;
    input.ariaLabel = name.textContent;
    about.id = `about-${key}`;
    input.setAttribute('aria-describedby', about.id);
    input.addEventListener('change', () => changeSetting(key, input.checked, 'Settings updated'));
    settingPainters.push(() => { input.checked = !!settings[key]; });
  }
}
async function refreshSettings() {
  const res = await send('hasanify:getSettings');
  if (res.ok) settings = res.settings;
  settingPainters.forEach((paint) => paint());
}

// ── Import / export ──────────────────────────────────────────────────────
function download(text, type, name) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
/** The whole profile, whatever was on this page. */
async function replaceProfile(next) {
  const res = await send('hasanify:saveProfile', { profile: next });
  if (!res.ok) return false;
  base = profile; // nothing of what was here before stays on top
  adopt(res.profile);
  return true;
}
function bindImportExport() {
  $('#exportBtn').addEventListener('click', async () => {
    await saveNow();
    const res = await send('hasanify:exportProfile');
    if (!res.ok) { toast(res.error, true); return; }
    download(JSON.stringify(res.profile, null, 2), 'application/json', `hasanify-profile${[res.profile.personal.firstName, res.profile.personal.lastName].map((n) => n && `-${n.replace(/[^\p{L}\p{N}]+/gu, '-')}`).join('')}.json`);
  });
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (e) => {
    const [file] = e.target.files;
    if (!file) return;
    let backup = null;
    try { backup = JSON.parse(await file.text()); } catch { /* not even JSON */ }
    e.target.value = '';
    if (typeof backup?.personal?.firstName !== 'string') { toast('This file is not a Hasanify profile. Choose one you made with “Export”.', true); return; }
    const name = [profile.personal.firstName, profile.personal.lastName].filter(Boolean).join(' ');
    if (name && !confirm(`Replace the profile of ${name} with the one in ${file.name}? Everything in it is replaced.`)) return;
    await saveNow();
    const { profile: before } = await send('hasanify:exportProfile'); // with its files
    if (!(await replaceProfile(backup))) { toast('Something in this file can’t be read, so nothing was changed. Choose one you made with “Export”.', true); return; }
    toast('Profile imported', false, before && { undo: async () => toast(...(await replaceProfile(before) ? ['Your profile is back as it was'] : [NO_ANSWER.error, true])), back: () => $('#importBtn').focus({ preventScroll: true }) });
  });
}

// ── Sidebar ──────────────────────────────────────────────────────────────
function bindNav() {
  const links = $$('#nav a');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('active'));
      byId.get(entry.target.id)?.classList.add('active');
    }
  }, { rootMargin: '-10% 0px -85% 0px' }); // the section at the top, however short it is
  for (const s of $$('section.card')) { s.ariaLabel = $('h2', s).textContent; observer.observe(s); }
  links[0]?.classList.add('active');
}

// ── Boot ─────────────────────────────────────────────────────────────────
const booted = (async function init() {
  let [p] = await Promise.all([send('hasanify:getProfile'), refreshSettings()]);
  for (let tries = 0; !p.ok && tries < 3; tries++) { await new Promise((go) => setTimeout(go, 300)); p = await send('hasanify:getProfile'); }
  if (!p.ok) { // an empty form would look like a lost profile, and be filled in anew
    document.body.dataset.failed = '';
    $('#reloadBtn').addEventListener('click', () => location.reload());
    await new Promise(() => {}); // this page ends here
  }
  CLIENT = p.client;
  known = base = mergeWithDefaults(DEFAULT_PROFILE, p.profile);
  profile = structuredClone(base);
  bindSimpleFields();
  bindBooleans();
  bindChips();
  bindLists();
  bindFiles();
  bindSettings();
  bindImportExport();
  bindNav();
  globalThis.HasanifyHydrateIcons();
  repaint();
  settingPainters.forEach((paint) => paint());

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (keyOf('profile', CLIENT) in changes) refresh();
    if ('hasanify.settings' in changes) refreshSettings();
  });
  // Typed a moment ago, and the tab is closed, or the application comes to the front: it still goes out.
  const leave = () => { finish(); commitChips.forEach((commit) => commit()); if (saveTimer) saveNow(); };
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
})();

/** What the other scripts draw at the start, as promises. */
const drawings = [booted];
addEventListener('DOMContentLoaded', async () => {
  await Promise.allSettled(drawings);
  document.getElementById(location.hash.slice(1))?.scrollIntoView(); // a link to #ai was followed before the lists above it were there
  document.body.dataset.ready = '';
});
