/**
 * Hasanify — Background service worker (Manifest V3)
 * ---------------------------------------------------------------------------
 *   • The only writer of what is stored: profile, files, settings and
 *     applications (shared/store.js), and what is learned on pages.
 *   • Fills a tab. The popup, the side panel, the shortcut and the context menu
 *     all use fillTab(): it reaches every frame, also where nothing runs yet.
 *   • Passes messages between the frames of a page and its assistant.
 *   • Talks to the AI provider, for the pages and for the chat. The key never leaves this worker.
 *
 * Chrome stops this worker after half a minute without work, whatever is in its
 * memory. What must be remembered for a tab is kept in chrome.storage.session.
 */
'use strict';

importScripts('shared/profile-schema.js', 'shared/address.js', 'shared/store.js', 'shared/places.js', 'shared/options.js', 'shared/questions.js', 'shared/recall.js', 'shared/ai-rules.js', 'shared/ai-provider.js', 'shared/ai.js', 'shared/chat.js');

const Store = self.HasanifyStore, Address = self.HasanifyAddress;
const Ai = self.HasanifyAi, Provider = self.HasanifyAiProvider, Chat = self.HasanifyChat;
const { inTurn, getProfile, getSettings, getApps, changeApps } = Store;
const Recall = self.HasanifyRecall, Options = self.HasanifyOptions;

/** What runs in a page, in order; and what runs in its frames until something to fill in turns up there. */
const [CONTENT_FILES, STARTER] = chrome.runtime.getManifest().content_scripts.map((s) => s.js);
const MENU_ID = 'hasanify-fill';
const DAY = 86400000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const local = async (key, otherwise) => (await chrome.storage.local.get(key))[key] ?? otherwise;

// ───────────────────────────────────────────────────────────────────────────
// Install and update
// ───────────────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage(); // so the profile gets set up

  // Written once more by the new version: new keys get their defaults, files move out of the profile.
  // Older versions kept the key of the AI where scripts in web pages can read it: asking for the connection moves it.
  const { list } = await Store.getClients();
  await Promise.all([...list.map(({ id }) => Store.changeProfile(() => {}, id)), Store.changeSettings({}), Provider.config(), chrome.storage.local.remove('hasanify.aiCache')]);

  // Pages that are already open still run the OLD scripts, whose connection to the extension is dead: buttons that do
  // nothing. Fresh ones keep open applications working without a reload.
  injectIntoOpenTabs();

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_ID, title: 'Hasanify: fill this application', contexts: ['page', 'frame', 'editable'] });
  });
});

async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
  const load = (target, files) => chrome.scripting.executeScript({ target, files }).catch(() => {});
  await Promise.all(tabs.flatMap((t) => [load({ tabId: t.id }, CONTENT_FILES), load({ tabId: t.id, allFrames: true }, STARTER)]));
}
/** The engine, unless it runs there already. */
async function startEngine(target) {
  const [known] = await chrome.scripting.executeScript({ target, func: () => !!globalThis.__hasanifyAlive?.() });
  if (!known?.result) await chrome.scripting.executeScript({ target, files: CONTENT_FILES });
  return { ok: true };
}

/** Pages hear of changes from here. chrome.storage.onChanged would bring every frame of every tab all that is stored, old and new. */
async function announce(change) {
  for (const { id } of await chrome.tabs.query({})) chrome.tabs.sendMessage(id, { type: 'hasanify:changed', ...change }).catch(() => {});
}
async function profileChanged(res) {
  if (!res.ok) return res;
  await Ai.forget(); // its answers were made from the old profile
  announce({ profile: true });
  return res;
}
async function clientsChanged(res) { if (res.ok) announce({ profile: true }); return res; }
async function settingsChanged(res) { announce({ settings: res.settings }); return res; }

// ───────────────────────────────────────────────────────────────────────────
// What is remembered about a tab, for as long as the browser runs
// ───────────────────────────────────────────────────────────────────────────

const TAB_STATE = ['armed', 'notes', 'stats', 'focus', 'applying', 'sent', 'learned', 'ai', 'client'];
const tabKey = (what, tabId) => `hasanify.${what}.${tabId}`;
const getTab = async (what, tabId) => (tabId == null ? undefined : (await chrome.storage.session.get(tabKey(what, tabId)))[tabKey(what, tabId)]);
const setTab = (what, tabId, value) => (value == null ? chrome.storage.session.remove(tabKey(what, tabId)) : chrome.storage.session.set({ [tabKey(what, tabId)]: value }));
chrome.tabs.onRemoved.addListener((tabId) => { chrome.storage.session.remove(TAB_STATE.map((what) => tabKey(what, tabId))).catch(() => {}); });
/** Chrome puts tabs to sleep that nobody looked at for a while. Such a tab comes back under another number, in the middle of an application. */
chrome.tabs.onReplaced.addListener(async (tabId, before) => {
  for (const what of TAB_STATE) {
    const value = await getTab(what, before);
    if (value === undefined) continue;
    await setTab(what, tabId, value);
    await setTab(what, before, null);
  }
});

// Whose application is in a tab? From the first fill on it belongs to one client, also when another one is chosen meanwhile:
// its next pages are filled for the same client, and what comes from it is stored with them.
const CLIENT_KEPT_MS = 60 * 60 * 1000;
/** → the id of the client whose application this tab holds, or null */
async function clientOfTab(tabId) {
  const of = await getTab('client', tabId);
  return of && Date.now() - of.at < CLIENT_KEPT_MS && (await Store.getClients()).list.some((c) => c.id === of.id) ? of.id : null;
}
const keepClient = (tabId, id, url) => inTurn('tabClient', async () => {
  if (tabId == null || !id) return;
  await setTab('client', tabId, { id, url: url || (await getTab('client', tabId))?.url || '', at: Date.now() });
});
/** Another job was opened in the tab: it is for the client who is chosen now. */
const clientLeaves = (tabId, page) => inTurn('tabClient', async () => {
  const of = await getTab('client', tabId);
  if (of?.url && Address.same(of.url, page) === false) await setTab('client', tabId, null);
});
/** Who is meant by a message. Pages and screens say whose profile they have; before that, it is the tab's client, or the chosen one. */
const whoIn = async (msg, tabId) => msg.client ?? await clientOfTab(tabId) ?? (await Store.getClients()).active;
/** For the screens. `here`: whose application the tab holds, when it isn't the chosen client's */
async function clientsFor(tabId) {
  const { active, list } = await Store.getClients(), of = tabId == null ? null : await clientOfTab(tabId);
  return { ok: true, active, list: list.map(({ id, name }) => ({ id, name: name || (list.length > 1 ? 'Client without a name' : '') })), here: of && of !== active ? of : null };
}
/** The form in this tab once more from the start, for the client who is chosen now. */
async function startOver(tabId) {
  for (const what of TAB_STATE) await setTab(what, tabId, null);
  await chrome.tabs.reload(tabId);
  return { ok: true };
}

