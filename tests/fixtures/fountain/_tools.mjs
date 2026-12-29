/** Shared by the pages of the hourly hiring systems (fountain, harri, workstream, talentreef, apploi, homebase, paradox, snagajob) and of the job markets (dice, seek, …). */
import { poll, sleep } from '../../harness/browser.mjs';
export { poll, sleep };

/** What the extension takes this page for (job tracker, drafts, "do you work for us?"): the top page, or the frame whose address fits `frame`. */
export async function readAs(tab, problems, want, { frame = null, label = 'job' } = {}) {
  const all = await tab.engine((e) => ({ at: location.href, ...e.about() }));
  const info = (frame ? all.find((x) => frame.test(x.at)) : all[0]) ?? {};
  for (const [k, w] of Object.entries(want)) if (!(w instanceof RegExp ? w.test(info[k] ?? '') : info[k] === w)) problems.push(`${label}.${k}: expected ${w instanceof RegExp ? w : JSON.stringify(w)}, got ${JSON.stringify(info[k])}`);
}

/** The applications in the job tracker. */
export const tracked = async (tab) => (await tab.chrome.storage('hasanify.applications'))['hasanify.applications'] ?? [];

/** A person replaces (or, with '', clears) what is in a text box, and leaves it. */
export async function retype(page, selector, text) {
  await page.click(selector);
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

/** A person types into an empty box. */
export async function write(page, selector, text) { await page.click(selector); await page.keyboard.type(String(text)); }

/** Click the first element that fits the selector and carries exactly this text. */
export async function press(page, selector, text) {
  const found = await poll(async () => (await page.evaluateHandle((s, t) => [...document.querySelectorAll(s)].find((e) => e.textContent.replace(/\s+/g, ' ').trim() === t && e.getClientRects().length) ?? null, selector, text)).asElement(), 4000);
  if (!found) throw new Error(`nothing to press: ${selector} "${text}"`);
  await found.click();
}
