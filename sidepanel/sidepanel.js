/**
 * Hasanify — Quick access side panel
 * ---------------------------------------------------------------------------
 * A Chrome side panel (chrome.sidePanel) that stays docked next to the page:
 *   • daily application counter with goal
 *   • Quick Access: autofill the current tab, save/mark the application,
 *     autofill settings
 *   • Profile: every value click-to-copy, searchable; "Insert" types a value
 *     into the field the user last clicked on the page (exact frame).
 *
 * The panel is global (one per window) and follows the active tab. It reads
 * what is stored; changing it is up to the background worker.
 */
'use strict';

const { DEFAULT_SETTINGS, computeCompleteness, keyOf } = globalThis.HasanifySchema;
const Address = globalThis.HasanifyAddress;
const Options = globalThis.HasanifyOptions;
const Questions = globalThis.HasanifyQuestions;
const Recall = globalThis.HasanifyRecall;
const $ = (id) => document.getElementById(id);
/** Everything that is asked and saved here is about the client whose details are shown. */
const send = (type, extra = {}) => chrome.runtime.sendMessage({ type, ...(who && { client: who }), ...extra });
const stored = (what) => keyOf(what, who);

let who = null;         // the client: the one the form in front belongs to, else the chosen one
let showClients = () => {};
let profile = null;
let settings = { ...DEFAULT_SETTINGS };
let apps = [];
let tabId = null;       // the page this panel acts on
let windowId = null;
let shown = null;       // the address it has now
let pageInfo = null;    // { title, company, ats, url, filled, todo, … } of that page, once it has said so
let entry = null;       // its job in the list of applications, if it is there
let focusTarget = null; // { frameId, label, site, at } for tabId

// ═══════════════════════════════════════════════════════════════════════════
// Icons
// ═══════════════════════════════════════════════════════════════════════════
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  bookmark: svg('<path d="M6 3h12v18l-6-4-6 4z"/>'),
  sliders: svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 1.7),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  insert: svg('<path d="M9 10 4 15l5 5"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>'),
  check: svg('<path d="m5 12 5 5 9-10"/>', 2.4),
  send: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.2),
};
function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]:not([data-icon-done])')) {
    const wrap = document.createElement('span');
    wrap.className = 'ico';
    wrap.innerHTML = ICONS[el.dataset.icon] ?? '';
    if (el.classList.contains('acc-ico') || el.classList.contains('icon-btn') || el.closest('.search')) el.innerHTML = ICONS[el.dataset.icon] ?? '';
    else el.prepend(wrap);
    el.setAttribute('data-icon-done', '');
  }
}

let toastTimer = 0;
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), Math.max(1800, text.length * 70)); // long enough to be read
}

// ═══════════════════════════════════════════════════════════════════════════
// The page in front
// ═══════════════════════════════════════════════════════════════════════════
// What the panel shows and saves belongs to the page in front. When another one comes, what was here goes at once, and
// nothing can be saved until the new one has said what it is. Whatever comes late from the last one is of no use here.
let looks = 0;
let hasSpoken = false; // has the page said what it is?
/** Same tab, and the same application in it? */
const isHere = (id, url) => id === tabId && (url === shown || Address.same(url, shown) === true);
/** Do both addresses name one job? Those that name none ("/careers/apply") are the same for every job. */
const isOneJob = (a, b) => Address.same(a, b) === true && Address.namesJob(b);

/** Looks which page is in front. What that one says about itself comes later: a busy page must not hold up the panel. */
async function resolveTab() {
  const look = ++looks;
  windowId ??= (await chrome.windows.getCurrent()).id;
  const [tab] = await chrome.tabs.query({ active: true, windowId });
  if (look !== looks) return; // another tab came to the front meanwhile
  await turnToClient(tab?.id ?? null);
  if (look !== looks) return;
  turnTo(tab?.id ?? null, tab?.url ?? '');
  if (tabId != null) readPage(tabId, shown);
}
/** Beside a form that was begun for another client, the panel shows that one's details. */
async function turnToClient(id) {
  const clients = await send('hasanify:getClients', { tabId: id }).catch(() => null);
  if (!clients?.ok) return;
  const next = clients.here ?? clients.active, was = who;
  if (next !== who) {
    who = next;
    await loadAll();
    if (who !== next) return;
    if (was) { drawn = ''; pageInfo = entry = null; corrected.clear(); chatTab = undefined; renderCounter(); renderRecent(); showPage(); }
  }
  showClients(clients);
}
function turnTo(id, url) {
  if (id === tabId && url === shown) return;
  const goesOn = id === tabId && isOneJob(shown, url); // the next step of the application
  if (id !== tabId || Address.key(url) !== Address.key(shown)) { note('fillNote', filling.has(id) ? 'Filling…' : ''); note('saveNote', ''); }
  if (Address.same(corrected.get(id)?.page.url, url) === false) corrected.delete(id);
  tabId = id;
  shown = url;
  if (goesOn) return;
  pageInfo = entry = null;
  hasSpoken = false;
  setTarget(null);
  showPage();
}
/** → { info, entry }: what the page in this tab says about itself, and its job in the list. info: null when nobody answers */
async function askPage(id) {
  const res = await send('hasanify:tabStatus', { tabId: id }).catch(() => null);
  return res?.ok && res.status.url ? { info: res.status, entry: res.entry } : { info: null, entry: null };
}
/** Later steps of an application often don't say any more what it is for. */
const goingOn = (was, info) => (was && info && isOneJob(was.url, info.url) ? { ...info, title: info.title || was.title, company: info.company || was.company } : info);
async function readPage(id, url) {
  const page = await askPage(id), focus = await send('hasanify:getFocusTarget', { tabId: id }).catch(() => null);
  if (id !== tabId || url !== shown) return;
  hasSpoken = true;
  pageInfo = goingOn(pageInfo, page.info);
  entry = page.entry;
  if (pageInfo && corrected.has(id) && !isSameJob(corrected.get(id).page, pageInfo)) corrected.delete(id);
  setTarget(focus?.target ?? null);
  showPage();
}