async function getActiveTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

// ───────────────────────────────────────────────────────────────────────────
// Filling a tab, and what is known about it
// ───────────────────────────────────────────────────────────────────────────

const NOT_HERE = 'Hasanify can’t run on this page. Browsers keep extensions out of their own pages, the Web Store and PDF files.';
/** Some sites load themselves again in the middle of a form (Taleo after "Add"). The tab is followed, so filling goes on there by itself. */
const movedOn = (err) => /(?:channel|port) closed|back\/forward cache|(?:frame|document) .*(?:removed|detached|navigated)|no document with id/i.test(err?.message ?? '');

// These run in the page. A copy from before an update of the extension is as good as none.
const WANTED = () => !!globalThis.__hasanifyStarter?.wanted();
const PRESS = () => globalThis.HasanifyEngine.press();
const LOOK = () => (globalThis.__hasanifyAlive?.() && globalThis.HasanifyEngine ? globalThis.HasanifyEngine.look() : 'absent');
const HERE = () => (globalThis.__hasanifyAlive?.() && globalThis.HasanifyEngine ? {} : 'absent');
const STATUS = () => (globalThis.__hasanifyAlive?.() && globalThis.HasanifyEngine ? globalThis.HasanifyEngine.status() : null);
const wait = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));
/**
 * Runs `func` in every frame, each as soon as it is ready. One that never gets ready (an advert whose server is silent) must
 * not hold up the others: a moment after the page itself is ready, those that are there are asked once more, and they are enough.
 */
async function inFrames(tabId, func, frameIds) {
  if (frameIds) return chrome.scripting.executeScript({ target: { tabId, frameIds }, func });
  const ask = (injectImmediately) => chrome.scripting.executeScript({ target: { tabId, allFrames: true }, injectImmediately, func });
  let isDone = false;
  const all = ask(false).finally(() => { isDone = true; });
  const there = chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, func: () => true }).then(() => wait(700)).then(() => (isDone ? all : ask(true)), () => all); // the page itself may be out of reach
  return Promise.race([all, there]);
}

const sumOf = (parts) => Object.fromEntries(['filled', 'matched', 'total', 'todo'].map((k) => [k, parts.reduce((n, p) => n + (p[k] ?? 0), 0)]));
const MOVED = { ok: true, moved: true, stats: sumOf([]) };

const inDocument = async (tabId, documentId, func) => (await chrome.scripting.executeScript({ target: { tabId, documentIds: [documentId] }, func }))[0]?.result;
/**
 * Fill one document. When it is replaced meanwhile, the call brings back nothing (a frame), or never ends (the page). What is sent to it
 * then runs in the new one: that shows it is gone.
 */
async function pressIn(tabId, documentId) {
  let over = false;
  const isThere = () => chrome.scripting.executeScript({ target: { tabId, documentIds: [documentId] }, func: () => true }).then(([at]) => at?.documentId === documentId, () => false);
  const gone = (async () => { while (!over) { await sleep(800); if (!over && !(await isThere())) return { moved: true }; } })();
  try { return await Promise.race([inDocument(tabId, documentId, PRESS), gone]) ?? { moved: true }; } catch (err) { if (movedOn(err)) return { moved: true }; throw err; } finally { over = true; }
}

/** Ask the engine, also on pages that were opened before the extension was there, or before it was updated. A frame gets the engine only when there is something to fill in. `loading`: one of them can't say it yet. */
async function askFrames(tabId, func, frameIds) {
  let loading = false;
  const answers = await inFrames(tabId, func, frameIds);
  const late = await Promise.all(answers.filter((a) => a.result === 'absent').map(async ({ frameId, documentId }) => {
    const target = { tabId, documentIds: [documentId] };
    try {
      if (frameId) {
        await Promise.race([chrome.scripting.executeScript({ target, files: STARTER }), wait(3000).then(() => { loading = true; throw new Error('still loading'); })]);
        if (!(await inDocument(tabId, documentId, WANTED))) return [];
      }
      await startEngine(target);
      return await inFrames(tabId, func, [frameId]);
    } catch (err) { if (frameId === 0) throw err; return []; }
  }));
  return Object.assign([...answers, ...late.flat()].filter((a) => a.result && typeof a.result === 'object').map(({ frameId, documentId, result }) => ({ frameId, documentId, ...result })), { loading });
}

/**
 * Which frames belong to the application? Those of the page's own site and of job boards, when they can be seen. The frame of any
 * other site only when it looks like an application and there is no other: it may be an advert, or a chat that sends every letter on.
 * → { all: what each frame says about itself, with the size in which it is seen, fill: ids, left: whose forms are left alone }
 */
async function chooseFrames(tabId) {
  const all = await askFrames(tabId, LOOK), byWay = new Map(all.map((f) => [f.way?.join(), f]));
  const sizeIn = (parent, i) => (parent ? parent.frames[i] ?? [0, 0] : [Infinity, Infinity]); // a frame around it that has nothing to fill in says nothing
  for (const f of all) f.size ??= f.way.map((i, n) => sizeIn(byWay.get(f.way.slice(0, n).join()), i)).reduce(([w, h], [x, y]) => [Math.min(w, x), Math.min(h, y)], [Infinity, Infinity]);
  const page = byWay.get('') ?? {}, forms = all.filter((f) => f.frameId && f.verdict && f.verdict !== 'other' && f.size.every((side) => side >= 8));
  const ours = forms.filter((f) => f.known || f.armed || (f.site && f.site === page.site)), others = forms.filter((f) => !ours.includes(f) && f.verdict === 'application');
  // The page of a job without any form of its own: the one in its frame that asks for more than who they are.
  if (!others.length && !ours.length && page.job && !page.verdict) others.push(...forms.filter((f) => f.verdict === 'unclear' && f.work));
  const alone = others.length === 1 && others[0].size[0] >= 250 && others[0].size[1] >= 150 && ![page, ...ours].some((f) => f.verdict === 'application');
  return { all, loading: all.loading, fill: [...ours, ...(alone ? others : [])], left: alone ? [] : [...new Set(others.map((f) => f.site.split('/')[0]).filter(Boolean))] };
}

