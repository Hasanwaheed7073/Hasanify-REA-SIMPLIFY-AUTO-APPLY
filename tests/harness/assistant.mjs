/**
 * The assistant as the applicant sees it: read its panel, press its buttons with the real mouse.
 *
 *   const a = assistant(tab);
 *   await a.places()                 → ['page'] · ['frame'] · ['page', 'frame'] · []
 *   await a.open();                  the round button at the edge
 *   await a.press('Autofill this page');
 *   await a.spot('Autofill this page')   → { x, y } on the page, once it has been there for a moment
 *   await a.look()                   → { open, filled, todo, rows, uploads, … }
 */
import { poll } from './browser.mjs';

/** Nobody presses a button they haven't seen: it doesn't count before. */
const A_LOOK = 450;

/** Runs next to the engine: everything the panel shows, as text. */
function read() {
  const host = document.querySelector('[data-hasanify-ignore]'), root = host && chrome.dom.openOrClosedShadowRoot(host);
  if (!root) return null;
  const shown = (el) => { for (let n = el; n && n !== root; n = n.parentElement) if (getComputedStyle(n).display === 'none') return false; return !!el; };
  const text = (el) => (el && shown(el) ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const ref = (name) => root.querySelector(`[data-ref="${name}"]`);
  const box = root.querySelector('.panel').getBoundingClientRect();
  return {
    open: shown(root.querySelector('.panel')), launcher: shown(root.querySelector('.launcher')), badge: text(root.querySelector('.launcher .count')),
    title: text(ref('title')), ats: text(ref('ats')), detected: text(ref('detected')), button: text(ref('ctaText')), filled: text(ref('filled')), todo: text(ref('todo')), done: text(ref('allDone')), logged: text(ref('logged')),
    rows: [...root.querySelectorAll('[data-ref="attention"] .ritem')].filter(shown).map((r) => ({ label: text(r.querySelector('.t')), says: text(r.querySelector('.meta')), learn: text(r.querySelector('.learn')) })),
    uploads: [...root.querySelectorAll('.up')].filter(shown).map((r) => ({ label: text(r.querySelector('b')), says: text(r.querySelector('.up-txt span')), buttons: [...r.querySelectorAll('.up-btn')].map(text) })),
    differs: [...root.querySelectorAll('[data-ref="diffs"] .ritem')].filter(shown).map((r) => ({ label: text(r.querySelector('.t')), page: text(r.querySelector('[data-v="cur"]')), profile: text(r.querySelector('[data-v="mine"]')) })),
    submit: shown(ref('presubmit')) ? { title: text(ref('psTitle')), items: [...root.querySelectorAll('.ps-item')].map(text) } : null,
    onward: root.querySelector('[data-act="armed"]').getAttribute('aria-checked') === 'true',
    icons: [...root.querySelectorAll('svg')].every((s) => s instanceof SVGElement) && !!root.querySelector('svg path'),
    inView: box.width > 0 && box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth,
  };
}

/** Runs next to the engine: where is the button with these words (or this selector)? */
function find(what, nth) {
  const host = document.querySelector('[data-hasanify-ignore]'), root = host && chrome.dom.openOrClosedShadowRoot(host);
  if (!root) return null;
  const seen = (el) => el.getClientRects().length > 0;
  let list = [];
  try { list = [...root.querySelectorAll(what)].filter(seen); } catch { /* words, not a selector */ }
  if (!list.length) list = [...root.querySelectorAll('button, [role="switch"]')].filter((b) => seen(b) && b.textContent.replace(/\s+/g, ' ').trim().includes(what));
  const el = list[nth];
  if (!el || el.disabled) return null;
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

/** Runs next to the engine: where the focus is in there, and how the big button is painted. */
function inside(what) {
  const host = document.querySelector('[data-hasanify-ignore]'), root = host && chrome.dom.openOrClosedShadowRoot(host), at = root?.activeElement;
  if (what === 'focus') return at?.matches('button') ? `${at.title} ${at.textContent}`.replace(/\s+/g, ' ') : at?.getAttribute('aria-label') ?? '';
  return root ? getComputedStyle(root.querySelector('.cta')).backgroundColor : '';
}

export function assistant(tab) {
  const all = async () => Promise.all((await tab.realms()).map(async ({ frame, realm }) => ({ frame, realm, top: !frame.parentFrame(), panel: await realm.evaluate(read).catch(() => null) })));
  const mine = async () => { const list = (await all()).filter((x) => x.panel); return list.find((x) => x.top) ?? list[0] ?? null; };
  const self = {
    places: async () => (await all()).filter((x) => x.panel).map((x) => (x.top ? 'page' : 'frame')),
    look: async () => (await mine())?.panel ?? null,
    /** Wait until the panel shows what `test` wants; returns it either way, for the message of the assertion. */
    async until(test, timeout = 5000) { await poll(async () => { const p = await self.look(); return p && test(p); }, timeout, 60); return self.look(); },
    async spot(what, nth = 0) {
      let last = '', since = 0;
      const spot = await poll(async () => {
        const m = await mine(), at = m && await m.realm.evaluate(find, what, nth), here = at ? `${at.x} ${at.y}` : '';
        if (here !== last) { last = here; since = Date.now(); }
        return at && Date.now() - since >= A_LOOK && { at, frame: m.frame };
      }, 5000, 60);
      if (!spot) throw new Error(`the assistant has no button "${what}": ${JSON.stringify(await self.look())}`);
      let { x, y } = spot.at;
      for (let f = spot.frame; f.parentFrame(); f = f.parentFrame()) { const b = await (await f.frameElement()).boundingBox(); x += b.x; y += b.y; }
      return { x, y };
    },
    focused: async () => (await mine())?.realm.evaluate(inside, 'focus') ?? '',
    colours: async () => (await mine())?.realm.evaluate(inside, 'colours') ?? '',
    async press(what, nth = 0) { const { x, y } = await self.spot(what, nth); await tab.page.mouse.click(x, y); },
    async open() { if (!(await self.until((p) => p.open, 300))?.open) await self.press('.launcher'); return self.until((p) => p.open); },
  };
  return self;
}
