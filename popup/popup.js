/**
 * Hasanify — Toolbar popup
 * ---------------------------------------------------------------------------
 * The page in front, one press to fill it, what came of it, and two switches.
 * Everything else is in the dashboard. It asks the background worker for all
 * of it: a form is often in a frame that this window can't see.
 */
'use strict';

const { computeCompleteness } = globalThis.HasanifySchema;
const $ = (id) => document.getElementById(id);
const send = (type, extra = {}) => chrome.runtime.sendMessage({ type, ...extra });

let tabId = null;
let windowId = null; // looked up ahead of time: the side panel may only be opened in the same moment as the click
let empty = false;   // no profile yet
let showClients = () => {};

const openDashboard = () => { chrome.runtime.openOptionsPage(); window.close(); };
const say = (words) => { $('heroSub').textContent = words; };
const AGAIN = 'That didn’t work. Close this window and open it again.';

function showNumbers({ filled, todo }) {
  $('results').classList.toggle('hidden', !filled && !todo);
  $('filled').textContent = filled;
  $('filledWord').textContent = filled === 1 ? 'field filled' : 'fields filled';
  $('todo').textContent = todo;
  $('fillText').textContent = 'Autofill again';
}

function showPage(res, url) {
  const host = /^https?:/.test(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
  const { ats = '', title = '', company = '', filled = 0, todo = 0 } = res.status ?? {};
  $('status').classList.toggle('off', !ats);
  $('statusText').textContent = ats ? `${ats} detected` : res.ok && host ? host : 'Not available here';
  $('heroTitle').textContent = ats ? `Ready to fill this ${ats} application` : 'Autofill your application';
  if (empty) return; // the profile comes first
  if (!res.ok) { say(res.error); $('fill').disabled = true; return; }
  if (title) say([title, company].filter(Boolean).join(' · '));
  if (filled) showNumbers({ filled, todo });
}

function showProfile(profile) {
  const { percent, missing } = computeCompleteness(profile), name = profile.personal.firstName;
  empty = percent === 0;
  $('ring').style.setProperty('--p', percent);
  $('ring').dataset.v = `${percent}%`;
  $('profileTitle').textContent = percent === 100 ? (name ? `${name}’s profile is complete` : 'Your profile is complete') : 'Complete your profile';
  $('profileHint').textContent = missing.length ? `Missing ${missing.slice(0, 3).join(', ').toLowerCase()}` : 'Everything Hasanify needs';
  if (!empty) return;
  $('fillText').textContent = 'Set up your profile';
  say('Hasanify fills applications with your details. Add them once, in a minute or two.');
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id ?? null;
  windowId = tab?.windowId ?? null;
  showClients = globalThis.HasanifyClients.switcher($('clients'), { send, tabId: () => tabId, done: () => location.reload(), add: () => { chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html#new-client') }); window.close(); } });
  send('hasanify:getClients', { tabId }).then(showClients);
  const page = send('hasanify:tabStatus', { tabId });
  const [{ profile }, { settings }, commands] = await Promise.all([send('hasanify:getProfile', { tabId }), send('hasanify:getSettings'), chrome.commands.getAll()]);
  showProfile(profile);
  $('shortcut').textContent = commands.find((c) => c.name === 'open-quick-copy')?.shortcut ?? ''; // theirs, if they changed it
  for (const input of document.querySelectorAll('[data-setting]')) {
    input.checked = !!settings[input.dataset.setting];
    input.addEventListener('change', () => send('hasanify:changeSettings', { patch: { [input.dataset.setting]: input.checked } }));
  }
  showPage(await page, tab?.url ?? ''); // a busy page takes its time
}

$('fill').addEventListener('click', async () => {
  if (empty) { openDashboard(); return; }
  $('fill').disabled = true;
  $('fillText').textContent = 'Filling…';
  const res = await send('hasanify:fillTab', { tabId }).catch(() => null);
  $('fill').disabled = false;
  $('fillText').textContent = 'Autofill again';
  if (!res?.ok) { say(res?.error ?? AGAIN); return; }
  if (res.moved) { say('The page loaded again. Filling goes on there by itself.'); return; }
  const { filled, todo, total } = res.stats, left = res.left?.length ? `The form from ${res.left.join(' and ')} was left alone. If it belongs to your application, please fill it in yourself.` : '';
  if (!total && res.loading) { say('This page is still loading. A form that comes is filled by itself.'); return; }
  if (!total) { $('results').classList.add('hidden'); say(left || 'There is no application form on this page. Open the form first, often behind an “Apply” button.'); return; }
  showNumbers(res.stats);
  say(left || (filled && todo ? 'Filled. What is left for you is marked on the page.' : filled ? 'Filled. Look it over before you submit.'
    : todo ? 'Nothing more could be filled from your profile. What is left for you is marked on the page.' : 'There was nothing left to fill. Look it over before you submit.'));
});

$('quickCopy').addEventListener('click', () => {
  if (windowId == null) return;
  chrome.sidePanel.open({ windowId }).then(() => window.close(), () => say(AGAIN));
});

// For support: how the form of this page is built and what each field was taken for, without what is typed in it.
$('diagLink').addEventListener('click', async () => {
  const res = await send('hasanify:collectDiagnostics', { tabId }).catch(() => null);
  const copied = !!res?.ok && await navigator.clipboard.writeText(res.text).then(() => true, () => false);
  $('diagLink').textContent = copied ? 'Copied. Paste it in your message' : res?.ok ? 'Not copied. Please try again' : 'This page can’t be read';
});

for (const id of ['settingsBtn', 'dashLink', 'profileCard']) $(id).addEventListener('click', openDashboard);

init().catch(() => say(AGAIN));