/** The page fills what it has, and so do the frames that belong to it. → { ok, stats, left, loading: a form may still come in a frame } · { ok, moved } · { ok: false, error } */
async function triggerFill(tabId) {
  try {
    const [top] = await askFrames(tabId, HERE, [0]);
    let left = [], loading = false;
    // The page itself doesn't wait for its frames: some never finish loading.
    const parts = (await Promise.all([top ? pressIn(tabId, top.documentId) : null, chooseFrames(tabId).then((chosen) => { ({ left, loading } = chosen); return Promise.all(chosen.fill.map((f) => pressIn(tabId, f.documentId).catch(() => null))); })])).flat().filter((p) => p && typeof p === 'object');
    const failed = parts.find((p) => p.error);
    return failed && parts.every((p) => p.error || !p.filled) ? { ok: false, error: failed.error } : { ok: true, ...(parts.some((p) => p.moved) && { moved: true }), stats: sumOf(parts), left, loading };
  } catch (err) {
    if (movedOn(err)) return MOVED;
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#dc2626' }).catch(() => {});
    await chrome.action.setBadgeText({ tabId, text: '!' }).catch(() => {});
    return { ok: false, error: NOT_HERE, detail: String(err?.message ?? err) };
  }
}

/** Asked fresh, so it is right whatever happened since. The name of the board often comes from a frame. */
async function tabStatus(tabId, client) {
  let answers;
  try { answers = await inFrames(tabId, STATUS); } catch (err) { return { ok: false, error: NOT_HERE, detail: String(err?.message ?? err) }; }
  const parts = answers.filter((a) => a.result).map((a) => ({ frameId: a.frameId, ...a.result }));
  const top = parts.find((p) => p.frameId === 0) ?? {}, forms = parts.filter((p) => p.total || p.known).sort((a, b) => b.total - a.total);
  const first = (key) => [top, ...forms].map((p) => p[key]).find(Boolean) ?? '';
  const status = { ...sumOf(parts), running: parts.length > 0, armed: parts.some((p) => p.armed), known: parts.some((p) => p.known), title: first('title'), company: first('company'), ats: first('ats'), url: first('url') };
  return { ok: true, status, entry: (status.url && findJob(await getApps(client), status)) || null }; // its job in the list of applications
}

/** The number on the toolbar button: what is filled on this page, in all frames. */
async function showBadge(tabId, frames) {
  const filled = Object.values(frames).reduce((n, f) => n + (f.filled ?? 0), 0);
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#16a34a' });
  await chrome.action.setBadgeText({ tabId, text: filled ? String(filled) : '' });
}
const recordReport = (tabId, frameId, stats) => inTurn('stats', async () => {
  if (tabId == null) return;
  const frames = { ...(await getTab('stats', tabId)), [frameId]: { filled: Number(stats?.filled) || 0, at: Date.now() } };
  await setTab('stats', tabId, frames);
  await showBadge(tabId, frames);
});
/** Another page in this tab. Its frames may have reported before the page itself was ready: what is newer than the page stays. */
const pageBegins = (tabId, since) => inTurn('stats', async () => {
  const frames = await getTab('stats', tabId);
  if (!frames) return;
  const left = Object.fromEntries(Object.entries(frames).filter(([, f]) => f.at >= since));
  await setTab('stats', tabId, left);
  await showBadge(tabId, left);
});

/** The question the applicant used last, and its frame. A page that goes takes it along; a frame only its own. */
const setFocus = (tabId, frameId, target) => inTurn('focus', async () => {
  if (target || (await getTab('focus', tabId))?.frameId === frameId) await setTab('focus', tabId, target);
});
const focusLeaves = (tabId, frameId, since) => inTurn('focus', async () => {
  const focus = await getTab('focus', tabId);
  if (!focus || focus.at >= since || (frameId !== 0 && frameId !== focus.frameId)) return;
  await setTab('focus', tabId, null);
  chrome.runtime.sendMessage({ type: 'hasanify:focusTarget', tabId, frameId: focus.frameId, gone: true }).catch(() => {}); // to the side panel, if it is open
});

// ───────────────────────────────────────────────────────────────────────────
// Shortcut, context menu, side panel
// ───────────────────────────────────────────────────────────────────────────

/** chrome.sidePanel.open() only works inside a click or key press: always called before any await. */
function openSidePanel(windowId) {
  if (windowId == null) return Promise.resolve({ ok: false, error: 'No window' });
  return chrome.sidePanel.open({ windowId }).then(() => ({ ok: true }), (err) => ({ ok: false, error: err.message }));
}

chrome.commands.onCommand.addListener((command, tab) => {
  // It keeps its first name, so shortcuts that people changed survive updates.
  if (command === 'open-quick-copy') { openSidePanel(tab?.windowId); return; }
  if (command === 'fill-form') getActiveTabId().then((tabId) => tabId != null && triggerFill(tabId));
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab?.id != null) triggerFill(tab.id);
});

// ───────────────────────────────────────────────────────────────────────────
// Applications tracker
// ───────────────────────────────────────────────────────────────────────────
// By itself a status only moves forward: sending a form again never turns an
// "interview" back into "applied". The applicant can set anything by hand.

const sameText = (a, b) => !!a && String(a).trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
/** As two pages of one site write it: "Data Analyst (m/w/d)" is "Data Analyst", but "(Austin)" isn't "(Denver)". null: not known on one of them. */
function sameTitle(a, b) {
  const { norm } = Options, short = (t) => norm(String(t).replace(/[([][^)\]]*[)\]]|\b[mwfdx](?:\/[mwfdx])+\b/gi, ' ')), x = norm(a ?? ''), y = norm(b ?? '');
  return x && y ? x === y || x === short(b) || short(a) === y : null;
}
/** The same for the employer: "Acme" from the address is "Acme Outdoor" from the page. */
function sameCompany(a, b) {
  const { norm } = Options, x = norm(a ?? ''), y = norm(b ?? '');
  return x && y ? Recall.sameEmployer(a, b) || ` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `) : null;
}
/**
 * One job? An address that names the job decides, whatever its pages are called. Others ("/careers/apply") are the same for every
 * job, so title and employer have to agree as well, as far as they are known. Two numbers are two jobs, also with the same title.
 */
