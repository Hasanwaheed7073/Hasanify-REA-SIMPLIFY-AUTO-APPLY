/**
 * Airtable form with a required resume. There is no file input on the page until "Drop files here or
 * click to browse" is pressed; it then appears inside an Uppy dialog that does not mention the question.
 * (The dialog's inputs are from the live DOM; the "Upload 1 file" button that follows is from Uppy's documentation.)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESUME } from '../../harness/profile.mjs';
import { airtable, byHand } from './_form.mjs';

const fields = [
  { key: 'firstName', col: 'text', q: 'First name', req: true },
  { key: 'lastName', col: 'text', q: 'Last name', req: true },
  { key: 'resume', col: 'attachment', q: 'Resume / CV', req: true },
  { key: 'photo', col: 'attachment', q: 'Portrait photo (optional)' },
];

export default {
  name: 'Airtable — required resume behind an upload dialog',
  url: 'https://airtable.com/appExampleHarlow/pagExampleHarlow/form',
  page: airtable(fields, { title: 'Harlow Studio: apply' }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', resume: RESUME.fileName },
  blank: ['photo'],
  async steps(tab, { problems }) {
    const { report, uploads } = await tab.summary();
    if (![...report, ...uploads].some((r) => /resume/i.test(r.label))) problems.push('needsYou: the required resume is missing, but the assistant does not list it');
  },
  async human(page) {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    await byHand(page, fields, { firstName: 'Jordan', lastName: 'Testwell' }, { resume: file });
    fs.rmSync(path.dirname(file), { recursive: true, force: true });
  },
};
