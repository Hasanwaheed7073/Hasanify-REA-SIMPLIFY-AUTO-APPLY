/**
 * Look at how the extension handles a REAL public application page, safely.
 *
 *   node live/check.mjs <url> [--click "Apply"] [--resume] [--shot out.png] [--dom out.html] [--wait ms]
 *
 * Safety rules, enforced here rather than left to the caller:
 *   • The made-up test applicant is used, never a real profile.
 *   • Before the first value is typed, every request that could send data
 *     (POST, PUT, PATCH, DELETE, beacons) is blocked for the rest of the visit.
 *   • Submit buttons are disabled in the page, and nothing here ever clicks one.
 *   • No logins, no account creation, no CAPTCHA handling. A page that asks for
 *     any of these is reported as "needs an account" and left alone.
 */
import fs from 'node:fs';
import { launch, sleep, Tab } from '../harness/browser.mjs';

const args = process.argv.slice(2);
const url = args.find((a) => /^https?:/.test(a));
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
if (!url) { console.error('usage: node live/check.mjs <url> [--click "Apply"] [--resume] [--shot out.png] [--dom out.html] [--wait ms]'); process.exit(2); }

const chrome = await launch();
try {
  await chrome.reset({ settings: { autoFillOnKnownATS: false, resumeMode: args.includes('--resume') ? 'auto' : 'manual' } });
  const before = await chrome.background(async () => (await chrome.tabs.query({})).map((t) => t.id));
  const page = await chrome.browser.newPage();
  const [tabId] = await chrome.background(async (old) => (await chrome.tabs.query({})).map((t) => t.id).filter((id) => !old.includes(id)), before);
  const tab = new Tab(chrome, page, tabId);

  let locked = false;
  const blocked = [];
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (locked && !['GET', 'HEAD', 'OPTIONS'].includes(req.method())) {
      blocked.push(`${req.method()} ${req.url().split('?')[0]}`);
      return req.abort().catch(() => {});
    }
    if (locked && req.isNavigationRequest() && req.frame() === page.mainFrame()) {
      blocked.push(`navigation ${req.url().split('?')[0]}`);
      return req.abort().catch(() => {});
    }
    req.continue().catch(() => {});
  });

  const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForNetworkIdle({ idleTime: 800, timeout: 15000 }).catch(() => {});
  await sleep(Number(opt('--wait')) || 1200);
  console.log(`# ${page.url()}\nstatus ${res?.status()} · title: ${await page.title()}`);

  for (let i = args.indexOf('--click'); i >= 0; i = args.indexOf('--click', i + 1)) {
    const wanted = args[i + 1];
    if (/submit|send application|sign ?in|log ?in|create account/i.test(wanted)) throw new Error(`Refusing to click "${wanted}"`);
    const hit = await page.evaluateHandle((text) => {
      const all = [...document.querySelectorAll('a, button, [role="button"], [role="tab"], input[type="button"]')].filter((b) => b.getClientRects().length);
      const label = (b) => (b.innerText || b.value || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().toLowerCase();
      return all.find((b) => label(b) === text.toLowerCase()) ?? all.find((b) => label(b).includes(text.toLowerCase())) ?? null;
    }, wanted);
    const el = hit.asElement();
    if (!el) { console.log(`(no "${wanted}" button found)`); continue; }
    await el.evaluate((b) => b.removeAttribute?.('target'));
    await el.click().catch((e) => console.log(`click failed: ${e.message}`));
    await page.waitForNetworkIdle({ idleTime: 800, timeout: 12000 }).catch(() => {});
    await sleep(1200);
    console.log(`clicked "${wanted}" → ${page.url()}`);
  }

  // From here on nothing can leave this computer.
  locked = true;
  for (const f of page.frames()) {
    await f.evaluate(() => {
      const block = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
      addEventListener('submit', block, true);
      for (const b of document.querySelectorAll('button[type="submit"], input[type="submit"]')) b.disabled = true;
    }).catch(() => {});
  }

  const login = await page.evaluate(() => !!document.querySelector('input[type="password"]')).catch(() => false);
  if (login) console.log('NOTE: this page has a password field (an account is needed to go further)');

  /** What a person sees: every control with its accessible name and value, read independently of the extension. */
  const controls = async () => {
    const rows = [];
    for (const f of page.frames()) {
      const part = await f.evaluate(() => {
        const out = [];
        const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
        const text = (n) => (n?.textContent ?? '').replace(/\s+/g, ' ').trim();
        const name = (el) => {
          const by = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((id) => text(el.getRootNode().getElementById?.(id))).filter(Boolean).join(' ');
          return (text(el.labels?.[0]) || by || el.getAttribute('aria-label') || el.placeholder || '').slice(0, 110);
        };
        const walk = (root) => {
          for (const el of root.querySelectorAll('*')) {
            if (el.shadowRoot) walk(el.shadowRoot);
            const role = el.getAttribute('role');
            const isField = el.matches('input:not([type=hidden]), select, textarea, [contenteditable="true"], [contenteditable=""], [role=combobox], [role=listbox], [role=radio], [role=checkbox], [role=switch], [role=textbox], [role=spinbutton], button[aria-haspopup], button[aria-pressed]');
            if (!isField) continue;
            const v = el.matches('select') ? text(el.options[el.selectedIndex]) : el.type === 'checkbox' || el.type === 'radio' ? (el.checked ? '☑' : '☐') : el.type === 'file' ? [...el.files].map((x) => x.name).join() : 'value' in el && el.tagName !== 'BUTTON' ? el.value : el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed') ?? text(el).slice(0, 60);
            // Custom dropdowns show the picked value next to an empty search box: look a few levels up.
            let shown = '', up = el;
            for (let i = 0; i < 5 && role === 'combobox' && !v && !shown && (up = up.parentElement); i++) {
              shown = text(up.querySelector('[class*="single-value"], [class*="singleValue"], [class*="multi-value"], [class*="selection-item"]'));
            }
            out.push({ tag: el.tagName.toLowerCase(), type: el.type || role || '', role: role ?? '', id: el.id, nm: el.getAttribute('name') ?? '', cls: String(el.className?.baseVal ?? el.className ?? '').slice(0, 60),
              label: name(el), value: String(v ?? '').slice(0, 80) || shown, visible: visible(el), required: !!(el.required || el.getAttribute('aria-required') === 'true') });
          }
        };
        walk(document);
        return out;
      }).catch(() => []);
      rows.push(...part.map((r) => ({ frame: f === page.mainFrame() ? '' : new URL(f.url() || 'about:blank').host, ...r })));
    }
    return rows;
  };

  const was = await controls();
  console.log(`\n## Controls before filling: ${was.length} (${was.filter((c) => c.visible).length} visible)`);
  const engines = (await tab.realms()).length;
  console.log(`extension running in ${engines} frame(s)`);
  if (engines) {
    await tab.fill({ timeout: 90000 }).catch((e) => console.log(`FILL PROBLEM: ${e.message}`));
    await sleep(2500);
    await tab.settle({ timeout: 20000 }).catch((e) => console.log(`SETTLE PROBLEM: ${e.message}`));
  }
  const now = await controls();
  console.log('\n## After filling (independent reading of the page)');
  for (const c of now) {
    if (!c.visible && !c.value && c.type !== 'file') continue;
    console.log(`${c.visible ? ' ' : 'H'} ${c.required ? '*' : ' '} ${(c.frame ? `{${c.frame}} ` : '')}${c.tag}${c.type ? `[${c.type}]` : ''}${c.role && c.role !== c.type ? `{${c.role}}` : ''} name=${c.nm || '-'} id=${c.id || '-'} "${c.label}" ⇒ ${JSON.stringify(c.value)}`);
  }
  if (engines) {
    const s = await tab.summary();
    console.log(`\n## Assistant: filled ${s.filled}, matched ${s.matched}, seen ${s.seen}, needs you ${s.todo}`);
    for (const r of s.report) console.log(`  - ${r.required ? '*' : ' '} ${r.label.slice(0, 120)} — ${r.reason}${r.value ? ` (${r.value})` : ''}`);
    for (const u of s.uploads) console.log(`  - upload: ${JSON.stringify(u).slice(0, 200)}`);
    console.log(`\n## Diagnostics\n${await tab.diagnostics()}`);
  }
  if (tab.errors.length) console.log(`\n## Page errors\n${tab.errors.slice(0, 10).map((e) => e.slice(0, 400)).join('\n')}`);
  if (blocked.length) console.log(`\n## Blocked while filling (${blocked.length})\n${[...new Set(blocked)].slice(0, 20).join('\n')}`);
  if (opt('--shot')) await page.screenshot({ path: opt('--shot'), fullPage: true });
  if (opt('--dom')) {
    // Structure for writing a simulation: scripts, styles and images removed.
    const parts = [];
    for (const f of page.frames()) {
      parts.push(`<!-- frame ${f.url()} -->\n${await f.evaluate(() => {
        const ser = (node) => {
          if (node.nodeType === 3) return node.nodeValue.replace(/\s+/g, ' ');
          if (node.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|IMG|NOSCRIPT|LINK|META|IFRAME)$/i.test(node.tagName)) return '';
          const attrs = [...node.attributes].filter((a) => !/^(style|d|src|srcset|data-react)/.test(a.name)).map((a) => ` ${a.name}="${a.value.slice(0, 120)}"`).join('');
          const kids = [...(node.shadowRoot ? ['<#shadow-root>', ...node.shadowRoot.childNodes, '</#shadow-root>'] : []), ...node.childNodes].map((n) => (typeof n === 'string' ? n : ser(n))).join('');
          return `<${node.tagName.toLowerCase()}${attrs}>${kids}</${node.tagName.toLowerCase()}>\n`;
        };
        return ser(document.body);
      }).catch(() => '')}`);
    }
    fs.writeFileSync(opt('--dom'), parts.join('\n\n'));
  }
} catch (err) {
  console.log(`FAILED: ${err.message}`);
  process.exitCode = 1;
} finally {
  await chrome.close();
}