function sameJob(a, b) {
  const there = Address.same(a.url, b.url), title = sameTitle(a.title, b.title), company = sameCompany(a.company, b.company);
  if (there) return Address.namesJob(b.url) ? title !== false || company !== false : title !== false && company !== false;
  return there === null && sameText(a.title, b.title) && sameText(a.company, b.company);
}
/** The entry of this job. When nothing at all says which job was applied for, it was another one. */
function findJob(apps, app) {
  const there = (a) => Address.same(a.url, app.url), known = apps.filter((a) => sameJob(a, app) && (!there(a) || a.status === 'saved' || a.title || app.title || Address.namesJob(app.url)));
  return known.find((a) => Address.posting(a.url) === Address.posting(app.url)) ?? known.find(there) ?? known.find((a) => Date.now() - (a.appliedAt ?? a.savedAt ?? 0) < 30 * DAY);
}

const followUpFrom = async (at) => self.HasanifySchema.daysLater(at, Math.max(1, Number((await getSettings()).followUpDays) || 7));
const newEntry = (app, source) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url: String(app.url ?? ''), title: String(app.title ?? ''), company: String(app.company ?? ''), ats: String(app.ats ?? ''), savedAt: Date.now(), source, history: [] });
async function setStatus(entry, status, by) {
  if (entry.status === status) return;
  const now = Date.now();
  entry.status = status;
  if (status !== 'saved') entry.appliedAt ??= now;
  if (status === 'applied') entry.followUpAt ??= await followUpFrom(now);
  (entry.history ??= []).push({ status, at: now, by });
}

/** What was recorded last in a tab: "Submit" may turn out not to be the end. */
const SENT_KEPT_MS = 30 * 60 * 1000;

const logApplication = (app, { tabId, frameId = 0, client } = {}) => changeApps(async (apps) => {
  if (!app?.url) return { ok: false, error: 'No URL' };
  const known = findJob(apps, app), was = known ? structuredClone(known) : null, entry = known ?? newEntry(app, 'auto');
  for (const key of ['title', 'company', 'ats']) entry[key] ||= String(app[key] ?? '');
  if (app.resume) entry.resume = app.resume;
  if (!entry.status || entry.status === 'saved') await setStatus(entry, 'applied', 'auto');
  if (!known) apps.push(entry);
  if (tabId != null) {
    await setTab('sent', tabId, { was, is: structuredClone(entry), at: Date.now(), frameId, pages: 0, frames: 0, app });
    await setTab('applying', tabId, null);
  }
  if (app.page && app.host) await recordSiteStats({ host: app.host, id: app.page, submitted: true }, { only: 'submitted' }); // the page that was filled, perhaps an earlier one
  return { ok: true, id: entry.id, created: !known };
}, client);

/**
 * The application that was filled in this tab and not sent yet. Its last page often only sums it up, and doesn't say which job it is.
 * Another job opened in the tab is another application.
 */
const APPLYING_KEPT_MS = 60 * 60 * 1000;
async function applyingIn(tabId, frameId, page) {
  const app = await getTab('applying', tabId);
  if (!app) return null;
  const isOther = Address.same(app.url, page) === false;
  if (isOther && frameId === 0) await setTab('applying', tabId, null);
  return isOther || Date.now() - app.at > APPLYING_KEPT_MS ? null : app;
}

/** From the side panel: "Save for later" and "Mark as applied", with the title and company as they are written there. */
const saveApplication = (app, status, client) => changeApps(async (apps) => {
  if (!app?.url) return { ok: false, error: 'Open the job page first.' };
  const known = findJob(apps, app), entry = known ?? newEntry(app, 'manual');
  for (const key of ['title', 'company', 'ats']) if (app[key]) entry[key] = String(app[key]);
  if (status !== 'applied') entry.status ??= 'saved'; else if (!['interview', 'offer'].includes(entry.status)) await setStatus(entry, 'applied', 'you');
  if (!known) apps.push(entry);
  return { ok: true, id: entry.id, created: !known, status: entry.status };
}, client);

const EDITABLE = ['status', 'title', 'company', 'url', 'notes', 'resume', 'appliedAt', 'followUpAt', 'followedUpAt'];
const changeApplication = (id, patch, client) => changeApps(async (apps) => {
  const entry = apps.find((a) => a.id === id);
  if (!entry) return { ok: false, error: 'This application is no longer in the list' };
  const { status, ...rest } = patch ?? {};
  if (status) await setStatus(entry, status, 'you');
  for (const key of EDITABLE) if (key in rest) entry[key] = rest[key];
  return { ok: true };
}, client);
const addApplication = (app, client) => changeApps(async (apps) => {
  const entry = newEntry(app ?? {}, 'manual');
  await setStatus(entry, app?.status || 'saved', 'you');
  apps.push(entry);
  return { ok: true, id: entry.id };
}, client);
const removeApplication = (id, client) => changeApps((apps) => {
  const at = apps.findIndex((a) => a.id === id);
  if (at >= 0) apps.splice(at, 1);
  return { ok: at >= 0 };
}, client);

/** A document starts in a tab where an application was recorded a moment ago. Only the first one can be its next step. */
const countSince = (tabId, frameId) => inTurn('applications', async () => {
  const sent = await getTab('sent', tabId);
  if (!sent || Date.now() - sent.at > SENT_KEPT_MS) return false;
  if (frameId === 0) sent.pages++; else if (frameId === sent.frameId) sent.frames++;
  await setTab('sent', tabId, sent);
  return true;
});

/**
 * The site asks for more after "Submit": it was the end of a step, or the form was refused. The entry goes back to
 * what it was; what the user changed in it since then stays.
 */
const takeBackApplication = (app, { tabId, frameId = 0, here, client }) => changeApps(async (apps) => {
  const sent = await getTab('sent', tabId), no = { ok: true, undone: false };
  if (!sent || Date.now() - sent.at > SENT_KEPT_MS) return no;
  if (!here && !sameJob(sent.app, app) && !(Address.same(sent.app.url, app.url) && Address.namesJob(app.url))) return no;
  if (!here && !(sent.pages === 1 || (sent.pages === 0 && frameId === sent.frameId && sent.frames === 1))) return no;
  await setTab('sent', tabId, null);
  const { app: applying } = sent; // goes on
  await setTab('applying', tabId, { ...applying, at: Date.now() });
  if (applying.page && applying.host) await recordSiteStats({ host: applying.host, id: applying.page, submitted: false }, { only: 'submitted' });
  const at = apps.findIndex((a) => a.id === sent.is.id), entry = apps[at];
  if (!entry || sent.was?.status === 'applied' || entry.status !== 'applied') return { ...no, applying };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!sent.was && Object.keys({ ...entry, ...sent.is }).every((k) => same(entry[k], sent.is[k]))) apps.splice(at, 1);
  else {
    const was = sent.was ?? { ...sent.is, status: 'saved', appliedAt: undefined, followUpAt: undefined, history: [] };
    for (const k of new Set([...Object.keys(sent.is), ...Object.keys(was)])) {
      if (!same(entry[k], sent.is[k])) continue;
      if (was[k] === undefined) delete entry[k]; else entry[k] = was[k];
    }
  }
  return { ok: true, undone: true, applying };
}, client);