const BOXES = { saveTitle: 'title', saveCompany: 'company' };
/** What they wrote into these boxes themselves, for each tab: { page, saveTitle, saveCompany }. It stays until another job is there. */
const corrected = new Map();
/** Two pages of one tab: one application? When the addresses don't say it, the names do, as far as there are any. On another site one of them has to agree. */
function isSameJob(a, b) {
  const there = Address.same(a.url, b.url);
  if (there === false || isOneJob(a.url, b.url)) return there;
  const both = Object.values(BOXES).filter((key) => a[key] && b[key]);
  return both.every((key) => a[key] === b[key]) && (both.length > 0 || hostOf(a.url) === hostOf(b.url));
}
const hostOf = (url) => { try { return new URL(url).host; } catch { return ''; } };
/** What stands in a box: their own words, else the name in the list of applications, else the one on the page. */
const nameIn = (id) => corrected.get(tabId)?.[id] ?? (entry?.[BOXES[id]] || pageInfo?.[BOXES[id]] || '');

let drawn = '';
/** Only when something has changed: what they are reading, or have marked, stays as it is. */
function showPage() {
  const { title, company, ats, total } = pageInfo ?? {}, now = JSON.stringify([tabId, shown, hasSpoken, filling.has(tabId), !!pageInfo, title, company, ats, total, entry, corrected.get(tabId)]);
  if (now === drawn) return;
  drawn = now;
  const line = $('pageLine');
  line.replaceChildren();
  if (pageInfo) {
    line.append(Object.assign(document.createElement('b'), { textContent: title || 'This page' }), [company && ` · ${company}`, ats && ` (${ats})`].filter(Boolean).join(''));
    if (entry) line.append(' ', pillOf(entry)); // nobody wants to apply twice
  } else {
    line.textContent = hasSpoken ? 'Open a job application to autofill it.' : 'Reading this page…';
  }
  $('fillBtn').disabled = filling.has(tabId) || (!pageInfo && !/^https?:/.test(shown)); // a page that was open before the extension has nothing to say yet, but can be filled
  $('markApplied').disabled = $('saveLater').disabled = !hasSpoken;
  for (const id of Object.keys(BOXES)) if ($(id).value !== nameIn(id)) $(id).value = nameIn(id);
  renderProfile();
  if (!$('viewChat').hidden) loadChat();
}
let lookTimers = [];
/** The page goes on changing after it says it is ready: many sites draw the job late, and write its title last. */
function lookAgain() {
  resolveTab().catch(() => {});
  lookTimers.forEach(clearTimeout);
  lookTimers = [150, 1000, 2500, 6000].map((ms) => setTimeout(() => resolveTab().catch(() => {}), ms));
}

function note(id, words, kind = '') {
  $(id).textContent = words;
  $(id).className = `note ${kind}`.trim();
}
const failed = () => ({ ok: false, error: 'That didn’t work. Please try again.' });

const filling = new Set(); // tabs
async function fillPage() {
  const id = tabId, url = shown;
  filling.add(id);
  showPage();
  note('fillNote', 'Filling…');
  const res = await send('hasanify:fillTab', { tabId: id }).catch(failed);
  filling.delete(id);
  showPage();
  if (id !== tabId) return;
  if (!isHere(id, url)) { note('fillNote', ''); return; } // another page came into this tab
  if (!res?.ok) { note('fillNote', res?.error ?? failed().error, 'err'); return; }
  const { filled, todo, total } = res.stats, left = todo && `${todo} ${todo === 1 ? 'is' : 'are'} left for you, marked on the page.`;
  if (res.moved) note('fillNote', 'The page loaded again. Filling goes on there by itself.');
  else if (!total && res.loading) note('fillNote', 'This page is still loading. A form that comes is filled by itself.');
  else if (!total) note('fillNote', 'There is no application form on this page. Open the form first, often behind an “Apply” button.', 'err');
  else if (filled) note('fillNote', `Filled ${filled} field${filled === 1 ? '' : 's'}. ${left || 'Look it over before you submit.'}`, 'ok');
  else note('fillNote', left ? `Nothing more could be filled from your profile. ${left}` : 'There was nothing left to fill. Look it over before you submit.', 'ok');
}

// ═══════════════════════════════════════════════════════════════════════════
// Daily counter + saved applications
// ═══════════════════════════════════════════════════════════════════════════
const isToday = (ts) => new Date(ts).toDateString() === new Date().toDateString();
const isSent = (a) => !!a.status && a.status !== 'saved'; // an interview was applied for, too
const lastDate = (a) => a.appliedAt ?? a.savedAt ?? 0;

