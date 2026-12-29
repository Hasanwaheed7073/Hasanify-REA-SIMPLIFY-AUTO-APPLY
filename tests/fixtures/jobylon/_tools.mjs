/** Helpers shared by the test pages of the European systems (jobylon, taleez, reachmee, hr-manager, flatchr, talentsoft, …). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sleep } from '../../harness/browser.mjs';
import { RESUME } from '../../harness/profile.mjs';

export { sleep };
export { withoutExtension } from '../ashby/_form.mjs';

/** The page helpers always write lang="en". */
export const inLanguage = (page, lang) => (typeof page === 'string' ? page.replace('<html lang="en">', `<html lang="${lang}">`) : { ...page, html: page.html.replace('<html lang="en">', `<html lang="${lang}">`) });

/** Click into a box, replace what is there by real typing, and leave it. */
export async function write(page, selector, text) {
  await page.click(selector, { count: 3 });
  if (await page.$eval(selector, (e) => e.localName === 'textarea')) { await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); } // three clicks take one paragraph
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

/** Choose from a native list by typing the start of its text, or with the arrow keys when it has letters this keyboard lacks (page.select() sends events that no person could cause). */
export async function select(page, selector, text) {
  const shown = () => page.$eval(selector, (s) => s.options[s.selectedIndex]?.text.trim() ?? ''), right = (t) => t.toLowerCase().startsWith(text.toLowerCase());
  await page.focus(selector);
  if (/^[!-~]+$/.test(text)) await page.keyboard.type(text);
  else for (let i = 0; i < 90 && !right(await shown()); i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  if (!right(await shown())) throw new Error(`${selector} shows "${await shown()}", not "${text}"`);
}

/** Click the first visible element of `within` whose words are exactly `text`. */
export async function press(page, within, text) {
  const el = await page.waitForFunction((css, t) => [...document.querySelectorAll(css)].find((e) => e.getClientRects().length && (e.innerText || e.value || '').replace(/\s+/g, ' ').trim() === t), { timeout: 5000 }, within, text);
  await el.asElement().click();
}

/** The applicant's CV as a real file, for the file chooser. */
export function cvFile() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cv-')), RESUME.name ?? RESUME.fileName ?? 'Jordan_Testwell_Resume.pdf');
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  return file;
}
export const attach = async (page, selector) => (await page.$(selector)).uploadFile(cvFile());
/** Attach through the page's own button, as a person does. */
export async function choose(page, click) {
  const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 5000 }), click()]);
  await chooser.accept([cvFile()]);
}

/** Company, job title and job board as the extension reads them from the page (used for tracking and in saved answers). */
export async function readAs(tab, problems, { title, company, ats }) {
  const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
  const wrong = (want, got) => (want instanceof RegExp ? !want.test(got) : want !== got);
  if (title !== undefined && wrong(title, info.title)) problems.push(`job title: expected ${title}, read as ${JSON.stringify(info.title)}`);
  if (company !== undefined && wrong(company, info.company)) problems.push(`company: expected ${company}, read as ${JSON.stringify(info.company)}`);
  if (ats && !info.ats) problems.push(`job board: ${new URL(info.url).hostname} is not recognized, so filling does not start by itself`);
}

/** What the assistant's list says: `open` questions must be listed as open, `quiet` ones must not be mentioned. */
export async function listed(tab, problems, { open = [], quiet = [] }) {
  const labels = (await tab.summary()).report.filter((r) => !r.answered).map((r) => r.label);
  for (const p of open) if (!labels.some((t) => p.test(t))) problems.push(`assistant: does not list the open question ${p}; it lists ${JSON.stringify(labels)}`);
  for (const p of quiet) if (labels.some((t) => p.test(t))) problems.push(`assistant: asks for ${p}, which needs no answer`);
}