// ───────────────────────────────────────────────────────────────────────────
// Learning: answers the user gave, and questions Hasanify missed
// ───────────────────────────────────────────────────────────────────────────

const COMPANIES_KEY = 'hasanify.companies';   // employers of applications filled (newest first)
const SITE_NOTES_KEY = 'hasanify.siteNotes';   // { [site]: { slow, pressed, at } }
const MISSED = 'missed';                       // of each client: { [key]: { question, count, firstSeen, lastSeen, hosts, reason, required } }
const MISSED_IGNORED = 'missedIgnored';        // of each client: [key]
const MISSED_CAP = 400;
const SITE_NOTES_CAP = 1000;

const DRAFTS_CAP = 60;
/**
 * An answer the applicant gave on a page, or wrote in the dashboard. What becomes of the earlier ones says Recall.keep.
 * `draft` names the box it was given in. When they change it there once more, the one from before is taken back first:
 * it was on its way to this one, and may have replaced something that is still true.
 */
async function learnAnswer({ question, answer, kind, host, ctx, under, draft }, tabId, client) {
  const text = (x) => String(x ?? ''), entry = {
    question: text(question), answer: text(answer), isRegex: false, source: 'learned', kind: text(kind), learnedFrom: text(host), updatedAt: Date.now(),
    ...(ctx ? { ctx: Object.fromEntries(['site', 'employer', 'seniority', 'remote', 'country'].map((k) => [k, text(ctx[k])])) } : {}),
    ...(under?.question ? { under: { question: text(under.question), answer: text(under.answer) } } : {}),
  };
  entry.key = Recall.keyOf(entry);
  if (!entry.key || !entry.answer) return { ok: false, error: 'There is nothing to remember yet.' };
  if (!Recall.learnable(entry.question, entry.answer)) return { ok: false, error: 'Hasanify doesn’t keep answers like this one: they are private, or true for one job only.' };
  if (!entry.under && Recall.isBare(entry.question, entry.ctx?.employer)) return { ok: false, error: 'This question means nothing without the one above it. Please answer it in the application.' };
  return profileChanged(await Store.changeProfile(async (profile) => {
    const list = profile.customAnswers ??= [], drafts = (draft && await getTab('learned', tabId)) || {};
    Recall.forget(list, drafts[draft]);
    drafts[draft] = Recall.keep(list, entry);
    if (draft && tabId != null) await setTab('learned', tabId, Object.fromEntries(Object.entries(drafts).sort(([, a], [, b]) => b.is.updatedAt - a.is.updatedAt).slice(0, DRAFTS_CAP)));
  }, client));
}
/** They put the answer back as it was before: there was nothing to learn. */
const unlearnAnswer = async ({ draft }, tabId, client) => profileChanged(await Store.changeProfile(async (profile) => {
  const { [draft]: saved, ...others } = (await getTab('learned', tabId)) ?? {};
  if (!saved || !Recall.forget(profile.customAnswers ?? [], saved)) return { ok: false, error: 'This answer isn’t remembered any more.' };
  await setTab('learned', tabId, others);
}, client));

const recordMissed = (items, host, client) => Store.forClient('missed', client, async (id) => {
  const at = Store.keyOf(MISSED, id), [missed, ignored] = await Promise.all([local(at, {}), local(Store.keyOf(MISSED_IGNORED, id), [])]), now = Date.now();
  for (const it of items ?? []) {
    if (!it?.key || ignored.includes(it.key)) continue;
    const row = missed[it.key] ??= { question: it.question, count: 0, firstSeen: now };
    Object.assign(row, { count: row.count + 1, lastSeen: now, reason: it.reason, required: !!(row.required || it.required) });
    row.hosts ??= [];
    if (host && !row.hosts.includes(host)) row.hosts = [host, ...row.hosts].slice(0, 5);
  }
  for (const [key, row] of Object.entries(missed)) if (Recall.isBare(row.question)) delete missed[key]; // "If yes, please explain" can't be answered in a list
  for (const key of Object.keys(missed).sort((a, b) => missed[b].lastSeen - missed[a].lastSeen).slice(MISSED_CAP)) delete missed[key];
  await chrome.storage.local.set({ [at]: missed });
  return { ok: true };
});
/** `on: false` brings it back as it was: its row stays, and only this list says that it is ignored. */
const ignoreMissed = (key, on = true, client) => Store.forClient('missed', client, async (id) => {
  const at = Store.keyOf(MISSED_IGNORED, id), others = (await local(at, [])).filter((k) => k !== key);
  await chrome.storage.local.set({ [at]: on ? [...others, key] : others });
  return { ok: true };
});

// Per-site reliability: one snapshot per application page (upserted as the
// user works), grouped by host. Kept small: 40 pages per host, 150 hosts.
const SITE_STATS_KEY = 'hasanify.siteStats';

function recordSiteStats(snap, { only } = {}) {
  if (!snap?.id || !snap.host) return Promise.resolve({ ok: false });
  const num = (v) => Math.max(0, Math.min(500, Number(v) || 0));
  const clean = {
    id: String(snap.id).slice(0, 40), ats: String(snap.ats ?? '').slice(0, 30), at: Number(snap.at) || Date.now(),
    filled: num(snap.filled), corrected: num(snap.corrected), missed: num(snap.missed), differed: num(snap.differed), submitted: !!snap.submitted,
  };
  const host = String(snap.host).slice(0, 120);
  return inTurn('siteStats', async () => {
    const all = await local(SITE_STATS_KEY, {}), site = all[host] ?? { pages: [] };
    const prev = site.pages.find((p) => p.id === clean.id);
    if (only) { if (prev) { prev[only] = clean[only]; await chrome.storage.local.set({ [SITE_STATS_KEY]: all }); } return { ok: true }; }
    if (prev) Object.assign(prev, clean); else site.pages.push(clean);
    site.pages = site.pages.sort((a, b) => b.at - a.at).slice(0, 40);
    site.lastAt = clean.at;
    all[host] = site;
    for (const old of Object.keys(all).sort((a, b) => all[b].lastAt - all[a].lastAt).slice(150)) delete all[old];
    await chrome.storage.local.set({ [SITE_STATS_KEY]: all });
    return { ok: true };
  });
}