function renderCounter() {
  const goal = Math.max(1, Number(settings.dailyGoal) || 10);
  const n = apps.filter((a) => isSent(a) && isToday(lastDate(a))).length;
  $('appliedToday').textContent = n;
  $('appliedWord').textContent = n === 1 ? 'Application' : 'Applications';
  $('goalText').textContent = `out of ${goal} today`;
  const bar = $('goalBar');
  bar.style.width = `${Math.min(100, (n / goal) * 100)}%`;
  bar.classList.toggle('done', n >= goal);
  // Tracker: follow-ups due (applied ≥ N days ago, no reply recorded)
  const due = apps.filter((a) => globalThis.HasanifySchema.followUpDue(a)).length;
  const line = $('followLine');
  line.hidden = !due;
  line.textContent = `${due} follow-up${due === 1 ? '' : 's'} due — open tracker`;
}
const STATUS_LABEL = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected', withdrawn: 'Withdrawn' };
const labelOf = (a) => STATUS_LABEL[a.status] ?? 'Applied';
const pillOf = (a) => Object.assign(document.createElement('span'), { className: `pill ${{ saved: 'saved', rejected: 'closed', withdrawn: 'closed' }[a.status] ?? ''}`.trim(), textContent: labelOf(a) });

function renderRecent() {
  const box = $('recent');
  box.replaceChildren();
  const recent = [...apps].sort((a, b) => lastDate(b) - lastDate(a)).slice(0, 4);
  if (!recent.length) return;
  const title = document.createElement('div');
  title.className = 'recent-title';
  title.textContent = 'Recent';
  box.append(title);
  for (const a of recent) {
    const row = document.createElement('a');
    row.className = 'app';
    if (/^https?:/i.test(a.url)) Object.assign(row, { href: a.url, target: '_blank' });
    row.innerHTML = '<div class="app-txt"><b></b><span></span></div>';
    row.querySelector('b').textContent = a.title || a.url;
    row.querySelector('.app-txt span').textContent = `${a.company || ''}${a.company ? ' · ' : ''}${new Date(lastDate(a)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    row.append(pillOf(a));
    box.append(row);
  }
}

const within = (ms, work) => Promise.race([work, new Promise((resolve) => setTimeout(resolve, ms, null))]);
/** "Mark as applied" and "Save for later". What is in the list already keeps its name, unless they changed it here, and never goes back to an earlier status. */
async function saveApplication(status) {
  const id = tabId, url = shown, own = corrected.get(id), was = { info: pageInfo, entry };
  if (!was.info) { note('saveNote', 'Open the job page first.', 'err'); return; }
  const now = await within(1500, askPage(id)); // by now another job may stand there, or this one be in the list
  const { info, entry: known } = now?.info && Address.same(now.info.url, was.info.url) ? { info: goingOn(was.info, now.info), entry: now.entry } : was;
  const patch = {};
  for (const [box, key] of Object.entries(BOXES)) {
    const name = own?.[box]?.trim() ?? (known?.[key] || info[key] || '');
    if (name !== (known?.[key] ?? '')) patch[key] = name;
  }
  const renamed = known && own && Object.keys(patch).length > 0;
  if (!known?.status || (known.status === 'saved' && status === 'applied')) patch.status = status;
  const res = !known ? await send('hasanify:saveApplication', { app: { url: info.url, ats: info.ats, ...patch }, status }).catch(failed)
    : Object.keys(patch).length ? await send('hasanify:changeApplication', { id: known.id, patch }).catch(failed) : { ok: true };
  if (res?.ok && corrected.get(id) === own) corrected.delete(id); // it is called that in the list now
  if (!isHere(id, url)) return;
  if (!res?.ok) { note('saveNote', res?.error ?? failed().error, 'err'); return; }
  entry = { id: res.id, ...known, ...patch };
  note('saveNote', patch.status ? (status === 'applied' ? 'Marked as applied' : 'Saved for later') : `${renamed ? 'The new name is saved. ' : ''}Already in your list: ${labelOf(entry)}`, 'ok');
  showPage();
}

// ═══════════════════════════════════════════════════════════════════════════
// Profile: click to copy / insert
// ═══════════════════════════════════════════════════════════════════════════
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtYm = (ym) => {
  const m = /^(\d{4})-(\d{2})/.exec(ym ?? '');
  return m ? `${MONTH[+m[2] - 1]} ${m[1]}` : '';
};
const range = (e) => (fmtYm(e.startDate) ? [fmtYm(e.startDate), e.current ? 'Present' : fmtYm(e.endDate)].filter(Boolean).join(' – ') : '');
const fullDate = (raw) => { const d = Questions.parseDate(raw); return d ? Options.make.date(d).text : raw; };
/** "+44 7700 900123": the country code once, without the 0 that is only dialled at home, and the rest the way they wrote it. */
function phoneWithCode({ phone, phoneCountryCode }) {
  const { code, digits } = Questions.phoneOf({ phone, phoneCountryCode });
  const written = digits && new RegExp(`\\(?${[...digits].join('\\D*')}`).exec(phone)?.[0];
  return code && digits ? `+${code} ${written ?? digits}` : '';
}
const yesNo = (b) => (b === true ? 'Yes' : b === false ? 'No' : '');

/**
 * [{ title, items: [{ label, value, key, date }, …] }] — empty values dropped.
 * `key` and `date` go along with "Insert": a list may call the value something else ("TX"), and a box may want the date its own way.
 */
function buildGroups(p) {
  const me = p.personal ?? {}, a = me.address ?? {}, links = p.links ?? {}, wa = p.workAuthorization ?? {};
  const pr = p.preferences ?? {}, skills = p.skills ?? {}, docs = p.documents ?? {}, dv = p.diversity ?? {};
  const groups = [
    { title: 'Personal', items: [
      ['Full name', [me.firstName, me.middleName, me.lastName].filter(Boolean).join(' ')],
      ['First name', me.firstName], ['Last name', me.lastName], ['Preferred name', me.preferredName],
      ['Email', me.email], ['Phone', me.phone],
      ['Phone (with country code)', phoneWithCode(me)],
      ['Pronouns', me.pronouns, 'personal.pronouns'],
    ] },
    { title: 'Address', items: [
      ['Street', [a.line1, a.line2].filter(Boolean).join(', ')], ['City', a.city, 'address.city'], ['State', a.state, 'address.state'],
      ['Postal code', a.postalCode], ['Country', a.country, 'address.country'], ['City, State', [a.city, a.state].filter(Boolean).join(', '), 'address.cityState'],
      ['Full address', [a.line1, a.line2, a.city, [a.state, a.postalCode].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ')],
    ] },
    { title: 'Links', items: [
      ['LinkedIn', links.linkedin], ['GitHub', links.github], ['Portfolio', links.portfolio], ['Website', links.website], ['X / Twitter', links.twitter],
      ...(links.other ?? []).map((o) => [o.label || 'Link', o.url]),
    ] },
    ...(p.experience ?? []).map((e, i) => ({
      title: `Experience · ${e.company || `#${i + 1}`}`,
      items: [['Job title', e.title], ['Company', e.company], ['Location', e.location], ['Dates', range(e)],
        ['Start date', fmtYm(e.startDate), '', e.startDate], ['End date', e.current ? 'Present' : fmtYm(e.endDate), '', e.current ? '' : e.endDate], ['Description', e.description]],
    })),
    ...(p.education ?? []).map((e, i) => ({
      title: `Education · ${e.school || `#${i + 1}`}`,
      items: [['School', e.school, 'education.school'], ['Degree', e.degree, 'education.degree'], ['Field of study', e.fieldOfStudy],
        ['Degree + field', [e.degree, e.fieldOfStudy].filter(Boolean).join(' in ')], ['GPA', e.gpa, 'education.gpa'], ['Dates', range(e)], ['Graduation', fmtYm(e.endDate), '', e.endDate]],
    })),
    { title: 'Skills', items: [
      ['Skills', (skills.technical ?? []).join(', '), 'skills.technical'], ['Certifications', (skills.certifications ?? []).join(', '), 'skills.certifications'],
      ['Languages', (skills.spokenLanguages ?? []).map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language)).join(', '), 'skills.languages'],
    ] },
    { title: 'Work authorization', items: [
      ['Authorized to work', yesNo(wa.authorizedToWork), 'workAuth.authorized'], ['Requires sponsorship', yesNo(wa.requiresSponsorship), 'workAuth.sponsorship'],
      ['Visa status', wa.visaStatus, 'workAuth.visaStatus'], ['Citizenship', wa.citizenship, 'workAuth.citizenship'], ['Security clearance', wa.securityClearance, 'workAuth.clearance'],
    ] },
    { title: 'Preferences', items: [
      ['Desired salary', pr.desiredSalary, 'prefs.salary'], ['Notice period', pr.noticePeriod, 'prefs.notice'], ['Earliest start date', fullDate(pr.earliestStartDate), '', pr.earliestStartDate],
      ['Willing to relocate', yesNo(pr.willingToRelocate), 'prefs.relocate'], ['How did you hear about us', pr.howDidYouHear, 'prefs.source'],
    ] },
    { title: 'Voluntary identification', items: [
      ['Gender', dv.gender, 'diversity.gender'], ['Race / ethnicity', dv.race, 'diversity.race'], ['Hispanic or Latino', dv.hispanicOrLatino, 'diversity.hispanic'],
      ['Veteran status', dv.veteranStatus, 'diversity.veteran'], ['Disability', dv.disabilityStatus, 'diversity.disability'],
    ] },
    { title: 'Answers', items: [...(p.customAnswers ?? []).map((c) => [forJob(c.question), forJob(c.answer)]), ['Cover letter', forJob(docs.coverLetterText)]] },
  ];
  return groups
    .map((g) => ({ ...g, items: g.items.filter(([, v]) => v != null && String(v).trim() !== '').map(([label, value, key = '', date = '']) => ({ label: String(label ?? ''), value: String(value), key, date: Questions.parseDate(date) ? date : '' })) }))
    .filter((g) => g.items.length);
}

/** "Why {company}?" for the job on this page. Nobody knows the employer? Then the gap stays, and has to be filled in by hand. */
function forJob(text) {
  const company = $('saveCompany').value.trim();
  return company ? Recall.fillTemplate(text, company) : text;
}
const hasGap = (text) => /\{company\}/i.test(text);

function flash(row, cls) {
  row.classList.remove('copied', 'inserted');
  void row.offsetWidth;
  row.classList.add(cls);
  clearTimeout(row._t);
  row._t = setTimeout(() => row.classList.remove(cls), 1500);
}

async function copy(text, row) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  flash(row, 'copied');
}

async function insert({ value, key, date }, row) {
  if (!focusTarget || tabId == null) return copy(value, row);
  const res = await chrome.tabs.sendMessage(tabId, { type: 'hasanify:insertText', text: value, key, date }, { frameId: focusTarget.frameId }).catch(() => null); // null: its page is gone
  if (res?.ok) flash(row, 'inserted'); else await copy(value, row);
  const note = res ? res.note : 'Click into the field on the page first.';
  if (note || !res.ok) toast(res?.ok ? note : `${note || 'That didn’t work.'} Copied instead.`);
}

/** Where "Insert" goes. The rows stay as they are. */
function setTarget(target) {
  focusTarget = target;
  $('profileArea').classList.toggle('can-insert', !!target);
  const line = $('target');
  if (!target) { line.textContent = 'Click any value to copy it. Click into a form field to also get Insert.'; return; }
  const { label, site } = target;
  line.replaceChildren('Insert into ', Object.assign(document.createElement('b'), { textContent: `“${label.length > 60 ? `${label.slice(0, 59).trimEnd()}…` : label}”` }), `${site ? ` on ${site}` : ''} · or click any value to copy`);
}

function renderProfile() {
  const hasData = profile && computeCompleteness(profile).percent > 0;
  $('emptyProfile').hidden = !!hasData;
  $('profileArea').hidden = !hasData;
  if (!hasData) return;

  const q = $('search').value.trim().toLowerCase(), groups = buildGroups(profile), said = JSON.stringify([q, groups]);
  const root = $('groups');
  if (said === root.said) return; // the row they are looking at stays where it is
  root.said = said;
  root.replaceChildren();
  let shown = 0;
  for (const group of groups) {
    const items = q ? group.items.filter(({ label, value }) => `${group.title} ${label} ${value}`.toLowerCase().includes(q)) : group.items;
    if (!items.length) continue;
    const g = document.createElement('section');
    g.className = 'group';
    const title = document.createElement('div');
    title.className = 'group-title';
    title.textContent = group.title;
    g.append(title);
    for (const item of items) {
      const { label, value } = item, name = [label, group.title.split(' · ')[1]].filter(Boolean).join(', '); // "Dates, Contoso": every job has some
      shown++;
      const row = document.createElement('div');
      row.className = `item${value.length > 70 ? ' long' : ''}`;
      row.title = 'Click to copy';
      row.innerHTML = `<div class="item-main"><span class="k"></span><span class="v"></span></div>
        ${hasGap(value) ? '' : `<button class="act insert" title="Insert into the field on the page">${ICONS.insert}Insert</button>`}
        <button class="act copy" title="Copy">${ICONS.copy}</button>`;
      row.querySelector('.k').textContent = label;
      row.querySelector('.v').textContent = value;
      row.querySelector('.insert')?.setAttribute('aria-label', `Insert ${name}`);
      row.querySelector('.copy').setAttribute('aria-label', `Copy ${name}`);
      row.addEventListener('click', (e) => {
        if (e.target.closest('.insert')) insert(item, row);
        else copy(value, row);
      });
      g.append(row);
    }
    root.append(g);
  }
  $('noMatch').hidden = shown > 0;
  $('noMatch').textContent = `No matches for “${q}”.`;
}

// ═══════════════════════════════════════════════════════════════════════════
// Settings accordion
// ═══════════════════════════════════════════════════════════════════════════
function renderSettings() {
  for (const el of document.querySelectorAll('[data-setting]')) {
    const v = settings[el.dataset.setting];
    if (el.type === 'checkbox') el.checked = !!v;
    else if (el !== document.activeElement) el.value = v ?? '';
  }
  renderChatContext(); // one of them is above the chat
}
function bindSettings() {
  for (const el of document.querySelectorAll('[data-setting]')) {
    if (el.type === 'number') el.addEventListener('input', () => { if (el.value && el.validity.valid) send('hasanify:changeSettings', { patch: { [el.dataset.setting]: Number(el.value) } }).catch(() => {}); }); // the panel may be closed before "change" comes
    el.addEventListener('change', async () => {
      if (el.type === 'number') el.value = Math.min(Number(el.max), Math.max(Number(el.min), Math.round(Number(el.value)) || DEFAULT_SETTINGS[el.dataset.setting]));
      const res = await send('hasanify:changeSettings', { patch: { [el.dataset.setting]: el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value } });
      toast(res?.ok ? 'Setting saved' : 'Could not save this setting');
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Boot + live updates
// ═══════════════════════════════════════════════════════════════════════════
async function loadAll() {
  who ??= (await send('hasanify:getClients')).active;
  const [p, s, a] = await Promise.all([send('hasanify:getProfile'), send('hasanify:getSettings'), chrome.storage.local.get(stored('applications'))]);
  if (p.client !== who) return; // another one was chosen meanwhile
  profile = p.profile;
  settings = s.settings;
  apps = a[stored('applications')] ?? [];
}

// ═══════════════════════════════════════════════════════════════════════════
// Ask AI — chat with the user's own model about the open job / form
// ═══════════════════════════════════════════════════════════════════════════
// The worker asks the AI and keeps the talks, one for each job (shared/chat.js). The panel shows the one that belongs
// to the page in front of the applicant, and nothing that was written for another employer.
const Markdown = globalThis.HasanifyMarkdown;
let chat = null;      // { id, waiting, error, messages: [{ role: 'user'|'assistant'|'note', content, of: { company, question }, cut }] }
let chatPage = null;  // { here, job, title, company, url } of the page in front
let chatBusy = false; // an answer is on its way
let asking = null;    // { tab, text, after }: what this panel has just asked, until the answer is there
let clearing = null;  // the old talk is being removed
let readAnyway = '';  // the address of a page that isn't about a job, and that the AI may read all the same
let aiStatus = null;  // { configured, provider, model }
let pasteTab;         // the tab of Claude or ChatGPT that was opened last

function setView(view) {
  for (const t of document.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t.dataset.view === view));
  $('viewChat').hidden = view !== 'chat';
  $('viewQuick').hidden = view !== 'quick';
  localStorage.setItem('hasanify.panelView', view);
  if (view === 'chat') { refreshAiStatus(); loadChat(); setTimeout(() => $('chatInput').focus(), 0); }
}

async function refreshAiStatus() {
  aiStatus = await send('hasanify:aiStatus').catch(() => null);
  const ready = !!aiStatus?.configured;
  renderSetup();
  $('sendBtn').title = ready ? 'Send (Enter)' : 'Add an API key to chat here — or use Open in Claude / ChatGPT';
  $('chatInput').placeholder = ready ? 'Ask about this job, or ask for an answer…' : 'Type your question, then Open in Claude / ChatGPT…';
  $('chatFoot').textContent = ready ? `${aiStatus.model || aiStatus.provider} · your key · replies can be wrong, check before pasting`
    : 'Without a key, answers come from your Claude / ChatGPT tab — copy them back into the form.';
}
const renderSetup = () => { $('aiSetup').hidden = !!aiStatus?.configured || !!chat?.messages.length; };

let chatLooks = 0, chatTimer = 0, chatTab;
/** The page in front and its talk, as the worker knows them. */
async function loadChat() {
  const look = ++chatLooks, id = tabId;
  clearTimeout(chatTimer);
  if (id !== chatTab) { chatTab = id; sayHint(id === pasteTab ? PASTE_IT : ''); showChat(null, null); } // not for a moment beside another employer's form
  const res = await send('hasanify:chatGet', { tabId: id }).catch(() => null);
  if (look !== chatLooks || $('viewChat').hidden) return;
  if (res?.ok) showChat(res.chat, res.page);
  if (chatBusy) chatTimer = setTimeout(loadChat, 3000); // Chrome may stop the worker while it waits: then nobody else says so
}
function showChat(talk, page) {
  chat = talk;
  chatPage = page;
  if (asking?.tab === tabId && talk?.messages.length > asking.after) emptyBox(asking);
  renderChatContext();
  renderSetup();
  renderChat();
}

const isReadAnyway = () => !!chatPage?.url && chatPage.url === readAnyway;
const isRead = () => $('usePage').checked && (!!chatPage?.job || isReadAnyway());
function renderChatContext() {
  const on = $('usePage').checked, { here, job, title, company } = chatPage ?? {};
  $('ctxLine').textContent = !on ? 'Off: the AI sees your profile, the name of the job and the question you clicked'
    : !chatPage ? '…' : job ? [title, company].filter(Boolean).join(' · ') || 'This page' : isReadAnyway() ? 'This page, because you asked for it'
    : here ? 'Not read: this doesn’t look like a job page' : 'There is nothing to read on this tab';
  $('readAnyway').hidden = !on || !here || job || isReadAnyway();
}

/** Why nothing was asked, and what helps: `label` is a button for it. */
function sayHint(words, label = '', press) {
  $('chatHint').replaceChildren(...[words].filter(Boolean));
  if (label) $('chatHint').append(node('button', { type: 'button', className: 'link-btn', textContent: label, onclick: () => { sayHint(''); press(); } }));
}
/** Can the AI read the posting? If not, the hint says what to do, and `then` goes on. */
async function seesJob(then) {
  for (let i = 0; !chatPage && i < 3; i++) await loadChat(); // the panel has only just come to this page
  if (isRead()) return true;
  if (!chatPage?.here) sayHint('The AI can’t see the job yet. Open its page first, or paste the posting here.');
  else if (!$('usePage').checked) sayHint('The AI can’t see the job yet.', 'Read this page', () => { $('usePage').click(); then(); });
  else sayHint('The AI can’t see the job: this doesn’t look like a job page.', 'Read it anyway', () => { $('readAnyway').click(); then(); });
  return false;
}

// ── The conversation ────────────────────────────────────────────────────────

const node = (tag, props = {}, ...inside) => { const n = Object.assign(document.createElement(tag), props); n.append(...inside); return n; };
const shortly = (text, most) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

let drawnChat = '';
function renderChat() {
  const log = $('chatLog'), messages = chat?.messages ?? [];
  chatBusy = !!chat?.waiting || (!!asking && asking.tab === tabId);
  $('sendBtn').disabled = chatBusy;
  const state = JSON.stringify([messages, chat?.error, chatBusy]);
  if (state === drawnChat) { log.querySelectorAll('.to-field').forEach(nameInsert); return; } // what they are reading, or have marked, stays where it is
  drawnChat = state;
  for (const el of [...log.children]) if (el.id !== 'chatEmpty') el.remove();
  $('chatEmpty').hidden = messages.length > 0;
  messages.forEach((m, i) => log.append(m.role === 'assistant' ? replyOf(m, i === messages.length - 1) : node('div', { className: `msg ${m.role}`, textContent: m.content })));
  if (chat?.error && !chatBusy) log.append(node('div', { className: 'msg err' }, chat.error, node('div', { className: 'msg-acts' }, retryButton('Ask the same question again'))));
  if (chatBusy) log.append(node('div', { className: 'thinking' }, ...[1, 2, 3].map(() => node('i'))));
  log.scrollTop = log.scrollHeight;
}
/** A reply. What it says in the panel is what goes into the form. */
function replyOf({ content, of = {}, cut }, isLast) {
  const text = Markdown.plain(content), acts = node('div', { className: 'msg-acts' }), about = [of.question && `“${shortly(of.question, 60)}”`, of.company && `for ${of.company}`].filter(Boolean).join(' · ');
  const button = (textContent, title, press, className = '') => node('button', { type: 'button', textContent, title, className, onclick: (e) => press(e.currentTarget) });
  if (cut) acts.append(node('span', { className: 'msg-for warn', textContent: 'The reply was cut off.' }));
  if (about) acts.append(node('span', { className: 'msg-for', textContent: about }));
  if (cut && isLast && !chatBusy) acts.append(button('Continue', 'Let the AI write the rest', () => askChat('hasanify:chatGoOn')));
  acts.append(nameInsert(button('', '', (b) => insertReply(text, b), 'to-field')), button('Copy', 'Copy this reply', async (b) => {
    const copied = await toClipboard(text);
    b.textContent = copied ? 'Copied' : 'Couldn’t copy';
    b.classList.toggle('done', copied);
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1400);
  }));
  if (isLast && !chat.error && !chatBusy) acts.append(retryButton('Ask again for a different reply'));
  return node('div', { className: 'msg ai', innerHTML: Markdown.html(content) }, acts);
}
const retryButton = (title) => node('button', { type: 'button', textContent: 'Retry', title, onclick: () => askChat('hasanify:chatAgain') });
function nameInsert(b) {
  const label = focusTarget ? `Insert into “${shortly(focusTarget.label, 22)}”` : 'Insert into field';
  if (b.named !== label) Object.assign(b, { named: label, textContent: label, title: focusTarget ? 'Type this reply into the field you last clicked on the page' : 'Click a field on the page first, then press this' }).classList.remove('done');
  return b;
}

async function insertReply(text, b) {
  if (!focusTarget || tabId == null) { toast('Click the field on the page first'); return; }
  const res = await chrome.tabs.sendMessage(tabId, { type: 'hasanify:insertText', text }, { frameId: focusTarget.frameId }).catch(() => null); // null: its page is gone
  if (res?.ok) { b.textContent = 'Inserted ✓'; b.classList.add('done'); if (res.note) toast(res.note); return; }
  toast([res ? res.note || 'That didn’t work.' : 'Click into the field on the page first.', await toClipboard(text) && 'Copied instead.'].filter(Boolean).join(' '));
}
async function toClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the panel isn't in front */ }
  const box = node('textarea', { value: text });
  document.body.append(box);
  box.select();
  const copied = document.execCommand('copy');
  box.remove();
  return copied;
}

// ── Asking ──────────────────────────────────────────────────────────────────

const reads = () => ({ usePage: $('usePage').checked, anyway: isReadAnyway() });
/** What was written stays in the box until the talk has it. */
function emptyBox(ask) {
  if (ask.text && $('chatInput').value.trim() === ask.text) { $('chatInput').value = ''; autosize(); }
  ask.text = '';
}
async function askChat(work, text = '') {
  if (chatBusy) return;
  const mine = asking = { tab: tabId, text, after: chat?.messages.length ?? 0 };
  sayHint('');
  renderChat();
  await clearing;
  const res = await send(work, { tabId: mine.tab, text, ...reads() }).catch(() => null); // null: the worker was stopped, and the talk says so
  if (asking === mine) asking = null;
  if (res && !res.hint) emptyBox(mine); else if (res && mine.tab === tabId) sayHint(res.hint);
  if (res?.needsKey) refreshAiStatus();
  loadChat();
}
/** `aboutJob`: without the posting there is no sense in asking */
async function sendChat(words, aboutJob = false) {
  const text = String(words ?? '').trim();
  if (!text || chatBusy) return;
  if (!aiStatus) await refreshAiStatus(); // the panel has only just been opened
  if (!aiStatus?.configured) sayHint('To get answers here, add an API key. Or press “Open in Claude” or “Open in ChatGPT”.', 'Add an API key', () => openDashboard('settings'));
  else if (!aboutJob || await seesJob(() => sendChat(text, true))) askChat('hasanify:chatAsk', text);
}
function newChat() {
  chatLooks++; // whatever is on its way belongs to the old one
  asking = null;
  clearing = send('hasanify:chatClear', { tabId }).catch(() => {});
  sayHint('');
  showChat(null, chatPage);
  $('chatInput').focus();
}

const HANDOFF_SITES = {
  claude: { name: 'Claude', url: 'https://claude.ai/new' },
  chatgpt: { name: 'ChatGPT', url: 'https://chatgpt.com/' },
};
const PASTE_IT = 'Paste your question there with Ctrl+V and press Enter. Then copy the answer and go back to your form.';

/**
 * "Open in Claude / ChatGPT": copy one self-contained prompt (question +
 * profile + page) and open the site, so the user's own subscription answers.
 * Nothing goes in the URL; we never touch the site — the user pastes.
 */
async function handoff(site, button) {
  const { name, url } = HANDOFF_SITES[site], id = tabId, text = $('chatInput').value.trim(), messages = [...(chat?.messages ?? []), ...(text ? [{ role: 'user', content: text }] : [])];
  sayHint('');
  button.disabled = true;
  const res = await send('hasanify:aiHandoffPrompt', { messages, tabId: id, ...reads() }).catch(() => null);
  button.disabled = false;
  if (!res?.ok) { sayHint(res?.hint || res?.error || 'That didn’t work. Please try again.'); $('chatInput').focus(); return; }
  if (!(await toClipboard(res.prompt))) { sayHint('Hasanify couldn’t copy your question. Click into this panel and press the button again.'); return; }
  emptyBox({ text });
  await send('hasanify:chatNote', { tabId: id, text, note: `Copied for ${name}. Paste it there with Ctrl+V and press Enter — then copy the answer back into the form.` }).catch(() => {});
  loadChat();
  pasteTab = (await chrome.tabs.create({ url })).id;
  if (pasteTab === chatTab) sayHint(PASTE_IT); // it is in front already
}

function autosize() {
  const ta = $('chatInput');
  ta.style.height = 'auto';
  ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
}

function initChat() {
  $('sendBtn').innerHTML = ICONS.send;
  for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => setView(t.dataset.view));
  $('composer').addEventListener('submit', (e) => { e.preventDefault(); sendChat($('chatInput').value); });
  $('chatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat($('chatInput').value); }
  });
  $('chatInput').addEventListener('input', autosize);
  $('chips').addEventListener('click', async (e) => {
    const c = e.target.closest('.chip');
    if (!c) return;
    const { prompt, needs } = c.dataset;
    if (!aiStatus) await refreshAiStatus();
    if (aiStatus?.configured) { sendChat(prompt, needs === 'page'); return; }
    $('chatInput').value = prompt; // then Open in Claude / ChatGPT
    autosize();
    $('chatInput').focus();
    const look = () => seesJob(look);
    if (needs === 'page') look();
  });
  for (const b of document.querySelectorAll('.handoff-btn')) b.addEventListener('click', () => handoff(b.dataset.site, b));
  $('newChat').addEventListener('click', newChat);
  $('usePage').addEventListener('change', renderChatContext);
  $('readAnyway').addEventListener('click', () => { readAnyway = chatPage?.url ?? ''; renderChatContext(); });
  $('aiSetupBtn').addEventListener('click', () => openDashboard('settings'));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'hasanify.ai' in changes) refreshAiStatus();
    if (area === 'session' && 'hasanify.chats' in changes && !$('viewChat').hidden) loadChat();
  });
  setView(new URLSearchParams(location.search).get('view') || localStorage.getItem('hasanify.panelView') || 'quick');
}

function openDashboard(hash) {
  if (hash) chrome.tabs.create({ url: chrome.runtime.getURL(`options/options.html#${hash}`) });
  else chrome.runtime.openOptionsPage();
}

(async function init() {
  hydrateIcons();
  await loadAll();
  renderCounter();
  renderRecent();
  renderSettings();
  bindSettings();
  await resolveTab();
  initChat();

  showClients = globalThis.HasanifyClients.switcher($('clients'), { send, tabId: () => tabId, done: lookAgain, add: () => openDashboard('new-client') });
  $('openDashboard').addEventListener('click', () => openDashboard());
  $('editProfile').addEventListener('click', () => openDashboard());
  $('createProfile').addEventListener('click', () => openDashboard('ai'));
  $('followLine').addEventListener('click', () => openDashboard('applications'));
  $('search').addEventListener('input', renderProfile);
  $('markApplied').addEventListener('click', () => saveApplication('applied'));
  $('saveLater').addEventListener('click', () => saveApplication('saved'));
  $('fillBtn').addEventListener('click', fillPage);
  for (const id of Object.keys(BOXES)) {
    $(id).addEventListener('input', () => {
      corrected.set(tabId, { page: pageInfo ?? { url: shown }, ...corrected.get(tabId), [id]: $(id).value });
      renderProfile(); // "Why {company}?"
    });
  }

  // Keep in sync with the browser and with edits made elsewhere.
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === 'local' && 'hasanify.clients' in changes) { lookAgain(); return; }
    if (area !== 'local' || ![stored('profile'), 'hasanify.settings', stored('applications')].some((key) => key in changes)) return;
    await loadAll();
    renderCounter();
    renderRecent();
    renderSettings();
    if (stored('profile') in changes) renderProfile();
    if (stored('applications') in changes) resolveTab().catch(() => {}); // the job in front may be one of them
  });
  chrome.tabs.onActivated.addListener((info) => { if (info.windowId === windowId) lookAgain(); });
  chrome.tabs.onUpdated.addListener((id, change) => { if (id === tabId && (change.status === 'complete' || change.url || change.title)) lookAgain(); });
  document.documentElement.addEventListener('pointerenter', () => { resolveTab().catch(() => {}); });
  chrome.runtime.onMessage.addListener((msg, sender) => {
    if (msg?.type === 'hasanify:pageStart' && sender.tab?.id === tabId) lookAgain(); // ready long before its pictures are
    // From the page itself, or from the worker when the page is gone
    if (msg?.type === 'hasanify:focusTarget' && (sender.tab?.id ?? msg.tabId) === tabId) {
      const frameId = sender.tab ? sender.frameId ?? 0 : msg.frameId, was = focusTarget;
      if (msg.gone ? was?.frameId !== frameId : was?.frameId === frameId && was.label === msg.label) return;
      setTarget(msg.gone ? null : { frameId, label: msg.label, site: msg.site, at: msg.at });
      if (!$('viewChat').hidden && !chatBusy) { const { scrollTop } = $('chatLog'); renderChat(); $('chatLog').scrollTop = scrollTop; } // its buttons name the field
    }
  });
  // Midnight rollover for "today".
  setInterval(renderCounter, 60_000);
  lookAgain(); // the page went on meanwhile
})();
