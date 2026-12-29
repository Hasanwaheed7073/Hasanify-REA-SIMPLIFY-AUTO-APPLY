/**
 * Hasanify — Site reliability (dashboard section)
 * ---------------------------------------------------------------------------
 * Reads `hasanify.siteStats` (written by the background from content-script
 * snapshots: one per application page) and shows, per applicant system and
 * per site, how often autofill got fields right without the user.
 *
 *   success = (filled − corrected) / (filled + missed)
 *     filled    fields Hasanify filled
 *     corrected of those, the ones the user changed afterwards
 *     missed    required fields it couldn't answer, or tried and failed on
 *
 * Runs after options.js and shares what is defined there.
 */
'use strict';

(() => {
  const KEY = 'hasanify.siteStats';
  let all = {};

  const ago = (ts) => {
    const d = Math.floor((Date.now() - ts) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
  };

  function total(pages) {
    const t = { pages: pages.length, submitted: 0, filled: 0, corrected: 0, missed: 0, differed: 0, lastAt: 0 };
    for (const p of pages) {
      t.submitted += p.submitted ? 1 : 0;
      t.filled += p.filled; t.corrected += Math.min(p.corrected, p.filled); t.missed += p.missed; t.differed += p.differed;
      t.lastAt = Math.max(t.lastAt, p.at);
    }
    const need = t.filled + t.missed;
    t.success = need ? Math.round(((t.filled - t.corrected) / need) * 100) : null;
    return t;
  }

  function cell(text, cls = 'num') {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function score(pct) {
    const s = document.createElement('span');
    if (pct == null) { s.className = 'site-score'; s.textContent = '—'; return s; }
    s.className = `site-score ${pct >= 85 ? 'good' : pct >= 60 ? 'mid' : 'bad'}`;
    s.innerHTML = '<i></i><em></em>';
    s.querySelector('i').style.setProperty('--w', `${pct}%`);
    s.querySelector('em').textContent = `${pct}%`;
    s.querySelector('em').style.fontStyle = 'normal';
    return s;
  }

  function header() {
    const row = document.createElement('div');
    row.className = 'site-row head';
    row.append(cell('Site', ''), cell('Pages'), cell('Filled'), cell('Changed', 'num opt'), cell('Missed'), cell('Differed', 'num opt'), cell('Success'));
    row.children[3].title = 'Fields Hasanify filled that you changed afterwards';
    row.children[4].title = 'Required fields it could not answer, or failed to fill';
    row.children[5].title = 'Values the site prefilled that differed from your profile';
    return row;
  }

  function row(name, sub, t) {
    const r = document.createElement('div');
    r.className = 'site-row';
    const n = document.createElement('div');
    n.className = 'site-name';
    n.innerHTML = '<b></b><span></span>';
    n.querySelector('b').textContent = name;
    n.querySelector('b').title = name;
    n.querySelector('span').textContent = sub;
    r.append(n, cell(String(t.pages)), cell(String(t.filled)), cell(String(t.corrected), 'num opt'), cell(String(t.missed)),
      cell(String(t.differed), 'num opt'), score(t.success));
    return r;
  }

  function render() {
    const hosts = Object.entries(all).map(([host, site]) => ({ host, pages: site.pages ?? [] })).filter((h) => h.pages.length);
    const allPages = hosts.flatMap((h) => h.pages);
    const t = total(allPages);

    const tally = $('#sitesTally');
    tally.replaceChildren();
    const tallyCell = (big, label, cls = '') => {
      const c = document.createElement('div');
      c.className = `tally-cell ${cls}`;
      c.innerHTML = '<b></b><span></span>';
      c.querySelector('b').textContent = big;
      c.querySelector('span').textContent = label;
      tally.append(c);
    };
    tallyCell(t.success == null ? '—' : `${t.success}%`, 'overall success', t.success >= 85 ? 'hit' : '');
    tallyCell(String(t.filled), 'fields filled');
    tallyCell(String(t.corrected), 'changed by you');
    tallyCell(String(t.missed), 'left to you');
    tally.style.display = allPages.length ? '' : 'none';

    // By applicant system (Workday, Greenhouse…); sites without a known ATS are grouped as "Other".
    const byAts = new Map();
    for (const h of hosts) {
      for (const p of h.pages) {
        const k = p.ats || 'Other';
        if (!byAts.has(k)) byAts.set(k, { pages: [], hosts: new Set() });
        byAts.get(k).pages.push(p);
        byAts.get(k).hosts.add(h.host);
      }
    }
    const atsBox = $('#sitesByAts');
    atsBox.replaceChildren();
    const atsRows = [...byAts.entries()].map(([ats, v]) => ({ ats, hosts: v.hosts.size, t: total(v.pages) }))
      .sort((a, b) => b.t.pages - a.t.pages);
    if (atsRows.length) atsBox.append(header());
    for (const a of atsRows) atsBox.append(row(a.ats, `${a.hosts} site${a.hosts === 1 ? '' : 's'} · ${a.t.submitted} submitted`, a.t));

    // By site: worst first (with at least some data), so problems are on top.
    const hostBox = $('#sitesByHost');
    hostBox.replaceChildren();
    const hostRows = hosts.map((h) => ({ ...h, t: total(h.pages), ats: h.pages[0]?.ats || '' }))
      .sort((a, b) => (a.t.success ?? 101) - (b.t.success ?? 101) || b.t.pages - a.t.pages);
    if (hostRows.length) hostBox.append(header());
    for (const h of hostRows) hostBox.append(row(h.host, [h.ats, `last ${ago(h.t.lastAt)}`].filter(Boolean).join(' · '), h.t));
  }

  async function load() {
    ({ [KEY]: all = {} } = await chrome.storage.local.get(KEY));
    render();
  }

  $('#sitesClearBtn').addEventListener('click', async () => {
    if (!Object.keys(all).length) return;
    if (!confirm('Clear all site reliability stats? Applications and learned answers are not affected.')) return;
    const res = await send('hasanify:clearSiteStats');
    toast(res.ok ? 'Site stats cleared' : res.error, !res.ok);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && KEY in changes) { all = changes[KEY].newValue ?? {}; render(); }
  });

  drawings.push(load());
})();