const clearSiteStats = () => inTurn('siteStats', async () => { await chrome.storage.local.remove(SITE_STATS_KEY); return { ok: true }; });

/** What was found out about a site's form: it draws its form late, the applicant pressed the button there. */
const noteSite = (site, note) => inTurn('siteNotes', async () => {
  if (!site) return { ok: false };
  const notes = await local(SITE_NOTES_KEY, {});
  notes[site] = { ...notes[site], ...note, at: Date.now() };
  for (const old of Object.keys(notes).sort((a, b) => notes[b].at - notes[a].at).slice(SITE_NOTES_CAP)) delete notes[old];
  await chrome.storage.local.set({ [SITE_NOTES_KEY]: notes });
  return { ok: true };
});
/** Employers of applications that were filled, for the wrong-company check. */
const noteCompany = (name) => inTurn('companies', async () => {
  const c = String(name ?? '').trim();
  if (c.length < 3 || c.length > 60) return { ok: false };
  const list = await local(COMPANIES_KEY, []);
  await chrome.storage.local.set({ [COMPANIES_KEY]: [c, ...list.filter((x) => x.toLowerCase() !== c.toLowerCase())].slice(0, 300) });
  return { ok: true };
});

// ───────────────────────────────────────────────────────────────────────────
// Following an application over several pages
// ───────────────────────────────────────────────────────────────────────────
// A fill only lives as long as its document. Many applications are several
// full page loads (iCIMS, Taleo, SuccessFactors, company career sites), so once
// an application was filled in a tab, its site is remembered for the tab and
// the pages it opens there within the hour are filled too.
const ARMED_MS = 60 * 60 * 1000;

// Applications often hop domains mid-way (careers.acme.com → acme.icims.com,
// LinkedIn → Workday). Within this window after the last fill in the tab, a
// job board on a NEW site is followed too.
const CROSS_SITE_FOLLOW_MS = 20 * 60 * 1000;

const sitesOf = (state) => (Date.now() - (state?.at ?? 0) < ARMED_MS ? state.sites : []);
const setTabArmed = (tabId, site, armed) => inTurn('armed', async () => {
  if (tabId == null || !site) return;
  const state = await getTab('armed', tabId), sites = new Set(sitesOf(state));
  if (armed) sites.add(site); else sites.delete(site);
  await setTab('armed', tabId, { sites: [...sites], at: armed ? Date.now() : sites.size ? state.at : 0 });
});
/** `around`: the page this frame stands in. A form that turns up there after Autofill was pressed on the page belongs to it. */
async function isTabArmed(tabId, site, around) {
  const state = await getTab('armed', tabId);
  return { armed: sitesOf(state).includes(site), around: !!around && sitesOf(state).includes(around), recent: Date.now() - (state?.at ?? 0) < CROSS_SITE_FOLLOW_MS };
}

// Many sites load the form again after a step, an upload or a refusal. What the
// applicant changed there stays theirs, and a file that was sent isn't sent twice
// (shared/memory.js). An application often goes on under another address of the site.
const NOTES_KEPT_MS = 3 * 60 * 60 * 1000;
const hostOf = (page) => { try { return new URL(page).host; } catch { return ''; } };
const getTabNotes = (tabId, page) => inTurn('tabNotes', async () => Object.fromEntries(Object.entries((await getTab('notes', tabId)) ?? {}).filter(([p, { at }]) => hostOf(p) === hostOf(page) && Date.now() - at < NOTES_KEPT_MS)));
const setTabNotes = (tabId, page, notes) => inTurn('tabNotes', async () => {
  if (tabId == null || !page) return;
  const pages = (await getTab('notes', tabId)) ?? {};
  pages[page] = { notes, at: Date.now() };
  for (const old of Object.keys(pages).sort((a, b) => pages[b].at - pages[a].at).slice(30)) delete pages[old];
  await setTab('notes', tabId, pages);
});
/** The application has arrived: what comes next in this tab is another one. */
async function applicationArrived(tabId) {
  const sent = await getTab('sent', tabId);
  if (!sent) return { ok: true };
  await setTab('sent', tabId, null);
  await setTab('client', tabId, null);
  await inTurn('tabNotes', async () => {
    const pages = (await getTab('notes', tabId)) ?? {}, { url } = sent.app;
    await setTab('notes', tabId, Object.fromEntries(Object.entries(pages).filter(([p]) => hostOf(p) !== hostOf(url) || Address.same(p, url) === false)));
  });
  return { ok: true };
}

// ───────────────────────────────────────────────────────────────────────────
// Asking the AI about a page
// ───────────────────────────────────────────────────────────────────────────

// Every request costs the applicant money, and a page can bring up new questions for ever.
const AI_PER_PAGE = 8, AI_PER_DAY = 100;
const AI_PAUSED = 'Paused on this page, because it keeps bringing up new questions. Press Autofill to go on.';
/** → why the AI isn't asked now, or ''. `pressed`: the applicant wants it · `counts`: a request goes out */
const aiPause = (tabId, page, { pressed = false, counts = false } = {}) => inTurn('aiCount', async () => {
  const day = new Date().toDateString(), was = await getTab('ai', tabId), now = pressed || was?.day !== day ? { day, sum: 0, pages: {} } : was, here = now.pages[page] ?? 0;
  const over = here >= AI_PER_PAGE || now.sum >= AI_PER_DAY;
  if (counts && !over) Object.assign(now, { sum: now.sum + 1, pages: { ...now.pages, [page]: here + 1 } });
  if (tabId != null) await setTab('ai', tabId, now);
  return over ? AI_PAUSED : '';
});
/** Lists are opened to read their choices: only when somebody will answer. */
async function aiReady(msg, tabId) {
  if (!(await getSettings()).aiAssist) return { ok: false };
  if (!(await Provider.config()).configured) return { ok: false, error: 'It has no key yet. Add one in Settings → AI assist.' };
  const error = await aiPause(tabId, Address.key(msg.page), { pressed: !!msg.pressed });
  return error ? { ok: false, error } : { ok: true };
}
async function aiResolve(msg, tabId) {
  if (!(await getSettings()).aiAssist) return { ok: false };
  return Ai.resolve(msg, await getProfile(await whoIn(msg, tabId)), { before: () => aiPause(tabId, Address.key(msg.page), { counts: true }) });
}

