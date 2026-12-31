/**
 * Hasanify — Applications tracker (dashboard → Applications)
 * ---------------------------------------------------------------------------
 * Shows `hasanify.applications`, the list that also grows by itself when a form
 * Hasanify filled is sent, and from the side panel. Every change goes to the
 * background worker as what it is ("this entry: interview"), so nothing that
 * happens at the same moment is lost. Shows:
 *   • a tally (today vs goal, this week, total, response rate)
 *   • applications per week for the last 8 weeks
 *   • follow-ups that are due
 *   • the full list: status, follow-up date, delete; below an entry its notes and what can be corrected in it; search + filter
 *   • CSV export and manual entry
 *
 * Runs after options.js and shares what is defined there.
 */
'use strict';

(() => {
  let APPS_KEY; // of the client this page shows
  const DAY = 86400000;
  const STATUS = {
    saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected', withdrawn: 'Withdrawn',
  };
  const STEP = 100; // each row has its own list, date box and buttons: thousands of them take seconds
  let apps = [];
  let goal = 10;
  let filter = 'all';
  let query = '';
  let most = STEP;
  let openNotes = null;
  const drafts = new Map(); // id → { notes, company, title, url }: what is written there and isn't stored yet

  // ── helpers ───────────────────────────────────────────────────────────
  const when = (a) => a.appliedAt ?? a.savedAt ?? 0;
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  /** Monday 00:00 of the week containing t. */
  const startOfWeek = (t) => { const d = new Date(startOfDay(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const fmtDate = (t, opts = { month: 'short', day: 'numeric' }) => (t ? new Date(t).toLocaleDateString(undefined, opts) : '');
  const isoDay = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const statusOf = (a) => a?.status || 'applied';
  /** As it is stored: without blanks around it, and a link that was typed like "acme.com/jobs/7" is one. */
  const tidy = (key, text) => { const t = text.trim(); return key === 'url' && t && !/^[a-z][a-z\d+.-]*:/i.test(t) ? `https://${t}` : t; };
  const applied = (a) => a.status && a.status !== 'saved';
  const { followUpDue, daysLater } = globalThis.HasanifySchema;

  async function load() {
    const { [APPS_KEY]: list = [], 'hasanify.settings': s = {} } = await chrome.storage.local.get([APPS_KEY, 'hasanify.settings']);
    apps = (Array.isArray(list) ? list : []).filter((a) => a && typeof a === 'object');
    for (const a of apps) { const draft = drafts.get(a.id); for (const key in draft) if (tidy(key, draft[key]) === (a[key] ?? '')) delete draft[key]; }
    goal = Math.max(1, Number(s.dailyGoal) || 10);
  }

  /** Ask the worker to change the list. What it became comes back through the storage. */
  async function ask(what, extra, words) {
    const res = await send(`hasanify:${what}Application`, extra);
    if (!res.ok) { toast(res.error ?? 'Could not save this', true); load().then(render); } else if (words) toast(words);
    return res.ok;
  }
  const update = (id, patch, words) => ask('change', { id, patch }, words);
  /** A note is stored when the writer pauses. Everything else when the box is left, or the page is closed. */
  let noteTimer = 0;
  async function saveDrafts(words) {
    clearTimeout(noteTimer);
    for (const [id, draft] of [...drafts]) {
      const a = apps.find((x) => x.id === id), patch = Object.fromEntries(Object.entries(draft).map(([key, text]) => [key, tidy(key, text)]).filter(([key, text]) => text !== (a?.[key] ?? '')));
      if (a && Object.keys(patch).length) await update(id, patch, words);
    }
  }

  // ── tally + weekly bars ───────────────────────────────────────────────
  function renderTally() {
    const now = Date.now();
    const sent = apps.filter(applied);
    const today = sent.filter((a) => when(a) >= startOfDay(now)).length;
    const week = sent.filter((a) => when(a) >= startOfWeek(now)).length;
    const heard = sent.filter((a) => ['interview', 'offer', 'rejected'].includes(a.status)).length;
    const responses = sent.filter((a) => ['interview', 'offer'].includes(a.status)).length;
    const cells = [
      [`${today}`, `of ${goal} today`, today >= goal],
      [`${week}`, 'this week'],
      [`${sent.length}`, 'applied in total'],
      [sent.length ? `${Math.round((responses / sent.length) * 100)}%` : '—', `interviews or offers${heard ? ` · ${heard} replied` : ''}`],
    ];
    const box = $('#appTally');
    box.replaceChildren(...cells.map(([n, k, hit]) => {
      const d = document.createElement('div');
      d.className = `tally-cell${hit ? ' hit' : ''}`;
      d.innerHTML = '<b></b><span></span>';
      d.querySelector('b').textContent = n;
      d.querySelector('span').textContent = k;
      return d;
    }));
  }

  function renderWeeks() {
    const weeks = Array.from({ length: 8 }, (_, i) => { const d = new Date(startOfWeek(Date.now())); d.setDate(d.getDate() - (7 - i) * 7); return d.getTime(); }); // a week in which the clocks change isn't 7 × 24 hours
    const counts = weeks.map((w, i) => apps.filter((a) => applied(a) && when(a) >= w && when(a) < (weeks[i + 1] ?? Infinity)).length);
    // Scale to the busiest week (room for the number on top); the weekly goal
    // (5 working days × daily goal) is drawn as a line only if it fits the scale.
    const weeklyGoal = goal * 5;
    const max = Math.max(4, ...counts) * 1.15;
    const box = $('#appWeeks');
    box.replaceChildren(...weeks.map((w, i) => {
      const col = document.createElement('div');
      col.className = `week${i === 7 ? ' current' : ''}`;
      col.title = `Week of ${fmtDate(w)}: ${counts[i]} application${counts[i] === 1 ? '' : 's'}`;
      col.innerHTML = '<span class="wk-n"></span><span class="wk-bar"><i></i></span><span class="wk-d"></span>';
      col.querySelector('.wk-n').textContent = counts[i] || '';
      col.querySelector('i').style.height = `${(counts[i] / max) * 100}%`;
      col.querySelector('.wk-d').textContent = i === 7 ? 'this wk' : fmtDate(w);
      return col;
    }));
    box.style.setProperty('--goal-line', String(Math.min(1, weeklyGoal / max)));
    box.classList.toggle('goal-off', weeklyGoal > max);
    box.dataset.goal = `goal ${weeklyGoal}/wk`;
  }

  // ── follow-ups ────────────────────────────────────────────────────────
  function renderFollowups() {
    const due = apps.filter((a) => followUpDue(a)).sort((a, b) => a.followUpAt - b.followUpAt);
    $('#appFollowWrap').hidden = !due.length;
    $('#appFollowCount').textContent = due.length ? `${due.length} due` : '';
    $('#navFollowups').textContent = due.length ? `${due.length}` : '';
    const box = $('#appFollowups');
    box.replaceChildren(...due.slice(0, 8).map((a) => {
      const row = document.createElement('div');
      row.className = 'follow';
      const days = Math.round((startOfDay(Date.now()) - startOfDay(when(a))) / DAY);
      row.innerHTML = `<div class="follow-txt"><b></b><span></span></div>
        <button class="btn btn-sm" data-act="done">Followed up</button>
        <button class="btn btn-sm btn-ghost" data-act="later">In 3 days</button>`;
      row.querySelector('b').textContent = `${a.company || 'Unknown company'} — ${a.title || 'role'}`;
      Object.assign(row, { role: 'group', ariaLabel: a.company || 'Unknown company' });
      row.querySelector('span').textContent = `Applied ${days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}, no reply recorded yet.`;
      row.querySelector('[data-act="done"]').addEventListener('click', () => update(a.id, { followedUpAt: Date.now() }, 'Marked as followed up'));
      row.querySelector('[data-act="later"]').addEventListener('click', () => update(a.id, { followUpAt: daysLater(Date.now(), 3) }, 'Reminder moved 3 days'));
      return row;
    }));
  }

  // ── the list ──────────────────────────────────────────────────────────
  const fresh = new WeakMap(); // row → shows how these are now. They change while somebody types in the row, so they are no reason to draw it anew.
  const TYPED = { company: undefined, title: undefined, url: undefined, notes: undefined, appliedAt: undefined, followUpAt: undefined, followedUpAt: undefined };
  function renderTable() {
    const q = query.trim().toLowerCase();
    const list = apps
      .filter((a) => filter === 'all' || statusOf(a) === filter)
      .filter((a) => !q || `${a.company} ${a.title} ${a.url}`.toLowerCase().includes(q))
      .sort((a, b) => when(b) - when(a));
    $('#appCount').textContent = apps.length ? `${list.length} of ${apps.length}` : '';
    $('#appMore').hidden = list.length <= most;
    $('#appMore').textContent = `Show more (${list.length - most} left)`;
    const table = $('#appTable');
    if (!list.length && apps.length) table.dataset.emptyNow = 'Nothing matches this filter.';
    else delete table.dataset.emptyNow;
    rows(table, list.slice(0, most).map((a) => ({ a: { ...a, ...TYPED }, open: openNotes === a.id })), (r) => r.a.id, ({ a, open }) => {
      const row = document.createElement('div'), now = () => apps.find((x) => x.id === a.id) ?? a;
      row.className = `app-row s-${statusOf(a)}`;
      row.role = 'group';
      row.innerHTML = `
        <span class="app-date"></span>
        <div class="app-main"><a class="app-co" target="_blank" rel="noopener"></a><span class="app-meta"></span></div>
        <select class="app-status" aria-label="Status"></select>
        <div class="app-when"><input class="app-follow" type="date" aria-label="Follow up on" title="Follow up on" /></div>
        <div class="app-acts">
          <button class="btn btn-sm btn-ghost" data-act="notes" title="Notes, and what can be corrected">Details</button>
          <button class="btn btn-sm btn-danger-ghost" data-act="del" title="Delete" aria-label="Delete">×</button>
        </div>`;
      const link = row.querySelector('.app-co'), del = row.querySelector('[data-act="del"]'), more = row.querySelector('[data-act="notes"]');
      const paints = [() => {
        const { company, title, url, notes } = now();
        row.querySelector('.app-date').textContent = fmtDate(when(now()));
        link.textContent = company || 'Unknown company';
        if (/^https?:/i.test(url)) link.href = url; else link.removeAttribute('href');
        row.querySelector('.app-meta').textContent = [title, a.resume ? `resume: ${a.resume}` : '', a.source === 'auto' ? 'logged on submit' : '', notes && !open ? '✎ notes' : ''].filter(Boolean).join(' · ');
        row.ariaLabel = [link.textContent, title].filter(Boolean).join(', ');
      }];

      const sel = row.querySelector('.app-status');
      let byKey = false, timer = 0;
      for (const [v, label] of Object.entries(STATUS)) sel.append(new Option(label, v));
      sel.value = statusOf(a);
      const choose = () => { clearTimeout(timer); timer = 0; if (sel.value !== statusOf(now())) update(a.id, { status: sel.value }, `Status: ${STATUS[sel.value]}`); };
      // An arrow key goes to the next choice and reports it at once: the one that counts is where they stop.
      sel.addEventListener('keydown', () => { byKey = true; });
      sel.addEventListener('pointerdown', () => { byKey = false; });
      sel.addEventListener('change', () => { clearTimeout(timer); if (byKey) timer = setTimeout(choose, 700); else choose(); });
      sel.addEventListener('blur', () => { if (timer) choose(); });

      const fu = row.querySelector('.app-follow');
      fu.disabled = statusOf(a) !== 'applied';
      paints.push(bindDate(fu, { about: now, read: () => isoDay(now().followUpAt), write: (v) => update(a.id, { followUpAt: v ? new Date(`${v}T09:00`).getTime() : null, followedUpAt: null }, 'Follow-up date saved') }));

      del.addEventListener('click', () => {
        if (confirm(`Delete ${now().company || 'this application'} from your tracker?`)) ask('remove', { id: a.id }, 'Application deleted');
      });
      more.ariaExpanded = String(open);
      more.addEventListener('click', () => { openNotes = openNotes === a.id ? null : a.id; renderTable(); $('.app-notes textarea', table)?.focus(); });
      if (open) row.append(details(a, now, paints));
      const paint = () => { for (const p of paints) p(); };
      fresh.set(row, paint);
      paint();
      return row;
    });
    for (const row of table.children) fresh.get(row)();
  }

  /** Below an entry: its notes, what may have been read wrong from the page, and what became of it. */
  function details(a, now, paints) {
    const box = document.createElement('div');
    box.className = 'app-notes';
    box.innerHTML = `<textarea data-field="notes" aria-label="Notes" placeholder="Recruiter name, interview dates, salary discussed…"></textarea>
      <div class="app-edit">
        <label class="field"><span>Company</span><input data-field="company" /></label>
        <label class="field"><span>Role</span><input data-field="title" /></label>
        <label class="field"><span>Job link</span><input data-field="url" /></label>
        <label class="field"><span>Applied on</span><input type="date" data-field="appliedAt" /></label>
      </div>
      <div class="app-history"></div>`;
    const day = box.querySelector('[type="date"]');
    for (const el of $$('textarea, input:not([type="date"])', box)) {
      const key = el.dataset.field;
      paints.push(bindText(el, { about: now, read: () => drafts.get(a.id)?.[key] ?? now()[key], write: (text) => {
        drafts.set(a.id, { ...drafts.get(a.id), [key]: text });
        if (key === 'notes') { clearTimeout(noteTimer); noteTimer = setTimeout(saveDrafts, 800); }
      } }));
      el.addEventListener('change', () => saveDrafts(key === 'notes' ? 'Notes saved' : 'Saved'));
    }
    if (applied(a)) paints.push(bindDate(day, { about: now, read: () => isoDay(when(now())), write: (v) => update(a.id, { appliedAt: v ? new Date(`${v}T12:00`).getTime() : null }, 'Date saved') }));
    else day.closest('label').remove(); // it gets its date when it is sent
    box.querySelector('.app-history').textContent = (a.history ?? [])
      .map((h) => `${fmtDate(h.at)} ${STATUS[h.status] ?? h.status}${h.by === 'auto' ? ' (auto)' : ''}`).join('  →  ');
    return box;
  }

  function render() {
    renderTally();
    renderWeeks();
    renderFollowups();
    renderTable();
  }

  // ── CSV ───────────────────────────────────────────────────────────────
  function exportCsv() {
    const cols = ['Date applied', 'Company', 'Role', 'Status', 'Follow up', 'Resume', 'Link', 'Notes'];
    // A cell that begins like a formula is run by Excel, and a job page can call itself anything.
    const esc = (v) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [cols.join(',')].concat([...apps].sort((a, b) => when(b) - when(a)).map((a) => [
      isoDay(when(a)), a.company, a.title, STATUS[a.status] ?? 'Applied', isoDay(a.followUpAt), a.resume, a.url, a.notes,
    ].map(esc).join(',')));
    download(`\uFEFF${lines.join('\r\n')}`, 'text/csv', `hasanify-applications-${isoDay(Date.now())}.csv`); // the mark tells Excel it is UTF-8
  }

  // ── wiring ────────────────────────────────────────────────────────────
  function pick(which) {
    filter = which;
    most = STEP;
    for (const b of $$('#appFilter button')) b.setAttribute('aria-pressed', String(b.dataset.filter === which));
    renderTable();
  }
  for (const b of $$('#appFilter button')) b.addEventListener('click', () => pick(b.dataset.filter));
  let searchTimer = 0;
  $('#appSearch').addEventListener('input', (e) => {
    query = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { most = STEP; renderTable(); }, 150);
  });
  $('#appMore').addEventListener('click', () => { most += STEP; renderTable(); });
  $('#appExportBtn').addEventListener('click', () => (apps.length ? exportCsv() : toast('Nothing to export yet', true)));

  const form = $('#appAddForm'), { company } = form.elements;
  const close = () => { form.hidden = true; $('#appAddBtn').focus(); };
  $('#appAddBtn').addEventListener('click', () => { form.hidden = false; company.focus(); });
  $('#appAddCancel').addEventListener('click', close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const app = Object.fromEntries([...new FormData(form)].map(([key, text]) => [key, tidy(key, text)]));
    if (!app.company) { toast('Enter the company first', true); company.focus(); return; }
    if (!(await ask('add', { app }, 'Application added'))) return;
    form.reset();
    close();
    $('#appSearch').value = query = '';
    pick('all'); // where the new one can be seen
  });

  // Changed here, logged on an application page, saved in the side panel: it all comes back this way.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (APPS_KEY in changes || 'hasanify.settings' in changes)) load().then(render);
  });
  addEventListener('pagehide', () => { finish(); saveDrafts(); });

  drawings.push(booted.then(() => { APPS_KEY = keyOf('applications', CLIENT); return load(); }).then(render));
})();
