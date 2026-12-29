/** Things a person does in every fixture of this family (used by human() only). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';

/** Pick the applicant's resume in the browser's file dialog. */
export async function pickResume(page, selector) {
  const dir = path.join(os.tmpdir(), 'hasanify-test-files');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const input = await page.waitForSelector(selector);
  await input.uploadFile(file);
}

/** Click an element found by its visible text. */
export async function clickText(page, selector, text) {
  const el = (await page.evaluateHandle((s, t) => [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && x.textContent.replace(/\s+/g, ' ').trim() === t), selector, text)).asElement();
  if (!el) throw new Error(`nothing visible says "${text}" (${selector})`);
  await el.click();
}