// ───────────────────────────────────────────────────────────────────────────
// Messages
// ───────────────────────────────────────────────────────────────────────────

/** One frame of a tab. → its answer, or `lost` when nobody is there (any more) */
const tellFrame = (tabId, frameId, message) => chrome.tabs.sendMessage(tabId, message, { frameId }).then((res) => res ?? { ok: false, lost: true }, () => ({ ok: false, lost: true }));

/** What the chat does beside a page, with the place where the applicant clicked last. */
const beside = (work) => async (msg) => work({ ...msg, client: await whoIn(msg, msg.tabId) }, await getTab('focus', msg.tabId));

/** From the extension's own screens only: popup, side panel, dashboard. */
const FOR_SCREENS = {
  'hasanify:getProfile': async (msg) => { const client = await whoIn(msg, msg.tabId); return { ok: true, client, profile: await getProfile(client) }; },
  // Whose applications are these? For those who apply on behalf of others.
  'hasanify:getClients': (msg) => clientsFor(msg.tabId),
  'hasanify:chooseClient': async (msg) => clientsChanged(await Store.chooseClient(msg.id)),
  'hasanify:addClient': async (msg) => clientsChanged(await Store.addClient(msg.name)),
  'hasanify:removeClient': async (msg) => clientsChanged(await Store.removeClient(msg.id)),
  'hasanify:startOver': (msg) => startOver(msg.tabId),
  'hasanify:getSettings': async () => ({ ok: true, settings: await getSettings() }),
  'hasanify:changeSettings': async (msg) => settingsChanged(await Store.changeSettings(msg.patch)),
  // With `base`, the profile the screen started from, only what was changed there is changed.
  'hasanify:saveProfile': async (msg) => profileChanged(await Store.saveProfile(msg.profile, msg.base, msg.client)),
  'hasanify:saveFile': async (msg) => profileChanged(await Store.saveFile(msg.kind, msg.file, msg.client)),
  'hasanify:exportProfile': async (msg) => ({ ok: true, profile: await Store.exportProfile(msg.client) }),
  'hasanify:ignoreMissed': (msg) => ignoreMissed(msg.key, msg.on, msg.client),
  'hasanify:clearSiteStats': () => clearSiteStats(),

  // The open page
  'hasanify:fillTab': async (msg) => { const tabId = msg.tabId ?? await getActiveTabId(); return tabId == null ? { ok: false, error: NOT_HERE } : triggerFill(tabId); },
  'hasanify:tabStatus': async (msg) => { const tabId = msg.tabId ?? await getActiveTabId(); return tabId == null ? { ok: false, error: NOT_HERE } : tabStatus(tabId, await whoIn(msg, tabId)); },
  'hasanify:getFocusTarget': async (msg) => ({ ok: true, target: (await getTab('focus', msg.tabId)) ?? null }),
  // For support: how the form of the page is built, without what is typed in it.
  'hasanify:collectDiagnostics': async (msg) => {
    const tabId = msg.tabId ?? await getActiveTabId();
    let answers;
    try { answers = await inFrames(tabId, () => globalThis.HasanifyEngine?.diagnostics?.() ?? null); } catch { return { ok: false, error: NOT_HERE }; }
    const parts = answers.map((a) => a.result).filter(Boolean);
    return parts.length ? { ok: true, text: parts.join('\n\n──── frame ────\n') } : { ok: false, error: 'Hasanify is not running on this page yet. Press Autofill once, then try again.' };
  },

  // Applications tracker
  'hasanify:saveApplication': (msg) => saveApplication(msg.app, msg.status, msg.client),
  'hasanify:addApplication': (msg) => addApplication(msg.app, msg.client),
  'hasanify:changeApplication': (msg) => changeApplication(msg.id, msg.patch, msg.client),
  'hasanify:removeApplication': (msg) => removeApplication(msg.id, msg.client),

  // AI: web pages must never drive the user's key.
  'hasanify:aiGetConfig': async () => ({ ok: true, config: await Provider.config() }),
  'hasanify:aiSaveConfig': async (msg) => { const res = await Provider.save(msg); if (res.ok) await Ai.forget(); return res; },
  'hasanify:aiTest': () => Ai.test(),
  'hasanify:aiStatus': async () => {
    const c = await Provider.config();
    return { ok: true, configured: c.configured, provider: c.provider, model: c.model || c.defaultModel };
  },
  'hasanify:chatGet': beside(Chat.get),
  'hasanify:chatAsk': beside(Chat.ask),
  'hasanify:chatAgain': beside(Chat.again),
  'hasanify:chatGoOn': beside(Chat.goOn),
  'hasanify:chatNote': beside(Chat.note),
  'hasanify:chatClear': async (msg) => Chat.clear({ ...msg, client: await whoIn(msg, msg.tabId) }),
  // "Open in Claude / ChatGPT": the same context as one message to paste (no API key needed).
  'hasanify:aiHandoffPrompt': beside(Chat.handoff),
};

const HANDLERS = {
  // From shared/starter.js, in a frame
  'hasanify:start': (msg, sender) => startEngine({ tabId: sender.tab.id, documentIds: [sender.documentId] }),
  // Every frame of every page, when it starts: only what decides whether there is something to do.
  'hasanify:pageStart': async (msg, sender) => {
    const tabId = sender.tab?.id, frameId = sender.frameId ?? 0;
    if (frameId === 0) { await pageBegins(tabId, msg.since); await clientLeaves(tabId, msg.page); }
    await focusLeaves(tabId, frameId, msg.since);
    const [settings, sites, notes, sent, armed] = await Promise.all([getSettings(), local(SITE_NOTES_KEY, {}), getTabNotes(tabId, msg.page), countSince(tabId, frameId), isTabArmed(tabId, msg.site, msg.around)]);
    return { ok: true, settings, siteNote: sites[msg.site] ?? null, notes, sent, applying: await applyingIn(tabId, frameId, msg.page), ...armed };
  },
  // A frame that has something to fill.
  'hasanify:getContext': async (msg, sender) => {
    const { active, list } = await Store.getClients(), held = list.some((c) => c.id === msg.held) ? msg.held : null, client = held ?? await clientOfTab(sender.tab?.id) ?? active; // `held`: their answers stand in the form
    const [profile, settings, companies, apps, sites] = await Promise.all([getProfile(client), getSettings(), local(COMPANIES_KEY, []), getApps(client), local(SITE_NOTES_KEY, {})]);
    return { ok: true, client, clientName: list.length > 1 ? list.find((c) => c.id === client)?.name || 'Client without a name' : '', profile, settings, companies: [...new Set([...companies, ...apps.map((a) => a.company).filter(Boolean)])], siteNote: sites[msg.site] ?? null };
  },
  // The bytes of the resume, at the moment it is attached
  'hasanify:getFile': async (msg, sender) => ({ ok: true, file: await Store.getFile(msg.kind, await whoIn(msg, sender.tab?.id)) }),

  // What the applicant changed, emptied or deleted on this page, and files already sent
  'hasanify:tabNotes': (msg, sender) => setTabNotes(sender.tab?.id, msg.page, msg.notes).then(() => ({ ok: true })),
  // A form in a frame: can it be seen, and may it be filled when the button is pressed?
  'hasanify:frame': async (msg, sender) => {
    const chosen = await chooseFrames(sender.tab.id).catch(() => null);
    if (!chosen) return { ok: true, seen: true, mine: true, asked: false, site: '' }; // nobody can look into the page around it: only this frame can be asked
    const { all, fill } = chosen, frame = all.find((f) => f.frameId === sender.frameId);
    return { ok: true, seen: !!frame?.size.every((side) => side >= 8), mine: fill.some((f) => f.frameId === sender.frameId), asked: !!all.find((f) => f.frameId === 0)?.armed, site: frame?.site.split('/')[0] ?? '' };
  },
  'hasanify:setTabArmed': (msg, sender) => (msg.armed ? keepClient(sender.tab?.id, msg.client) : Promise.resolve()).then(() => setTabArmed(sender.tab?.id, msg.site, !!msg.armed)).then(() => ({ ok: true })),
  'hasanify:siteNote': (msg) => noteSite(msg.site, msg.note),
  'hasanify:noteCompany': (msg) => noteCompany(msg.company),

  // An application was filled, or a part of it …
  'hasanify:applying': async (msg, sender) => {
    if (sender.tab?.id != null) { await setTab('applying', sender.tab.id, { ...msg.app, at: Date.now() }); await keepClient(sender.tab.id, msg.client, msg.app?.url); }
    return { ok: true };
  },
  // … the applicant pressed its last button …
  'hasanify:logApplication': async (msg, sender) => {
    const res = await logApplication(msg.app, { tabId: sender.tab?.id, frameId: sender.frameId, client: await whoIn(msg, sender.tab?.id) });
    if (msg.arrived) await applicationArrived(sender.tab?.id); // the page says thank you already
    return res;
  },
  // … and it wasn't sent after all: another step follows, or the site refused the form.
  'hasanify:notSent': (msg, sender) => takeBackApplication(msg.app, { tabId: sender.tab?.id, frameId: sender.frameId, here: !!msg.here, client: msg.client }),
  // The page says thank you.
  'hasanify:arrived': (msg, sender) => applicationArrived(sender.tab?.id),

  // After each run
  'hasanify:report': (msg, sender) => recordReport(sender.tab?.id, sender.frameId ?? 0, msg.stats).then(() => ({ ok: true })),
  'hasanify:siteStats': (msg) => recordSiteStats(msg.snap),
  'hasanify:recordMissed': (msg) => recordMissed(msg.items, msg.host, msg.client),
  'hasanify:learnAnswer': (msg, sender) => learnAnswer(msg, sender.tab?.id, msg.client),
  'hasanify:unlearnAnswer': (msg, sender) => unlearnAnswer(msg, sender.tab?.id, msg.client),
  // Questions the rules couldn't answer: is there an AI to ask, and what does it say?
  'hasanify:aiReady': (msg, sender) => aiReady(msg, sender.tab?.id),
  'hasanify:aiResolve': (msg, sender) => aiResolve(msg, sender.tab?.id),

  // The question the applicant used last, and in which frame: that is where the side panel's "Insert" goes. `gone`: it left the page, or they are somewhere else now.
  'hasanify:focusTarget': async (msg, sender) => {
    const frameId = sender.frameId ?? 0;
    if (sender.tab?.id != null) await setFocus(sender.tab.id, frameId, msg.gone ? null : { frameId, label: String(msg.label ?? '').slice(0, 300), site: String(msg.site ?? '').slice(0, 100), at: Number(msg.at) || Date.now() });
    return { ok: true };
  },

  // An application form in a frame ↔ the assistant of the page around it (ui/frames.js)
  'hasanify:toPage': ({ type, ...msg }, sender) => tellFrame(sender.tab?.id, 0, { ...msg, type: 'hasanify:fromFrame', frameId: sender.frameId }),
  'hasanify:toFrame': (msg, sender) => (sender.frameId === 0 ? tellFrame(sender.tab?.id, msg.frameId, { type: 'hasanify:frameCall', id: msg.id, call: msg.call, args: msg.args }) : { ok: false }),
  'hasanify:pageReady': (msg, sender) => { chrome.tabs.sendMessage(sender.tab.id, { type: 'hasanify:pageReady' }).catch(() => {}); return { ok: true }; },

  // The assistant in the page → the dashboard
  'hasanify:openOptions': async (msg) => {
    if (msg.hash && /^[a-z-]+$/.test(msg.hash)) await chrome.tabs.create({ url: chrome.runtime.getURL(`options/options.html#${msg.hash}`) });
    else await chrome.runtime.openOptionsPage();
    return { ok: true };
  },
};

/** One of the extension's own screens, not a script in a web page. */
const isScreen = (sender) => !sender.tab || String(sender.url ?? '').startsWith(chrome.runtime.getURL(''));

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Must run synchronously inside the click that sent it (user-gesture rule).
  if (msg?.type === 'hasanify:openSidePanel') {
    openSidePanel(sender.tab?.windowId ?? msg.windowId).then(sendResponse);
    return true;
  }
  const handler = HANDLERS[msg?.type] ?? FOR_SCREENS[msg?.type];
  if (!handler) return false;
  if (!HANDLERS[msg.type] && !isScreen(sender)) { sendResponse({ ok: false, error: 'Not allowed' }); return false; }
  Promise.resolve()
    .then(() => handler(msg, sender))
    .then(sendResponse, (err) => sendResponse({ ok: false, error: String(err?.message ?? err) }));
  return true; // keep the channel open for the async response
});
